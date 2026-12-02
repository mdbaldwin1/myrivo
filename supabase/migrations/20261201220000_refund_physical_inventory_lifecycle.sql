alter table public.orders
  drop constraint if exists orders_fulfillment_status_check;

alter table public.orders
  add constraint orders_fulfillment_status_check
  check (fulfillment_status in (
    'pending_fulfillment', 'packing', 'shipped', 'delivered', 'cancelled'
  ));

alter table public.inventory_movements
  add column if not exists restockable_qty integer;

update public.inventory_movements movement
set restockable_qty = case
  when movement.reason <> 'sale' or movement.delta_qty >= 0 then 0
  when movement.product_variant_id is null then -movement.delta_qty
  when coalesce(variant.is_made_to_order, false) then 0
  else -movement.delta_qty
end
from public.product_variants variant
where movement.restockable_qty is null
  and movement.product_variant_id = variant.id;

update public.inventory_movements movement
set restockable_qty = case
  when movement.reason = 'sale' and movement.delta_qty < 0
    then -movement.delta_qty
  else 0
end
where movement.restockable_qty is null;

alter table public.inventory_movements
  alter column restockable_qty set default 0,
  alter column restockable_qty set not null,
  add constraint inventory_movements_restockable_qty_check
    check (restockable_qty >= 0 and restockable_qty <= abs(delta_qty));

create or replace function public.snapshot_inventory_movement_restockable_quantity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_is_made_to_order boolean;
begin
  new.restockable_qty := 0;
  if new.reason <> 'sale' or new.delta_qty >= 0 then return new; end if;
  if new.product_variant_id is null then
    new.restockable_qty := -new.delta_qty;
    return new;
  end if;

  select variant.is_made_to_order into v_is_made_to_order
  from public.product_variants variant
  where variant.id = new.product_variant_id;
  if not coalesce(v_is_made_to_order, false) then
    new.restockable_qty := -new.delta_qty;
  end if;
  return new;
end;
$$;

drop trigger if exists inventory_movements_snapshot_restockable_quantity
  on public.inventory_movements;
create trigger inventory_movements_snapshot_restockable_quantity
before insert on public.inventory_movements
for each row execute function public.snapshot_inventory_movement_restockable_quantity();

create or replace function public.enforce_terminal_order_fulfillment_state()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if old.fulfillment_status = 'cancelled'
     and new.fulfillment_status is distinct from old.fulfillment_status
  then
    raise exception 'Cancelled fulfillment is terminal';
  end if;
  if old.status = 'cancelled'
     and new.fulfillment_status is distinct from old.fulfillment_status
  then
    raise exception 'Cancelled order fulfillment is terminal';
  end if;
  if new.fulfillment_status is distinct from old.fulfillment_status
     and old.status <> 'paid'
  then
    raise exception 'Only paid orders can advance fulfillment';
  end if;
  return new;
end;
$$;

drop trigger if exists orders_enforce_terminal_fulfillment_state on public.orders;
create trigger orders_enforce_terminal_fulfillment_state
before update of status, fulfillment_status on public.orders
for each row execute function public.enforce_terminal_order_fulfillment_state();

create table if not exists public.refund_inventory_restorations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  refund_id uuid not null references public.order_refunds(id) on delete restrict,
  store_id uuid not null references public.stores(id) on delete cascade,
  restored_quantity integer not null check (restored_quantity >= 0),
  created_at timestamptz not null default clock_timestamp()
);

create index if not exists idx_refund_inventory_restorations_store_id
  on public.refund_inventory_restorations(store_id, created_at desc);

alter table public.refund_inventory_restorations enable row level security;

create policy refund_inventory_restorations_store_read
on public.refund_inventory_restorations
for select
using (
  exists (
    select 1
    from public.store_memberships membership
    where membership.store_id = refund_inventory_restorations.store_id
      and membership.user_id = auth.uid()
      and membership.status = 'active'
      and membership.role in ('owner', 'admin', 'staff')
  )
);

create or replace function public.apply_full_refund_physical_lifecycle(
  p_refund_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_refund public.order_refunds%rowtype;
  v_order public.orders%rowtype;
  v_restored_quantity integer;
begin
  select * into v_refund
  from public.order_refunds refund
  where refund.id = p_refund_id
    and refund.status = 'succeeded';
  if not found then return false; end if;

  select * into v_order
  from public.orders placed_order
  where placed_order.id = v_refund.order_id
    and placed_order.store_id = v_refund.store_id
  for update;
  if not found
     or v_order.status <> 'paid'
     or v_order.fulfillment_status <> 'pending_fulfillment'
  then
    return false;
  end if;

  if coalesce((
    select sum(refund.amount_cents)
    from public.order_refunds refund
    where refund.order_id = v_order.id
      and refund.status = 'succeeded'
  ), 0) < greatest(v_order.total_cents, 1) then
    return false;
  end if;

  select coalesce(sum(movement.restockable_qty), 0)::integer into v_restored_quantity
  from public.inventory_movements movement
  where movement.order_id = v_order.id
    and movement.reason = 'sale'
    and movement.delta_qty < 0;
  if not exists (
    select 1 from public.inventory_movements movement
    where movement.order_id = v_order.id
      and movement.reason = 'sale'
      and movement.delta_qty < 0
  ) then return false; end if;

  insert into public.refund_inventory_restorations(
    order_id, refund_id, store_id, restored_quantity
  ) values (
    v_order.id, v_refund.id, v_order.store_id, v_restored_quantity
  )
  on conflict (order_id) do nothing;
  if not found then return false; end if;

  with restored as (
    select movement.product_variant_id,
           sum(movement.restockable_qty)::integer as quantity
    from public.inventory_movements movement
    where movement.order_id = v_order.id
      and movement.reason = 'sale'
      and movement.delta_qty < 0
      and movement.product_variant_id is not null
    group by movement.product_variant_id
    having sum(movement.restockable_qty) > 0
  )
  update public.product_variants variant
  set inventory_qty = variant.inventory_qty + restored.quantity
  from restored
  where variant.id = restored.product_variant_id;

  with affected_products as (
    select distinct movement.product_id
    from public.inventory_movements movement
    where movement.order_id = v_order.id
      and movement.reason = 'sale'
      and movement.delta_qty < 0
      and movement.product_variant_id is not null
  ), rollup as (
    select affected.product_id,
           sum(variant.inventory_qty) filter (where variant.status = 'active')::integer as inventory_qty
    from affected_products affected
    join public.product_variants variant on variant.product_id = affected.product_id
    group by affected.product_id
  )
  update public.products product
  set inventory_qty = coalesce(rollup.inventory_qty, product.inventory_qty)
  from rollup
  where product.id = rollup.product_id;

  with restored as (
    select movement.product_id,
           sum(movement.restockable_qty)::integer as quantity
    from public.inventory_movements movement
    where movement.order_id = v_order.id
      and movement.reason = 'sale'
      and movement.delta_qty < 0
      and movement.product_variant_id is null
    group by movement.product_id
    having sum(movement.restockable_qty) > 0
  )
  update public.products product
  set inventory_qty = product.inventory_qty + restored.quantity
  from restored
  where product.id = restored.product_id;

  insert into public.inventory_movements(
    store_id, product_id, product_variant_id, order_id,
    delta_qty, reason, note
  )
  select movement.store_id, movement.product_id, movement.product_variant_id,
         movement.order_id, sum(movement.restockable_qty)::integer, 'restock',
         'Automatic restock after full refund ' || v_refund.id::text
  from public.inventory_movements movement
  where movement.order_id = v_order.id
    and movement.reason = 'sale'
    and movement.delta_qty < 0
  group by movement.store_id, movement.product_id,
           movement.product_variant_id, movement.order_id
  having sum(movement.restockable_qty) > 0;

  update public.orders placed_order
  set status = 'cancelled',
      fulfillment_status = 'cancelled',
      updated_at = clock_timestamp()
  where placed_order.id = v_order.id;

  insert into public.audit_events(store_id, action, entity, entity_id, metadata)
  values (
    v_order.store_id, 'full_refund_inventory_restored', 'order', v_order.id::text,
    jsonb_build_object(
      'refundId', v_refund.id,
      'restoredQuantity', v_restored_quantity,
      'previousOrderStatus', v_order.status,
      'previousFulfillmentStatus', v_order.fulfillment_status
    )
  );

  return true;
end;
$$;

create or replace function public.apply_full_refund_physical_lifecycle_trigger()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status = 'succeeded'
     and (tg_op = 'INSERT' or old.status is distinct from new.status)
  then
    perform public.apply_full_refund_physical_lifecycle(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists order_refunds_apply_physical_lifecycle
  on public.order_refunds;
create trigger order_refunds_apply_physical_lifecycle
after insert or update of status on public.order_refunds
for each row execute function public.apply_full_refund_physical_lifecycle_trigger();

create or replace function public.reconcile_full_refund_physical_lifecycle(
  p_order_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_refund_id uuid;
begin
  select refund.id into v_refund_id
  from public.order_refunds refund
  where refund.order_id = p_order_id
    and refund.status = 'succeeded'
  order by refund.source_event_created_at desc nulls last,
           refund.processed_at desc nulls last,
           refund.created_at desc,
           refund.id desc
  limit 1;
  if v_refund_id is null then return false; end if;
  return public.apply_full_refund_physical_lifecycle(v_refund_id);
end;
$$;

revoke all on function public.apply_full_refund_physical_lifecycle(uuid)
  from public, anon, authenticated;
revoke all on function public.apply_full_refund_physical_lifecycle_trigger()
  from public, anon, authenticated;
revoke all on function public.reconcile_full_refund_physical_lifecycle(uuid)
  from public, anon, authenticated;
revoke all on function public.snapshot_inventory_movement_restockable_quantity()
  from public, anon, authenticated;

grant execute on function public.reconcile_full_refund_physical_lifecycle(uuid)
  to service_role;
