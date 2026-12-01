-- Finalize promoted checkouts without colliding with the RETURNS TABLE output
-- variable named order_id. Naming the unique constraint removes PL/pgSQL's
-- column/variable ambiguity while preserving idempotent redemption inserts.

create or replace function public.stub_checkout_create_paid_order_with_manifest(
  p_store_slug text,
  p_customer_email text,
  p_customer_user_id uuid default null,
  p_items jsonb default '[]'::jsonb,
  p_stub_payment_ref text default null,
  p_discount_cents integer default 0,
  p_promo_code text default null,
  p_checkout_session_id uuid default null,
  p_digital_manifest_id uuid default null
)
returns table (
  order_id uuid,
  total_cents integer,
  platform_fee_cents integer,
  platform_fee_bps integer,
  currency text,
  discount_cents integer,
  promo_code text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_checkout public.storefront_checkout_sessions%rowtype;
  v_order public.orders%rowtype;
  v_item jsonb;
  v_variant public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_product_id uuid;
  v_variant_id uuid;
  v_promotion_id uuid;
  v_quantity integer;
  v_unit_price_cents integer;
  v_product_type text;
  v_has_digital boolean := false;
  v_has_physical boolean := false;
  v_derived_composition text;
  v_subtotal_cents integer := 0;
  v_item_total_cents integer;
  v_shipping_fee_cents integer;
  v_total_cents integer;
  v_discount_cents integer;
  v_payment_ref text;
  v_customer_user_id uuid;
begin
  select * into v_checkout
  from public.storefront_checkout_sessions checkout
  where checkout.id = p_checkout_session_id
    and checkout.store_slug = p_store_slug
  for update;

  if not found then
    raise exception 'Checkout session is unavailable';
  end if;

  v_payment_ref := coalesce(
    nullif(trim(p_stub_payment_ref), ''),
    v_checkout.stripe_payment_intent_id,
    'stub_pi_' || replace(v_checkout.id::text, '-', '')
  );

  if v_checkout.status = 'completed' then
    if v_checkout.order_id is null
       or v_checkout.stripe_payment_intent_id is distinct from v_payment_ref
    then
      raise exception 'Completed checkout identity does not match';
    end if;

    return query
    select placed_order.id, placed_order.total_cents,
           coalesce(fees.platform_fee_cents, v_checkout.platform_fee_cents, 0),
           coalesce(fees.fee_bps, v_checkout.fee_bps, 0),
           placed_order.currency, placed_order.discount_cents,
           placed_order.promo_code
    from public.orders placed_order
    left join public.order_fee_breakdowns fees on fees.order_id = placed_order.id
    where placed_order.id = v_checkout.order_id
      and placed_order.store_id = v_checkout.store_id
      and placed_order.stripe_payment_intent_id = v_payment_ref;

    if not found then
      raise exception 'Completed checkout order is unavailable';
    end if;
    return;
  end if;

  if v_checkout.status <> 'pending'
     or v_checkout.items is null
     or jsonb_typeof(v_checkout.items) <> 'array'
     or jsonb_array_length(v_checkout.items) = 0
     or v_checkout.digital_manifest_id is distinct from p_digital_manifest_id
  then
    raise exception 'Checkout session is unavailable';
  end if;

  for v_item in select * from jsonb_array_elements(v_checkout.items)
  loop
    v_product_id := nullif(v_item ->> 'productId', '')::uuid;
    v_variant_id := nullif(v_item ->> 'variantId', '')::uuid;
    v_quantity := nullif(v_item ->> 'quantity', '')::integer;
    v_unit_price_cents := nullif(v_item ->> 'unitPriceCents', '')::integer;
    v_product_type := nullif(v_item ->> 'productType', '');

    if v_product_id is null or v_variant_id is null
       or v_quantity is null or v_quantity <= 0
       or v_unit_price_cents is null or v_unit_price_cents < 0
    then
      raise exception 'Checkout item snapshot is invalid';
    end if;

    select variant.* into v_variant
    from public.product_variants variant
    where variant.id = v_variant_id
      and variant.product_id = v_product_id
      and variant.store_id = v_checkout.store_id
    for update;
    if not found then
      raise exception 'Checkout inventory identity is unavailable';
    end if;

    if v_product_type is null then
      select product.product_type into v_product_type
      from public.products product
      where product.id = v_product_id
        and product.store_id = v_checkout.store_id;
    end if;
    if v_product_type not in ('physical', 'digital') then
      raise exception 'Checkout product type snapshot is invalid';
    end if;

    if v_product_type = 'digital' then
      if v_quantity <> 1 then
        raise exception 'Digital checkout quantity must be one';
      end if;
      v_has_digital := true;
    else
      v_has_physical := true;
      if not v_variant.is_made_to_order and v_variant.inventory_qty < v_quantity then
        raise exception 'Insufficient inventory for checkout snapshot';
      end if;
    end if;

    v_subtotal_cents := v_subtotal_cents + (v_unit_price_cents * v_quantity);
  end loop;

  v_derived_composition := case
    when v_has_digital and v_has_physical then 'mixed'
    when v_has_digital then 'digital_only'
    else 'physical_only'
  end;
  if v_checkout.checkout_composition is not null
     and v_checkout.checkout_composition is distinct from v_derived_composition
  then
    raise exception 'Checkout composition snapshot is invalid';
  end if;

  v_item_total_cents := greatest(
    0,
    coalesce(v_checkout.item_total_cents, v_subtotal_cents - greatest(coalesce(p_discount_cents, 0), 0))
  );
  v_discount_cents := greatest(0, v_subtotal_cents - v_item_total_cents);
  v_shipping_fee_cents := case
    when v_derived_composition = 'digital_only' then 0
    else greatest(coalesce(v_checkout.shipping_fee_cents, 0), 0)
  end;
  v_total_cents := v_item_total_cents + v_shipping_fee_cents;

  insert into public.orders(
    store_id, customer_email, customer_first_name, customer_last_name,
    customer_phone, customer_note, currency, subtotal_cents, discount_cents,
    shipping_fee_cents, total_cents, status, stripe_payment_intent_id,
    promo_code, fulfillment_method, fulfillment_label, pickup_location_id,
    pickup_location_snapshot_json, pickup_window_start_at,
    pickup_window_end_at, pickup_timezone, analytics_session_id,
    analytics_session_key, source_cart_id, storefront_checkout_session_id,
    digital_consent_version, digital_consent_accepted_at,
    digital_license_version
  ) values (
    v_checkout.store_id, v_checkout.customer_email,
    v_checkout.customer_first_name, v_checkout.customer_last_name,
    case when v_derived_composition = 'digital_only' then null else v_checkout.customer_phone end,
    v_checkout.customer_note, 'usd', v_subtotal_cents, v_discount_cents,
    v_shipping_fee_cents, v_total_cents, 'paid', v_payment_ref,
    v_checkout.promo_code,
    case when v_derived_composition = 'digital_only' then 'digital_delivery' else v_checkout.fulfillment_method end,
    case when v_derived_composition = 'digital_only' then 'Digital delivery' else v_checkout.fulfillment_label end,
    case when v_derived_composition = 'digital_only' then null else v_checkout.pickup_location_id end,
    case when v_derived_composition = 'digital_only' then null else v_checkout.pickup_location_snapshot_json end,
    case when v_derived_composition = 'digital_only' then null else v_checkout.pickup_window_start_at end,
    case when v_derived_composition = 'digital_only' then null else v_checkout.pickup_window_end_at end,
    case when v_derived_composition = 'digital_only' then null else v_checkout.pickup_timezone end,
    v_checkout.analytics_session_id, v_checkout.analytics_session_key,
    v_checkout.source_cart_id, v_checkout.id, v_checkout.digital_consent_version,
    v_checkout.digital_consent_accepted_at, v_checkout.digital_license_version
  ) returning * into v_order;

  for v_item in select * from jsonb_array_elements(v_checkout.items)
  loop
    v_product_id := (v_item ->> 'productId')::uuid;
    v_variant_id := (v_item ->> 'variantId')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;
    v_unit_price_cents := (v_item ->> 'unitPriceCents')::integer;
    v_product_type := nullif(v_item ->> 'productType', '');

    select product.* into v_product
    from public.products product
    where product.id = v_product_id
      and product.store_id = v_checkout.store_id
    for update;
    if not found then
      raise exception 'Checkout product identity is unavailable';
    end if;
    v_product_type := coalesce(v_product_type, v_product.product_type);

    insert into public.order_items(
      order_id, store_id, product_id, product_variant_id, quantity,
      unit_price_cents, variant_label, variant_snapshot, product_type
    ) values (
      v_order.id, v_checkout.store_id, v_product_id, v_variant_id, v_quantity,
      v_unit_price_cents, nullif(v_item ->> 'variantLabel', ''),
      jsonb_build_object(
        'variantTitle', nullif(v_item ->> 'variantLabel', ''),
        'productTitle', nullif(v_item ->> 'productTitle', ''),
        'checkoutSnapshot', true
      ),
      v_product_type
    );

    if v_product_type = 'physical' then
      update public.product_variants
      set inventory_qty = greatest(inventory_qty - v_quantity, 0)
      where id = v_variant_id;

      update public.products product
      set price_cents = coalesce(rollup.min_price_cents, product.price_cents),
          inventory_qty = coalesce(rollup.total_inventory_qty, product.inventory_qty),
          sku = coalesce(rollup.default_sku, product.sku)
      from (
        select min(variant.price_cents) filter (where variant.status = 'active') as min_price_cents,
               sum(variant.inventory_qty) filter (where variant.status = 'active') as total_inventory_qty,
               max(variant.sku) filter (where variant.is_default) as default_sku
        from public.product_variants variant
        where variant.product_id = v_product_id
      ) rollup
      where product.id = v_product_id;

      insert into public.inventory_movements(
        store_id, product_id, product_variant_id, order_id,
        delta_qty, reason, note
      ) values (
        v_checkout.store_id, v_product_id, v_variant_id, v_order.id,
        -v_quantity, 'sale', 'Checkout sale'
      );
    end if;
  end loop;

  if v_checkout.source_cart_id is not null then
    select cart.user_id into v_customer_user_id
    from public.customer_carts cart
    where cart.id = v_checkout.source_cart_id
      and cart.store_id = v_checkout.store_id;
  end if;

  for v_item in select * from jsonb_array_elements(v_checkout.applied_promotions_json)
  loop
    v_promotion_id := nullif(v_item ->> 'promotionId', '')::uuid;
    if v_promotion_id is null or not exists (
      select 1 from public.promotions promotion
      where promotion.id = v_promotion_id
        and promotion.store_id = v_checkout.store_id
    ) then
      raise exception 'Checkout promotion snapshot is unavailable';
    end if;

    insert into public.promotion_redemptions(
      store_id, promotion_id, order_id, customer_user_id,
      customer_email_normalized
    ) values (
      v_checkout.store_id, v_promotion_id, v_order.id, v_customer_user_id,
      lower(trim(v_checkout.customer_email))
    ) on conflict on constraint promotion_redemptions_order_id_promotion_id_key do nothing;

    update public.promotions promotion
    set times_redeemed = (
      select count(*) from public.promotion_redemptions redemption
      where redemption.promotion_id = promotion.id
    )
    where promotion.id = v_promotion_id;
  end loop;

  insert into public.order_fee_breakdowns(
    order_id, store_id, plan_key, fee_bps, fee_fixed_cents,
    subtotal_cents, platform_fee_cents, net_payout_cents
  ) values (
    v_order.id, v_checkout.store_id, v_checkout.fee_plan_key,
    coalesce(v_checkout.fee_bps, 0), coalesce(v_checkout.fee_fixed_cents, 0),
    v_total_cents, coalesce(v_checkout.platform_fee_cents, 0),
    greatest(0, v_total_cents - coalesce(v_checkout.platform_fee_cents, 0))
  );

  if v_checkout.source_cart_id is not null then
    update public.customer_carts
    set status = 'ordered'
    where id = v_checkout.source_cart_id
      and store_id = v_checkout.store_id;
  end if;

  if v_checkout.digital_manifest_id is not null then
    perform public.lock_digital_checkout_manifest(v_checkout.digital_manifest_id, v_order.id);
  end if;

  update public.storefront_checkout_sessions
  set status = 'completed', order_id = v_order.id,
      stripe_payment_intent_id = v_payment_ref, error_message = null
  where id = v_checkout.id;

  return query select v_order.id, v_total_cents,
    coalesce(v_checkout.platform_fee_cents, 0),
    coalesce(v_checkout.fee_bps, 0), 'usd'::text,
    v_discount_cents, v_checkout.promo_code;
end;
$$;

revoke all on function public.stub_checkout_create_paid_order_with_manifest(text, text, uuid, jsonb, text, integer, text, uuid, uuid)
from public, anon, authenticated;
grant execute on function public.stub_checkout_create_paid_order_with_manifest(text, text, uuid, jsonb, text, integer, text, uuid, uuid)
to service_role;

