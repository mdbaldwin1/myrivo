import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { CustomerOrderDetailView } from "@/components/customer/customer-order-detail-view";
import { sanitizeReturnTo } from "@/lib/auth/return-to";
import { resolveCustomerStorefrontLinksBySlug } from "@/lib/customer/storefront-links";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { DigitalEntitlementStatus, OrderShippingDelayRecord } from "@/types/database";

const paramsSchema = z.object({
  orderId: z.string().uuid()
});

type DashboardCustomerOrderPageProps = {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DashboardCustomerOrderPage({ params, searchParams }: DashboardCustomerOrderPageProps) {
  const parsedParams = paramsSchema.safeParse(await params);
  if (!parsedParams.success) {
    notFound();
  }

  const resolvedSearchParams = await searchParams;
  const requestedReturnTo = typeof resolvedSearchParams.returnTo === "string" ? resolvedSearchParams.returnTo : null;
  const backHref = sanitizeReturnTo(requestedReturnTo, "/dashboard");

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const normalizedEmail = (user.email ?? "").trim().toLowerCase();
  if (!normalizedEmail) {
    notFound();
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(
      "id,store_id,customer_email,customer_first_name,customer_last_name,customer_note,fulfillment_method,fulfillment_label,pickup_location_snapshot_json,pickup_window_start_at,pickup_window_end_at,pickup_timezone,status,fulfillment_status,created_at,fulfilled_at,shipped_at,delivered_at,subtotal_cents,shipping_fee_cents,discount_cents,total_cents,currency,carrier,tracking_number,tracking_url,shipment_status,stores(id,name,slug)"
    )
    .eq("id", parsedParams.data.orderId)
    .ilike("customer_email", normalizedEmail)
    .maybeSingle<{
      id: string;
      store_id: string;
      customer_email: string;
      customer_first_name: string | null;
      customer_last_name: string | null;
      customer_note: string | null;
      fulfillment_method: "pickup" | "shipping" | "digital_delivery" | null;
      fulfillment_label: string | null;
      pickup_location_snapshot_json: Record<string, unknown> | null;
      pickup_window_start_at: string | null;
      pickup_window_end_at: string | null;
      pickup_timezone: string | null;
      status: "pending" | "paid" | "failed" | "cancelled";
      fulfillment_status: "pending_fulfillment" | "packing" | "shipped" | "delivered" | "cancelled";
      created_at: string;
      fulfilled_at: string | null;
      shipped_at: string | null;
      delivered_at: string | null;
      subtotal_cents: number;
      shipping_fee_cents: number;
      discount_cents: number;
      total_cents: number;
      currency: string;
      carrier: string | null;
      tracking_number: string | null;
      tracking_url: string | null;
      shipment_status: string | null;
      stores: { id: string; name: string; slug: string } | { id: string; name: string; slug: string }[] | null;
    }>();

  if (orderError) {
    throw new Error(orderError.message);
  }

  if (!order) {
    notFound();
  }

  const { data: items, error: itemsError } = await supabase
    .from("order_items")
    .select("id,quantity,unit_price_cents,variant_label,products(id,title)")
    .eq("order_id", order.id)
    .order("created_at", { ascending: true })
    .returns<
      Array<{
        id: string;
        quantity: number;
        unit_price_cents: number;
        variant_label: string | null;
        products: { id: string; title: string } | { id: string; title: string }[] | null;
      }>
    >();

  if (itemsError) {
    throw new Error(itemsError.message);
  }

  const { data: shippingDelays, error: shippingDelaysError } = await supabase
    .from("order_shipping_delays")
    .select("id,order_id,store_id,created_by_user_id,resolved_by_user_id,status,reason_key,customer_path,original_ship_promise,revised_ship_date,internal_note,resolution_note,metadata_json,resolved_at,created_at,updated_at")
    .eq("order_id", order.id)
    .eq("store_id", order.store_id)
    .order("created_at", { ascending: false })
    .returns<OrderShippingDelayRecord[]>();

  if (shippingDelaysError) {
    throw new Error(shippingDelaysError.message);
  }

  const store = Array.isArray(order.stores) ? order.stores[0] : order.stores;
  const { data: digitalEntitlements, error: digitalEntitlementsError } = await createSupabaseAdminClient()
    .from("digital_order_entitlements")
    .select("status,status_source_dispute_id")
    .eq("order_id", order.id)
    .returns<Array<{ status: DigitalEntitlementStatus; status_source_dispute_id: string | null }>>();
  if (digitalEntitlementsError) {
    throw new Error("Unable to load digital downloads.");
  }
  const digitalFileCount = digitalEntitlements?.length ?? 0;
  const activeDigitalFileCount = digitalEntitlements?.filter(({ status }) => status === "active").length ?? 0;
  const digitalAccessStatus = activeDigitalFileCount > 0
    ? "active" as const
    : digitalEntitlements?.some(({ status }) => status === "suspended")
      ? "suspended" as const
      : "revoked" as const;
  const digitalAccessReason = digitalAccessStatus === "suspended"
    ? "dispute_open" as const
    : digitalAccessStatus === "revoked"
      ? digitalEntitlements?.some(({ status_source_dispute_id }) => status_source_dispute_id !== null) ? "dispute_lost" as const : "full_refund" as const
      : null;
  const storefrontLinksBySlug = await resolveCustomerStorefrontLinksBySlug(store?.slug ? [store.slug] : []);
  const storefrontHref = store?.slug ? storefrontLinksBySlug[store.slug]?.storefrontHref ?? null : null;

  return (
    <CustomerOrderDetailView
      order={order}
      items={items ?? []}
      shippingDelays={shippingDelays ?? []}
      backHref={backHref}
      storefrontHref={storefrontHref}
      digitalDownloads={digitalFileCount > 0 ? {
        fileCount: digitalFileCount,
        activeFileCount: activeDigitalFileCount,
        accessStatus: digitalAccessStatus,
        accessReason: digitalAccessReason
      } : null}
    />
  );
}
