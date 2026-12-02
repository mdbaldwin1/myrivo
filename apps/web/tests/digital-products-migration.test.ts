import { execFile, execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DIGITAL_PRODUCT_CONFIG } from "@/lib/digital-products/config";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const prototypeMigration = join(
  repoRoot,
  "supabase/migrations/20260812170000_native_digital_products.sql",
);
const hardeningMigration = join(
  repoRoot,
  "supabase/migrations/20260812180000_harden_digital_products.sql",
);
const assetLifecycleMigration = join(
  repoRoot,
  "supabase/migrations/20260812190000_transactional_digital_assets.sql",
);
const assetLifecycleConcurrencyMigration = join(
  repoRoot,
  "supabase/migrations/20260812200000_harden_digital_asset_concurrency.sql",
);
const previewCanonicalPathMigration = join(
  repoRoot,
  "supabase/migrations/20260812210000_enforce_digital_preview_canonical_paths.sql",
);
const publishingReadinessMigration = join(
  repoRoot,
  "supabase/migrations/20260812220000_digital_product_publishing_readiness.sql",
);
const publishingReadinessSerializationMigration = join(
  repoRoot,
  "supabase/migrations/20260812230000_serialize_digital_publish_readiness.sql",
);
const publishingReadinessChildLockMigration = join(
  repoRoot,
  "supabase/migrations/20260812231000_lock_readiness_products_before_children.sql",
);
const publishingReadinessRelationMoveMigration = join(
  repoRoot,
  "supabase/migrations/20260812232000_validate_digital_readiness_relation_moves.sql",
);
const checkoutManifestMigration = join(
  repoRoot,
  "supabase/migrations/20260813000000_digital_checkout_manifests.sql",
);
const checkoutAttemptRecoveryMigration = join(
  repoRoot,
  "supabase/migrations/20260813001000_checkout_attempt_recovery.sql",
);
const checkoutAttemptHardeningMigration = join(
  repoRoot,
  "supabase/migrations/20260813002000_checkout_attempt_recovery_hardening.sql",
);
const digitalCheckoutCompositionMigration = join(
  repoRoot,
  "supabase/migrations/20260813003000_digital_checkout_composition.sql",
);
const promotedCheckoutFinalizationMigration = join(
  repoRoot,
  "supabase/migrations/20261201210000_fix_promoted_checkout_finalization.sql",
);
const digitalCheckoutPolicyMigration = join(
  repoRoot,
  "supabase/migrations/20260813004000_enforce_digital_checkout_policy.sql",
);
const authoritativeDigitalCheckoutPolicyMigration = join(
  repoRoot,
  "supabase/migrations/20260813005000_enforce_authoritative_digital_checkout_policy.sql",
);
const checkoutSnapshotAndCartRepairMigration = join(
  repoRoot,
  "supabase/migrations/20260813006000_enforce_checkout_snapshot_and_repair_carts.sql",
);
const serializedCartMutationsMigration = join(
  repoRoot,
  "supabase/migrations/20260813007000_serialize_authenticated_cart_mutations.sql",
);
const durableDigitalDeliveryMigration = join(
  repoRoot,
  "supabase/migrations/20260813008000_durable_digital_delivery.sql",
);
const digitalDeliveryNotificationsMigration = join(
  repoRoot,
  "supabase/migrations/20260813009000_reliable_digital_delivery_notifications.sql",
);
const atomicDigitalDownloadGrantsMigration = join(
  repoRoot,
  "supabase/migrations/20260813010000_atomic_digital_download_grants.sql",
);
const hardenedAtomicDigitalDownloadGrantsMigration = join(
  repoRoot,
  "supabase/migrations/20260813011000_harden_atomic_digital_download_grants.sql",
);
const boundDigitalDownloadCleanupMigration = join(
  repoRoot,
  "supabase/migrations/20260813012000_bind_digital_download_cleanup_identity.sql",
);
const customerDigitalAccessMigration = join(
  repoRoot,
  "supabase/migrations/20260813013000_customer_digital_access.sql",
);
const normalizedCustomerRecoveryMigration = join(
  repoRoot,
  "supabase/migrations/20260813014000_normalize_customer_recovery_security.sql",
);
const transactionalFinancialAccessMigration = join(
  repoRoot,
  "supabase/migrations/20260813017000_transactional_financial_digital_access.sql",
);

const ids = {
  storeA: "10000000-0000-0000-0000-000000000001",
  storeB: "10000000-0000-0000-0000-000000000002",
  productA: "20000000-0000-0000-0000-000000000001",
  productA2: "20000000-0000-0000-0000-000000000002",
  productB: "20000000-0000-0000-0000-000000000003",
  variantA: "30000000-0000-0000-0000-000000000001",
  variantA2: "30000000-0000-0000-0000-000000000002",
  variantB: "30000000-0000-0000-0000-000000000003",
  orderA: "40000000-0000-0000-0000-000000000001",
  orderA2: "40000000-0000-0000-0000-000000000002",
  orderB: "40000000-0000-0000-0000-000000000003",
  itemA: "50000000-0000-0000-0000-000000000001",
  itemA2: "50000000-0000-0000-0000-000000000002",
  itemB: "50000000-0000-0000-0000-000000000003",
  assetA: "60000000-0000-0000-0000-000000000001",
  assetA2: "60000000-0000-0000-0000-000000000002",
  assetB: "60000000-0000-0000-0000-000000000003",
  versionA: "70000000-0000-0000-0000-000000000001",
  versionA2: "70000000-0000-0000-0000-000000000002",
  versionB: "70000000-0000-0000-0000-000000000003",
  entitlementA: "80000000-0000-0000-0000-000000000001",
  entitlementReserve: "80000000-0000-0000-0000-000000000002",
  tokenA: "90000000-0000-0000-0000-000000000001",
  legacyGrant: "a0000000-0000-0000-0000-000000000001",
  manifestA: "b0000000-0000-0000-0000-000000000001",
  manifestItemA: "c0000000-0000-0000-0000-000000000001",
  manifestStore: "12000000-0000-4000-8000-000000000001",
  manifestProduct: "22000000-0000-4000-8000-000000000001",
  manifestPhysicalProduct: "22000000-0000-4000-8000-000000000002",
  manifestVariant: "32000000-0000-4000-8000-000000000001",
  manifestPhysicalVariant: "32000000-0000-4000-8000-000000000002",
  manifestCheckout: "42000000-0000-4000-8000-000000000001",
  manifestConcurrentCheckout: "42000000-0000-4000-8000-000000000002",
  manifestOrder: "42000000-0000-4000-8000-000000000003",
  manifestOrderItem: "52000000-0000-4000-8000-000000000001",
  manifestPhysicalOrderItem: "52000000-0000-4000-8000-000000000002",
  manifestProductWideAsset: "62000000-0000-4000-8000-000000000001",
  manifestVariantAsset: "62000000-0000-4000-8000-000000000002",
  manifestOtherVariantAsset: "62000000-0000-4000-8000-000000000003",
  manifestProductWideV1: "72000000-0000-4000-8000-000000000001",
  manifestProductWideV2: "72000000-0000-4000-8000-000000000002",
  manifestVariantV1: "72000000-0000-4000-8000-000000000003",
  policyUpgradeStore: "12000000-0000-4000-8000-000000000041",
  policyUpgradeCheckout: "42000000-0000-4000-8000-000000000041",
  legacyNullCheckout: "42000000-0000-4000-8000-000000000042",
  cartRepairCart: "42000000-0000-4000-8000-000000000051",
  cartDigitalProduct: "22000000-0000-4000-8000-000000000051",
  cartDigitalVariant: "32000000-0000-4000-8000-000000000051",
  cartChangedProduct: "22000000-0000-4000-8000-000000000052",
  cartChangedVariant: "32000000-0000-4000-8000-000000000052",
  cartArchivedProduct: "22000000-0000-4000-8000-000000000053",
  cartArchivedVariant: "32000000-0000-4000-8000-000000000053",
  cartChangedAsset: "62000000-0000-4000-8000-000000000051",
  cartChangedVersion: "72000000-0000-4000-8000-000000000051",
} as const;

const baseSchema = `
create extension if not exists pgcrypto;
create schema auth;
create function auth.uid() returns uuid language sql stable as 'select null::uuid';
create function auth.jwt() returns jsonb language sql stable as 'select ''{}''::jsonb';
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
create schema storage;
create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references storage.buckets(id),
  name text not null
);
alter table storage.objects enable row level security;

create function public.set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create function public.can_manage_store_membership_for_store(uuid)
returns boolean language sql stable as $$ select false $$;

create table public.stores (
  id uuid primary key,
  owner_user_id uuid not null references auth.users(id),
  name text not null default 'Store'
);
create table public.products (
  id uuid primary key,
  store_id uuid not null references public.stores(id),
  title text not null default 'Product'
);
create table public.product_variants (
  id uuid primary key,
  store_id uuid not null references public.stores(id),
  product_id uuid not null references public.products(id)
);
create table public.orders (
  id uuid primary key,
  store_id uuid not null references public.stores(id),
  customer_email text not null default 'customer@example.test',
  status text not null default 'paid'
);
create table public.order_items (
  id uuid primary key,
  order_id uuid not null references public.orders(id),
  product_id uuid not null references public.products(id),
  product_variant_id uuid references public.product_variants(id)
);
create table public.storefront_checkout_sessions (
  id uuid primary key,
  store_id uuid not null references public.stores(id),
  order_id uuid references public.orders(id)
);
`;

const supabaseFoundationSchema = `
create schema auth;
create function auth.uid() returns uuid language sql stable as 'select null::uuid';
create function auth.jwt() returns jsonb language sql stable as 'select ''{}''::jsonb';
create table auth.users (
  id uuid primary key,
  email text,
  email_confirmed_at timestamptz,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
create schema storage;
create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references storage.buckets(id),
  name text not null
);
alter table storage.objects enable row level security;
`;

const prototypeFixtures = `
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001');
insert into public.stores(id, owner_user_id) values
  ('${ids.storeA}', '00000000-0000-0000-0000-000000000001'),
  ('${ids.storeB}', '00000000-0000-0000-0000-000000000001');
insert into public.products(id, store_id) values
  ('${ids.productA}', '${ids.storeA}'),
  ('${ids.productA2}', '${ids.storeA}'),
  ('${ids.productB}', '${ids.storeB}');
update public.products set product_type = 'digital';
insert into public.product_variants(id, store_id, product_id) values
  ('${ids.variantA}', '${ids.storeA}', '${ids.productA}'),
  ('${ids.variantA2}', '${ids.storeA}', '${ids.productA2}'),
  ('${ids.variantB}', '${ids.storeB}', '${ids.productB}');
insert into public.orders(id, store_id) values
  ('${ids.orderA}', '${ids.storeA}'),
  ('${ids.orderA2}', '${ids.storeA}'),
  ('${ids.orderB}', '${ids.storeB}');
insert into public.order_items(id, order_id, product_id, product_variant_id) values
  ('${ids.itemA}', '${ids.orderA}', '${ids.productA}', '${ids.variantA}'),
  ('${ids.itemA2}', '${ids.orderA2}', '${ids.productA2}', '${ids.variantA2}'),
  ('${ids.itemB}', '${ids.orderB}', '${ids.productB}', '${ids.variantB}');

insert into public.digital_product_assets(id, store_id, product_id, product_variant_id, label) values
  ('${ids.assetA}', '${ids.storeA}', '${ids.productA}', '${ids.variantA}', 'File A'),
  ('${ids.assetA2}', '${ids.storeA}', '${ids.productA2}', '${ids.variantA2}', 'File A2'),
  ('${ids.assetB}', '${ids.storeB}', '${ids.productB}', '${ids.variantB}', 'File B');
insert into public.digital_product_asset_versions(
  id, asset_id, version_number, storage_path, customer_filename, mime_type,
  byte_size, checksum_sha256, status
) values
  ('${ids.versionA}', '${ids.assetA}', 1, 'private/a', 'a.pdf', 'application/pdf', 10, repeat('a', 64), 'ready'),
  ('${ids.versionA2}', '${ids.assetA2}', 1, 'private/a2', 'a2.pdf', 'application/pdf', 10, repeat('b', 64), 'ready'),
  ('${ids.versionB}', '${ids.assetB}', 1, 'private/b', 'b.pdf', 'application/pdf', 10, repeat('c', 64), 'ready');
insert into public.digital_order_entitlements(
  id, store_id, order_id, order_item_id, product_id, product_variant_id,
  asset_id, asset_version_id, customer_filename, mime_type, byte_size,
  license_version, download_grants_used
) values (
  '${ids.entitlementA}', '${ids.storeA}', '${ids.orderA}', '${ids.itemA}',
  '${ids.productA}', '${ids.variantA}', '${ids.assetA}', '${ids.versionA}',
  'a.pdf', 'application/pdf', 10, 'personal-use-v1', 1
);
insert into public.digital_order_access_tokens(id, order_id, token_hash, issuance_reason, expires_at)
values ('${ids.tokenA}', '${ids.orderA}', repeat('d', 64), 'purchase', now() + interval '1 day');
insert into public.digital_download_grants(
  id, entitlement_id, access_token_id, reservation_key, status
) values (
  '${ids.legacyGrant}', '${ids.entitlementA}', '${ids.tokenA}', 'legacy-reservation', 'issued'
);
`;

let clusterDirectory: string;
let port: number;

function findPostgresBinary(name: string) {
  const configuredDirectory = process.env.POSTGRES_BIN;
  const candidates = [
    configuredDirectory ? join(configuredDirectory, name) : null,
    `/opt/homebrew/opt/postgresql@17/bin/${name}`,
    `/opt/homebrew/opt/postgresql@16/bin/${name}`,
    `/usr/lib/postgresql/17/bin/${name}`,
    `/usr/lib/postgresql/16/bin/${name}`,
    name,
  ].filter((candidate): candidate is string => Boolean(candidate));

  return candidates.find((candidate) => {
    if (candidate !== name) {
      return existsSync(candidate);
    }
    try {
      execFileSync(candidate, ["--version"], { stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  });
}

const initdb = findPostgresBinary("initdb");
const pgCtl = findPostgresBinary("pg_ctl");
const createdb = findPostgresBinary("createdb");
const psql = findPostgresBinary("psql");

function postgresEnvironment(database = "postgres") {
  return {
    ...process.env,
    PGDATABASE: database,
    PGHOST: "127.0.0.1",
    PGPORT: String(port),
    PGUSER: "postgres",
  };
}

function runSql(database: string, statement: string) {
  if (!psql) {
    throw new Error("PostgreSQL psql is required for migration contract tests");
  }

  return execFileSync(psql, ["-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-c", statement], {
    encoding: "utf8",
    env: postgresEnvironment(database),
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function runSqlAs(database: string, user: "service_role" | "authenticated", statement: string) {
  if (!psql) throw new Error("PostgreSQL psql is required for migration contract tests");
  return execFileSync(psql, ["-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-c", statement], {
    encoding: "utf8",
    env: { ...postgresEnvironment(database), PGUSER: user },
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function runSqlAsync(database: string, statement: string, applicationName: string) {
  if (!psql) {
    return Promise.reject(
      new Error("PostgreSQL psql is required for migration contract tests"),
    );
  }

  return new Promise<string>((resolvePromise, rejectPromise) => {
    execFile(
      psql,
      ["-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-c", statement],
      {
        encoding: "utf8",
        env: { ...postgresEnvironment(database), PGAPPNAME: applicationName },
      },
      (error, stdout, stderr) => {
        if (error) {
          rejectPromise(new Error(stderr.trim() || error.message));
          return;
        }
        resolvePromise(stdout.trim());
      },
    );
  });
}

async function waitForPostgresSession(database: string, applicationName: string) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const waiting = runSql(
      database,
      `select count(*) from pg_stat_activity
       where application_name = '${applicationName}'
         and state = 'active'
         and query like '%pg_sleep%'`,
    );
    if (waiting === "1") return;
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
  }
  throw new Error(`PostgreSQL session ${applicationName} did not reach its race barrier`);
}

async function waitForPostgresLock(database: string, applicationName: string) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const waiting = runSql(
      database,
      `select count(*) from pg_stat_activity
       where application_name = '${applicationName}'
         and state = 'active'
         and wait_event_type = 'Lock'`,
    );
    if (waiting === "1") return;
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
  }
  throw new Error(`PostgreSQL session ${applicationName} did not reach its lock barrier`);
}

function applyMigration(database: string, path: string) {
  runSql(database, readFileSync(path, "utf8"));
}

function expectRejected(database: string, statement: string) {
  expect(() => runSql(database, statement)).toThrow();
}

function expectRejectedAs(database: string, user: "service_role" | "authenticated", statement: string) {
  expect(() => runSqlAs(database, user, statement)).toThrow();
}

beforeAll(() => {
  if (!initdb || !pgCtl || !createdb || !psql) {
    throw new Error(
      "PostgreSQL initdb, pg_ctl, createdb, and psql are required for migration contract tests",
    );
  }
  if (!existsSync(hardeningMigration)) {
    throw new Error(`Missing hardening migration: ${hardeningMigration}`);
  }
  if (!existsSync(assetLifecycleMigration)) {
    throw new Error(`Missing asset lifecycle migration: ${assetLifecycleMigration}`);
  }
  if (!existsSync(assetLifecycleConcurrencyMigration)) {
    throw new Error(
      `Missing asset lifecycle concurrency migration: ${assetLifecycleConcurrencyMigration}`,
    );
  }
  if (!existsSync(previewCanonicalPathMigration)) {
    throw new Error(`Missing preview canonical path migration: ${previewCanonicalPathMigration}`);
  }
  if (!existsSync(publishingReadinessMigration)) {
    throw new Error(`Missing publishing readiness migration: ${publishingReadinessMigration}`);
  }
  if (!existsSync(publishingReadinessSerializationMigration)) {
    throw new Error(
      `Missing publishing readiness serialization migration: ${publishingReadinessSerializationMigration}`,
    );
  }
  if (!existsSync(publishingReadinessChildLockMigration)) {
    throw new Error(
      `Missing publishing readiness child lock migration: ${publishingReadinessChildLockMigration}`,
    );
  }
  if (!existsSync(publishingReadinessRelationMoveMigration)) {
    throw new Error(
      `Missing publishing readiness relation move migration: ${publishingReadinessRelationMoveMigration}`,
    );
  }
  if (!existsSync(checkoutManifestMigration)) {
    throw new Error(`Missing checkout manifest migration: ${checkoutManifestMigration}`);
  }
  if (!existsSync(checkoutAttemptRecoveryMigration)) {
    throw new Error(`Missing checkout attempt recovery migration: ${checkoutAttemptRecoveryMigration}`);
  }
  if (!existsSync(checkoutAttemptHardeningMigration)) {
    throw new Error(`Missing checkout attempt hardening migration: ${checkoutAttemptHardeningMigration}`);
  }
  if (!existsSync(digitalCheckoutCompositionMigration)) {
    throw new Error(`Missing digital checkout composition migration: ${digitalCheckoutCompositionMigration}`);
  }
  if (!existsSync(promotedCheckoutFinalizationMigration)) {
    throw new Error(`Missing promoted checkout finalization migration: ${promotedCheckoutFinalizationMigration}`);
  }
  if (!existsSync(digitalCheckoutPolicyMigration)) {
    throw new Error(`Missing digital checkout policy migration: ${digitalCheckoutPolicyMigration}`);
  }
  if (!existsSync(authoritativeDigitalCheckoutPolicyMigration)) {
    throw new Error(`Missing authoritative digital checkout policy migration: ${authoritativeDigitalCheckoutPolicyMigration}`);
  }
  if (!existsSync(checkoutSnapshotAndCartRepairMigration)) {
    throw new Error(`Missing checkout snapshot and cart repair migration: ${checkoutSnapshotAndCartRepairMigration}`);
  }
  if (!existsSync(serializedCartMutationsMigration)) {
    throw new Error(`Missing serialized cart mutations migration: ${serializedCartMutationsMigration}`);
  }
  if (!existsSync(durableDigitalDeliveryMigration)) {
    throw new Error(`Missing durable digital delivery migration: ${durableDigitalDeliveryMigration}`);
  }
  if (!existsSync(digitalDeliveryNotificationsMigration)) {
    throw new Error(`Missing digital delivery notifications migration: ${digitalDeliveryNotificationsMigration}`);
  }
  if (!existsSync(atomicDigitalDownloadGrantsMigration)) {
    throw new Error(`Missing atomic digital download grants migration: ${atomicDigitalDownloadGrantsMigration}`);
  }
  if (!existsSync(hardenedAtomicDigitalDownloadGrantsMigration)) {
    throw new Error(`Missing hardened atomic digital download grants migration: ${hardenedAtomicDigitalDownloadGrantsMigration}`);
  }
  if (!existsSync(boundDigitalDownloadCleanupMigration)) {
    throw new Error(`Missing bound digital download cleanup migration: ${boundDigitalDownloadCleanupMigration}`);
  }
  if (!existsSync(customerDigitalAccessMigration)) {
    throw new Error(`Missing customer digital access migration: ${customerDigitalAccessMigration}`);
  }
  if (!existsSync(normalizedCustomerRecoveryMigration)) {
    throw new Error(`Missing normalized customer recovery migration: ${normalizedCustomerRecoveryMigration}`);
  }
  if (!existsSync(transactionalFinancialAccessMigration)) {
    throw new Error(`Missing transactional financial access migration: ${transactionalFinancialAccessMigration}`);
  }

  clusterDirectory = mkdtempSync(join(tmpdir(), "myrivo-digital-migration-"));
  port = 55432 + (process.pid % 9000);
  execFileSync(initdb, ["-D", clusterDirectory, "-A", "trust", "-U", "postgres", "--no-locale"], {
    stdio: "ignore",
  });
  execFileSync(
    pgCtl,
    ["-D", clusterDirectory, "-o", `-F -p ${port} -h 127.0.0.1 -k ${clusterDirectory}`, "-w", "start"],
    { stdio: "ignore" },
  );
  runSql(
    "postgres",
    "create role anon nologin; create role authenticated login; create role service_role login bypassrls;",
  );

  for (const database of ["fresh", "upgrade"]) {
    execFileSync(createdb, [database], { env: postgresEnvironment(), stdio: "ignore" });
    runSql(database, baseSchema);
    applyMigration(database, prototypeMigration);
    if (database === "upgrade") {
      runSql(database, prototypeFixtures);
    }
    applyMigration(database, hardeningMigration);
    applyMigration(database, assetLifecycleMigration);
    if (database === "upgrade") {
      runSql(
        database,
        `insert into public.digital_product_assets(
          id, store_id, product_id, product_variant_id, label
        ) values (
          '60000000-0000-4000-8000-000000000030', '${ids.storeA}',
          '${ids.productA}', '${ids.variantA}', 'Upgrade replacement fixture'
        );
        insert into public.digital_product_asset_versions(
          id, asset_id, version_number, storage_path, customer_filename,
          mime_type, byte_size, checksum_sha256, status
        ) values (
          '70000000-0000-4000-8000-000000000029',
          '60000000-0000-4000-8000-000000000030', 1, 'private/upgrade-v1',
          'upgrade-v1.pdf', 'application/pdf', 10, repeat('e', 64), 'ready'
        );
        select * from public.create_digital_asset_upload_intent(
          'd0000000-0000-4000-8000-000000000030', '${ids.storeA}', null, null,
          '60000000-0000-4000-8000-000000000030',
          '70000000-0000-4000-8000-000000000030',
          '60000000-0000-4000-8000-000000000030',
          null, 'upgrade-older.pdf', 'application/pdf', 10, null, 'replace',
          now() + interval '30 minutes'
        );
        select * from public.create_digital_asset_upload_intent(
          'd0000000-0000-4000-8000-000000000031', '${ids.storeA}', null, null,
          '60000000-0000-4000-8000-000000000030',
          '70000000-0000-4000-8000-000000000031',
          '60000000-0000-4000-8000-000000000030',
          null, 'upgrade-newer.pdf', 'application/pdf', 10, null, 'replace',
          now() + interval '30 minutes'
        )`,
      );
    }
    applyMigration(database, assetLifecycleConcurrencyMigration);
    applyMigration(database, previewCanonicalPathMigration);
    applyMigration(database, publishingReadinessMigration);
    applyMigration(database, publishingReadinessSerializationMigration);
    applyMigration(database, publishingReadinessChildLockMigration);
    applyMigration(database, publishingReadinessRelationMoveMigration);
    applyMigration(database, checkoutManifestMigration);
    applyMigration(database, durableDigitalDeliveryMigration);
  }

  execFileSync(createdb, ["full_chain"], {
    env: postgresEnvironment(),
    stdio: "ignore",
  });
  runSql("full_chain", supabaseFoundationSchema);
  const migrationsDirectory = join(repoRoot, "supabase/migrations");
  for (const migration of readdirSync(migrationsDirectory)
    .filter((file) => file.endsWith(".sql"))
    .sort()) {
    if (migration === "20260813004000_enforce_digital_checkout_policy.sql") {
      runSql(
        "full_chain",
        `insert into auth.users(id, email) values
          ('00000000-0000-4000-8000-000000000041', 'policy-upgrade@example.test');
        insert into public.stores(id, owner_user_id, name, slug, status) values (
          '${ids.policyUpgradeStore}', '00000000-0000-4000-8000-000000000041',
          'Policy Upgrade Store', 'policy-upgrade-store', 'live'
        );
        insert into public.storefront_checkout_sessions(
          id, store_id, store_slug, customer_email, items, checkout_composition,
          fulfillment_method, fulfillment_label, shipping_fee_cents, checkout_mode,
          tax_collection_mode_snapshot, applied_promotions_json, status,
          checkout_attempt_key, checkout_request_fingerprint_sha256
        ) values (
          '${ids.policyUpgradeCheckout}', '${ids.policyUpgradeStore}',
          'policy-upgrade-store', 'legacy-policy@example.test',
          jsonb_build_array(jsonb_build_object(
            'productId', '22000000-0000-4000-8000-000000000041',
            'variantId', '32000000-0000-4000-8000-000000000041',
            'quantity', 1, 'productType', 'digital', 'unitPriceCents', 100
          )),
          'digital_only', 'digital_delivery', 'Digital delivery', 0, 'stub',
          'seller_attested_no_tax', '[]'::jsonb, 'pending',
          '018f6fc1-8adc-7f43-8000-000000000641', '${"c".repeat(64)}'
        )`,
      );
    }
    if (migration === "20260813006000_enforce_checkout_snapshot_and_repair_carts.sql") {
      runSql(
        "full_chain",
        `insert into public.products(
           id, store_id, title, description, price_cents, inventory_qty, status, product_type
         ) values (
           '22000000-0000-4000-8000-000000000042', '${ids.policyUpgradeStore}',
           'Legacy physical', '', 100, 1, 'active', 'physical'
         );
         insert into public.product_variants(
           id, store_id, product_id, price_cents, inventory_qty, is_default, status
         ) values (
           '32000000-0000-4000-8000-000000000042', '${ids.policyUpgradeStore}',
           '22000000-0000-4000-8000-000000000042', 100, 1, true, 'active'
         );
         insert into public.storefront_checkout_sessions(
           id, store_id, store_slug, customer_email, items, checkout_composition, status
         ) values (
           '${ids.legacyNullCheckout}', '${ids.policyUpgradeStore}', 'policy-upgrade-store',
           'legacy-null@example.test', jsonb_build_array(jsonb_build_object(
             'productId', '22000000-0000-4000-8000-000000000042',
             'variantId', '32000000-0000-4000-8000-000000000042',
             'quantity', 1, 'productType', 'physical', 'unitPriceCents', 100
           )), null, 'pending'
         )`,
      );
    }
    applyMigration("full_chain", join(migrationsDirectory, migration));
  }

  runSql(
    "full_chain",
    `insert into auth.users(id, email) values
      ('00000000-0000-4000-8000-000000000011', 'manifest-owner@example.test');
    insert into public.stores(id, owner_user_id, name, slug, status) values (
      '${ids.manifestStore}', '00000000-0000-4000-8000-000000000011',
      'Manifest Store', 'manifest-store', 'live'
    );
    update public.billing_plans
    set feature_flags_json = feature_flags_json || '{"digitalProducts": true}'::jsonb
    where id = (
      select billing_plan_id from public.store_billing_profiles
      where store_id = '${ids.manifestStore}'
    );
    insert into public.store_feature_flags(store_id, digital_products)
    values ('${ids.manifestStore}', true);
    insert into public.products(
      id, store_id, title, description, price_cents, inventory_qty, status,
      product_type, digital_rights_affirmed_at, digital_rights_affirmed_by_user_id
    ) values (
      '${ids.manifestProduct}', '${ids.manifestStore}', 'Digital set', '', 2500, 100,
      'draft', 'digital', now(), '00000000-0000-4000-8000-000000000011'
    ), (
      '${ids.manifestPhysicalProduct}', '${ids.manifestStore}', 'Frame', '', 1500, 100,
      'active', 'physical', null, null
    );
    insert into public.product_variants(
      id, store_id, product_id, title, price_cents, inventory_qty, is_default, status, sort_order
    ) values (
      '${ids.manifestVariant}', '${ids.manifestStore}', '${ids.manifestProduct}',
      'Blue', 2500, 100, true, 'active', 0
    ), (
      '${ids.manifestPhysicalVariant}', '${ids.manifestStore}', '${ids.manifestPhysicalProduct}',
      'Oak', 1500, 100, true, 'active', 0
    );
    insert into public.digital_product_assets(
      id, store_id, product_id, product_variant_id, label, sort_order, active
    ) values (
      '${ids.manifestProductWideAsset}', '${ids.manifestStore}', '${ids.manifestProduct}',
      null, 'Instructions', 20, true
    ), (
      '${ids.manifestVariantAsset}', '${ids.manifestStore}', '${ids.manifestProduct}',
      '${ids.manifestVariant}', 'Blue printable', 10, true
    );
    insert into public.digital_product_asset_versions(
      id, asset_id, version_number, storage_path, customer_filename, mime_type,
      byte_size, checksum_sha256, status
    ) values (
      '${ids.manifestProductWideV1}', '${ids.manifestProductWideAsset}', 1,
      '${ids.manifestStore}/${ids.manifestProduct}/${ids.manifestProductWideAsset}/v1/instructions.pdf',
      'instructions.pdf', 'application/pdf', 100, repeat('1', 64), 'ready'
    ), (
      '${ids.manifestProductWideV2}', '${ids.manifestProductWideAsset}', 2,
      '${ids.manifestStore}/${ids.manifestProduct}/${ids.manifestProductWideAsset}/v2/instructions.pdf',
      'instructions.pdf', 'application/pdf', 200, repeat('2', 64), 'ready'
    ), (
      '${ids.manifestVariantV1}', '${ids.manifestVariantAsset}', 1,
      '${ids.manifestStore}/${ids.manifestProduct}/${ids.manifestVariantAsset}/v1/blue.zip',
      'blue-printable.zip', 'application/zip', 300, repeat('3', 64), 'ready'
    );
    insert into public.digital_product_previews(
      product_id, source_asset_version_id, public_preview_path, status
    ) values (
      '${ids.manifestProduct}', '${ids.manifestVariantV1}',
      '${ids.manifestStore}/${ids.manifestProduct}/preview.jpg', 'ready'
    );
    update public.products set status = 'active' where id = '${ids.manifestProduct}';
    insert into public.storefront_checkout_sessions(
      id, store_id, store_slug, customer_email, items, checkout_composition, status,
      digital_consent_version, digital_consent_accepted_at, digital_license_version
    ) values (
      '${ids.manifestCheckout}', '${ids.manifestStore}', 'manifest-store',
      'buyer@example.test',
      jsonb_build_array(
        jsonb_build_object('productId', '${ids.manifestProduct}', 'variantId', '${ids.manifestVariant}', 'quantity', 1, 'productType', 'digital'),
        jsonb_build_object('productId', '${ids.manifestPhysicalProduct}', 'variantId', '${ids.manifestPhysicalVariant}', 'quantity', 1, 'productType', 'physical')
      ),
      'mixed', 'pending', 'immediate-delivery-v1', '2026-08-13T04:00:00Z', 'personal-use-v1'
    ), (
      '${ids.manifestConcurrentCheckout}', '${ids.manifestStore}', 'manifest-store',
      'buyer@example.test',
      jsonb_build_array(
        jsonb_build_object('productId', '${ids.manifestProduct}', 'variantId', '${ids.manifestVariant}', 'quantity', 1, 'productType', 'digital')
      ),
      'digital_only', 'pending', 'immediate-delivery-v1', '2026-08-13T04:01:00Z', 'personal-use-v1'
    );
    update public.store_feature_flags
    set digital_products = false
    where store_id = '${ids.manifestStore}';`,
  );
}, 60_000);

afterAll(() => {
  if (pgCtl && clusterDirectory) {
    execFileSync(pgCtl, ["-D", clusterDirectory, "-m", "fast", "-w", "stop"], {
      stdio: "ignore",
    });
    rmSync(clusterDirectory, { recursive: true, force: true });
  }
});

describe("digital product store rollout controls", () => {
  const rolloutCheckoutId = "42000000-0000-4000-8000-000000000991";
  const rolloutItemsSql = `jsonb_build_array(jsonb_build_object(
    'productId', '${ids.manifestProduct}',
    'variantId', '${ids.manifestVariant}',
    'quantity', 1,
    'variantLabel', 'Blue',
    'productTitle', 'Digital set',
    'productType', 'digital',
    'unitPriceCents', 2500
  ))`;

  function enableRollout() {
    runSql(
      "full_chain",
      `update public.billing_plans
       set feature_flags_json = feature_flags_json || '{"digitalProducts": true}'::jsonb
       where id = (
         select billing_plan_id from public.store_billing_profiles
         where store_id = '${ids.manifestStore}'
       );
       insert into public.store_feature_flags(store_id, digital_products)
       values ('${ids.manifestStore}', true)
       on conflict (store_id) do update set digital_products = excluded.digital_products`,
    );
  }

  it("is on unless a store explicitly opts out, regardless of billing plan", () => {
    // No flag row at all: generally available.
    runSql("full_chain", `delete from public.store_feature_flags where store_id = '${ids.manifestStore}'`);
    expect(
      runSql("full_chain", `select public.is_store_digital_products_enabled('${ids.manifestStore}')::text`),
    ).toBe("true");

    // An explicit opt-out is the only thing that disables it.
    runSql("full_chain", `insert into public.store_feature_flags(store_id, digital_products)
      values ('${ids.manifestStore}', false)
      on conflict (store_id) do update set digital_products = false`);
    expect(
      runSql("full_chain", `select public.is_store_digital_products_enabled('${ids.manifestStore}')::text`),
    ).toBe("false");

    // Billing plan state no longer participates in the decision.
    runSql("full_chain", `update public.store_feature_flags set digital_products = true where store_id = '${ids.manifestStore}';
      update public.billing_plans set active = false
      where id = (select billing_plan_id from public.store_billing_profiles where store_id = '${ids.manifestStore}')`);
    expect(
      runSql("full_chain", `select public.is_store_digital_products_enabled('${ids.manifestStore}')::text`),
    ).toBe("true");
    runSql("full_chain", `update public.billing_plans set active = true
      where id = (select billing_plan_id from public.store_billing_profiles where store_id = '${ids.manifestStore}')`);
  });

  it("authoritatively blocks new digital catalog and checkout state while physical sales remain available", () => {
    runSql(
      "full_chain",
      `update public.store_feature_flags
       set digital_products = false
       where store_id = '${ids.manifestStore}'`,
    );

    expectRejected(
      "full_chain",
      `insert into public.products(
         store_id, title, description, price_cents, inventory_qty, status, product_type
       ) values (
         '${ids.manifestStore}', 'Disabled digital draft', '', 100, 0, 'draft', 'digital'
       )`,
    );
    expectRejected(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         store_id, store_slug, customer_email, items, checkout_composition, status,
         digital_consent_version, digital_consent_accepted_at, digital_license_version
       ) values (
         '${ids.manifestStore}', 'manifest-store', 'new-sale@example.test',
         ${rolloutItemsSql}, 'digital_only', 'pending',
         'immediate-delivery-v1', now(), 'personal-use-v1'
       )`,
    );

    expect(
      runSql(
        "full_chain",
        `insert into public.storefront_checkout_sessions(
           store_id, store_slug, customer_email, items, checkout_composition, status
         ) values (
           '${ids.manifestStore}', 'manifest-store', 'physical-sale@example.test',
           jsonb_build_array(jsonb_build_object(
             'productId', '${ids.manifestPhysicalProduct}',
             'variantId', '${ids.manifestPhysicalVariant}',
             'quantity', 1,
             'productType', 'physical'
           )), 'physical_only', 'pending'
         ) returning checkout_composition`,
      ),
    ).toBe("physical_only");
  });

  it("keeps paid-order delivery and reconciliation callable after disablement", () => {
    enableRollout();
    runSql(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, customer_first_name,
         customer_last_name, items, checkout_composition, fulfillment_method,
         fulfillment_label, shipping_fee_cents, promo_codes_json,
         applied_promotions_json, fee_plan_key, fee_bps, fee_fixed_cents,
         item_total_cents, platform_fee_cents, checkout_mode,
         tax_collection_mode_snapshot, status, digital_consent_version,
         digital_consent_accepted_at, digital_license_version
       ) values (
         '${rolloutCheckoutId}', '${ids.manifestStore}', 'manifest-store',
         'rollout-paid@example.test', 'Rollout', 'Buyer', ${rolloutItemsSql},
         'digital_only', 'digital_delivery', 'Digital delivery', 0, '[]'::jsonb,
         '[]'::jsonb, 'standard', 600, 30, 2500, 180, 'stub',
         'seller_attested_no_tax', 'pending', '${DIGITAL_PRODUCT_CONFIG.consentVersion}',
         now(), '${DIGITAL_PRODUCT_CONFIG.licenseVersion}'
       ) on conflict (id) do nothing`,
    );
    const manifestId = runSql(
      "full_chain",
      `select result ->> 'manifestId'
       from (
         select public.create_or_reuse_digital_checkout_manifest(
           '${rolloutCheckoutId}', '${ids.manifestStore}', ${rolloutItemsSql},
           '${DIGITAL_PRODUCT_CONFIG.consentVersion}',
           (select digital_consent_accepted_at from public.storefront_checkout_sessions where id = '${rolloutCheckoutId}'),
           '${DIGITAL_PRODUCT_CONFIG.licenseVersion}'
         ) result
       ) manifest`,
    );
    const orderId = runSql(
      "full_chain",
      `select order_id from public.stub_checkout_create_paid_order_with_manifest(
        'manifest-store', 'ignored@example.test', null, '[]'::jsonb,
        'stub_pi_rollout_paid', 0, null, '${rolloutCheckoutId}', '${manifestId}'
      )`,
    );
    runSql(
      "full_chain",
      `update public.store_feature_flags
       set digital_products = false
       where store_id = '${ids.manifestStore}'`,
    );

    expect(
      runSql(
        "full_chain",
        `select status from public.enqueue_digital_delivery('${orderId}', '${manifestId}')`,
      ),
    ).toBe("pending");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.find_digital_access_reconciliation_issues(100)
         where order_id = '${orderId}'`,
      ),
    ).toMatch(/^\d+$/);
    expect(
      runSql(
        "full_chain",
        `select order_id from public.stub_checkout_create_paid_order_with_manifest(
          'manifest-store', 'ignored@example.test', null, '[]'::jsonb,
          'stub_pi_rollout_paid', 0, null, '${rolloutCheckoutId}', '${manifestId}'
        )`,
      ),
    ).toBe(orderId);
    enableRollout();
  });

  it.each([
    ["stub", "stub_pi_disabled_settlement", "42000000-0000-4000-8000-000000000992"],
    ["stripe", "pi_disabled_settlement", "42000000-0000-4000-8000-000000000993"],
  ] as const)("blocks %s finalization when a pending digital checkout is disabled after payment starts", (_mode, paymentRef, checkoutId) => {
    enableRollout();
    runSql(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, customer_first_name,
         customer_last_name, items, checkout_composition, fulfillment_method,
         fulfillment_label, shipping_fee_cents, promo_codes_json,
         applied_promotions_json, fee_plan_key, fee_bps, fee_fixed_cents,
         item_total_cents, platform_fee_cents, checkout_mode,
         stripe_account_id_snapshot, tax_collection_mode_snapshot, status, digital_consent_version,
         digital_consent_accepted_at, digital_license_version
       ) values (
         '${checkoutId}', '${ids.manifestStore}', 'manifest-store',
         'disabled-settlement@example.test', 'Disabled', 'Buyer', ${rolloutItemsSql},
         'digital_only', 'digital_delivery', 'Digital delivery', 0, '[]'::jsonb,
         '[]'::jsonb, 'standard', 600, 30, 2500, 180, '${_mode}',
         ${_mode === "stripe" ? "'acct_disabled_settlement'" : "null"},
         'seller_attested_no_tax', 'pending', '${DIGITAL_PRODUCT_CONFIG.consentVersion}',
         now(), '${DIGITAL_PRODUCT_CONFIG.licenseVersion}'
       )`,
    );
    const manifestId = runSql(
      "full_chain",
      `select result ->> 'manifestId'
       from (
         select public.create_or_reuse_digital_checkout_manifest(
           '${checkoutId}', '${ids.manifestStore}', ${rolloutItemsSql},
           '${DIGITAL_PRODUCT_CONFIG.consentVersion}',
           (select digital_consent_accepted_at from public.storefront_checkout_sessions where id = '${checkoutId}'),
           '${DIGITAL_PRODUCT_CONFIG.licenseVersion}'
         ) result
       ) manifest`,
    );
    const inventoryBefore = runSql(
      "full_chain",
      `select inventory_qty from public.product_variants where id = '${ids.manifestVariant}'`,
    );
    runSql(
      "full_chain",
      `update public.store_feature_flags set digital_products = false
       where store_id = '${ids.manifestStore}'`,
    );

    expectRejected(
      "full_chain",
      `select * from public.stub_checkout_create_paid_order_with_manifest(
        'manifest-store', 'ignored@example.test', null, '[]'::jsonb,
        '${paymentRef}', 0, null, '${checkoutId}', '${manifestId}'
      )`,
    );
    expect(
      runSql(
        "full_chain",
        `select
           (select count(*) from public.orders where storefront_checkout_session_id = '${checkoutId}')::text || ':' ||
           (select inventory_qty from public.product_variants where id = '${ids.manifestVariant}')::text || ':' ||
           (select status from public.digital_purchase_manifests where id = '${manifestId}') || ':' ||
           (select status from public.storefront_checkout_sessions where id = '${checkoutId}')`,
      ),
    ).toBe(`0:${inventoryBefore}:draft:pending`);
    enableRollout();
  });

  it("enforces every event-specific dimension key and JSON type on direct inserts", () => {
    const contracts = [
      { eventType: "upload_failed", dimensions: { stage: "completion", outcome: "failed" } },
      { eventType: "preview_failed", dimensions: { stage: "preview", outcome: "failed" } },
      { eventType: "manifest_failed", dimensions: { stage: "checkout_manifest", outcome: "failed", composition: "mixed" } },
      { eventType: "delivery_job_aged", dimensions: { ageBucket: "30m_plus" } },
      { eventType: "delivery_job_failed", dimensions: { outcome: "failed", attemptNumber: 2 } },
      { eventType: "delivery_email_attempted", dimensions: { notificationType: "purchase", outcome: "processing", attemptNumber: 1 } },
      { eventType: "access_link_regenerated", dimensions: { notificationType: "merchant_resend", outcome: "queued" } },
      { eventType: "download_signing_failed", dimensions: { stage: "storage_signing", outcome: "failed" } },
      { eventType: "grant_exhausted", dimensions: { stage: "reservation", outcome: "denied" } },
      { eventType: "reconciliation_mismatch", dimensions: { issueType: "token_access_mismatch" } },
      { eventType: "refund_transition", dimensions: { outcome: "succeeded" } },
      { eventType: "dispute_transition", dimensions: { disputeStatus: "under_review" } },
    ] as const;
    const validRows = contracts.map(({ eventType, dimensions }) =>
      `('${eventType}', $case$${JSON.stringify(dimensions)}$case$::jsonb)`,
    ).join(",\n");
    expect(
      runSql(
        "full_chain",
        `with valid(event_type, dimensions) as (values ${validRows})
         select count(*)::text || ':' ||
           count(*) filter (
             where public.digital_product_event_dimensions_are_safe(event_type, dimensions)
           )::text
         from valid`,
      ),
    ).toBe(`${contracts.length}:${contracts.length}`);

    const invalidCases = contracts.flatMap(({ eventType, dimensions }) => {
      const entries = Object.entries(dimensions) as [string, string | number][];
      return entries.flatMap(([key, value]) => {
        const wrongValues = typeof value === "number"
          ? [null, "1", true, [], {}, 1.5, -1, 10_001]
          : [null, 1, true, [], {}];
        return [
          { eventType, dimensions: Object.fromEntries(entries.filter(([name]) => name !== key)) },
          ...wrongValues.map((wrongValue) => ({
            eventType,
            dimensions: { ...dimensions, [key]: wrongValue },
          })),
        ];
      });
    }).concat(contracts.map(({ eventType, dimensions }) => ({
      eventType,
      dimensions: { ...dimensions, unexpected: "value" },
    })));
    const invalidRows = invalidCases.map(({ eventType, dimensions }, index) =>
      `(${index}, '${eventType}', $case$${JSON.stringify(dimensions)}$case$::jsonb)`,
    ).join(",\n");
    expect(
      runSql(
        "full_chain",
        `with invalid(case_id, event_type, dimensions) as (values ${invalidRows})
         select count(*)::text || ':' ||
           count(*) filter (
             where public.digital_product_event_dimensions_are_safe(event_type, dimensions)
           )::text
         from invalid`,
      ),
    ).toBe(`${invalidCases.length}:0`);

    runSql(
      "full_chain",
      `do $test$
       declare invalid record;
       begin
         for invalid in
           select * from (values ${invalidRows}) candidate(case_id, event_type, dimensions)
         loop
           begin
             insert into public.digital_product_events(event_type, dimensions)
             values (invalid.event_type, invalid.dimensions);
             raise exception 'unsafe telemetry case % was accepted', invalid.case_id;
           exception
             when check_violation then null;
           end;
         end loop;
       end
       $test$`,
    );
  });

  it("keeps rollout and health functions service-role-only", () => {
    expect(
      runSql(
        "full_chain",
        `select
           has_function_privilege('anon', 'public.set_store_digital_products_enabled(uuid,boolean,uuid,text)', 'execute')::text || ':' ||
           has_function_privilege('authenticated', 'public.set_store_digital_products_enabled(uuid,boolean,uuid,text)', 'execute')::text || ':' ||
           has_function_privilege('service_role', 'public.set_store_digital_products_enabled(uuid,boolean,uuid,text)', 'execute')::text || ':' ||
           has_function_privilege('anon', 'public.get_digital_delivery_health(integer)', 'execute')::text || ':' ||
           has_function_privilege('service_role', 'public.get_digital_delivery_health(integer)', 'execute')::text`,
      ),
    ).toBe("false:false:true:false:true");
  });
});

describe("digital product migration upgrade safety", () => {
  it("preserves valid prototype data while backfilling relational keys", () => {
    expect(
      runSql(
        "upgrade",
        `select store_id from public.order_items where id = '${ids.itemA}'`,
      ),
    ).toBe(ids.storeA);
    expect(
      runSql(
        "upgrade",
        `select store_id || ':' || product_id from public.digital_product_asset_versions where id = '${ids.versionA}'`,
      ),
    ).toBe(`${ids.storeA}:${ids.productA}`);
    expect(
      runSql(
        "upgrade",
        `select status || ':' || (issued_at is not null)::text from public.digital_download_grants where id = '${ids.legacyGrant}'`,
      ),
    ).toBe("issued:true");
  });

  it("applies after the prototype migration on an empty fresh schema", () => {
    expect(
      runSql(
        "fresh",
        "select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('digital_purchase_manifests', 'digital_purchase_manifest_items', 'digital_delivery_jobs', 'digital_delivery_attempts')",
      ),
    ).toBe("4");
  });

  it("replays the complete repository migration chain", () => {
    expect(
      runSql(
        "full_chain",
        "select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('digital_purchase_manifests', 'digital_purchase_manifest_items', 'digital_delivery_jobs', 'digital_delivery_attempts')",
      ),
    ).toBe("4");
  });
});

describe("secure download session migration contracts", () => {
  afterAll(() => {
    runSql("full_chain", `update public.store_feature_flags set digital_products = true where store_id = '${ids.manifestStore}'`);
  });

  it("installs the secure-session migration in fresh-chain and upgrade-shaped databases", () => {
    expect(runSql("full_chain", `select
      to_regprocedure('public.authorize_digital_download_session(uuid)') is not null`)).toBe("t");
    expect(runSql("upgrade", "select count(*) from public.orders")).toMatch(/^\d+$/);
  });

  it("keeps session authorization executable only by the service role", () => {
    expect(runSql("full_chain", `select
      has_function_privilege('anon', 'public.authorize_digital_download_session(uuid)', 'execute')::text || ':' ||
      has_function_privilege('authenticated', 'public.authorize_digital_download_session(uuid)', 'execute')::text || ':' ||
      has_function_privilege('service_role', 'public.authorize_digital_download_session(uuid)', 'execute')::text`)).toBe("false:false:true");
    expectRejectedAs("full_chain", "authenticated", "select * from public.authorize_digital_download_session(gen_random_uuid())");
    expect(runSqlAs("full_chain", "service_role", "select count(*) from public.authorize_digital_download_session(gen_random_uuid())")).toBe("0");
  });



});

describe("digital product relational integrity", () => {
  it("derives new relational keys for legacy insert shapes", () => {
    expect(
      runSql(
        "upgrade",
        `insert into public.order_items(id, order_id, product_id, product_variant_id)
         values (
           '50000000-0000-0000-0000-000000000004', '${ids.orderA2}',
           '${ids.productA2}', '${ids.variantA2}'
         ) returning store_id`,
      ),
    ).toBe(ids.storeA);
    expect(
      runSql(
        "upgrade",
        `insert into public.digital_product_asset_versions(
           id, asset_id, version_number, storage_path, customer_filename,
           mime_type, byte_size, checksum_sha256, status
         ) values (
           '70000000-0000-0000-0000-000000000006', '${ids.assetA2}', 2,
           'private/a2-v2', 'a2-v2.pdf', 'application/pdf', 10,
           repeat('2', 64), 'ready'
         ) returning store_id || ':' || product_id`,
      ),
    ).toBe(`${ids.storeA}:${ids.productA2}`);
    expect(
      runSql(
        "upgrade",
        `insert into public.digital_product_previews(
           product_id, source_asset_version_id, public_preview_path, status
         ) values (
           '${ids.productA2}', '70000000-0000-0000-0000-000000000006',
           'public/a2.jpg', 'ready'
         ) returning store_id || ':' || source_asset_id`,
      ),
    ).toBe(`${ids.storeA}:${ids.assetA2}`);
  });

  it("rejects ready previews without a public path", () => {
    expectRejected(
      "upgrade",
      `insert into public.digital_product_previews(product_id, status)
       values ('${ids.productB}', 'ready')`,
    );
  });

  it("rejects a product from another store", () => {
    expectRejected(
      "upgrade",
      `insert into public.digital_product_assets(store_id, product_id, label)
       values ('${ids.storeB}', '${ids.productA}', 'Cross tenant')`,
    );
  });

  it("rejects a variant that belongs to another product", () => {
    expectRejected(
      "upgrade",
      `insert into public.digital_product_assets(store_id, product_id, product_variant_id, label)
       values ('${ids.storeA}', '${ids.productA}', '${ids.variantA2}', 'Wrong variant')`,
    );
  });

  it("rejects a version that does not belong to the selected asset", () => {
    runSql(
      "upgrade",
      `insert into public.digital_purchase_manifests(id, store_id, order_id, consent_version, license_version)
       values ('${ids.manifestA}', '${ids.storeA}', '${ids.orderA}', 'immediate-delivery-v1', 'personal-use-v1')`,
    );

    expectRejected(
      "upgrade",
      `insert into public.digital_purchase_manifest_items(
        manifest_id, store_id, order_id, order_item_id, product_id, product_variant_id,
        asset_id, asset_version_id, customer_filename, mime_type, byte_size,
        checksum_sha256, label, sort_order
      ) values (
        '${ids.manifestA}', '${ids.storeA}', '${ids.orderA}', '${ids.itemA}',
        '${ids.productA}', '${ids.variantA}', '${ids.assetA}', '${ids.versionA2}',
        'a.pdf', 'application/pdf', 10, repeat('a', 64), 'File A', 0
      )`,
    );
  });

  it("rejects manifest items that mix a manifest order with another order", () => {
    expectRejected(
      "upgrade",
      `insert into public.digital_purchase_manifest_items(
        manifest_id, store_id, order_id, order_item_id, product_id, product_variant_id,
        asset_id, asset_version_id, customer_filename, mime_type, byte_size,
        checksum_sha256, label, sort_order
      ) values (
        '${ids.manifestA}', '${ids.storeA}', '${ids.orderA2}', '${ids.itemA2}',
        '${ids.productA2}', '${ids.variantA2}', '${ids.assetA2}', '${ids.versionA2}',
        'a2.pdf', 'application/pdf', 10, repeat('b', 64), 'File A2', 0
      )`,
    );
  });

  it("rejects manifest items that mix a product with another product's asset", () => {
    expectRejected(
      "upgrade",
      `insert into public.digital_purchase_manifest_items(
        manifest_id, store_id, order_id, order_item_id, product_id, product_variant_id,
        asset_id, asset_version_id, customer_filename, mime_type, byte_size,
        checksum_sha256, label, sort_order
      ) values (
        '${ids.manifestA}', '${ids.storeA}', '${ids.orderA}', '${ids.itemA}',
        '${ids.productA}', '${ids.variantA}', '${ids.assetA2}', '${ids.versionA2}',
        'a2.pdf', 'application/pdf', 10, repeat('b', 64), 'File A2', 0
      )`,
    );
  });
});

describe("transactional checkout manifests", () => {
  const mixedItemsSql = `jsonb_build_array(
    jsonb_build_object(
      'productId', '${ids.manifestProduct}',
      'variantId', '${ids.manifestVariant}',
      'quantity', 1,
      'productType', 'digital'
    ),
    jsonb_build_object(
      'productId', '${ids.manifestPhysicalProduct}',
      'variantId', '${ids.manifestPhysicalVariant}',
      'quantity', 1,
      'productType', 'physical'
    )
  )`;
  const digitalItemsSql = `jsonb_build_array(
    jsonb_build_object(
      'productId', '${ids.manifestProduct}',
      'variantId', '${ids.manifestVariant}',
      'quantity', 1,
      'productType', 'digital'
    )
  )`;

  function createManifest(checkoutSessionId = ids.manifestCheckout, itemsSql = mixedItemsSql) {
    return JSON.parse(
      runSql(
        "full_chain",
        `select public.create_or_reuse_digital_checkout_manifest(
          '${checkoutSessionId}', '${ids.manifestStore}', ${itemsSql},
          'immediate-delivery-v1',
          case when '${checkoutSessionId}' = '${ids.manifestConcurrentCheckout}'
            then '2026-08-13T04:01:00Z'::timestamptz
            else '2026-08-13T04:00:00Z'::timestamptz
          end,
          'personal-use-v1'
        )`,
      ),
    ) as {
      manifestId: string;
      orderId: string | null;
      checkoutSessionId: string;
      storeId: string;
      consentVersion: string;
      licenseVersion: string;
      createdAt: string;
      items: Array<Record<string, unknown>>;
    };
  }

  it("captures product-wide and selected-variant files in deterministic order using newest ready versions", () => {
    const manifest = createManifest();

    expect(manifest).toMatchObject({
      orderId: null,
      checkoutSessionId: ids.manifestCheckout,
      storeId: ids.manifestStore,
      consentVersion: "immediate-delivery-v1",
      licenseVersion: "personal-use-v1",
    });
    expect(manifest.items).toEqual([
      {
        orderItemId: null,
        productId: ids.manifestProduct,
        productVariantId: ids.manifestVariant,
        assetId: ids.manifestVariantAsset,
        assetVersionId: ids.manifestVariantV1,
        customerFilename: "blue-printable.zip",
        mimeType: "application/zip",
        byteSize: 300,
        checksumSha256: "3".repeat(64),
        label: "Blue printable",
        sortOrder: 0,
      },
      {
        orderItemId: null,
        productId: ids.manifestProduct,
        productVariantId: ids.manifestVariant,
        assetId: ids.manifestProductWideAsset,
        assetVersionId: ids.manifestProductWideV2,
        customerFilename: "instructions.pdf",
        mimeType: "application/pdf",
        byteSize: 200,
        checksumSha256: "2".repeat(64),
        label: "Instructions",
        sortOrder: 1,
      },
    ]);
    expect(JSON.stringify(manifest)).not.toContain(ids.manifestStore + "/");
    expect(
      runSql(
        "full_chain",
        `select digital_manifest_id::text from public.storefront_checkout_sessions
         where id = '${ids.manifestCheckout}'`,
      ),
    ).toBe(manifest.manifestId);
    expect(
      runSql(
        "full_chain",
        `select request_fingerprint_sha256 from public.digital_purchase_manifests
         where id = '${manifest.manifestId}'`,
      ),
    ).toMatch(/^[a-f0-9]{64}$/);
  });

  it("reuses the identical snapshot after a newer catalog version appears", () => {
    const original = createManifest();
    runSql(
      "full_chain",
      `insert into public.digital_product_asset_versions(
        id, asset_id, version_number, storage_path, customer_filename, mime_type,
        byte_size, checksum_sha256, status
      ) values (
        '71000000-0000-4000-8000-000000000004',
        '${ids.manifestProductWideAsset}', 3,
        '${ids.manifestStore}/${ids.manifestProduct}/${ids.manifestProductWideAsset}/v3/instructions.pdf',
        'instructions-v3.pdf', 'application/pdf', 400, repeat('4', 64), 'ready'
      ) on conflict (id) do nothing`,
    );

    const retried = createManifest();
    expect(retried).toEqual(original);
    expect(retried.items.map((item) => item.assetVersionId)).toContain(
      ids.manifestProductWideV2,
    );
    expect(retried.items.map((item) => item.assetVersionId)).not.toContain(
      "72000000-0000-4000-8000-000000000004",
    );
  });

  it("rejects reuse when the checkout fingerprint does not match", () => {
    createManifest();
    expectRejected(
      "full_chain",
      `select public.create_or_reuse_digital_checkout_manifest(
        '${ids.manifestCheckout}', '${ids.manifestStore}', ${digitalItemsSql},
        'immediate-delivery-v1', '2026-08-13T04:00:00Z', 'personal-use-v1'
      )`,
    );
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_purchase_manifests
         where checkout_session_id = '${ids.manifestCheckout}'`,
      ),
    ).toBe("1");

  });

  it("serializes concurrent retries to one identical manifest", async () => {
    const statement = `select public.create_or_reuse_digital_checkout_manifest(
      '${ids.manifestConcurrentCheckout}', '${ids.manifestStore}', ${digitalItemsSql},
      'immediate-delivery-v1', '2026-08-13T04:01:00Z', 'personal-use-v1'
    )`;
    const [first, second] = await Promise.all([
      runSqlAsync("full_chain", statement, "manifest-create-a"),
      runSqlAsync("full_chain", statement, "manifest-create-b"),
    ]);

    expect(JSON.parse(first)).toEqual(JSON.parse(second));
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_purchase_manifests
         where checkout_session_id = '${ids.manifestConcurrentCheckout}'`,
      ),
    ).toBe("1");
  });

  it("rejects a digital selection without a ready preview or deliverable", () => {
    const unreadyProduct = "22000000-0000-4000-8000-000000000010";
    const unreadyVariant = "32000000-0000-4000-8000-000000000010";
    const unreadyCheckout = "42000000-0000-4000-8000-000000000010";
    runSql(
      "full_chain",
      `insert into public.products(
        id, store_id, title, description, price_cents, inventory_qty, status,
        product_type, digital_rights_affirmed_at, digital_rights_affirmed_by_user_id
      ) values (
        '${unreadyProduct}', '${ids.manifestStore}', 'Unready', '', 1000, 1,
        'draft', 'digital', now(), '00000000-0000-4000-8000-000000000011'
      ) on conflict (id) do nothing;
      insert into public.product_variants(
        id, store_id, product_id, price_cents, inventory_qty, is_default, status
      ) values (
        '${unreadyVariant}', '${ids.manifestStore}', '${unreadyProduct}',
        1000, 1, true, 'active'
      ) on conflict (id) do nothing;
      insert into public.storefront_checkout_sessions(
        id, store_id, store_slug, customer_email, items, checkout_composition, status,
        digital_consent_version, digital_consent_accepted_at, digital_license_version
      ) values (
        '${unreadyCheckout}', '${ids.manifestStore}', 'manifest-store',
        'buyer@example.test',
        jsonb_build_array(jsonb_build_object(
          'productId', '${unreadyProduct}', 'variantId', '${unreadyVariant}', 'quantity', 1,
          'productType', 'digital'
        )),
        'digital_only', 'pending', 'immediate-delivery-v1', now(), 'personal-use-v1'
      ) on conflict (id) do nothing`,
    );

    expectRejected(
      "full_chain",
      `select public.create_or_reuse_digital_checkout_manifest(
        '${unreadyCheckout}', '${ids.manifestStore}',
        jsonb_build_array(jsonb_build_object(
          'productId', '${unreadyProduct}', 'variantId', '${unreadyVariant}', 'quantity', 1
        )),
        'immediate-delivery-v1',
        (select digital_consent_accepted_at from public.storefront_checkout_sessions where id = '${unreadyCheckout}'),
        'personal-use-v1'
      )`,
    );
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_purchase_manifests
         where checkout_session_id = '${unreadyCheckout}'`,
      ),
    ).toBe("0");
  });

  it("rolls stub order creation back when manifest locking fails, then retries cleanly", () => {
    const checkoutId = "42000000-0000-4000-8000-000000000020";
    const paymentRef = "stub_pi_manifest_atomicity";
    const checkoutItemsSql = `jsonb_build_array(jsonb_build_object(
      'productId', '${ids.manifestProduct}',
      'variantId', '${ids.manifestVariant}',
      'quantity', 1,
      'variantLabel', 'Blue',
      'productTitle', 'Digital set',
      'productType', 'digital',
      'unitPriceCents', 2500
    ))`;
    runSql(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
        id, store_id, store_slug, customer_email, items, checkout_composition, status,
        digital_consent_version, digital_consent_accepted_at, digital_license_version
      ) values (
        '${checkoutId}', '${ids.manifestStore}', 'manifest-store',
        'buyer@example.test', ${checkoutItemsSql}, 'digital_only', 'pending',
        'immediate-delivery-v1', '2026-08-13T04:02:00Z', 'personal-use-v1'
      )`,
    );
    const manifest = JSON.parse(
      runSql(
        "full_chain",
        `select public.create_or_reuse_digital_checkout_manifest(
          '${checkoutId}', '${ids.manifestStore}', ${checkoutItemsSql},
          'immediate-delivery-v1', '2026-08-13T04:02:00Z', 'personal-use-v1'
        )`,
      ),
    ) as { manifestId: string };
    const inventoryBefore = runSql(
      "full_chain",
      `select inventory_qty from public.product_variants where id = '${ids.manifestVariant}'`,
    );

    runSql(
      "full_chain",
      `create function public.test_reject_manifest_lock()
       returns trigger language plpgsql as $$
       begin
         if new.status = 'locked' then
           raise exception 'Injected manifest lock failure';
         end if;
         return new;
       end;
       $$;
       create trigger test_reject_manifest_lock
       before update of status on public.digital_purchase_manifests
       for each row execute function public.test_reject_manifest_lock()`,
    );

    expectRejected(
      "full_chain",
      `select * from public.stub_checkout_create_paid_order_with_manifest(
        'manifest-store', 'buyer@example.test', null, ${checkoutItemsSql},
        '${paymentRef}', 0, null, '${checkoutId}', '${manifest.manifestId}'
      )`,
    );
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.orders where stripe_payment_intent_id = '${paymentRef}'`,
      ),
    ).toBe("0");
    expect(
      runSql(
        "full_chain",
        `select status || ':' || (order_id is null)::text
         from public.digital_purchase_manifests where id = '${manifest.manifestId}'`,
      ),
    ).toBe("draft:true");
    expect(
      runSql(
        "full_chain",
        `select inventory_qty from public.product_variants where id = '${ids.manifestVariant}'`,
      ),
    ).toBe(inventoryBefore);

    runSql(
      "full_chain",
      `drop trigger test_reject_manifest_lock on public.digital_purchase_manifests;
       drop function public.test_reject_manifest_lock()`,
    );
    const orderId = runSql(
      "full_chain",
      `select order_id from public.stub_checkout_create_paid_order_with_manifest(
        'manifest-store', 'buyer@example.test', null, ${checkoutItemsSql},
        '${paymentRef}', 0, null, '${checkoutId}', '${manifest.manifestId}'
      )`,
    );

    expect(orderId).toMatch(/^[a-f0-9-]{36}$/);
    expect(
      runSql(
        "full_chain",
        `select status || ':' || order_id::text
         from public.digital_purchase_manifests where id = '${manifest.manifestId}'`,
      ),
    ).toBe(`locked:${orderId}`);
    expect(
      runSql(
        "full_chain",
        `select status || ':' || order_id::text
         from public.storefront_checkout_sessions where id = '${checkoutId}'`,
      ),
    ).toBe(`completed:${orderId}`);
  });

  it("locks once to the exact order items and rejects later mutation", () => {
    const manifest = createManifest();
    runSql(
      "full_chain",
      `insert into public.orders(
        id, store_id, customer_email, subtotal_cents, total_cents, status
      ) values (
        '${ids.manifestOrder}', '${ids.manifestStore}', 'buyer@example.test', 4000, 4000, 'paid'
      ) on conflict (id) do nothing;
      insert into public.order_items(
        id, order_id, product_id, product_variant_id, quantity, unit_price_cents, product_type
      ) values (
        '${ids.manifestOrderItem}', '${ids.manifestOrder}', '${ids.manifestProduct}',
        '${ids.manifestVariant}', 1, 2500, 'digital'
      ), (
        '${ids.manifestPhysicalOrderItem}', '${ids.manifestOrder}', '${ids.manifestPhysicalProduct}',
        '${ids.manifestPhysicalVariant}', 1, 1500, 'physical'
      ) on conflict (id) do nothing`,
    );

    const locked = JSON.parse(
      runSql(
        "full_chain",
        `select public.lock_digital_checkout_manifest(
          '${manifest.manifestId}', '${ids.manifestOrder}'
        )`,
      ),
    ) as { orderId: string; items: Array<{ orderItemId: string }> };
    const retried = JSON.parse(
      runSql(
        "full_chain",
        `select public.lock_digital_checkout_manifest(
          '${manifest.manifestId}', '${ids.manifestOrder}'
        )`,
      ),
    );

    expect(locked.orderId).toBe(ids.manifestOrder);
    expect(locked.items.every((item) => item.orderItemId === ids.manifestOrderItem)).toBe(true);
    expect(retried).toEqual(locked);
    expectRejected(
      "full_chain",
      `update public.digital_purchase_manifest_items
       set customer_filename = 'changed.pdf'
       where manifest_id = '${manifest.manifestId}'`,
    );
  });

  it("keeps manifest and stub wrapper functions service-role-only", () => {
    expect(
      runSql(
        "full_chain",
        `select
          has_function_privilege('anon', 'public.create_or_reuse_digital_checkout_manifest(uuid,uuid,jsonb,text,timestamp with time zone,text)', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.lock_digital_checkout_manifest(uuid,uuid)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.create_or_reuse_digital_checkout_manifest(uuid,uuid,jsonb,text,timestamp with time zone,text)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.stub_checkout_create_paid_order_with_manifest(text,text,uuid,jsonb,text,integer,text,uuid,uuid)', 'execute')::text`,
      ),
    ).toBe("false:false:true:true");
  });
});

describe("durable digital delivery", () => {
  const deliveryItemsSql = `jsonb_build_array(jsonb_build_object(
    'productId', '${ids.manifestProduct}',
    'variantId', '${ids.manifestVariant}',
    'quantity', 1,
    'variantLabel', 'Blue',
    'productTitle', 'Digital set',
    'productType', 'digital',
    'unitPriceCents', 2500
  ))`;

  function retireClaimableJobs() {
    runSql(
      "full_chain",
      `update public.digital_delivery_attempts
       set status = 'failed', safe_error = 'Test isolation', finished_at = now()
       where status = 'processing';
       update public.digital_delivery_jobs
       set status = 'failed', lease_expires_at = null, lease_token = null,
           last_safe_error = 'Test isolation', completed_at = now(), updated_at = now()
       where status in ('pending', 'processing')`,
    );
  }

  function prepareDeliveryCheckout(suffix: string) {
    const checkoutId = `42000000-0000-4000-8000-${suffix}`;
    runSql(
      "full_chain",
      `update public.products set status = 'active' where id = '${ids.manifestProduct}';
       update public.product_variants set status = 'active' where id = '${ids.manifestVariant}';
       insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, customer_first_name,
         customer_last_name, items, checkout_composition, fulfillment_method,
         fulfillment_label, shipping_fee_cents, promo_codes_json,
         applied_promotions_json, fee_plan_key, fee_bps, fee_fixed_cents,
         item_total_cents, platform_fee_cents, checkout_mode,
         tax_collection_mode_snapshot, status, digital_consent_version,
         digital_consent_accepted_at, digital_license_version
       ) values (
         '${checkoutId}', '${ids.manifestStore}', 'manifest-store',
         'delivery-${suffix}@example.test', 'Digital', 'Buyer',
         ${deliveryItemsSql}, 'digital_only', 'digital_delivery',
         'Digital delivery', 0, '[]'::jsonb, '[]'::jsonb, 'standard',
         600, 30, 2500, 180, 'stub', 'seller_attested_no_tax', 'pending',
         '${DIGITAL_PRODUCT_CONFIG.consentVersion}', now(),
         '${DIGITAL_PRODUCT_CONFIG.licenseVersion}'
       )`,
    );
    const manifestId = runSql(
      "full_chain",
      `select result ->> 'manifestId'
       from (
         select public.create_or_reuse_digital_checkout_manifest(
           '${checkoutId}', '${ids.manifestStore}', ${deliveryItemsSql},
           '${DIGITAL_PRODUCT_CONFIG.consentVersion}',
           (select digital_consent_accepted_at from public.storefront_checkout_sessions where id = '${checkoutId}'),
           '${DIGITAL_PRODUCT_CONFIG.licenseVersion}'
         ) result
       ) manifest`,
    );
    return { checkoutId, manifestId };
  }

  function finalizeDeliveryCheckout(suffix: string) {
    const prepared = prepareDeliveryCheckout(suffix);
    const paymentRef = `stub_pi_delivery_${suffix}`;
    const orderId = runSql(
      "full_chain",
      `select order_id from public.stub_checkout_create_paid_order_with_manifest(
        'manifest-store', 'ignored@example.test', null, '[]'::jsonb,
        '${paymentRef}', 0, null, '${prepared.checkoutId}', '${prepared.manifestId}'
      )`,
    );
    const jobId = runSql(
      "full_chain",
      `select id from public.digital_delivery_jobs
       where order_id = '${orderId}' and job_type = 'purchase_delivery'`,
    );
    return { ...prepared, orderId, jobId, paymentRef };
  }

  function claimDelivery(leaseSeconds = 120, maxAttempts = 8) {
    return JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(claim) from public.claim_digital_delivery_job(
          ${leaseSeconds}, ${maxAttempts}
        ) claim`,
      ),
    ) as {
      id: string;
      order_id: string;
      manifest_id: string;
      lease_token: string;
      attempt_number: number;
      notification_sent_at: string | null;
    };
  }

  function materializeStatement(
    job: ReturnType<typeof claimDelivery>,
    tokenHashCharacter = "a",
  ) {
    return `select public.materialize_digital_delivery_from_manifest(
      '${job.id}', '${job.lease_token}',
      '70000000-0000-4000-8000-000000000071', repeat('${tokenHashCharacter}', 64),
      172800, ${DIGITAL_PRODUCT_CONFIG.grantsPerFile}
    )`;
  }

  function materializeUniqueStatement(
    job: ReturnType<typeof claimDelivery>,
    tokenHashSeed: string,
  ) {
    return `select public.materialize_digital_delivery_from_manifest(
      '${job.id}', '${job.lease_token}',
      '70000000-0000-4000-8000-000000000071',
      encode(digest('${tokenHashSeed}', 'sha256'), 'hex'),
      172800, ${DIGITAL_PRODUCT_CONFIG.grantsPerFile}
    )`;
  }

  function completeInitialDelivery(
    job: ReturnType<typeof claimDelivery>,
    tokenHashSeed: string,
  ) {
    const materialized = JSON.parse(
      runSql("full_chain", materializeUniqueStatement(job, tokenHashSeed)),
    ) as { access_token_id: string };
    const notification = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(prepared) from public.prepare_purchase_digital_delivery_notification(
          '${job.id}', '${job.lease_token}', '${materialized.access_token_id}'
        ) prepared`,
      ),
    ) as { notification_id: string };
    const claimed = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(claimed) from public.claim_digital_delivery_notification(
          '${notification.notification_id}', 120, 3
        ) claimed`,
      ),
    ) as { id: string; lease_token: string };
    runSql(
      "full_chain",
      `select public.complete_digital_delivery_notification(
         '${claimed.id}', '${claimed.lease_token}', 'succeeded', 'resend',
         null, 3, 10, 30
       );
       select public.mark_digital_delivery_notification_sent(
         '${job.id}', '${job.lease_token}'
       );
       select public.complete_digital_delivery_job(
         '${job.id}', '${job.lease_token}', 'succeeded', null, 8, 60, 21600
       )`,
    );
    return { materialized, notification };
  }

  it("persists and reads the exact unique Resend message ID on successful delivery", () => {
    retireClaimableJobs();
    finalizeDeliveryCheckout("000000000099");
    const job = claimDelivery();
    const materialized = JSON.parse(runSql("full_chain", materializeUniqueStatement(job, "provider-message-id"))) as { access_token_id: string };
    const notificationId = JSON.parse(runSql("full_chain", `select row_to_json(prepared) from public.prepare_purchase_digital_delivery_notification('${job.id}', '${job.lease_token}', '${materialized.access_token_id}') prepared`)).notification_id as string;
    const claimed = JSON.parse(runSql("full_chain", `select row_to_json(claimed) from public.claim_digital_delivery_notification('${notificationId}', 120, 3) claimed`)) as { id: string; lease_token: string };
    runSql("full_chain", `select public.complete_digital_delivery_notification('${claimed.id}', '${claimed.lease_token}', 'succeeded', 'resend', 'email_exact_099', null, 3, 10, 30)`);
    expect(runSql("full_chain", `select provider || ':' || provider_message_id from public.digital_delivery_notifications where id = '${notificationId}'`)).toBe("resend:email_exact_099");
    expect(runSql("full_chain", `select count(*) from pg_indexes where schemaname = 'public' and indexname = 'digital_delivery_notifications_provider_message_key' and indexdef ilike '%unique%' and indexdef ilike '%provider_message_id%'`)).toBe("1");
    finalizeDeliveryCheckout("000000000100");
    const duplicateJob = claimDelivery();
    const duplicateMaterialized = JSON.parse(runSql("full_chain", materializeUniqueStatement(duplicateJob, "provider-message-id-duplicate"))) as { access_token_id: string };
    const duplicateNotificationId = JSON.parse(runSql("full_chain", `select row_to_json(prepared) from public.prepare_purchase_digital_delivery_notification('${duplicateJob.id}', '${duplicateJob.lease_token}', '${duplicateMaterialized.access_token_id}') prepared`)).notification_id as string;
    const duplicateClaim = JSON.parse(runSql("full_chain", `select row_to_json(claimed) from public.claim_digital_delivery_notification('${duplicateNotificationId}', 120, 3) claimed`)) as { id: string; lease_token: string };
    expectRejected("full_chain", `select public.complete_digital_delivery_notification('${duplicateClaim.id}', '${duplicateClaim.lease_token}', 'succeeded', 'resend', 'email_exact_099', null, 3, 10, 30)`);
  });

  it("rolls the paid order back when its durable job cannot be inserted", () => {
    retireClaimableJobs();
    const fixture = prepareDeliveryCheckout("000000000071");
    runSql(
      "full_chain",
      `create function public.test_reject_delivery_enqueue()
       returns trigger language plpgsql as $$
       begin
         raise exception 'Injected delivery enqueue failure';
       end;
       $$;
       create trigger test_reject_delivery_enqueue
       before insert on public.digital_delivery_jobs
       for each row execute function public.test_reject_delivery_enqueue()`,
    );

    try {
      expectRejected(
        "full_chain",
        `select * from public.stub_checkout_create_paid_order_with_manifest(
          'manifest-store', 'ignored@example.test', null, '[]'::jsonb,
          'stub_pi_delivery_atomic', 0, null,
          '${fixture.checkoutId}', '${fixture.manifestId}'
        )`,
      );
      expect(
        runSql(
          "full_chain",
          "select count(*) from public.orders where stripe_payment_intent_id = 'stub_pi_delivery_atomic'",
        ),
      ).toBe("0");
      expect(
        runSql(
          "full_chain",
          `select status from public.digital_purchase_manifests where id = '${fixture.manifestId}'`,
        ),
      ).toBe("draft");
    } finally {
      runSql(
        "full_chain",
        `drop trigger if exists test_reject_delivery_enqueue on public.digital_delivery_jobs;
         drop function if exists public.test_reject_delivery_enqueue()`,
      );
    }

    const orderId = runSql(
      "full_chain",
      `select order_id from public.stub_checkout_create_paid_order_with_manifest(
        'manifest-store', 'ignored@example.test', null, '[]'::jsonb,
        'stub_pi_delivery_atomic', 0, null,
        '${fixture.checkoutId}', '${fixture.manifestId}'
      )`,
    );
    runSql(
      "full_chain",
      `select public.enqueue_digital_delivery('${orderId}', '${fixture.manifestId}');
       select public.enqueue_digital_delivery('${orderId}', '${fixture.manifestId}')`,
    );
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_delivery_jobs where order_id = '${orderId}'`,
      ),
    ).toBe("1");
  });

  it("atomically gives one worker the lease under concurrent claims", async () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000072");
    const statement = `select row_to_json(claim) from public.claim_digital_delivery_job(120, 8) claim`;
    const [first, second] = await Promise.all([
      runSqlAsync("full_chain", statement, "delivery-claim-a"),
      runSqlAsync("full_chain", statement, "delivery-claim-b"),
    ]);
    const claimed = [first, second].filter(Boolean).map((value) => JSON.parse(value));

    expect(claimed).toHaveLength(1);
    expect(claimed[0]).toMatchObject({
      id: fixture.jobId,
      order_id: fixture.orderId,
      manifest_id: fixture.manifestId,
      attempt_number: 1,
    });
    expect(claimed[0].lease_token).toMatch(/^[a-f0-9-]{36}$/);
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_delivery_attempts
         where job_id = '${fixture.jobId}' and status = 'processing'`,
      ),
    ).toBe("1");
  });

  it("starts a fresh repair budget while preserving globally unique delivery attempt numbers", () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000270");
    runSql(
      "full_chain",
      `update public.digital_delivery_jobs
       set status = 'failed', attempt_count = 8, repair_generation = 0,
           generation_attempt_count = 8, lease_expires_at = null,
           lease_token = null, completed_at = now(),
           last_safe_error = 'Delivery exhausted', updated_at = now()
       where id = '${fixture.jobId}';
       insert into public.digital_delivery_attempts(
         job_id, order_id, store_id, attempt_number, status,
         safe_error, started_at, finished_at
       )
       select '${fixture.jobId}', '${fixture.orderId}', '${ids.manifestStore}',
         attempt_number, 'failed', 'Delivery exhausted',
         now() - interval '1 minute', now()
       from generate_series(1, 8) attempt_number`,
    );

    expect(
      runSql(
        "full_chain",
        `select public.requeue_digital_delivery(
          '${ids.manifestStore}', '${fixture.orderId}',
          '00000000-0000-4000-8000-000000000011', 'repair-terminal-job-270'
        )`,
      ),
    ).toBe("applied");
    const claimed = claimDelivery(120, 8);
    expect(claimed).toMatchObject({
      id: fixture.jobId,
      attempt_number: 9,
    });
    expect(
      runSql(
        "full_chain",
        `select attempt_count::text || ':' || repair_generation::text || ':' ||
           generation_attempt_count::text
         from public.digital_delivery_jobs where id = '${fixture.jobId}'`,
      ),
    ).toBe("9:1:1");
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' || max(attempt_number)::text
         from public.digital_delivery_attempts where job_id = '${fixture.jobId}'`,
      ),
    ).toBe("9:9");
    expect(
      runSql(
        "full_chain",
        `select metadata ->> 'repairGeneration'
         from public.audit_events
         where action = 'digital_delivery_requeued'
           and entity_id = '${fixture.orderId}'`,
      ),
    ).toBe("1");
  });

  it("records a failed repair generation after the global attempt count exceeds telemetry bounds", () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000272");

    runSql(
      "full_chain",
      `update public.digital_delivery_jobs
       set status = 'failed', attempt_count = 10001,
           repair_generation = 7, generation_attempt_count = 2,
           lease_expires_at = null, lease_token = null, completed_at = now(),
           last_safe_error = 'Repair generation failed', updated_at = now()
       where id = '${fixture.jobId}'`,
    );

    expect(
      runSql(
        "full_chain",
        `select job.status || ':' || job.attempt_count::text || ':' ||
           job.generation_attempt_count::text || ':' ||
           (event.dimensions ->> 'attemptNumber') || ':' ||
           jsonb_typeof(event.dimensions -> 'attemptNumber')
         from public.digital_delivery_jobs job
         join public.digital_product_events event
           on event.order_id = job.order_id
          and event.event_type = 'delivery_job_failed'
         where job.id = '${fixture.jobId}'
         order by event.created_at desc
         limit 1`,
      ),
    ).toBe("failed:10001:2:2:number");
  });

  it("serializes concurrent duplicate rollout, requeue, and reconcile operations", async () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000271");
    runSql(
      "full_chain",
      `update public.digital_delivery_jobs
       set status = 'failed', attempt_count = 1,
           generation_attempt_count = 1, completed_at = now(),
           last_safe_error = 'Delivery failed', updated_at = now()
       where id = '${fixture.jobId}';
       insert into public.digital_delivery_attempts(
         job_id, order_id, store_id, attempt_number, status,
         safe_error, started_at, finished_at
       ) values (
         '${fixture.jobId}', '${fixture.orderId}', '${ids.manifestStore}', 1,
         'failed', 'Delivery failed', now() - interval '1 minute', now()
       )`,
    );

    const race = async (name: string, statement: string) => {
      const firstSession = `task14_fix1_${name}_winner`;
      const first = runSqlAsync(
        "full_chain",
        `begin; ${statement}; select pg_sleep(0.4); commit;`,
        firstSession,
      );
      await waitForPostgresSession("full_chain", firstSession);
      const second = runSqlAsync("full_chain", statement, `task14_fix1_${name}_duplicate`);
      await waitForPostgresLock("full_chain", `task14_fix1_${name}_duplicate`);
      return Promise.all([first, second]);
    };

    const rolloutKey = "concurrent-rollout-request-271";
    const rollout = `select public.set_store_digital_products_enabled(
      '${ids.manifestStore}', false,
      '00000000-0000-4000-8000-000000000011', '${rolloutKey}'
    )`;
    expect((await race("rollout", rollout)).map((value) => value.split("\n")[0])).toEqual(["f", "f"]);
    expect(
      runSql(
        "full_chain",
        `select
           (select count(*) from public.digital_product_operator_actions
            where store_id = '${ids.manifestStore}' and action = 'rollout_disabled'
              and request_key_hash = encode(digest('${rolloutKey}', 'sha256'), 'hex'))::text || ':' ||
           (select count(*) from public.audit_events
            where store_id = '${ids.manifestStore}'
              and action = 'digital_products_rollout_changed'
              and metadata = '{"enabled":false}'::jsonb)::text`,
      ),
    ).toBe("1:1");
    runSql(
      "full_chain",
      `select public.set_store_digital_products_enabled(
        '${ids.manifestStore}', true,
        '00000000-0000-4000-8000-000000000011', 'reenable-after-race-271'
      )`,
    );

    const requeueKey = "concurrent-requeue-request-271";
    const requeue = `select public.requeue_digital_delivery(
      '${ids.manifestStore}', '${fixture.orderId}',
      '00000000-0000-4000-8000-000000000011', '${requeueKey}'
    )`;
    expect((await race("requeue", requeue)).map((value) => value.split("\n")[0])).toEqual(["applied", "noop"]);
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' || count(*) filter (
           where action = 'digital_delivery_requeued'
         )::text
         from public.audit_events
         where entity_id = '${fixture.orderId}'
           and action = 'digital_delivery_requeued'`,
      ),
    ).toBe("1:1");

    const reconcileKey = "concurrent-reconcile-request-271";
    const reconcile = `select public.reconcile_digital_order_access(
      '${ids.manifestStore}', '${fixture.orderId}',
      '00000000-0000-4000-8000-000000000011', '${reconcileKey}'
    )`;
    expect((await race("reconcile", reconcile)).map((value) => value.split("\n")[0])).toEqual(["applied", "noop"]);
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.audit_events
         where entity_id = '${fixture.orderId}'
           and action = 'digital_access_reconciled'`,
      ),
    ).toBe("1");
  });

  it("rolls back after entitlement row one and concurrent retries converge to the manifest and one token", async () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000073");
    runSql(
      "full_chain",
      `insert into public.digital_product_asset_versions(
        id, asset_id, version_number, storage_path, customer_filename,
        mime_type, byte_size, checksum_sha256, status
      ) values (
        '71000000-0000-4000-8000-000000000073',
        '${ids.manifestProductWideAsset}', 4,
        '${ids.manifestStore}/${ids.manifestProduct}/${ids.manifestProductWideAsset}/v4/current.pdf',
        'current-catalog.pdf', 'application/pdf', 500, repeat('7', 64), 'ready'
      )`,
    );
    const job = claimDelivery();
    expect(job.id).toBe(fixture.jobId);

    runSql(
      "full_chain",
      `create function public.test_reject_second_entitlement()
       returns trigger language plpgsql as $$
       begin
         if new.asset_id = '${ids.manifestProductWideAsset}' then
           raise exception 'Injected entitlement row two failure';
         end if;
         return new;
       end;
       $$;
       create trigger test_reject_second_entitlement
       before insert on public.digital_order_entitlements
       for each row execute function public.test_reject_second_entitlement()`,
    );
    try {
      expectRejected("full_chain", materializeStatement(job));
      expect(
        runSql(
          "full_chain",
          `select count(*) from public.digital_order_entitlements where order_id = '${fixture.orderId}'`,
        ),
      ).toBe("0");
      expect(
        runSql(
          "full_chain",
          `select count(*) from public.digital_order_access_tokens where order_id = '${fixture.orderId}'`,
        ),
      ).toBe("0");
    } finally {
      runSql(
        "full_chain",
        `drop trigger if exists test_reject_second_entitlement on public.digital_order_entitlements;
         drop function if exists public.test_reject_second_entitlement()`,
      );
    }

    const statement = materializeStatement(job);
    const [first, second] = await Promise.all([
      runSqlAsync("full_chain", statement, "delivery-materialize-a"),
      runSqlAsync("full_chain", statement, "delivery-materialize-b"),
    ]);
    expect(JSON.parse(first)).toEqual(JSON.parse(second));
    expect(JSON.parse(first)).toMatchObject({ entitlement_count: 2 });
    expect(
      runSql(
        "full_chain",
        `select string_agg(customer_filename, ',' order by customer_filename)
         from public.digital_order_entitlements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("blue-printable.zip,instructions-v3.pdf");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_order_access_tokens
         where order_id = '${fixture.orderId}' and issuance_reason = 'purchase'
           and revoked_at is null`,
      ),
    ).toBe("1");
    expect(
      runSql(
        "full_chain",
        `select extract(epoch from expires_at - created_at)::integer
         from public.digital_order_access_tokens
         where order_id = '${fixture.orderId}' and issuance_reason = 'purchase'
           and revoked_at is null`,
      ),
    ).toBe("172800");

    runSql(
      "full_chain",
      `select public.mark_digital_delivery_notification_sent('${job.id}', '${job.lease_token}');
       select public.complete_digital_delivery_job(
         '${job.id}', '${job.lease_token}', 'succeeded', null, 8, 60, 21600
       )`,
    );
    expect(
      runSql(
        "full_chain",
        `select status || ':' || (notification_sent_at is not null)::text
         from public.digital_delivery_jobs where id = '${job.id}'`,
      ),
    ).toBe("succeeded:true");
  });

  it("treats entitlements outside the locked manifest as an operational mismatch", () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000074");
    const job = claimDelivery();
    const orderItemId = runSql(
      "full_chain",
      `select id from public.order_items where order_id = '${fixture.orderId}'`,
    );
    runSql(
      "full_chain",
      `insert into public.digital_order_entitlements(
        store_id, order_id, order_item_id, product_id, product_variant_id,
        asset_id, asset_version_id, customer_filename, mime_type, byte_size,
        license_version, max_download_grants
      ) values (
        '${ids.manifestStore}', '${fixture.orderId}', '${orderItemId}',
        '${ids.manifestProduct}', '${ids.manifestVariant}',
        '${ids.manifestProductWideAsset}', '${ids.manifestProductWideV1}',
        'legacy-catalog-file.pdf', 'application/pdf', 100,
        '${DIGITAL_PRODUCT_CONFIG.licenseVersion}', ${DIGITAL_PRODUCT_CONFIG.grantsPerFile}
      )`,
    );

    expectRejected("full_chain", materializeStatement(job));
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_order_entitlements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("1");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_order_access_tokens where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("0");
  });

  it("recovers stale leases with exponential backoff and dead-letters at the bound", async () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000075");
    const first = claimDelivery(1, 3);
    expect(first.id).toBe(fixture.jobId);
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 1_100));
    const second = claimDelivery(120, 3);
    expect(second).toMatchObject({ id: fixture.jobId, attempt_number: 2 });
    expect(
      runSql(
        "full_chain",
        `select status || ':' || safe_error from public.digital_delivery_attempts
         where job_id = '${fixture.jobId}' and attempt_number = 1`,
      ),
    ).toBe("failed:Processing lease expired");

    const retry = JSON.parse(
      runSql(
        "full_chain",
        `select public.complete_digital_delivery_job(
          '${second.id}', '${second.lease_token}', 'failed',
          'Authorization: Bearer secret buyer@example.test https://myrivo.test/downloads/raw',
          3, 10, 30
        )`,
      ),
    ) as { status: string; next_attempt_at: string };
    expect(retry.status).toBe("pending");
    expect(new Date(retry.next_attempt_at).getTime()).toBeGreaterThan(
      Date.now() + 18_000,
    );
    expect(
      runSql(
        "full_chain",
        `select last_safe_error from public.digital_delivery_jobs where id = '${fixture.jobId}'`,
      ),
    ).toBe("Digital delivery attempt failed");

    runSql(
      "full_chain",
      `update public.digital_delivery_jobs set next_attempt_at = now() where id = '${fixture.jobId}'`,
    );
    const third = claimDelivery(120, 3);
    const terminal = JSON.parse(
      runSql(
        "full_chain",
        `select public.complete_digital_delivery_job(
          '${third.id}', '${third.lease_token}', 'failed', 'Provider unavailable',
          3, 10, 30
        )`,
      ),
    ) as { status: string; next_attempt_at: null };
    expect(terminal).toEqual({ status: "failed", next_attempt_at: null });
    expect(
      runSql(
        "full_chain",
        `select status || ':' || attempt_count::text || ':' || (completed_at is not null)::text
         from public.digital_delivery_jobs where id = '${fixture.jobId}'`,
      ),
    ).toBe("failed:3:true");
  });

  it("audits every purchase notification attempt and retries with one stable notification", () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000081");
    const job = claimDelivery();
    const materialized = JSON.parse(
      runSql("full_chain", materializeStatement(job, "c")),
    ) as { access_token_id: string };

    const first = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(notification) from public.prepare_purchase_digital_delivery_notification(
          '${job.id}', '${job.lease_token}', '${materialized.access_token_id}'
        ) notification`,
      ),
    ) as { notification_id: string; duplicate: boolean; status: string };
    const duplicate = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(notification) from public.prepare_purchase_digital_delivery_notification(
          '${job.id}', '${job.lease_token}', '${materialized.access_token_id}'
        ) notification`,
      ),
    ) as { notification_id: string; duplicate: boolean; status: string };

    expect(first).toMatchObject({ duplicate: false, status: "pending" });
    expect(duplicate).toMatchObject({
      notification_id: first.notification_id,
      duplicate: true,
      status: "pending",
    });

    const claimed = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(notification) from public.claim_digital_delivery_notification(
          '${first.notification_id}', 120, 3
        ) notification`,
      ),
    ) as {
      id: string;
      lease_token: string;
      attempt_number: number;
      token_derivation_nonce: string;
      token_hash: string;
      file_count: number;
    };
    expect(claimed).toMatchObject({
      id: first.notification_id,
      attempt_number: 1,
      file_count: 2,
    });
    expect(claimed.token_derivation_nonce).toMatch(/^[a-f0-9-]{36}$/);
    expect(claimed.token_hash).toMatch(/^[a-f0-9]{64}$/);

    const failed = JSON.parse(
      runSql(
        "full_chain",
        `select public.complete_digital_delivery_notification(
          '${claimed.id}', '${claimed.lease_token}', 'failed', 'resend',
          'buyer@example.test request req_private https://myrivo.test/downloads/raw-token',
          3, 10, 30
        )`,
      ),
    ) as { status: string; next_attempt_at: string };
    expect(failed.status).toBe("pending");
    expect(
      runSql(
        "full_chain",
        `select safe_error from public.digital_delivery_notification_attempts
         where notification_id = '${claimed.id}' and attempt_number = 1`,
      ),
    ).toBe("Digital delivery notification failed");

    runSql(
      "full_chain",
      `update public.digital_delivery_notifications
       set next_attempt_at = now() where id = '${claimed.id}'`,
    );
    const retried = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(notification) from public.claim_digital_delivery_notification(
          '${claimed.id}', 120, 3
        ) notification`,
      ),
    ) as { id: string; lease_token: string; attempt_number: number };
    expect(retried.attempt_number).toBe(2);
    expect(
      JSON.parse(
        runSql(
          "full_chain",
          `select public.complete_digital_delivery_notification(
            '${retried.id}', '${retried.lease_token}', 'succeeded', 'resend',
            null, 3, 10, 30
          )`,
        ),
      ),
    ).toEqual({ status: "succeeded", next_attempt_at: null });
    expect(
      runSql(
        "full_chain",
        `select string_agg(
           attempt_number::text || ':' || provider || ':' || status,
           ',' order by attempt_number
         ) from public.digital_delivery_notification_attempts
         where notification_id = '${claimed.id}'`,
      ),
    ).toBe("1:resend:failed,2:resend:succeeded");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.audit_events
         where entity = 'order' and entity_id = '${fixture.orderId}'
           and action = 'digital_order_delivery_sent'
           and metadata ->> 'notificationId' = '${claimed.id}'`,
      ),
    ).toBe("1");
  });

  it("atomically rotates purchase and resend tokens once for concurrent duplicate merchant submits", async () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000082");
    const job = claimDelivery();
    completeInitialDelivery(job, "task12-resend-concurrency");
    runSql(
      "full_chain",
      `update public.digital_order_entitlements
       set download_grants_used = 2 where order_id = '${fixture.orderId}';
       insert into public.digital_download_grants(
         store_id, order_id, entitlement_id, access_token_id, reservation_key,
         client_fingerprint_hash, status, reserved_at, reservation_expires_at,
         issued_at, grace_expires_at
       )
       select
         entitlement.store_id, entitlement.order_id, entitlement.id, token.id,
         gen_random_uuid()::text,
         encode(digest(entitlement.id::text || sequence::text, 'sha256'), 'hex'),
         'issued', now() - interval '2 hours', now() - interval '115 minutes',
         now() - interval '119 minutes', now() - interval '118 minutes'
       from public.digital_order_entitlements entitlement
       join public.digital_order_access_tokens token
         on token.order_id = entitlement.order_id
        and token.revoked_at is null
       cross join generate_series(1, 2) sequence
       where entitlement.order_id = '${fixture.orderId}'`,
    );
    const statement = (suffix: string, tokenHash: string) =>
      `select row_to_json(notification) from public.prepare_merchant_digital_delivery_resend(
        '${fixture.orderId}', '${ids.manifestStore}',
        '00000000-0000-4000-8000-000000000011', repeat('b', 64),
        '91000000-0000-4000-8000-${suffix}',
        '92000000-0000-4000-8000-${suffix}',
        '93000000-0000-4000-8000-${suffix}',
        repeat('${tokenHash}', 64), 172800
      ) notification`;
    const [firstRaw, secondRaw] = await Promise.all([
      runSqlAsync(
        "full_chain",
        statement("000000000082", "f"),
        "delivery-resend-a",
      ),
      runSqlAsync(
        "full_chain",
        statement("000000000083", "0"),
        "delivery-resend-b",
      ),
    ]);
    const first = JSON.parse(firstRaw) as {
      notification_id: string;
      duplicate: boolean;
    };
    const second = JSON.parse(secondRaw) as {
      notification_id: string;
      duplicate: boolean;
    };
    expect(first.notification_id).toBe(second.notification_id);
    expect([first.duplicate, second.duplicate].sort()).toEqual([false, true]);
    expect(
      runSql(
        "full_chain",
        `select issuance_reason || ':' ||
          extract(epoch from expires_at - created_at)::integer::text
         from public.digital_order_access_tokens
         where order_id = '${fixture.orderId}' and revoked_at is null
           and issuance_reason in ('purchase', 'merchant_resend')`,
      ),
    ).toBe("merchant_resend:172800");
    expect(
      runSql(
        "full_chain",
        `select string_agg(download_grants_used::text, ',' order by id)
         from public.digital_order_entitlements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("2,2");
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' ||
          bool_and(metadata ? 'notificationId')::text || ':' ||
          bool_and(metadata::text !~* '(token|downloads/|storage|private/)')::text
         from public.audit_events
         where entity = 'order' and entity_id = '${fixture.orderId}'
           and action = 'digital_order_delivery_resend_queued'`,
      ),
    ).toBe("1:true:true");
  });

  it("rejects merchant resend after revocation, full refund, or an active dispute", () => {
    const prepare = (suffix: string) => {
      retireClaimableJobs();
      const fixture = finalizeDeliveryCheckout(suffix);
      const job = claimDelivery();
      completeInitialDelivery(job, `task12-resend-ineligible-${suffix}`);
      return fixture;
    };
    const resendStatement = (orderId: string, suffix: string) =>
      `select * from public.prepare_merchant_digital_delivery_resend(
        '${orderId}', '${ids.manifestStore}',
        '00000000-0000-4000-8000-000000000011', repeat('${suffix.slice(-1)}', 64),
        '94000000-0000-4000-8000-${suffix}',
        '95000000-0000-4000-8000-${suffix}',
        '96000000-0000-4000-8000-${suffix}', repeat('e', 64), 172800
      )`;

    const revoked = prepare("000000000084");
    runSql(
      "full_chain",
      `update public.digital_order_entitlements
       set status = 'revoked', status_reason = 'full_refund'
       where order_id = '${revoked.orderId}'`,
    );
    expectRejected(
      "full_chain",
      resendStatement(revoked.orderId, "000000000084"),
    );

    const refunded = prepare("000000000085");
    runSql(
      "full_chain",
      `insert into public.order_refunds(
        order_id, store_id, requested_by_user_id, amount_cents,
        reason_key, status, processed_at
      ) select id, store_id, '00000000-0000-4000-8000-000000000011',
        total_cents, 'customer_request', 'succeeded', now()
        from public.orders where id = '${refunded.orderId}'`,
    );
    expectRejected(
      "full_chain",
      resendStatement(refunded.orderId, "000000000085"),
    );

    const disputed = prepare("000000000086");
    runSql(
      "full_chain",
      `insert into public.order_disputes(
        order_id, store_id, stripe_dispute_id, amount_cents, currency,
        reason, status
      ) values (
        '${disputed.orderId}', '${ids.manifestStore}', 'dp_task8_active',
        2500, 'usd', 'fraudulent', 'under_review'
      )`,
    );
    expectRejected(
      "full_chain",
      resendStatement(disputed.orderId, "000000000086"),
    );
  });

  it("keeps merchant resend eligible for free orders and partial refunds", () => {
    const prepare = (suffix: string, tokenHashCharacter: string) => {
      retireClaimableJobs();
      const fixture = finalizeDeliveryCheckout(suffix);
      const job = claimDelivery();
      completeInitialDelivery(job, `task12-resend-eligible-${tokenHashCharacter}-${suffix}`);
      return fixture;
    };
    const resend = (orderId: string, suffix: string, hashCharacter: string) =>
      JSON.parse(
        runSql(
          "full_chain",
          `select row_to_json(notification) from public.prepare_merchant_digital_delivery_resend(
            '${orderId}', '${ids.manifestStore}',
            '00000000-0000-4000-8000-000000000011', repeat('${hashCharacter}', 64),
            '97000000-0000-4000-8000-${suffix}',
            '98000000-0000-4000-8000-${suffix}',
            '99000000-0000-4000-8000-${suffix}', repeat('${hashCharacter}', 64), 172800
          ) notification`,
        ),
      ) as { status: string };

    const free = prepare("000000000087", "7");
    runSql(
      "full_chain",
      `update public.orders set subtotal_cents = 0, total_cents = 0
       where id = '${free.orderId}'`,
    );
    expect(resend(free.orderId, "000000000087", "8").status).toBe("pending");

    const partiallyRefunded = prepare("000000000088", "9");
    runSql(
      "full_chain",
      `insert into public.order_refunds(
        order_id, store_id, requested_by_user_id, amount_cents,
        reason_key, status, processed_at
      ) values (
        '${partiallyRefunded.orderId}', '${ids.manifestStore}',
        '00000000-0000-4000-8000-000000000011', 500,
        'customer_request', 'succeeded', now()
      )`,
    );
    expect(
      resend(partiallyRefunded.orderId, "000000000088", "b").status,
    ).toBe("pending");
  });

  it("requires a succeeded purchase job and sent purchase notification before merchant resend", () => {
    const resendStatement = (orderId: string, suffix: string) =>
      `select row_to_json(notification) from public.prepare_merchant_digital_delivery_resend(
        '${orderId}', '${ids.manifestStore}',
        '00000000-0000-4000-8000-000000000011', repeat('a', 64),
        'a1000000-0000-4000-8000-${suffix}',
        'a2000000-0000-4000-8000-${suffix}',
        'a3000000-0000-4000-8000-${suffix}',
        encode(digest('task12-resend-token-${suffix}', 'sha256'), 'hex'), 172800
      ) notification`;

    retireClaimableJobs();
    const staged = finalizeDeliveryCheckout("000000000089");
    const stagedJob = claimDelivery();
    const materialized = JSON.parse(
      runSql("full_chain", materializeUniqueStatement(stagedJob, "task12-staged-resend")),
    ) as { access_token_id: string };
    expectRejected("full_chain", resendStatement(staged.orderId, "000000000089"));

    const notification = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(prepared) from public.prepare_purchase_digital_delivery_notification(
          '${stagedJob.id}', '${stagedJob.lease_token}', '${materialized.access_token_id}'
        ) prepared`,
      ),
    ) as { notification_id: string };
    runSql(
      "full_chain",
      `select public.mark_digital_delivery_notification_sent(
         '${stagedJob.id}', '${stagedJob.lease_token}'
       );
       select public.complete_digital_delivery_job(
         '${stagedJob.id}', '${stagedJob.lease_token}', 'succeeded', null, 8, 60, 21600
       )`,
    );
    expectRejected("full_chain", resendStatement(staged.orderId, "000000000089"));

    const claimedNotification = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(claimed) from public.claim_digital_delivery_notification(
          '${notification.notification_id}', 120, 3
        ) claimed`,
      ),
    ) as { id: string; lease_token: string };
    runSql(
      "full_chain",
      `select public.complete_digital_delivery_notification(
        '${claimedNotification.id}', '${claimedNotification.lease_token}',
        'succeeded', 'resend', null, 3, 10, 30
      )`,
    );
    expect(
      (JSON.parse(runSql("full_chain", resendStatement(staged.orderId, "000000000089"))) as { status: string }).status,
    ).toBe("pending");

    retireClaimableJobs();
    const suspended = finalizeDeliveryCheckout("000000000090");
    const suspendedJob = claimDelivery();
    completeInitialDelivery(suspendedJob, "task12-suspended-resend");
    runSql(
      "full_chain",
      `update public.digital_order_entitlements
       set status = 'suspended', status_reason = 'open_dispute'
       where order_id = '${suspended.orderId}'`,
    );
    expectRejected("full_chain", resendStatement(suspended.orderId, "000000000090"));
  });

  it("atomically queues a case-normalized 48-hour customer recovery and rotates only prior recovery links", () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000091");
    const job = claimDelivery();
    runSql("full_chain", materializeUniqueStatement(job, "task10-recovery-context"));
    const grantsBefore = runSql(
      "full_chain",
      `select string_agg(download_grants_used::text, ',' order by id)
       from public.digital_order_entitlements where order_id = '${fixture.orderId}'`,
    );
    const queue = (suffix: string, hashCharacter: string) =>
      JSON.parse(
        runSql(
          "full_chain",
          `select row_to_json(recovery) from public.prepare_customer_digital_access_recovery(
            '${fixture.orderId}', '  DELIVERY-000000000091@EXAMPLE.TEST  ',
            repeat('a', 64),
            'a1000000-0000-4000-8000-${suffix}',
            'a2000000-0000-4000-8000-${suffix}',
            'a3000000-0000-4000-8000-${suffix}',
            repeat('${hashCharacter}', 64), 172800
          ) recovery`,
        ),
      ) as { queued: boolean; notification_id: string | null };

    const first = queue("000000000091", "2");
    const second = queue("000000000092", "3");

    expect(first.queued).toBe(true);
    expect(second.queued).toBe(true);
    expect(first.notification_id).not.toBe(second.notification_id);
    expect(
      runSql(
        "full_chain",
        `select issuance_reason || ':' || count(*)::text
         from public.digital_order_access_tokens
         where order_id = '${fixture.orderId}' and revoked_at is null
         group by issuance_reason order by issuance_reason`,
      ),
    ).toBe("customer_request:1\npurchase:1");
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' ||
          bool_and(extract(epoch from token.expires_at - token.created_at)::integer = 172800)::text || ':' ||
          bool_and(notification.status = 'pending')::text
         from public.digital_delivery_notifications notification
         join public.digital_order_access_tokens token
           on token.id = notification.access_token_id
         where notification.order_id = '${fixture.orderId}'
           and notification.notification_type = 'customer_recovery'`,
      ),
    ).toBe("2:true:true");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.audit_events
         where entity = 'order' and entity_id = '${fixture.orderId}'
           and action = 'digital_order_access_recovery_queued'
           and metadata::text !~* '(email|token|downloads/|private/)'`,
      ),
    ).toBe("2");
    expect(
      runSql(
        "full_chain",
        `select string_agg(download_grants_used::text, ',' order by id)
         from public.digital_order_entitlements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe(grantsBefore);

    const access = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(access) from public.authorize_digital_download_access(
          encode(digest('task10-recovery-context', 'sha256'), 'hex')
        ) access`,
      ),
    ) as Record<string, unknown>;
    expect(access).toMatchObject({
      order_id: fixture.orderId,
      store_name: "Manifest Store",
      store_slug: "manifest-store",
      license_version: DIGITAL_PRODUCT_CONFIG.licenseVersion,
    });
    expect(
      runSql(
        "full_chain",
        `select string_agg(label || ':' || mime_type, ',' order by label)
         from public.list_authorized_digital_downloads(
           (select id from public.digital_order_access_tokens
            where order_id = '${fixture.orderId}' and issuance_reason = 'purchase')
         )`,
      ),
    ).toBe("Blue printable:application/zip,Instructions:application/pdf");
  });

  it("keeps invalid, suspended, fully refunded, and disputed recovery requests indistinguishable without queueing", () => {
    const recover = (orderId: string, email: string, suffix: string) =>
      JSON.parse(
        runSql(
          "full_chain",
          `select row_to_json(recovery) from public.prepare_customer_digital_access_recovery(
            '${orderId}', '${email}', repeat('b', 64),
            'b1000000-0000-4000-8000-${suffix}',
            'b2000000-0000-4000-8000-${suffix}',
            'b3000000-0000-4000-8000-${suffix}', repeat('4', 64), 172800
          ) recovery`,
        ),
      ) as { queued: boolean; notification_id: string | null };
    const prepare = (suffix: string, hash: string) => {
      retireClaimableJobs();
      const fixture = finalizeDeliveryCheckout(suffix);
      const job = claimDelivery();
      runSql(
        "full_chain",
        materializeUniqueStatement(job, `task10-eligibility-${suffix}-${hash}`),
      );
      return fixture;
    };

    const invalid = prepare("000000000093", "5");
    expect(
      recover(invalid.orderId, "wrong@example.test", "000000000093"),
    ).toEqual({ queued: false, notification_id: null });

    const suspended = prepare("000000000094", "6");
    runSql(
      "full_chain",
      `update public.digital_order_entitlements set status = 'suspended', status_reason = 'dispute_open'
       where order_id = '${suspended.orderId}'`,
    );
    expect(
      recover(
        suspended.orderId,
        "delivery-000000000094@example.test",
        "000000000094",
      ).queued,
    ).toBe(false);

    const refunded = prepare("000000000095", "7");
    runSql(
      "full_chain",
      `insert into public.order_refunds(
        order_id, store_id, requested_by_user_id, amount_cents,
        reason_key, status, processed_at
      ) select id, store_id, '00000000-0000-4000-8000-000000000011',
        total_cents, 'customer_request', 'succeeded', now()
        from public.orders where id = '${refunded.orderId}'`,
    );
    expect(
      recover(
        refunded.orderId,
        "delivery-000000000095@example.test",
        "000000000095",
      ).queued,
    ).toBe(false);

    const disputed = prepare("000000000096", "8");
    runSql(
      "full_chain",
      `insert into public.order_disputes(
        order_id, store_id, stripe_dispute_id, amount_cents, currency,
        reason, status
      ) values (
        '${disputed.orderId}', '${ids.manifestStore}', 'dp_task10_active',
        2500, 'usd', 'fraudulent', 'under_review'
      )`,
    );
    expect(
      recover(
        disputed.orderId,
        "delivery-000000000096@example.test",
        "000000000096",
      ).queued,
    ).toBe(false);
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_delivery_notifications
         where notification_type = 'customer_recovery'
           and order_id in (
             '${invalid.orderId}', '${suspended.orderId}',
             '${refunded.orderId}', '${disputed.orderId}'
           )`,
      ),
    ).toBe("0");
  });

  it("performs fixed decoy lock/write work for an invalid recovery without customer or audit residue", () => {
    const before = Number(
      runSql(
        "full_chain",
        `select touch_count from public.digital_access_recovery_decoys where bucket = 'd'`,
      ),
    );
    const result = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(recovery) from public.prepare_customer_digital_access_recovery(
          '40000000-0000-4000-8000-000000000999', 'nobody@example.test', repeat('d', 64),
          'e1000000-0000-4000-8000-000000000101',
          'e2000000-0000-4000-8000-000000000101',
          'e3000000-0000-4000-8000-000000000101', repeat('e', 64), 172800
        ) recovery`,
      ),
    );

    expect(result).toEqual({ queued: false, notification_id: null });
    expect(
      Number(
        runSql(
          "full_chain",
          `select touch_count from public.digital_access_recovery_decoys where bucket = 'd'`,
        ),
      ),
    ).toBe(before + 1);
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.audit_events
         where entity_id = '40000000-0000-4000-8000-000000000999'`,
      ),
    ).toBe("0");
  });

  it("durably records an internal recovery failure without leaving token or notification residue", () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000097");
    const job = claimDelivery();
    runSql("full_chain", materializeUniqueStatement(job, "task10-durable-failure"));
    runSql(
      "full_chain",
      `create function public.test_reject_customer_recovery_token()
       returns trigger language plpgsql as $$
       begin
         if new.issuance_reason = 'customer_request' then
           raise exception 'Injected customer recovery token failure';
         end if;
         return new;
       end;
       $$;
       create trigger test_reject_customer_recovery_token
       before insert on public.digital_order_access_tokens
       for each row execute function public.test_reject_customer_recovery_token()`,
    );
    try {
      expect(
        JSON.parse(
          runSql(
            "full_chain",
            `select row_to_json(recovery) from public.prepare_customer_digital_access_recovery(
              '${fixture.orderId}', 'delivery-000000000097@example.test', repeat('c', 64),
              'c1000000-0000-4000-8000-000000000097',
              'c2000000-0000-4000-8000-000000000097',
              'c3000000-0000-4000-8000-000000000097', repeat('a', 64), 172800
            ) recovery`,
          ),
        ),
      ).toEqual({ queued: false, notification_id: null });
    } finally {
      runSql(
        "full_chain",
        `drop trigger if exists test_reject_customer_recovery_token on public.digital_order_access_tokens;
         drop function if exists public.test_reject_customer_recovery_token()`,
      );
    }
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' ||
          bool_and(safe_error = 'Digital access recovery failed')::text || ':' ||
          bool_and(request_pair_hash = repeat('c', 64))::text
         from public.digital_access_recovery_failures
         where request_pair_hash = repeat('c', 64)`,
      ),
    ).toBe("1:true:true");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_order_access_tokens
         where order_id = '${fixture.orderId}' and issuance_reason = 'customer_request'`,
      ),
    ).toBe("0");
  });

  it("issues a short user-bound direct session without changing lifetime grants", () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000098");
    const job = claimDelivery();
    runSql("full_chain", materializeUniqueStatement(job, "task10-direct-session"));
    const customerUser = "00000000-0000-4000-8000-000000000098";
    const wrongUser = "00000000-0000-4000-8000-000000000099";
    runSql(
      "full_chain",
      `insert into auth.users(id, email) values
        ('${customerUser}', 'DELIVERY-000000000098@EXAMPLE.TEST'),
        ('${wrongUser}', 'other@example.test')`,
    );
    const issue = (actor: string, accessId: string, hashSeed: string) =>
      JSON.parse(
        runSql(
          "full_chain",
          `select row_to_json(access) from public.issue_authenticated_customer_digital_access(
            '${fixture.orderId}', '${actor}', 'delivery-000000000098@example.test',
            '${accessId}', encode(digest('${hashSeed}', 'sha256'), 'hex'), 900
          ) access`,
        ),
      ) as {
        available: boolean;
        access_token_id: string | null;
        expires_at: string | null;
      };

    const denied = issue(
      wrongUser,
      "d1000000-0000-4000-8000-000000000098",
      "task10-denied-direct-session",
    );
    const granted = issue(
      customerUser,
      "d2000000-0000-4000-8000-000000000098",
      "task10-granted-direct-session",
    );

    expect(denied).toEqual({
      available: false,
      access_token_id: null,
      expires_at: null,
    });
    expect(granted).toMatchObject({
      available: true,
      access_token_id: "d2000000-0000-4000-8000-000000000098",
    });
    expect(
      runSql(
        "full_chain",
        `select issuance_reason || ':' || requested_by_user_id::text || ':' ||
          extract(epoch from expires_at - created_at)::integer::text
         from public.digital_order_access_tokens
         where id = 'd2000000-0000-4000-8000-000000000098'`,
      ),
    ).toBe(`customer_session:${customerUser}:900`);
    expect(
      runSql(
        "full_chain",
        `select string_agg(download_grants_used::text, ',' order by id)
         from public.digital_order_entitlements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("0,0");
  });

  it("keeps customer recovery/session mutation service-role-only and failures operations-readable", () => {
    expect(
      runSql(
        "full_chain",
        `select
          has_function_privilege('anon', 'public.prepare_customer_digital_access_recovery(uuid,text,text,uuid,uuid,uuid,text,integer)', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.issue_authenticated_customer_digital_access(uuid,uuid,text,uuid,text,integer)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.prepare_customer_digital_access_recovery(uuid,text,text,uuid,uuid,uuid,text,integer)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.issue_authenticated_customer_digital_access(uuid,uuid,text,uuid,text,integer)', 'execute')::text`,
      ),
    ).toBe("false:false:true:true");
    expect(
      runSql(
        "full_chain",
        `select relrowsecurity::text from pg_class
         where oid = 'public.digital_access_recovery_failures'::regclass`,
      ),
    ).toBe("true");
  });

  it("keeps notification mutations service-role-only and notification failures merchant-readable", () => {
    expect(
      runSql(
        "full_chain",
        `select
          has_function_privilege('anon', 'public.claim_digital_delivery_notification(uuid,integer,integer,boolean)', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.prepare_merchant_digital_delivery_resend(uuid,uuid,uuid,text,uuid,uuid,uuid,text,integer)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.prepare_merchant_digital_delivery_resend(uuid,uuid,uuid,text,uuid,uuid,uuid,text,integer)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.prepare_merchant_digital_delivery_resend_unchecked(uuid,uuid,uuid,text,uuid,uuid,uuid,text,integer)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.prepare_purchase_digital_delivery_notification(uuid,uuid,uuid)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.complete_digital_delivery_notification(uuid,uuid,text,text,text,integer,integer,integer)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.complete_digital_delivery_notification(uuid,uuid,text,text,text,text,integer,integer,integer)', 'execute')::text`,
      ),
    ).toBe("false:false:true:false:true:false:true");
    expect(
      runSql(
        "full_chain",
        `select count(*) from pg_policies
         where schemaname = 'public'
           and tablename in (
             'digital_delivery_notifications',
             'digital_delivery_notification_attempts'
           )
           and cmd = 'SELECT'`,
      ),
    ).toBe("2");
  });

  function createFinancialAccessFixture(suffix: string) {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout(suffix);
    const job = claimDelivery();
    completeInitialDelivery(job, `task13-financial-access-${suffix}`);
    return fixture;
  }

  function createPhysicalRefundFixture(
    suffix: string,
    fulfillmentStatus = "pending_fulfillment",
    madeToOrder = false,
  ) {
    const productId = `23000000-0000-4000-8000-${suffix}`;
    const variantId = `33000000-0000-4000-8000-${suffix}`;
    const orderId = `43000000-0000-4000-8000-${suffix}`;
    runSql(
      "full_chain",
      `insert into public.products(
         id, store_id, title, description, price_cents, inventory_qty, status, product_type
       ) values (
         '${productId}', '${ids.manifestStore}', 'Refund fixture', '', 1000,
         ${madeToOrder ? 0 : 8}, 'active', 'physical'
       );
       insert into public.product_variants(
         id, store_id, product_id, price_cents, inventory_qty, is_made_to_order,
         is_default, status
       ) values (
         '${variantId}', '${ids.manifestStore}', '${productId}', 1000,
         ${madeToOrder ? 0 : 8}, ${madeToOrder}, true, 'active'
       );
       insert into public.orders(
         id, store_id, customer_email, subtotal_cents, total_cents, status, fulfillment_status
       ) values (
         '${orderId}', '${ids.manifestStore}', 'physical-refund@example.test',
         2000, 2000, 'paid', '${fulfillmentStatus}'
       );
       insert into public.order_items(
         order_id, product_id, product_variant_id, quantity, unit_price_cents
       ) values ('${orderId}', '${productId}', '${variantId}', 2, 1000);
       insert into public.inventory_movements(
         store_id, product_id, product_variant_id, order_id, delta_qty, reason, note
       ) values (
         '${ids.manifestStore}', '${productId}', '${variantId}', '${orderId}',
         -2, 'sale', 'Refund lifecycle fixture sale'
       )`,
    );
    return { orderId, productId, variantId };
  }

  function insertRefund(orderId: string, suffix: string, amountCents: number) {
    return runSql(
      "full_chain",
      `insert into public.order_refunds(
         id, order_id, store_id, requested_by_user_id, amount_cents,
         reason_key, status
       ) values (
         'f1000000-0000-4000-8000-${suffix}', '${orderId}', '${ids.manifestStore}',
         '00000000-0000-4000-8000-000000000011', ${amountCents},
         'customer_request', 'requested'
       ) returning id`,
    );
  }

  function refundSyncStatement({
    refundId,
    stripeRefundId,
    status,
    eventId,
    eventCreatedAt,
  }: {
    refundId: string;
    stripeRefundId: string;
    status: "processing" | "succeeded" | "failed" | "cancelled";
    eventId: string;
    eventCreatedAt: string;
  }) {
    return `select public.sync_refund_digital_access(
      '${refundId}', '${stripeRefundId}', '${status}', '${status}', null, null, null,
      '${eventId}', '${eventCreatedAt}'::timestamptz
    )`;
  }

  function disputeSyncStatement({
    orderId,
    disputeSuffix,
    status,
    eventId,
    eventCreatedAt,
  }: {
    orderId: string;
    disputeSuffix: string;
    status:
      | "warning_needs_response"
      | "warning_under_review"
      | "warning_closed"
      | "needs_response"
      | "under_review"
      | "won"
      | "lost"
      | "prevented";
    eventId: string;
    eventCreatedAt: string;
  }) {
    return `select public.sync_dispute_digital_access(
      '${orderId}', '${ids.manifestStore}', 'dp_${disputeSuffix}', 'ch_${disputeSuffix}',
      (select stripe_payment_intent_id from public.orders where id = '${orderId}'),
      2500, 'usd', 'fraudulent', '${status}', true, null, '{}'::jsonb,
      '${eventId}', '${eventCreatedAt}'::timestamptz
    )`;
  }

  function entitlementAccessState(orderId: string) {
    return runSql(
      "full_chain",
      `select string_agg(
         status || ':' || coalesce(status_reason, 'none') || ':' ||
           coalesce(status_source_dispute_id::text, 'none'), ',' order by id
       ) from public.digital_order_entitlements where order_id = '${orderId}'`,
    );
  }

  it("atomically claims one concurrent direct refund processor", async () => {
    const fixture = createFinancialAccessFixture("000000000185");
    const refundId = insertRefund(fixture.orderId, "000000000185", 500);
    const claim = `select public.claim_refund_for_processing(
      '${refundId}', '${ids.manifestStore}',
      '00000000-0000-4000-8000-000000000011'
    )`;
    const firstSession = "task13_refund_claim_winner";
    const first = runSqlAsync(
      "full_chain",
      `begin; ${claim}; select pg_sleep(0.6); commit;`,
      firstSession,
    );
    await waitForPostgresSession("full_chain", firstSession);
    const second = runSqlAsync("full_chain", claim, "task13_refund_claim_loser");
    const [firstOutput, secondOutput] = await Promise.all([first, second]);
    const outcomes = [firstOutput.split("\n")[0]!, secondOutput]
      .map((value) => JSON.parse(value) as { claimed: boolean })
      .map((value) => value.claimed)
      .sort();

    expect(outcomes).toEqual([false, true]);
    expect(
      runSql(
        "full_chain",
        `select status || ':' || count(*) over ()::text
         from public.order_refunds where id = '${refundId}'`,
      ),
    ).toBe("processing:1");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.audit_events
         where entity_id = '${fixture.orderId}' and action = 'refund_processing'`,
      ),
    ).toBe("1");
  });

  it.each([
    ["higher-first", ["z", "a"]],
    ["lower-first", ["a", "z"]],
  ] as const)(
    "uses the event id as an equal-timestamp refund tie-breaker (%s)",
    (_label, eventIds) => {
      const suffix = eventIds[0] === "z" ? "000000000186" : "000000000187";
      const fixture = createFinancialAccessFixture(suffix);
      const refundId = insertRefund(fixture.orderId, suffix, 500);
      for (const eventId of eventIds) {
        runSql(
          "full_chain",
          refundSyncStatement({
            refundId,
            stripeRefundId: `re_${suffix}`,
            status: "processing",
            eventId: `evt_task13_refund_${suffix}_${eventId}`,
            eventCreatedAt: "2026-08-13T19:10:00Z",
          }),
        );
      }
      expect(
        runSql(
          "full_chain",
          `select source_event_id from public.order_refunds where id = '${refundId}'`,
        ),
      ).toBe(`evt_task13_refund_${suffix}_z`);
    },
  );

  it("claims financial notifications without consuming older access notifications", () => {
    retireClaimableJobs();
    const fixture = finalizeDeliveryCheckout("000000000193");
    const job = claimDelivery();
    const materialized = JSON.parse(
      runSql("full_chain", materializeUniqueStatement(job, "task13-capability-filter")),
    ) as { access_token_id: string };
    const accessNotificationId = (
      JSON.parse(
        runSql(
          "full_chain",
          `select row_to_json(prepared) from public.prepare_purchase_digital_delivery_notification(
            '${job.id}', '${job.lease_token}', '${materialized.access_token_id}'
          ) prepared`,
        ),
      ) as { notification_id: string }
    ).notification_id;
    const refundId = insertRefund(fixture.orderId, "000000000193", 500);
    runSql(
      "full_chain",
      refundSyncStatement({
        refundId,
        stripeRefundId: "re_task13_capability_filter",
        status: "succeeded",
        eventId: "evt_task13_capability_filter",
        eventCreatedAt: "2026-08-13T19:15:00Z",
      }),
    );

    const claimed = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(notification) from public.claim_digital_delivery_notification(
          null, 120, 3, false
        ) notification`,
      ),
    ) as { notification_type: string; refund_id: string };

    expect(claimed).toMatchObject({
      notification_type: "refund",
      refund_id: refundId,
    });
    expect(
      runSql(
        "full_chain",
        `select status || ':' || attempt_count::text
         from public.digital_delivery_notifications
         where id = '${accessNotificationId}'`,
      ),
    ).toBe("pending:0");
  });

  it.each([
    ["won-then-lost", ["won", "lost"], "000000000188"],
    ["lost-then-won", ["lost", "won"], "000000000189"],
  ] as const)(
    "converges equal-timestamp terminal dispute events in both sequential orders (%s)",
    (_label, statuses, suffix) => {
      const fixture = createFinancialAccessFixture(suffix);
      runSql(
        "full_chain",
        disputeSyncStatement({
          orderId: fixture.orderId,
          disputeSuffix: suffix,
          status: "under_review",
          eventId: `evt_task13_equal_open_${suffix}`,
          eventCreatedAt: "2026-08-13T19:19:00Z",
        }),
      );
      for (const status of statuses) {
        runSql(
          "full_chain",
          disputeSyncStatement({
            orderId: fixture.orderId,
            disputeSuffix: suffix,
            status,
            eventId: `evt_task13_equal_${status}_${suffix}`,
            eventCreatedAt: "2026-08-13T19:20:00Z",
          }),
        );
      }
      expect(
        runSql(
          "full_chain",
          `select status from public.order_disputes where stripe_dispute_id = 'dp_${suffix}'`,
        ),
      ).toBe("lost");
      expect(entitlementAccessState(fixture.orderId)).toContain("revoked:dispute_lost:");
      expect(
        runSql(
          "full_chain",
          `select string_agg(metadata ->> 'status', ',' order by metadata ->> 'status')
           from public.audit_events
           where entity_id = '${fixture.orderId}'
             and metadata ? 'sourceEventId'`,
        ),
      ).toBe("lost,under_review,won");
    },
  );

  it("converges a true concurrent equal-timestamp won/lost race", async () => {
    const fixture = createFinancialAccessFixture("000000000190");
    runSql(
      "full_chain",
      disputeSyncStatement({
        orderId: fixture.orderId,
        disputeSuffix: "000000000190",
        status: "under_review",
        eventId: "evt_task13_concurrent_open",
        eventCreatedAt: "2026-08-13T19:29:00Z",
      }),
    );
    const winnerSession = "task13_equal_dispute_won_first";
    const won = runSqlAsync(
      "full_chain",
      `begin; ${disputeSyncStatement({
        orderId: fixture.orderId,
        disputeSuffix: "000000000190",
        status: "won",
        eventId: "evt_task13_concurrent_won",
        eventCreatedAt: "2026-08-13T19:30:00Z",
      })}; select pg_sleep(0.6); commit;`,
      winnerSession,
    );
    await waitForPostgresSession("full_chain", winnerSession);
    const lost = runSqlAsync(
      "full_chain",
      disputeSyncStatement({
        orderId: fixture.orderId,
        disputeSuffix: "000000000190",
        status: "lost",
        eventId: "evt_task13_concurrent_lost",
        eventCreatedAt: "2026-08-13T19:30:00Z",
      }),
      "task13_equal_dispute_lost_waiter",
    );
    await Promise.all([won, lost]);

    expect(
      runSql(
        "full_chain",
        `select status from public.order_disputes
         where stripe_dispute_id = 'dp_000000000190'`,
      ),
    ).toBe("lost");
    expect(entitlementAccessState(fixture.orderId)).toContain("revoked:dispute_lost:");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.audit_events
         where entity_id = '${fixture.orderId}' and metadata ? 'sourceEventId'`,
      ),
    ).toBe("3");
  });

  it.each([
    ["higher-first", ["z", "a"], "000000000194", 1],
    ["lower-first", ["a", "z"], "000000000195", 0],
  ] as const)(
    "orders equal-time lost events by event id in both sequential orders (%s)",
    (_label, eventIds, suffix, ignoredCount) => {
      const fixture = createFinancialAccessFixture(suffix);
      runSql(
        "full_chain",
        disputeSyncStatement({
          orderId: fixture.orderId,
          disputeSuffix: suffix,
          status: "under_review",
          eventId: `evt_task13_lost_open_${suffix}`,
          eventCreatedAt: "2026-08-13T19:31:00Z",
        }),
      );
      for (const eventId of eventIds) {
        runSql(
          "full_chain",
          disputeSyncStatement({
            orderId: fixture.orderId,
            disputeSuffix: suffix,
            status: "lost",
            eventId: `evt_task13_lost_${suffix}_${eventId}`,
            eventCreatedAt: "2026-08-13T19:32:00Z",
          }),
        );
      }

      expect(
        runSql(
          "full_chain",
          `select status || ':' || source_event_id
           from public.order_disputes where stripe_dispute_id = 'dp_${suffix}'`,
        ),
      ).toBe(`lost:evt_task13_lost_${suffix}_z`);
      expect(
        runSql(
          "full_chain",
          `select count(*) from public.audit_events
           where entity_id = '${fixture.orderId}'
             and action = 'dispute_event_ignored'
             and metadata ->> 'sourceEventId' = 'evt_task13_lost_${suffix}_a'`,
        ),
      ).toBe(String(ignoredCount));
    },
  );

  it("ignores and audits an older lost event exactly once", () => {
    const fixture = createFinancialAccessFixture("000000000196");
    const currentLost = disputeSyncStatement({
      orderId: fixture.orderId,
      disputeSuffix: "000000000196",
      status: "lost",
      eventId: "evt_task13_lost_current",
      eventCreatedAt: "2026-08-13T19:34:00Z",
    });
    const olderLost = disputeSyncStatement({
      orderId: fixture.orderId,
      disputeSuffix: "000000000196",
      status: "lost",
      eventId: "evt_task13_lost_older",
      eventCreatedAt: "2026-08-13T19:33:00Z",
    });
    runSql("full_chain", `${currentLost}; ${olderLost}; ${olderLost}`);

    expect(
      runSql(
        "full_chain",
        `select status || ':' || source_event_id
         from public.order_disputes where stripe_dispute_id = 'dp_000000000196'`,
      ),
    ).toBe("lost:evt_task13_lost_current");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.audit_events
         where entity_id = '${fixture.orderId}'
           and action = 'dispute_event_ignored'
           and metadata ->> 'sourceEventId' = 'evt_task13_lost_older'`,
      ),
    ).toBe("1");
  });

  it("converges concurrent equal-time lost IDs and audits the stale ID once", async () => {
    const fixture = createFinancialAccessFixture("000000000197");
    runSql(
      "full_chain",
      disputeSyncStatement({
        orderId: fixture.orderId,
        disputeSuffix: "000000000197",
        status: "under_review",
        eventId: "evt_task13_concurrent_lost_open",
        eventCreatedAt: "2026-08-13T19:35:00Z",
      }),
    );
    const higherSession = "task13_equal_lost_higher_first";
    const higher = runSqlAsync(
      "full_chain",
      `begin; ${disputeSyncStatement({
        orderId: fixture.orderId,
        disputeSuffix: "000000000197",
        status: "lost",
        eventId: "evt_task13_concurrent_lost_z",
        eventCreatedAt: "2026-08-13T19:36:00Z",
      })}; select pg_sleep(0.6); commit;`,
      higherSession,
    );
    await waitForPostgresSession("full_chain", higherSession);
    const lower = runSqlAsync(
      "full_chain",
      disputeSyncStatement({
        orderId: fixture.orderId,
        disputeSuffix: "000000000197",
        status: "lost",
        eventId: "evt_task13_concurrent_lost_a",
        eventCreatedAt: "2026-08-13T19:36:00Z",
      }),
      "task13_equal_lost_lower_waiter",
    );
    await Promise.all([higher, lower]);
    runSql(
      "full_chain",
      disputeSyncStatement({
        orderId: fixture.orderId,
        disputeSuffix: "000000000197",
        status: "lost",
        eventId: "evt_task13_concurrent_lost_a",
        eventCreatedAt: "2026-08-13T19:36:00Z",
      }),
    );

    expect(
      runSql(
        "full_chain",
        `select status || ':' || source_event_id
         from public.order_disputes where stripe_dispute_id = 'dp_000000000197'`,
      ),
    ).toBe("lost:evt_task13_concurrent_lost_z");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.audit_events
         where entity_id = '${fixture.orderId}'
           and action = 'dispute_event_ignored'
           and metadata ->> 'sourceEventId' = 'evt_task13_concurrent_lost_a'`,
      ),
    ).toBe("1");
  });

  it("never binds or restores a legacy source-null dispute suspension", () => {
    const fixture = createFinancialAccessFixture("000000000191");
    runSql(
      "full_chain",
      `update public.digital_order_entitlements
       set status = 'suspended', status_reason = 'dispute_open',
           status_source_dispute_id = null
       where order_id = '${fixture.orderId}'`,
    );
    for (const [status, eventId, minute] of [
      ["under_review", "evt_task13_legacy_open", "40"],
      ["won", "evt_task13_legacy_won", "41"],
    ] as const) {
      runSql(
        "full_chain",
        disputeSyncStatement({
          orderId: fixture.orderId,
          disputeSuffix: "000000000191",
          status,
          eventId,
          eventCreatedAt: `2026-08-13T19:${minute}:00Z`,
        }),
      );
    }
    expect(entitlementAccessState(fixture.orderId)).toBe(
      "suspended:dispute_open:none,suspended:dispute_open:none",
    );
  });

  it("queues one durable financial notification in the state transaction", () => {
    const fixture = createFinancialAccessFixture("000000000192");
    const refundId = insertRefund(
      fixture.orderId,
      "000000000192",
      Number(
        runSql(
          "full_chain",
          `select total_cents from public.orders where id = '${fixture.orderId}'`,
        ),
      ),
    );
    const sync = refundSyncStatement({
      refundId,
      stripeRefundId: "re_task13_durable_notice",
      status: "succeeded",
      eventId: "evt_task13_durable_notice",
      eventCreatedAt: "2026-08-13T19:50:00Z",
    });
    runSql("full_chain", `${sync}; ${sync}`);

    expect(
      runSql(
        "full_chain",
        `select notification_type || ':' || status || ':' || count(*) over ()::text
         from public.digital_delivery_notifications
         where refund_id = '${refundId}'`,
      ),
    ).toBe("refund:pending:1");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.audit_events
         where entity_id = '${fixture.orderId}'
           and action = 'financial_notification_queued'`,
      ),
    ).toBe("1");

    const notificationId = runSql(
      "full_chain",
      `select id from public.digital_delivery_notifications
       where refund_id = '${refundId}'`,
    );
    const firstClaim = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(claimed) from public.claim_digital_delivery_notification(
          '${notificationId}', 120, 3
        ) claimed`,
      ),
    ) as { lease_token: string; notification_type: string; access_token_id: null };
    expect(firstClaim).toMatchObject({
      notification_type: "refund",
      access_token_id: null,
    });
    expect(
      JSON.parse(
        runSql(
          "full_chain",
          `select public.complete_digital_delivery_notification(
            '${notificationId}', '${firstClaim.lease_token}', 'failed', 'resend',
            'Provider temporarily unavailable', 3, 1, 30
          )`,
        ),
      ),
    ).toMatchObject({ status: "pending" });
    runSql(
      "full_chain",
      `update public.digital_delivery_notifications set next_attempt_at = now()
       where id = '${notificationId}'`,
    );
    const retryClaim = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(claimed) from public.claim_digital_delivery_notification(
          '${notificationId}', 120, 3
        ) claimed`,
      ),
    ) as { lease_token: string; attempt_number: number };
    expect(retryClaim.attempt_number).toBe(2);
    runSql(
      "full_chain",
      `select public.complete_digital_delivery_notification(
        '${notificationId}', '${retryClaim.lease_token}', 'succeeded', 'resend',
        null, 3, 1, 30
      )`,
    );
    expect(
      runSql(
        "full_chain",
        `select status || ':' || attempt_count::text
         from public.digital_delivery_notifications where id = '${notificationId}'`,
      ),
    ).toBe("succeeded:2");
  });

  it("preserves partial access until cumulative succeeded refunds reach the full order total", () => {
    const fixture = createFinancialAccessFixture("000000000171");
    const total = Number(
      runSql(
        "full_chain",
        `select total_cents from public.orders where id = '${fixture.orderId}'`,
      ),
    );
    const firstRefund = insertRefund(fixture.orderId, "000000000171", 500);
    runSql(
      "full_chain",
      refundSyncStatement({
        refundId: firstRefund,
        stripeRefundId: "re_task13_partial",
        status: "succeeded",
        eventId: "evt_task13_partial",
        eventCreatedAt: "2026-08-13T17:01:00Z",
      }),
    );
    expect(entitlementAccessState(fixture.orderId)).toBe("active:none:none,active:none:none");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_order_access_tokens
         where order_id = '${fixture.orderId}' and revoked_at is null`,
      ),
    ).toBe("1");

    const secondRefund = insertRefund(
      fixture.orderId,
      "000000000172",
      total - 500,
    );
    runSql(
      "full_chain",
      refundSyncStatement({
        refundId: secondRefund,
        stripeRefundId: "re_task13_full",
        status: "succeeded",
        eventId: "evt_task13_full",
        eventCreatedAt: "2026-08-13T17:02:00Z",
      }),
    );
    expect(entitlementAccessState(fixture.orderId)).toBe(
      "revoked:full_refund:none,revoked:full_refund:none",
    );
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.digital_order_access_tokens
         where order_id = '${fixture.orderId}' and revoked_at is null`,
      ),
    ).toBe("0");
  });

  it("cancels and restores a pending physical order exactly once after a full refund", () => {
    const fixture = createPhysicalRefundFixture("000000000201");
    const refundId = insertRefund(fixture.orderId, "000000000201", 2000);
    runSql(
      "full_chain",
      refundSyncStatement({
        refundId,
        stripeRefundId: "re_physical_full_201",
        status: "succeeded",
        eventId: "evt_physical_full_201",
        eventCreatedAt: "2026-12-01T22:01:00Z",
      }),
    );

    expect(
      runSql(
        "full_chain",
        `select status || ':' || fulfillment_status from public.orders where id = '${fixture.orderId}'`,
      ),
    ).toBe("cancelled:cancelled");
    expect(
      runSql(
        "full_chain",
        `select p.inventory_qty::text || ':' || v.inventory_qty::text
         from public.products p join public.product_variants v on v.product_id = p.id
         where p.id = '${fixture.productId}'`,
      ),
    ).toBe("10:10");
    expect(
      runSql(
        "full_chain",
        `select string_agg(reason || ':' || delta_qty::text, ',' order by created_at, id)
         from public.inventory_movements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("sale:-2,restock:2");

    runSql("full_chain", `select public.reconcile_full_refund_physical_lifecycle('${fixture.orderId}')`);
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' || sum(delta_qty)::text
         from public.inventory_movements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("2:0");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.refund_inventory_restorations where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("1");
  });

  it("waits for cumulative full refund before restoring physical inventory", () => {
    const fixture = createPhysicalRefundFixture("000000000202");
    const firstRefund = insertRefund(fixture.orderId, "000000000202", 500);
    runSql(
      "full_chain",
      refundSyncStatement({
        refundId: firstRefund,
        stripeRefundId: "re_physical_partial_202",
        status: "succeeded",
        eventId: "evt_physical_partial_202",
        eventCreatedAt: "2026-12-01T22:02:00Z",
      }),
    );
    expect(
      runSql(
        "full_chain",
        `select status || ':' || fulfillment_status from public.orders where id = '${fixture.orderId}'`,
      ),
    ).toBe("paid:pending_fulfillment");
    expect(
      runSql(
        "full_chain",
        `select p.inventory_qty::text || ':' || v.inventory_qty::text
         from public.products p join public.product_variants v on v.product_id = p.id
         where p.id = '${fixture.productId}'`,
      ),
    ).toBe("8:8");
    expect(
      runSql(
        "full_chain",
        `select string_agg(reason || ':' || delta_qty::text, ',' order by created_at)
         from public.inventory_movements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("sale:-2");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.refund_inventory_restorations where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("0");

    const secondRefund = insertRefund(fixture.orderId, "000000000203", 1500);
    runSql(
      "full_chain",
      refundSyncStatement({
        refundId: secondRefund,
        stripeRefundId: "re_physical_remainder_202",
        status: "succeeded",
        eventId: "evt_physical_remainder_202",
        eventCreatedAt: "2026-12-01T22:03:00Z",
      }),
    );
    expect(
      runSql(
        "full_chain",
        `select status || ':' || fulfillment_status from public.orders where id = '${fixture.orderId}'`,
      ),
    ).toBe("cancelled:cancelled");
    expect(
      runSql(
        "full_chain",
        `select p.inventory_qty::text || ':' || v.inventory_qty::text
         from public.products p join public.product_variants v on v.product_id = p.id
         where p.id = '${fixture.productId}'`,
      ),
    ).toBe("10:10");
    expect(
      runSql(
        "full_chain",
        `select string_agg(reason || ':' || delta_qty::text, ',' order by created_at)
         from public.inventory_movements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("sale:-2,restock:2");
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' || max(restored_quantity)::text
         from public.refund_inventory_restorations where order_id = '${fixture.orderId}'
           and refund_id = '${secondRefund}'`,
      ),
    ).toBe("1:2");

    runSql("full_chain", `select public.reconcile_full_refund_physical_lifecycle('${fixture.orderId}')`);
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' || sum(delta_qty)::text
         from public.inventory_movements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("2:0");
    expect(
      runSql(
        "full_chain",
        `select p.inventory_qty::text || ':' || v.inventory_qty::text
         from public.products p join public.product_variants v on v.product_id = p.id
         where p.id = '${fixture.productId}'`,
      ),
    ).toBe("10:10");
  });

  it("does not restore a full refund after physical fulfillment has started", () => {
    const fixture = createPhysicalRefundFixture("000000000204", "packing");
    const refundId = insertRefund(fixture.orderId, "000000000204", 2000);
    runSql(
      "full_chain",
      refundSyncStatement({
        refundId,
        stripeRefundId: "re_physical_packing_204",
        status: "succeeded",
        eventId: "evt_physical_packing_204",
        eventCreatedAt: "2026-12-01T22:04:00Z",
      }),
    );
    expect(
      runSql(
        "full_chain",
        `select status || ':' || fulfillment_status from public.orders where id = '${fixture.orderId}'`,
      ),
    ).toBe("paid:packing");
    expect(runSql("full_chain", `select inventory_qty from public.products where id = '${fixture.productId}'`)).toBe("8");
  });

  it("cancels a made-to-order full refund without manufacturing inventory", () => {
    const fixture = createPhysicalRefundFixture(
      "000000000205",
      "pending_fulfillment",
      true,
    );
    const refundId = insertRefund(fixture.orderId, "000000000205", 2000);
    runSql(
      "full_chain",
      refundSyncStatement({
        refundId,
        stripeRefundId: "re_physical_made_to_order_205",
        status: "succeeded",
        eventId: "evt_physical_made_to_order_205",
        eventCreatedAt: "2026-12-01T22:05:00Z",
      }),
    );

    expect(
      runSql(
        "full_chain",
        `select status || ':' || fulfillment_status from public.orders where id = '${fixture.orderId}'`,
      ),
    ).toBe("cancelled:cancelled");
    expect(
      runSql(
        "full_chain",
        `select p.inventory_qty::text || ':' || v.inventory_qty::text
         from public.products p join public.product_variants v on v.product_id = p.id
         where p.id = '${fixture.productId}'`,
      ),
    ).toBe("0:0");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.inventory_movements
         where order_id = '${fixture.orderId}' and reason = 'restock'`,
      ),
    ).toBe("0");
  });

  it("does not let a stale fulfillment write resurrect a refunded order", async () => {
    const fixture = createPhysicalRefundFixture("000000000206");
    const refundId = insertRefund(fixture.orderId, "000000000206", 2000);
    const refundSession = "refund_lifecycle_race_206";
    const refund = runSqlAsync(
      "full_chain",
      `begin;
       ${refundSyncStatement({
         refundId,
         stripeRefundId: "re_physical_race_206",
         status: "succeeded",
         eventId: "evt_physical_race_206",
         eventCreatedAt: "2026-12-01T22:06:00Z",
       })};
       select pg_sleep(0.6);
       commit;`,
      refundSession,
    );
    await waitForPostgresSession("full_chain", refundSession);
    const staleFulfillment = runSqlAsync(
      "full_chain",
      `update public.orders set fulfillment_status = 'packing'
       where id = '${fixture.orderId}'`,
      "stale_fulfillment_race_206",
    );
    const staleFulfillmentRejected = expect(staleFulfillment).rejects.toThrow(
      /cancelled|terminal/i,
    );
    await waitForPostgresLock("full_chain", "stale_fulfillment_race_206");

    await refund;
    await staleFulfillmentRejected;
    expect(
      runSql(
        "full_chain",
        `select status || ':' || fulfillment_status from public.orders where id = '${fixture.orderId}'`,
      ),
    ).toBe("cancelled:cancelled");
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' || sum(delta_qty)::text
         from public.inventory_movements where order_id = '${fixture.orderId}'`,
      ),
    ).toBe("2:0");
  });

  it("makes repeated and stale refund events no-ops with one exact audit", () => {
    const fixture = createFinancialAccessFixture("000000000173");
    const refundId = insertRefund(fixture.orderId, "000000000173", 500);
    const succeeded = refundSyncStatement({
      refundId,
      stripeRefundId: "re_task13_repeat",
      status: "succeeded",
      eventId: "evt_task13_repeat",
      eventCreatedAt: "2026-08-13T17:05:00Z",
    });
    runSql("full_chain", `${succeeded}; ${succeeded}`);
    runSql(
      "full_chain",
      refundSyncStatement({
        refundId,
        stripeRefundId: "re_task13_repeat",
        status: "processing",
        eventId: "evt_task13_stale",
        eventCreatedAt: "2026-08-13T17:04:00Z",
      }),
    );

    expect(
      runSql(
        "full_chain",
        `select status || ':' || source_event_id from public.order_refunds
         where id = '${refundId}'`,
      ),
    ).toBe("succeeded:evt_task13_repeat");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.audit_events
         where entity_id = '${fixture.orderId}'
           and metadata ->> 'sourceEventId' = 'evt_task13_repeat'`,
      ),
    ).toBe("1");
  });

  it.each([
    ["warning_needs_response", "warning_closed", "000000000181"],
    ["warning_under_review", "warning_closed", "000000000182"],
    ["needs_response", "won", "000000000183"],
    ["under_review", "prevented", "000000000184"],
  ] as const)(
    "suspends %s and restores only that dispute when it becomes %s",
    (openStatus, closedStatus, suffix) => {
      const fixture = createFinancialAccessFixture(suffix);
      runSql(
        "full_chain",
        disputeSyncStatement({
          orderId: fixture.orderId,
          disputeSuffix: suffix,
          status: openStatus,
          eventId: `evt_task13_open_${openStatus}`,
          eventCreatedAt: "2026-08-13T17:10:00Z",
        }),
      );
      const disputeId = runSql(
        "full_chain",
        `select id from public.order_disputes where stripe_dispute_id = 'dp_${suffix}'`,
      );
      expect(entitlementAccessState(fixture.orderId)).toBe(
        `suspended:dispute_open:${disputeId},suspended:dispute_open:${disputeId}`,
      );
      runSql(
        "full_chain",
        disputeSyncStatement({
          orderId: fixture.orderId,
          disputeSuffix: suffix,
          status: closedStatus,
          eventId: `evt_task13_closed_${openStatus}`,
          eventCreatedAt: "2026-08-13T17:11:00Z",
        }),
      );
      expect(entitlementAccessState(fixture.orderId)).toBe("active:none:none,active:none:none");
    },
  );

  it("never restores a full-refund or lost-dispute terminal revocation", () => {
    const refunded = createFinancialAccessFixture("000000000174");
    runSql(
      "full_chain",
      disputeSyncStatement({
        orderId: refunded.orderId,
        disputeSuffix: "task13_refunded",
        status: "needs_response",
        eventId: "evt_task13_refunded_open",
        eventCreatedAt: "2026-08-13T17:20:00Z",
      }),
    );
    const refundId = insertRefund(
      refunded.orderId,
      "000000000174",
      Number(
        runSql(
          "full_chain",
          `select total_cents from public.orders where id = '${refunded.orderId}'`,
        ),
      ),
    );
    runSql(
      "full_chain",
      refundSyncStatement({
        refundId,
        stripeRefundId: "re_task13_refunded",
        status: "succeeded",
        eventId: "evt_task13_refunded",
        eventCreatedAt: "2026-08-13T17:21:00Z",
      }),
    );
    runSql(
      "full_chain",
      disputeSyncStatement({
        orderId: refunded.orderId,
        disputeSuffix: "task13_refunded",
        status: "won",
        eventId: "evt_task13_refunded_won",
        eventCreatedAt: "2026-08-13T17:22:00Z",
      }),
    );
    expect(entitlementAccessState(refunded.orderId)).toBe(
      "revoked:full_refund:none,revoked:full_refund:none",
    );

    const lost = createFinancialAccessFixture("000000000175");
    runSql(
      "full_chain",
      disputeSyncStatement({
        orderId: lost.orderId,
        disputeSuffix: "task13_lost",
        status: "under_review",
        eventId: "evt_task13_lost_open",
        eventCreatedAt: "2026-08-13T17:22:30Z",
      }),
    );
    expect(entitlementAccessState(lost.orderId)).toContain("suspended:dispute_open:");
    runSql(
      "full_chain",
      disputeSyncStatement({
        orderId: lost.orderId,
        disputeSuffix: "task13_lost",
        status: "lost",
        eventId: "evt_task13_lost",
        eventCreatedAt: "2026-08-13T17:23:00Z",
      }),
    );
    const lostDisputeId = runSql(
      "full_chain",
      "select id from public.order_disputes where stripe_dispute_id = 'dp_task13_lost'",
    );
    runSql(
      "full_chain",
      disputeSyncStatement({
        orderId: lost.orderId,
        disputeSuffix: "task13_lost",
        status: "won",
        eventId: "evt_task13_lost_stale_win",
        eventCreatedAt: "2026-08-13T17:24:00Z",
      }),
    );
    expect(entitlementAccessState(lost.orderId)).toBe(
      `revoked:dispute_lost:${lostDisputeId},revoked:dispute_lost:${lostDisputeId}`,
    );
  });

  it("does not let one dispute restore rows suspended by another open dispute", () => {
    const fixture = createFinancialAccessFixture("000000000176");
    for (const [suffix, minute] of [
      ["task13_first", "30"],
      ["task13_second", "31"],
    ] as const) {
      runSql(
        "full_chain",
        disputeSyncStatement({
          orderId: fixture.orderId,
          disputeSuffix: suffix,
          status: "needs_response",
          eventId: `evt_${suffix}_open`,
          eventCreatedAt: `2026-08-13T17:${minute}:00Z`,
        }),
      );
    }
    const firstId = runSql(
      "full_chain",
      "select id from public.order_disputes where stripe_dispute_id = 'dp_task13_first'",
    );
    runSql(
      "full_chain",
      disputeSyncStatement({
        orderId: fixture.orderId,
        disputeSuffix: "task13_second",
        status: "won",
        eventId: "evt_task13_second_won",
        eventCreatedAt: "2026-08-13T17:32:00Z",
      }),
    );
    expect(entitlementAccessState(fixture.orderId)).toBe(
      `suspended:dispute_open:${firstId},suspended:dispute_open:${firstId}`,
    );
  });

  it("rolls the financial record, entitlements, tokens, and audit back on injected failure", () => {
    const fixture = createFinancialAccessFixture("000000000177");
    const total = Number(
      runSql(
        "full_chain",
        `select total_cents from public.orders where id = '${fixture.orderId}'`,
      ),
    );
    const refundId = insertRefund(fixture.orderId, "000000000177", total);
    runSql(
      "full_chain",
      `create function public.test_reject_task13_audit()
       returns trigger language plpgsql as $$
       begin
         if new.metadata ->> 'sourceEventId' = 'evt_task13_fault' then
           raise exception 'Injected Task 13 audit failure';
         end if;
         return new;
       end;
       $$;
       create trigger test_reject_task13_audit before insert on public.audit_events
       for each row execute function public.test_reject_task13_audit()`,
    );
    try {
      expectRejected(
        "full_chain",
        refundSyncStatement({
          refundId,
          stripeRefundId: "re_task13_fault",
          status: "succeeded",
          eventId: "evt_task13_fault",
          eventCreatedAt: "2026-08-13T17:40:00Z",
        }),
      );
      expect(
        runSql(
          "full_chain",
          `select status || ':' || (source_event_id is null)::text
           from public.order_refunds where id = '${refundId}'`,
        ),
      ).toBe("requested:true");
      expect(entitlementAccessState(fixture.orderId)).toBe("active:none:none,active:none:none");
      expect(
        runSql(
          "full_chain",
          `select count(*) from public.digital_order_access_tokens
           where order_id = '${fixture.orderId}' and revoked_at is null`,
        ),
      ).toBe("1");
      expect(
        runSql(
          "full_chain",
          "select count(*) from public.financial_access_event_idempotency where source_event_id = 'evt_task13_fault'",
        ),
      ).toBe("0");
    } finally {
      runSql(
        "full_chain",
        `drop trigger if exists test_reject_task13_audit on public.audit_events;
         drop function if exists public.test_reject_task13_audit()`,
      );
    }
  });

  it("serializes concurrent out-of-order dispute events without stale rollback", async () => {
    const fixture = createFinancialAccessFixture("000000000178");
    const newer = `begin;
      select id from public.orders where id = '${fixture.orderId}' for update;
      select pg_sleep(0.35);
      ${disputeSyncStatement({
        orderId: fixture.orderId,
        disputeSuffix: "task13_race",
        status: "lost",
        eventId: "evt_task13_race_new",
        eventCreatedAt: "2026-08-13T17:51:00Z",
      })}; commit;`;
    const newerPromise = runSqlAsync("full_chain", newer, "task13-newer-event");
    await waitForPostgresSession("full_chain", "task13-newer-event");
    const olderPromise = runSqlAsync(
      "full_chain",
      disputeSyncStatement({
        orderId: fixture.orderId,
        disputeSuffix: "task13_race",
        status: "needs_response",
        eventId: "evt_task13_race_old",
        eventCreatedAt: "2026-08-13T17:50:00Z",
      }),
      "task13-older-event",
    );
    await Promise.all([newerPromise, olderPromise]);

    expect(
      runSql(
        "full_chain",
        "select status || ':' || source_event_id from public.order_disputes where stripe_dispute_id = 'dp_task13_race'",
      ),
    ).toBe("lost:evt_task13_race_new");
    expect(entitlementAccessState(fixture.orderId)).toMatch(
      /^revoked:dispute_lost:/,
    );
  });

  it("reports safe reconciliation issue codes without PII, hashes, or storage paths", () => {
    const missing = createFinancialAccessFixture("000000000179");
    runSql(
      "full_chain",
      `delete from public.digital_delivery_notification_attempts where notification_id in (
         select id from public.digital_delivery_notifications where order_id = '${missing.orderId}'
       );
       delete from public.digital_delivery_notifications where order_id = '${missing.orderId}';
       delete from public.digital_delivery_attempts where job_id in (
         select id from public.digital_delivery_jobs where order_id = '${missing.orderId}'
       );
       delete from public.digital_order_access_tokens where order_id = '${missing.orderId}';
       delete from public.digital_order_entitlements where order_id = '${missing.orderId}';
       delete from public.digital_delivery_jobs where order_id = '${missing.orderId}'`,
    );
    const refunded = createFinancialAccessFixture("000000000180");
    const total = Number(
      runSql(
        "full_chain",
        `select total_cents from public.orders where id = '${refunded.orderId}'`,
      ),
    );
    runSql(
      "full_chain",
      `insert into public.order_refunds(order_id, store_id, amount_cents, reason_key, status)
       values ('${refunded.orderId}', '${ids.manifestStore}', ${total}, 'customer_request', 'succeeded')`,
    );

    const output = runSql(
      "full_chain",
      `select jsonb_agg(to_jsonb(issue) order by issue.issue_type)
       from public.find_digital_access_reconciliation_issues(500) issue
       where issue.order_id in ('${missing.orderId}', '${refunded.orderId}')`,
    );
    expect(output).toContain("paid_order_missing_delivery_job");
    expect(output).toContain("paid_order_missing_entitlements");
    expect(output).toContain("full_refund_active_access");
    expect(output).toContain("token_access_mismatch");
    expect(output).not.toMatch(/email|token_hash|storage_path|customer_filename/i);
  });

  it("keeps every delivery mutation service-role-only while merchants can read failures", () => {
    expect(
      runSql(
        "full_chain",
        `select
          has_function_privilege('anon', 'public.claim_digital_delivery_job(integer,integer)', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.materialize_digital_delivery_from_manifest(uuid,uuid,uuid,text,integer,integer)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.enqueue_digital_delivery(uuid,uuid)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.complete_digital_delivery_job(uuid,uuid,text,text,integer,integer,integer)', 'execute')::text`,
      ),
    ).toBe("false:false:true:true");
    expect(
      runSql(
        "full_chain",
        `select
          has_function_privilege('anon', 'public.sync_refund_digital_access(uuid,text,text,text,text,text,uuid,text,timestamptz)', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.sync_dispute_digital_access(uuid,uuid,text,text,text,integer,text,text,text,boolean,timestamptz,jsonb,text,timestamptz)', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.claim_refund_for_processing(uuid,uuid,uuid)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.sync_refund_digital_access(uuid,text,text,text,text,text,uuid,text,timestamptz)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.claim_refund_for_processing(uuid,uuid,uuid)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.find_digital_access_reconciliation_issues(integer)', 'execute')::text`,
      ),
    ).toBe("false:false:false:true:true:true");
  });
});

describe("checkout attempt recovery", () => {
  const checkoutJson = `jsonb_build_object(
    'store_slug', 'manifest-store',
    'customer_email', 'buyer@example.test',
    'customer_first_name', 'Retry',
    'customer_last_name', 'Buyer',
    'customer_phone', '',
    'customer_note', null,
    'fulfillment_method', 'shipping',
    'fulfillment_label', 'Shipping',
    'shipping_fee_cents', 0,
    'promo_code', null,
    'promo_codes_json', '[]'::jsonb,
    'applied_promotions_json', '[]'::jsonb,
    'fee_plan_key', 'standard',
    'fee_bps', 500,
    'fee_fixed_cents', 0,
    'item_total_cents', 2500,
    'platform_fee_cents', 125,
    'attribution_json', '{}'::jsonb,
    'items', jsonb_build_array(jsonb_build_object(
      'productId', '${ids.manifestProduct}',
      'variantId', '${ids.manifestVariant}',
      'quantity', 1,
      'variantLabel', 'Blue',
      'productTitle', 'Digital set',
      'productType', 'digital',
      'unitPriceCents', 2500
    )),
    'digital_consent_version', '${DIGITAL_PRODUCT_CONFIG.consentVersion}',
    'digital_consent_accepted_at', '2026-08-13T04:00:00Z',
    'digital_license_version', '${DIGITAL_PRODUCT_CONFIG.licenseVersion}',
    'checkout_mode', 'stub',
    'stripe_account_id_snapshot', null,
    'tax_collection_mode_snapshot', 'seller_attested_no_tax',
    'status', 'pending'
  )`;

  it("serializes concurrent double submits to one checkout row", async () => {
    const attemptKey = "018f6fc1-8adc-7f43-8000-000000000101";
    const fingerprint = "a".repeat(64);
    const statement = `select public.create_or_reuse_storefront_checkout_attempt(
      '${ids.manifestStore}', '${attemptKey}', '${fingerprint}', ${checkoutJson}
    )`;
    const [first, second] = await Promise.all([
      runSqlAsync("full_chain", statement, "checkout-attempt-a"),
      runSqlAsync("full_chain", statement, "checkout-attempt-b"),
    ]);
    const firstResult = JSON.parse(first) as { id: string };
    const secondResult = JSON.parse(second) as { id: string };

    expect(secondResult.id).toBe(firstResult.id);
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.storefront_checkout_sessions
         where store_id = '${ids.manifestStore}' and checkout_attempt_key = '${attemptKey}'`,
      ),
    ).toBe("1");
  });

  it("rejects the same attempt key when the canonical request fingerprint changes", () => {
    const attemptKey = "018f6fc1-8adc-7f43-8000-000000000102";
    runSql(
      "full_chain",
      `select public.create_or_reuse_storefront_checkout_attempt(
        '${ids.manifestStore}', '${attemptKey}', '${"b".repeat(64)}', ${checkoutJson}
      )`,
    );

    expectRejected(
      "full_chain",
      `select public.create_or_reuse_storefront_checkout_attempt(
        '${ids.manifestStore}', '${attemptKey}', '${"c".repeat(64)}', ${checkoutJson}
      )`,
    );
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.storefront_checkout_sessions
         where store_id = '${ids.manifestStore}' and checkout_attempt_key = '${attemptKey}'`,
      ),
    ).toBe("1");
  });

  it("binds one Stripe session idempotently and rejects replacement", () => {
    const attemptKey = "018f6fc1-8adc-7f43-8000-000000000103";
    const checkout = JSON.parse(
      runSql(
        "full_chain",
        `select public.create_or_reuse_storefront_checkout_attempt(
          '${ids.manifestStore}', '${attemptKey}', '${"d".repeat(64)}', ${checkoutJson}
        )`,
      ),
    ) as { id: string };
    const bind = `select public.bind_storefront_checkout_stripe_session(
      '${checkout.id}', '${ids.manifestStore}', 'cs_test_recoverable',
      'https://checkout.stripe.com/c/pay/cs_test_recoverable'
    )`;

    expect(JSON.parse(runSql("full_chain", bind))).toMatchObject({
      id: checkout.id,
      stripe_checkout_session_id: "cs_test_recoverable",
      stripe_checkout_url: "https://checkout.stripe.com/c/pay/cs_test_recoverable",
      status: "pending",
    });
    expect(JSON.parse(runSql("full_chain", bind))).toMatchObject({ id: checkout.id });
    expectRejected(
      "full_chain",
      `select public.bind_storefront_checkout_stripe_session(
        '${checkout.id}', '${ids.manifestStore}', 'cs_test_other',
        'https://checkout.stripe.com/c/pay/cs_test_other'
      )`,
    );
  });

  it("keeps attempt creation and Stripe binding service-role-only", () => {
    expect(
      runSql(
        "full_chain",
        `select
          has_function_privilege('anon', 'public.create_or_reuse_storefront_checkout_attempt(uuid,text,text,jsonb)', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.create_or_reuse_storefront_checkout_attempt(uuid,text,text,jsonb)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.create_or_reuse_storefront_checkout_attempt(uuid,text,text,jsonb)', 'execute')::text`,
      ),
    ).toBe("false:false:true");
    expect(
      runSql(
        "full_chain",
        `select
          has_function_privilege('anon', 'public.get_storefront_checkout_attempt(uuid,text,text)', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.get_storefront_checkout_attempt(uuid,text,text)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.get_storefront_checkout_attempt(uuid,text,text)', 'execute')::text`,
      ),
    ).toBe("false:false:true");
    expect(
      runSql(
        "full_chain",
        `select
          has_function_privilege('anon', 'public.bind_storefront_checkout_stripe_session(uuid,uuid,text,text)', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.bind_storefront_checkout_stripe_session(uuid,uuid,text,text)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.bind_storefront_checkout_stripe_session(uuid,uuid,text,text)', 'execute')::text`,
      ),
    ).toBe("false:false:true");
  });

  it("creates one stub order from the immutable checkout snapshot under concurrent retries", async () => {
    const attemptKey = "018f6fc1-8adc-7f43-8000-000000000104";
    const fingerprint = "e".repeat(64);
    const paymentRef = "stub_pi_018f6fc18adc7f438000000000000104";
    const checkout = JSON.parse(
      runSql(
        "full_chain",
        `select public.create_or_reuse_storefront_checkout_attempt(
          '${ids.manifestStore}', '${attemptKey}', '${fingerprint}',
          jsonb_build_object(
            'store_slug', 'manifest-store',
            'customer_email', 'snapshot@example.test',
            'customer_first_name', 'Snapshot',
            'customer_last_name', 'Buyer',
            'customer_phone', '555-0199',
            'customer_note', 'Persist this note',
            'fulfillment_method', 'shipping',
            'fulfillment_label', 'Archived shipping option',
            'shipping_fee_cents', 321,
            'promo_code', 'SNAPSHOT',
            'promo_codes_json', '["SNAPSHOT"]'::jsonb,
            'fee_plan_key', 'standard',
            'fee_bps', 777,
            'fee_fixed_cents', 12,
            'item_total_cents', 1234,
            'platform_fee_cents', 108,
            'attribution_json', '{}'::jsonb,
            'items', jsonb_build_array(jsonb_build_object(
              'productId', '${ids.manifestPhysicalProduct}',
              'variantId', '${ids.manifestPhysicalVariant}',
              'quantity', 1,
              'variantLabel', 'Snapshot oak',
              'productTitle', 'Snapshot frame',
              'productType', 'physical',
              'unitPriceCents', 1500
            )),
            'digital_consent_version', null,
            'digital_consent_accepted_at', null,
            'digital_license_version', null,
            'checkout_mode', 'stub',
            'stripe_account_id_snapshot', null,
            'tax_collection_mode_snapshot', 'seller_attested_no_tax',
            'applied_promotions_json', '[]'::jsonb,
            'status', 'pending'
          )
        )`,
      ),
    ) as { id: string };
    const inventoryBefore = Number(
      runSql(
        "full_chain",
        `select inventory_qty from public.product_variants where id = '${ids.manifestPhysicalVariant}'`,
      ),
    );

    runSql(
      "full_chain",
      `update public.product_variants
       set price_cents = 9999, status = 'archived'
       where id = '${ids.manifestPhysicalVariant}';
       update public.products
       set status = 'archived'
       where id = '${ids.manifestPhysicalProduct}'`,
    );

    const statement = `select row_to_json(result) from public.stub_checkout_create_paid_order_with_manifest(
      'manifest-store', 'changed@example.test', null,
      jsonb_build_array(jsonb_build_object(
        'productId', '${ids.manifestPhysicalProduct}',
        'variantId', '${ids.manifestPhysicalVariant}',
        'quantity', 99,
        'unitPriceCents', 9999
      )),
      '${paymentRef}', 9999, 'CHANGED', '${checkout.id}', null
    ) result`;
    const [first, second] = await Promise.all([
      runSqlAsync("full_chain", statement, "stub-attempt-a"),
      runSqlAsync("full_chain", statement, "stub-attempt-b"),
    ]);
    const firstResult = JSON.parse(first) as { order_id: string };
    const secondResult = JSON.parse(second) as { order_id: string };

    expect(secondResult.order_id).toBe(firstResult.order_id);
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.orders where stripe_payment_intent_id = '${paymentRef}'`,
      ),
    ).toBe("1");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.inventory_movements where order_id = '${firstResult.order_id}'`,
      ),
    ).toBe("1");
    expect(
      Number(
        runSql(
          "full_chain",
          `select inventory_qty from public.product_variants where id = '${ids.manifestPhysicalVariant}'`,
        ),
      ),
    ).toBe(inventoryBefore - 1);
    expect(
      runSql(
        "full_chain",
        `select placed_order.customer_email || ':' || placed_order.customer_first_name || ':' || placed_order.customer_last_name || ':' ||
          placed_order.shipping_fee_cents::text || ':' || placed_order.subtotal_cents::text || ':' || placed_order.discount_cents::text || ':' ||
          placed_order.total_cents::text || ':' || fees.fee_bps::text || ':' || fees.platform_fee_cents::text || ':' || placed_order.promo_code
         from public.orders placed_order
         join public.order_fee_breakdowns fees on fees.order_id = placed_order.id
         where placed_order.id = '${firstResult.order_id}'`,
      ),
    ).toBe("snapshot@example.test:Snapshot:Buyer:321:1500:266:1555:777:108:SNAPSHOT");
    expect(
      runSql(
        "full_chain",
        `select unit_price_cents::text || ':' || quantity::text || ':' || variant_label
         from public.order_items where order_id = '${firstResult.order_id}'`,
      ),
    ).toBe("1500:1:Snapshot oak");
    runSql(
      "full_chain",
      `update public.product_variants
       set price_cents = 1500, status = 'active'
       where id = '${ids.manifestPhysicalVariant}';
       update public.products
       set status = 'active'
       where id = '${ids.manifestPhysicalProduct}'`,
    );
  });
});

describe("digital checkout composition database contract", () => {
  function buildAttemptStatement({
    attemptSuffix,
    fingerprintCharacter,
    composition,
    fulfillmentMethod,
    customerPhone,
    items,
    digitalPolicySql,
  }: {
    attemptSuffix: string;
    fingerprintCharacter: string;
    composition: "digital_only" | "physical_only" | "mixed";
    fulfillmentMethod: "digital_delivery" | "shipping";
    customerPhone: string | null;
    items: string;
    digitalPolicySql?: string;
  }) {
    const resolvedDigitalPolicySql = digitalPolicySql ?? (
      composition === "physical_only"
        ? ""
        : `,
            'digital_consent_version', '${DIGITAL_PRODUCT_CONFIG.consentVersion}',
            'digital_consent_accepted_at', '2026-08-13T04:00:00Z',
            'digital_license_version', '${DIGITAL_PRODUCT_CONFIG.licenseVersion}'`
    );

    return `set role service_role;
        select public.create_or_reuse_storefront_checkout_attempt(
          '${ids.manifestStore}',
          '018f6fc1-8adc-7f43-8000-${attemptSuffix}',
          '${fingerprintCharacter.repeat(64)}',
          jsonb_build_object(
            'store_slug', 'manifest-store',
            'customer_email', 'composition@example.test',
            'customer_first_name', 'Composition',
            'customer_last_name', 'Buyer',
            'customer_phone', ${customerPhone === null ? "null" : `'${customerPhone}'`},
            'fulfillment_method', '${fulfillmentMethod}',
            'fulfillment_label', '${fulfillmentMethod === "digital_delivery" ? "Digital delivery" : "Shipping"}',
            'shipping_fee_cents', ${fulfillmentMethod === "digital_delivery" ? 0 : 700},
            'promo_codes_json', '[]'::jsonb,
            'applied_promotions_json', '[]'::jsonb,
            'fee_plan_key', 'standard',
            'fee_bps', 500,
            'fee_fixed_cents', 0,
            'item_total_cents', 4000,
            'platform_fee_cents', 200,
            'attribution_json', '{}'::jsonb,
            'items', ${items},
            'checkout_composition', '${composition}',
            'checkout_mode', 'stub',
            'tax_collection_mode_snapshot', 'seller_attested_no_tax'${resolvedDigitalPolicySql},
            'status', 'pending'
          )
        );
        reset role`;
  }

  function createAttempt(input: Parameters<typeof buildAttemptStatement>[0]) {
    return JSON.parse(runSql("full_chain", buildAttemptStatement(input))) as {
      id: string;
      checkout_composition: string;
    };
  }

  const digitalItem = (quantity = 1) => `jsonb_build_object(
    'productId', '${ids.manifestProduct}',
    'variantId', '${ids.manifestVariant}',
    'quantity', ${quantity},
    'variantLabel', 'Blue',
    'productTitle', 'Digital set',
    'productType', 'digital',
    'unitPriceCents', 2500
  )`;
  const physicalItem = (quantity = 1) => `jsonb_build_object(
    'productId', '${ids.manifestPhysicalProduct}',
    'variantId', '${ids.manifestPhysicalVariant}',
    'quantity', ${quantity},
    'variantLabel', 'Oak',
    'productTitle', 'Frame',
    'productType', 'physical',
    'unitPriceCents', 1500
  )`;

  it("finalizes a promoted checkout and records its redemption exactly once", () => {
    const promotionId = "d2000000-0000-4000-8000-000000000001";
    const checkout = createAttempt({
      attemptSuffix: "000000000699",
      fingerprintCharacter: "f",
      composition: "physical_only",
      fulfillmentMethod: "shipping",
      customerPhone: "555-0199",
      items: `jsonb_build_array(${physicalItem()})`,
    });

    runSql(
      "full_chain",
      `insert into public.promotions(
         id, store_id, code, discount_type, discount_value, starts_at,
         is_active, times_redeemed
       ) values (
         '${promotionId}', '${ids.manifestStore}', 'BESTIE20', 'percent', 20,
         now() - interval '1 day', true, 0
       );
       update public.storefront_checkout_sessions
       set promo_code = 'BESTIE20',
           promo_codes_json = '["BESTIE20"]'::jsonb,
           applied_promotions_json = jsonb_build_array(jsonb_build_object(
             'promotionId', '${promotionId}', 'code', 'BESTIE20'
           )),
           item_total_cents = 1200,
           platform_fee_cents = 60,
           stripe_payment_intent_id = 'pi_promoted_checkout_regression'
       where id = '${checkout.id}'`,
    );

    const firstOrderId = runSql(
      "full_chain",
      `set role service_role;
       select order_id from public.stub_checkout_create_paid_order_with_manifest(
         'manifest-store', 'composition@example.test', null, '[]'::jsonb,
         'pi_promoted_checkout_regression', 300, 'BESTIE20', '${checkout.id}', null
       );
       reset role`,
    );
    const replayOrderId = runSql(
      "full_chain",
      `set role service_role;
       select order_id from public.stub_checkout_create_paid_order_with_manifest(
         'manifest-store', 'composition@example.test', null, '[]'::jsonb,
         'pi_promoted_checkout_regression', 300, 'BESTIE20', '${checkout.id}', null
       );
       reset role`,
    );

    expect(replayOrderId).toBe(firstOrderId);
    expect(
      runSql(
        "full_chain",
        `select status || ':' || total_cents::text || ':' || promo_code
         from public.orders where id = '${firstOrderId}'`,
      ),
    ).toBe("paid:1900:BESTIE20");
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' || max(times_redeemed)::text
         from public.promotion_redemptions redemption
         join public.promotions promotion on promotion.id = redemption.promotion_id
         where redemption.order_id = '${firstOrderId}'
           and redemption.promotion_id = '${promotionId}'`,
      ),
    ).toBe("1:1");
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' || max(platform_fee_cents)::text
         from public.order_fee_breakdowns where order_id = '${firstOrderId}'`,
      ),
    ).toBe("1:60");
    expect(
      runSql(
        "full_chain",
        `select count(*)::text || ':' || sum(delta_qty)::text
         from public.inventory_movements where order_id = '${firstOrderId}'`,
      ),
    ).toBe("1:-1");
  });

  it("rejects direct digital and mixed attempts without the configured consent and license snapshots", () => {
    expectRejected("full_chain", buildAttemptStatement({
      attemptSuffix: "000000000616",
      fingerprintCharacter: "6",
      composition: "digital_only",
      fulfillmentMethod: "digital_delivery",
      customerPhone: null,
      items: `jsonb_build_array(${digitalItem()})`,
      digitalPolicySql: ""
    }));
    expectRejected("full_chain", buildAttemptStatement({
      attemptSuffix: "000000000617",
      fingerprintCharacter: "7",
      composition: "mixed",
      fulfillmentMethod: "shipping",
      customerPhone: "555-0117",
      items: `jsonb_build_array(${digitalItem()}, ${physicalItem()})`,
      digitalPolicySql: `,
        'digital_consent_version', '${DIGITAL_PRODUCT_CONFIG.consentVersion}',
        'digital_consent_accepted_at', '2026-08-13T04:00:00Z',
        'digital_license_version', 'wrong-license-v1'`
    }));
    expectRejected("full_chain", buildAttemptStatement({
      attemptSuffix: "000000000620",
      fingerprintCharacter: "a",
      composition: "digital_only",
      fulfillmentMethod: "digital_delivery",
      customerPhone: null,
      items: `jsonb_build_array(${digitalItem()})`,
      digitalPolicySql: `,
        'digital_consent_version', 'wrong-consent-v1',
        'digital_consent_accepted_at', '2026-08-13T04:00:00Z',
        'digital_license_version', '${DIGITAL_PRODUCT_CONFIG.licenseVersion}'`
    }));
    expectRejected("full_chain", buildAttemptStatement({
      attemptSuffix: "000000000621",
      fingerprintCharacter: "b",
      composition: "mixed",
      fulfillmentMethod: "shipping",
      customerPhone: "555-0121",
      items: `jsonb_build_array(${digitalItem()}, ${physicalItem()})`,
      digitalPolicySql: `,
        'digital_consent_version', '${DIGITAL_PRODUCT_CONFIG.consentVersion}',
        'digital_consent_accepted_at', now() + interval '1 day',
        'digital_license_version', '${DIGITAL_PRODUCT_CONFIG.licenseVersion}'`
    }));
  });

  it("derives digital policy requirements from catalog identity instead of forged item labels", () => {
    expectRejected(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, items, checkout_composition,
         fulfillment_method, fulfillment_label, shipping_fee_cents, checkout_mode,
         tax_collection_mode_snapshot, applied_promotions_json, status
       ) values (
         '42000000-0000-4000-8000-000000000622', '${ids.manifestStore}',
         'manifest-store', 'forged-label@example.test',
         jsonb_build_array(jsonb_build_object(
           'productId', '${ids.manifestProduct}',
           'variantId', '${ids.manifestVariant}',
           'quantity', 1,
           'productType', 'physical',
           'unitPriceCents', 2500
         )),
         'physical_only', 'shipping', 'Shipping', 0, 'stub',
         'seller_attested_no_tax', '[]'::jsonb, 'pending'
       )`,
    );

    expectRejected(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, items, checkout_composition, status
       ) values (
         '42000000-0000-4000-8000-000000000623', '${ids.manifestStore}',
         'manifest-store', 'mismatch@example.test',
         jsonb_build_array(jsonb_build_object(
           'productId', '${ids.manifestProduct}',
           'variantId', '${ids.manifestPhysicalVariant}',
           'quantity', 1,
           'productType', 'physical',
           'unitPriceCents', 1500
         )),
         'pending'
       )`,
    );
  });

  it("rejects catalog type and authoritative composition mismatches even with valid digital policy", () => {
    expectRejected(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, items, checkout_composition,
         digital_consent_version, digital_consent_accepted_at,
         digital_license_version, status
       ) values (
         '42000000-0000-4000-8000-000000000624', '${ids.manifestStore}',
         'manifest-store', 'forged-policy@example.test',
         jsonb_build_array(jsonb_build_object(
           'productId', '${ids.manifestProduct}',
           'variantId', '${ids.manifestVariant}',
           'quantity', 1, 'productType', 'physical', 'unitPriceCents', 2500
         )),
         'physical_only', '${DIGITAL_PRODUCT_CONFIG.consentVersion}', now(),
         '${DIGITAL_PRODUCT_CONFIG.licenseVersion}', 'pending'
       )`,
    );

    expectRejected(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, items, checkout_composition,
         digital_consent_version, digital_consent_accepted_at,
         digital_license_version, status
       ) values (
         '42000000-0000-4000-8000-000000000625', '${ids.manifestStore}',
         'manifest-store', 'wrong-composition@example.test',
         jsonb_build_array(${digitalItem()}),
         'physical_only', '${DIGITAL_PRODUCT_CONFIG.consentVersion}', now(),
         '${DIGITAL_PRODUCT_CONFIG.licenseVersion}', 'pending'
       )`,
    );

    expectRejected(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, items, checkout_composition, status
       ) values (
         '42000000-0000-4000-8000-000000000626', '${ids.manifestStore}',
         'manifest-store', 'wrong-physical-composition@example.test',
         jsonb_build_array(${physicalItem()}), 'digital_only', 'pending'
       )`,
    );
  });

  it("derives physical-only composition for legacy writers while preserving legacy null snapshots", () => {
    expect(runSql(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, items, checkout_composition, status
       ) values (
         '42000000-0000-4000-8000-000000000627', '${ids.manifestStore}',
         'manifest-store', 'new-null@example.test',
         jsonb_build_array(${physicalItem()}), null, 'pending'
       ) returning checkout_composition`,
    )).toBe("physical_only");

    expect(runSql(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, items, checkout_composition, status
       ) values (
         '42000000-0000-4000-8000-000000000629', '${ids.manifestStore}',
         'manifest-store', 'legacy-shape@example.test',
         jsonb_build_array(jsonb_build_object(
           'productId', '${ids.manifestPhysicalProduct}',
           'variantId', '${ids.manifestPhysicalVariant}',
           'quantity', 1,
           'variantLabel', 'Oak',
           'productTitle', 'Frame',
           'unitPriceCents', 1500
         )), null, 'pending'
       ) returning checkout_composition`,
    )).toBe("physical_only");

    expect(runSql(
      "full_chain",
      `update public.storefront_checkout_sessions
       set digital_consent_version = 'legacy-maintenance'
       where id = '${ids.legacyNullCheckout}'
       returning coalesce(checkout_composition, 'legacy-null')`,
    )).toBe("legacy-null");
  });

  it("still requires explicit composition and product type snapshots for digital items", () => {
    expectRejected(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, items, checkout_composition, status
       ) values (
         '42000000-0000-4000-8000-000000000630', '${ids.manifestStore}',
         'manifest-store', 'digital-null-composition@example.test',
         jsonb_build_array(${digitalItem()}), null, 'pending'
       )`,
    );

    expectRejected(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, items, checkout_composition, status
       ) values (
         '42000000-0000-4000-8000-000000000631', '${ids.manifestStore}',
         'manifest-store', 'digital-missing-type@example.test',
         jsonb_build_array(jsonb_build_object(
           'productId', '${ids.manifestProduct}',
           'variantId', '${ids.manifestVariant}',
           'quantity', 1,
           'variantLabel', 'Blue',
           'productTitle', 'Digital set',
           'unitPriceCents', 2500
         )), 'digital_only', 'pending'
       )`,
    );
  });

  it("accepts configured digital policy snapshots while leaving physical-only attempts unaffected", () => {
    expect(createAttempt({
      attemptSuffix: "000000000618",
      fingerprintCharacter: "8",
      composition: "digital_only",
      fulfillmentMethod: "digital_delivery",
      customerPhone: null,
      items: `jsonb_build_array(${digitalItem()})`
    }).checkout_composition).toBe("digital_only");
    expect(createAttempt({
      attemptSuffix: "000000000619",
      fingerprintCharacter: "9",
      composition: "physical_only",
      fulfillmentMethod: "shipping",
      customerPhone: "555-0119",
      items: `jsonb_build_array(${physicalItem()})`
    }).checkout_composition).toBe("physical_only");

    expect(runSql(
      "full_chain",
      `insert into public.storefront_checkout_sessions(
         id, store_id, store_slug, customer_email, items, checkout_composition, status
       ) values (
         '42000000-0000-4000-8000-000000000619', '${ids.manifestStore}',
         'manifest-store', 'legacy-physical@example.test',
         jsonb_build_array(${physicalItem()}), 'physical_only', 'pending'
       ) returning id`,
    )).toBe("42000000-0000-4000-8000-000000000619");
  });

  it("preserves a pre-migration digital attempt and resumes it without mutable revalidation", () => {
    const retry = JSON.parse(runSql(
      "full_chain",
      `set role service_role;
       select public.create_or_reuse_storefront_checkout_attempt(
         '${ids.policyUpgradeStore}', '018f6fc1-8adc-7f43-8000-000000000641',
         '${"c".repeat(64)}', '{}'::jsonb
       );
       reset role`,
    )) as {
      id: string;
      created: boolean;
      checkout_composition: string;
      digital_consent_version: string | null;
    };

    expect(retry).toMatchObject({
      id: ids.policyUpgradeCheckout,
      created: false,
      checkout_composition: "digital_only",
      digital_consent_version: null
    });
  });

  it("keeps digital policy configuration private and aligned with application defaults", () => {
    expect(runSql(
      "full_chain",
      `select consent_version || ':' || license_version
       from public.digital_checkout_policy_versions where singleton = true`,
    )).toBe(`${DIGITAL_PRODUCT_CONFIG.consentVersion}:${DIGITAL_PRODUCT_CONFIG.licenseVersion}`);
    expect(runSql(
      "full_chain",
      `select access_link_ttl_seconds::text
       from public.digital_checkout_policy_versions where singleton = true`,
    )).toBe(String(DIGITAL_PRODUCT_CONFIG.accessLinkTtlHours * 60 * 60));
    expect(runSql(
      "full_chain",
      `select
        has_table_privilege('anon', 'public.digital_checkout_policy_versions', 'select')::text || ':' ||
        has_table_privilege('authenticated', 'public.digital_checkout_policy_versions', 'select')::text || ':' ||
        has_function_privilege('service_role', 'public.create_or_reuse_storefront_checkout_attempt(uuid,text,text,jsonb)', 'execute')::text`,
    )).toBe("false:false:true");
  });

  it("finalizes a zero-inventory digital-only order without inventory mutation", () => {
    runSql(
      "full_chain",
      `update public.product_variants set inventory_qty = 0 where id = '${ids.manifestVariant}'`,
    );
    const checkout = createAttempt({
      attemptSuffix: "000000000611",
      fingerprintCharacter: "1",
      composition: "digital_only",
      fulfillmentMethod: "digital_delivery",
      customerPhone: null,
      items: `jsonb_build_array(${digitalItem()})`,
    });

    const result = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(result) from public.stub_checkout_create_paid_order_with_manifest(
          'manifest-store', 'ignored@example.test', null, '[]'::jsonb,
          'stub_pi_composition_digital', 0, null, '${checkout.id}', null
        ) result`,
      ),
    ) as { order_id: string };

    expect(
      runSql(
        "full_chain",
        `select inventory_qty::text from public.product_variants where id = '${ids.manifestVariant}'`,
      ),
    ).toBe("0");
    expect(
      runSql(
        "full_chain",
        `select count(*) from public.inventory_movements where order_id = '${result.order_id}'`,
      ),
    ).toBe("0");
    expect(
      runSql(
        "full_chain",
        `select product_type || ':' || quantity::text from public.order_items where order_id = '${result.order_id}'`,
      ),
    ).toBe("digital:1");
    expect(
      runSql(
        "full_chain",
        `select fulfillment_method || ':' || coalesce(customer_phone, 'null') || ':' || shipping_fee_cents::text
         from public.orders where id = '${result.order_id}'`,
      ),
    ).toBe("digital_delivery:null:0");
  });

  it("mutates inventory only for the physical line in a mixed order", () => {
    runSql(
      "full_chain",
      `update public.product_variants set inventory_qty = 0 where id = '${ids.manifestVariant}';
       update public.product_variants set inventory_qty = 10 where id = '${ids.manifestPhysicalVariant}'`,
    );
    const checkout = createAttempt({
      attemptSuffix: "000000000612",
      fingerprintCharacter: "2",
      composition: "mixed",
      fulfillmentMethod: "shipping",
      customerPhone: "555-0112",
      items: `jsonb_build_array(${digitalItem()}, ${physicalItem(2)})`,
    });
    const result = JSON.parse(
      runSql(
        "full_chain",
        `select row_to_json(result) from public.stub_checkout_create_paid_order_with_manifest(
          'manifest-store', 'ignored@example.test', null, '[]'::jsonb,
          'stub_pi_composition_mixed', 0, null, '${checkout.id}', null
        ) result`,
      ),
    ) as { order_id: string };

    expect(
      runSql(
        "full_chain",
        `select inventory_qty::text from public.product_variants where id = '${ids.manifestVariant}'`,
      ),
    ).toBe("0");
    expect(
      runSql(
        "full_chain",
        `select inventory_qty::text from public.product_variants where id = '${ids.manifestPhysicalVariant}'`,
      ),
    ).toBe("8");
    expect(
      runSql(
        "full_chain",
        `select count(*) || ':' || (array_agg(product_variant_id order by product_variant_id))[1]::text || ':' || sum(delta_qty)::text
         from public.inventory_movements where order_id = '${result.order_id}'`,
      ),
    ).toBe(`1:${ids.manifestPhysicalVariant}:-2`);
    expect(
      runSql(
        "full_chain",
        `select string_agg(product_type || ':' || quantity::text, ',' order by product_type)
         from public.order_items where order_id = '${result.order_id}'`,
      ),
    ).toBe("digital:1,physical:2");
  });

  it("rejects invalid digital quantities and forged product type snapshots", () => {
    expectRejected(
      "full_chain",
      `select public.create_or_reuse_storefront_checkout_attempt(
        '${ids.manifestStore}', '018f6fc1-8adc-7f43-8000-000000000613', '${"3".repeat(64)}',
        jsonb_build_object(
          'store_slug', 'manifest-store', 'customer_email', 'bad@example.test',
          'items', jsonb_build_array(${digitalItem(2)}),
          'checkout_composition', 'digital_only', 'fulfillment_method', 'digital_delivery',
          'shipping_fee_cents', 0, 'checkout_mode', 'stub',
          'tax_collection_mode_snapshot', 'seller_attested_no_tax',
          'applied_promotions_json', '[]'::jsonb, 'status', 'pending'
        )
      )`,
    );
    expectRejected(
      "full_chain",
      `select public.create_or_reuse_storefront_checkout_attempt(
        '${ids.manifestStore}', '018f6fc1-8adc-7f43-8000-000000000614', '${"4".repeat(64)}',
        jsonb_build_object(
          'store_slug', 'manifest-store', 'customer_email', 'bad@example.test',
          'items', jsonb_build_array(jsonb_build_object(
            'productId', '${ids.manifestProduct}', 'variantId', '${ids.manifestVariant}',
            'quantity', 1, 'productType', 'physical', 'unitPriceCents', 2500
          )),
          'checkout_composition', 'physical_only', 'fulfillment_method', 'shipping',
          'shipping_fee_cents', 0, 'checkout_mode', 'stub',
          'tax_collection_mode_snapshot', 'seller_attested_no_tax',
          'applied_promotions_json', '[]'::jsonb, 'status', 'pending'
        )
      )`,
    );
  });

  it("keeps item types and composition immutable after attempt creation", () => {
    const checkout = createAttempt({
      attemptSuffix: "000000000615",
      fingerprintCharacter: "5",
      composition: "physical_only",
      fulfillmentMethod: "shipping",
      customerPhone: "555-0115",
      items: `jsonb_build_array(${physicalItem()})`,
    });

    expectRejected(
      "full_chain",
      `update public.storefront_checkout_sessions
       set checkout_composition = 'digital_only', items = jsonb_build_array(${digitalItem()})
       where id = '${checkout.id}'`,
    );
  });
});

describe("authenticated customer cart repair", () => {
  it("transactionally persists only active exact selections with current digital quantities", () => {
    runSql(
      "full_chain",
      `insert into public.products(
         id, store_id, title, description, price_cents, inventory_qty, status, product_type
       ) values
         ('${ids.cartChangedProduct}', '${ids.manifestStore}', 'Changed cart item', '', 1200, 5, 'active', 'physical'),
         ('${ids.cartArchivedProduct}', '${ids.manifestStore}', 'Archived cart item', '', 1300, 5, 'active', 'physical');
       insert into public.product_variants(
         id, store_id, product_id, price_cents, inventory_qty, is_default, status
       ) values
         ('${ids.cartChangedVariant}', '${ids.manifestStore}', '${ids.cartChangedProduct}', 1200, 5, true, 'active'),
         ('${ids.cartArchivedVariant}', '${ids.manifestStore}', '${ids.cartArchivedProduct}', 1300, 5, true, 'active');
       insert into public.customer_carts(id, user_id, store_id, status)
       values (
         '${ids.cartRepairCart}', '00000000-0000-4000-8000-000000000011',
         '${ids.manifestStore}', 'active'
       );
       insert into public.customer_cart_items(
         cart_id, product_id, product_variant_id, quantity, unit_price_snapshot_cents
       ) values
         ('${ids.cartRepairCart}', '${ids.manifestProduct}', '${ids.manifestVariant}', 9, 999),
         ('${ids.cartRepairCart}', '${ids.cartChangedProduct}', '${ids.cartChangedVariant}', 7, 999),
         ('${ids.cartRepairCart}', '${ids.cartArchivedProduct}', '${ids.cartArchivedVariant}', 3, 999),
         ('${ids.cartRepairCart}', '${ids.manifestProduct}', '${ids.cartChangedVariant}', 2, 999);
       insert into public.digital_product_assets(
         id, store_id, product_id, product_variant_id, label, active
       ) values (
         '${ids.cartChangedAsset}', '${ids.manifestStore}', '${ids.cartChangedProduct}',
         null, 'Changed product file', true
       );
       insert into public.digital_product_asset_versions(
         id, asset_id, version_number, storage_path, customer_filename,
         mime_type, byte_size, checksum_sha256, status
       ) values (
         '${ids.cartChangedVersion}', '${ids.cartChangedAsset}', 1,
         '${ids.manifestStore}/${ids.cartChangedProduct}/${ids.cartChangedAsset}/v1/changed.pdf',
         'changed.pdf', 'application/pdf', 10, repeat('5', 64), 'ready'
       );
       insert into public.digital_product_previews(
         product_id, source_asset_version_id, public_preview_path, status
       ) values (
         '${ids.cartChangedProduct}', '${ids.cartChangedVersion}',
         '${ids.manifestStore}/${ids.cartChangedProduct}/preview.jpg', 'ready'
       );
       update public.products
       set product_type = 'digital',
           digital_rights_affirmed_at = now(),
           digital_rights_affirmed_by_user_id = '00000000-0000-4000-8000-000000000011'
       where id = '${ids.cartChangedProduct}';
       update public.product_variants set status = 'archived'
       where id = '${ids.cartArchivedVariant}';
       create or replace function auth.uid() returns uuid language sql stable
       as 'select ''00000000-0000-4000-8000-000000000011''::uuid';`,
    );

    const repaired = runSql(
      "full_chain",
      `set role authenticated;
       select string_agg(
         product_id::text || ':' || product_variant_id::text || ':' || quantity::text,
         ',' order by product_id
       ) from public.repair_authenticated_customer_cart('${ids.cartRepairCart}');
       reset role`,
    );

    expect(repaired).toBe(
      `${ids.manifestProduct}:${ids.manifestVariant}:1,` +
      `${ids.cartChangedProduct}:${ids.cartChangedVariant}:1`,
    );
    expect(runSql(
      "full_chain",
      `select string_agg(
         product_id::text || ':' || product_variant_id::text || ':' || quantity::text || ':' || unit_price_snapshot_cents::text,
         ',' order by product_id
       ) from public.customer_cart_items where cart_id = '${ids.cartRepairCart}'`,
    )).toBe(
      `${ids.manifestProduct}:${ids.manifestVariant}:1:2500,` +
      `${ids.cartChangedProduct}:${ids.cartChangedVariant}:1:1200`,
    );
  });

  it("limits every cart mutation boundary to authenticated customers", () => {
    expect(runSql(
      "full_chain",
      `select
         has_function_privilege('anon', 'public.repair_authenticated_customer_cart(uuid)', 'execute')::text || ':' ||
         has_function_privilege('authenticated', 'public.repair_authenticated_customer_cart(uuid)', 'execute')::text || ':' ||
         has_function_privilege('service_role', 'public.repair_authenticated_customer_cart(uuid)', 'execute')::text || ':' ||
         has_function_privilege('anon', 'public.replace_authenticated_customer_cart_items(uuid,jsonb)', 'execute')::text || ':' ||
         has_function_privilege('authenticated', 'public.replace_authenticated_customer_cart_items(uuid,jsonb)', 'execute')::text || ':' ||
         has_function_privilege('service_role', 'public.replace_authenticated_customer_cart_items(uuid,jsonb)', 'execute')::text || ':' ||
         has_function_privilege('anon', 'public.clear_authenticated_customer_cart(uuid)', 'execute')::text || ':' ||
         has_function_privilege('authenticated', 'public.clear_authenticated_customer_cart(uuid)', 'execute')::text || ':' ||
         has_function_privilege('service_role', 'public.clear_authenticated_customer_cart(uuid)', 'execute')::text`,
    )).toBe("false:true:false:false:true:false:false:true:false");
    expect(runSql(
      "full_chain",
      `select
         has_table_privilege('authenticated', 'public.customer_cart_items', 'insert')::text || ':' ||
         has_table_privilege('authenticated', 'public.customer_cart_items', 'update')::text || ':' ||
         has_table_privilege('authenticated', 'public.customer_cart_items', 'delete')::text || ':' ||
         has_table_privilege('service_role', 'public.customer_cart_items', 'insert')::text || ':' ||
         has_table_privilege('service_role', 'public.customer_cart_items', 'update')::text || ':' ||
         has_table_privilege('service_role', 'public.customer_cart_items', 'delete')::text`,
    )).toBe("false:false:false:false:false:false");
  });

  it("does not let an authenticated customer mutate another customer's cart", () => {
    runSql(
      "full_chain",
      `create or replace function auth.uid() returns uuid language sql stable
       as 'select ''00000000-0000-4000-8000-000000000099''::uuid';`,
    );

    expect(runSql(
      "full_chain",
      `set role authenticated;
       select count(*)::text
       from public.repair_authenticated_customer_cart('${ids.cartRepairCart}');
       reset role`,
    )).toBe("0");
    expect(runSql(
      "full_chain",
      `set role authenticated;
       select public.replace_authenticated_customer_cart_items(
         '${ids.cartRepairCart}', '[]'::jsonb
       )::text;
       reset role`,
    )).toBe("false");
    expect(runSql(
      "full_chain",
      `set role authenticated;
       select public.clear_authenticated_customer_cart('${ids.cartRepairCart}')::text;
       reset role`,
    )).toBe("false");
    expectRejected(
      "full_chain",
      `set role authenticated;
       delete from public.customer_cart_items
       where cart_id = '${ids.cartRepairCart}'`,
    );

    runSql(
      "full_chain",
      `create or replace function auth.uid() returns uuid language sql stable
       as 'select ''00000000-0000-4000-8000-000000000011''::uuid';`,
    );
  });

  it("serializes repair against clear without resurrecting abandoned cart items", async () => {
    const raceCart = "42000000-0000-4000-8000-000000000061";
    const raceUser = "00000000-0000-4000-8000-000000000012";
    runSql(
      "full_chain",
      `insert into auth.users(id, email)
       values ('${raceUser}', 'cart-race@example.test');
       insert into public.customer_carts(id, user_id, store_id, status)
       values ('${raceCart}', '${raceUser}', '${ids.manifestStore}', 'active');
       insert into public.customer_cart_items(
         cart_id, product_id, product_variant_id, quantity, unit_price_snapshot_cents
       ) values (
         '${raceCart}', '${ids.manifestProduct}', '${ids.manifestVariant}', 9, 999
       );
       create or replace function auth.uid() returns uuid language sql stable
       as 'select ''${raceUser}''::uuid';`,
    );

    const repair = runSqlAsync(
      "full_chain",
      `begin;
       set local role authenticated;
       select count(*) from public.repair_authenticated_customer_cart('${raceCart}');
       select pg_sleep(1.5);
       commit;`,
      "customer-cart-repair-race",
    );
    await waitForPostgresSession("full_chain", "customer-cart-repair-race");

    const clear = runSqlAsync(
      "full_chain",
      `set role authenticated;
       select public.clear_authenticated_customer_cart('${raceCart}')::text;
       reset role;`,
      "customer-cart-clear-race",
    );
    await waitForPostgresLock("full_chain", "customer-cart-clear-race");

    const [repairResult, clearResult] = await Promise.all([repair, clear]);
    expect(repairResult.split("\n")[0]).toBe("1");
    expect(clearResult).toBe("true");
    expect(runSql(
      "full_chain",
      `select cart.status || ':' || count(item.id)::text
       from public.customer_carts cart
       left join public.customer_cart_items item on item.cart_id = cart.id
       where cart.id = '${raceCart}'
       group by cart.status`,
    )).toBe("abandoned:0");
    runSql(
      "full_chain",
      `create or replace function auth.uid() returns uuid language sql stable
       as 'select ''00000000-0000-4000-8000-000000000011''::uuid';`,
    );
  });

  it("returns an empty repair after a concurrent clear wins the parent lock", async () => {
    const raceCart = "42000000-0000-4000-8000-000000000062";
    const raceUser = "00000000-0000-4000-8000-000000000013";
    runSql(
      "full_chain",
      `insert into auth.users(id, email)
       values ('${raceUser}', 'cart-clear-first@example.test');
       insert into public.customer_carts(id, user_id, store_id, status)
       values ('${raceCart}', '${raceUser}', '${ids.manifestStore}', 'active');
       insert into public.customer_cart_items(
         cart_id, product_id, product_variant_id, quantity, unit_price_snapshot_cents
       ) values (
         '${raceCart}', '${ids.manifestProduct}', '${ids.manifestVariant}', 9, 999
       );
       create or replace function auth.uid() returns uuid language sql stable
       as 'select ''${raceUser}''::uuid';`,
    );

    const clear = runSqlAsync(
      "full_chain",
      `begin;
       set local role authenticated;
       select public.clear_authenticated_customer_cart('${raceCart}')::text;
       select pg_sleep(1.5);
       commit;`,
      "customer-cart-clear-first-race",
    );
    await waitForPostgresSession("full_chain", "customer-cart-clear-first-race");

    const repair = runSqlAsync(
      "full_chain",
      `set role authenticated;
       select count(*)::text
       from public.repair_authenticated_customer_cart('${raceCart}');
       reset role;`,
      "customer-cart-repair-second-race",
    );
    await waitForPostgresLock("full_chain", "customer-cart-repair-second-race");

    const [clearResult, repairResult] = await Promise.all([clear, repair]);
    expect(clearResult.split("\n")[0]).toBe("true");
    expect(repairResult).toBe("0");
    expect(runSql(
      "full_chain",
      `select cart.status || ':' || count(item.id)::text
       from public.customer_carts cart
       left join public.customer_cart_items item on item.cart_id = cart.id
       where cart.id = '${raceCart}'
       group by cart.status`,
    )).toBe("abandoned:0");
    runSql(
      "full_chain",
      `create or replace function auth.uid() returns uuid language sql stable
       as 'select ''00000000-0000-4000-8000-000000000011''::uuid';`,
    );
  });
});

describe("immutable purchase manifests", () => {
  it("rejects locking while an item is not associated with the manifest order", () => {
    runSql(
      "upgrade",
      `insert into public.digital_purchase_manifests(
        id, store_id, order_id, consent_version, license_version
      ) values (
        'b0000000-0000-0000-0000-000000000002', '${ids.storeB}', '${ids.orderB}',
        'immediate-delivery-v1', 'personal-use-v1'
      );
      insert into public.digital_purchase_manifest_items(
        manifest_id, store_id, product_id, product_variant_id, asset_id,
        asset_version_id, customer_filename, mime_type, byte_size,
        checksum_sha256, label, sort_order
      ) values (
        'b0000000-0000-0000-0000-000000000002', '${ids.storeB}', '${ids.productB}',
        '${ids.variantB}', '${ids.assetB}', '${ids.versionB}', 'b.pdf',
        'application/pdf', 10, repeat('c', 64), 'File B', 0
      )`,
    );

    expectRejected(
      "upgrade",
      `update public.digital_purchase_manifests
       set status = 'locked', locked_at = now()
       where id = 'b0000000-0000-0000-0000-000000000002'`,
    );
  });

  it("blocks direct mutation after locking and permits an audited service-role repair", () => {
    runSql(
      "upgrade",
      `insert into public.digital_purchase_manifest_items(
        id, manifest_id, store_id, order_id, order_item_id, product_id, product_variant_id,
        asset_id, asset_version_id, customer_filename, mime_type, byte_size,
        checksum_sha256, label, sort_order
      ) values (
        '${ids.manifestItemA}', '${ids.manifestA}', '${ids.storeA}', '${ids.orderA}', '${ids.itemA}',
        '${ids.productA}', '${ids.variantA}', '${ids.assetA}', '${ids.versionA}',
        'a.pdf', 'application/pdf', 10, repeat('a', 64), 'File A', 0
      );
      update public.digital_purchase_manifests
      set status = 'locked', locked_at = now()
      where id = '${ids.manifestA}'`,
    );

    expectRejected(
      "upgrade",
      `update public.digital_purchase_manifest_items set label = 'Changed' where id = '${ids.manifestItemA}'`,
    );
    expectRejected(
      "upgrade",
      `delete from public.digital_purchase_manifest_items where id = '${ids.manifestItemA}'`,
    );
    expectRejected(
      "upgrade",
      `update public.digital_purchase_manifests set license_version = 'changed' where id = '${ids.manifestA}'`,
    );

    runSql(
      "upgrade",
      `set role service_role;
       select public.admin_repair_digital_purchase_manifest_item(
         '${ids.manifestItemA}', 'repaired.pdf', 'application/pdf', 10,
         repeat('a', 64), 'Repaired label', 0, 'Support-approved metadata correction'
       );
       reset role`,
    );
    expect(
      runSql(
        "upgrade",
        `select label from public.digital_purchase_manifest_items where id = '${ids.manifestItemA}'`,
      ),
    ).toBe("Repaired label");
    expect(
      runSql(
        "upgrade",
        `select count(*) from public.digital_manifest_repair_audit where subject_id = '${ids.manifestItemA}'`,
      ),
    ).toBe("1");
  });
});

describe("durable delivery and download state", () => {
  it("models unique durable jobs and safe attempts", () => {
    runSql(
      "upgrade",
      `insert into public.digital_delivery_jobs(store_id, order_id, job_type)
       values ('${ids.storeA}', '${ids.orderA}', 'provision_entitlements')`,
    );
    expectRejected(
      "upgrade",
      `insert into public.digital_delivery_jobs(store_id, order_id, job_type)
       values ('${ids.storeA}', '${ids.orderA}', 'provision_entitlements')`,
    );
    expectRejected(
      "upgrade",
      `insert into public.digital_delivery_jobs(store_id, order_id, job_type, attempt_count)
       values ('${ids.storeA}', '${ids.orderA2}', 'send_access_email', -1)`,
    );
    expect(
      runSql(
        "upgrade",
        `select count(*) from information_schema.columns
         where table_schema = 'public'
           and table_name in ('digital_delivery_jobs', 'digital_delivery_attempts')
           and column_name in ('token', 'token_hash', 'storage_path', 'signed_url', 'bearer_token')`,
      ),
    ).toBe("0");
  });

  it("increments usage only when a reservation commits", () => {
    runSql(
      "upgrade",
      `insert into public.digital_product_asset_versions(
        id, asset_id, product_id, store_id, version_number, storage_path,
        customer_filename, mime_type, byte_size, checksum_sha256, status,
        upload_completed_at
      ) values (
        '70000000-0000-0000-0000-000000000004', '${ids.assetA}', '${ids.productA}',
        '${ids.storeA}', 2, 'private/a-v2', 'a-v2.pdf', 'application/pdf', 10,
        repeat('e', 64), 'ready', now()
      );
      insert into public.digital_order_entitlements(
        id, store_id, order_id, order_item_id, product_id, product_variant_id,
        asset_id, asset_version_id, customer_filename, mime_type, byte_size,
        license_version, max_download_grants
      ) values (
        '${ids.entitlementReserve}', '${ids.storeA}', '${ids.orderA}', '${ids.itemA}',
        '${ids.productA}', '${ids.variantA}', '${ids.assetA}',
        '70000000-0000-0000-0000-000000000004', 'a-v2.pdf', 'application/pdf', 10,
        'personal-use-v1', 2
      )`,
    );

    const reservation = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(reservation) from public.reserve_digital_download_grant(
          '${ids.entitlementReserve}', '${ids.tokenA}', 'reservation-a', repeat('f', 64)
        ) reservation`,
      ),
    ) as Record<string, unknown>;
    expect(reservation).toMatchObject({
      asset_version_id: "70000000-0000-0000-0000-000000000004",
      customer_filename: "a-v2.pdf",
      grant_status: "reserved",
    });
    expect(reservation).not.toHaveProperty("storage_path");
    const grantId = reservation.grant_id;
    expect(grantId).toEqual(expect.any(String));
    expect(
      runSql(
        "upgrade",
        `select download_grants_used from public.digital_order_entitlements where id = '${ids.entitlementReserve}'`,
      ),
    ).toBe("0");

    runSql(
      "upgrade",
      `select public.commit_digital_download_grant('${String(grantId)}', repeat('f', 64))`,
    );
    expect(
      runSql(
        "upgrade",
        `select download_grants_used from public.digital_order_entitlements where id = '${ids.entitlementReserve}'`,
      ),
    ).toBe("1");

    const releasedGrantId = runSql(
      "upgrade",
      `select grant_id from public.reserve_digital_download_grant(
        '${ids.entitlementReserve}', '${ids.tokenA}', 'reservation-b', repeat('f', 64)
      )`,
    );
    runSql(
      "upgrade",
      `select public.release_digital_download_grant('${releasedGrantId}', repeat('f', 64), 'Signing failed safely')`,
    );
    expect(
      runSql(
        "upgrade",
        `select download_grants_used from public.digital_order_entitlements where id = '${ids.entitlementReserve}'`,
      ),
    ).toBe("1");
  });

  it("rejects failed grants without a bounded safe error", () => {
    expectRejected(
      "upgrade",
      `update public.digital_download_grants
       set status = 'failed',
           issued_at = null,
           grace_expires_at = null,
           failed_at = now(),
           last_safe_error = null
       where id = '${ids.legacyGrant}'`,
    );
  });

  it("records orphan cleanup metadata and restricts original-object reads", () => {
    runSql(
      "upgrade",
      `insert into public.digital_product_asset_versions(
        id, asset_id, product_id, store_id, version_number, storage_path,
        customer_filename, mime_type, byte_size, checksum_sha256, status
      ) values (
        '70000000-0000-0000-0000-000000000005', '${ids.assetA}', '${ids.productA}',
        '${ids.storeA}', 3, 'private/pending', 'pending.pdf', 'application/pdf', 10,
        repeat('1', 64), 'uploading'
      )`,
    );
    expect(
      runSql(
        "upgrade",
        `select (orphan_cleanup_after is not null)::text
         from public.digital_product_asset_versions
         where id = '70000000-0000-0000-0000-000000000005'`,
      ),
    ).toBe("true");
    expect(
      runSql(
        "upgrade",
        `select count(*) from pg_policies
         where schemaname = 'storage'
           and tablename = 'objects'
           and policyname in ('digital_originals_never_public_read', 'digital_previews_public_read')`,
      ),
    ).toBe("2");
  });
});

describe("transactional digital asset lifecycle", () => {
  it("keeps database lifecycle limits aligned with validated application config", () => {
    expect(
      runSql(
        "fresh",
        "select public.digital_asset_max_active_files()::text || ':' || public.digital_asset_max_file_bytes()::text || ':' || extract(epoch from public.digital_asset_max_intent_ttl())::bigint::text || ':' || extract(epoch from public.digital_preview_processing_lease())::bigint::text",
      ),
    ).toBe(
      `${DIGITAL_PRODUCT_CONFIG.maxFilesPerProduct}:${DIGITAL_PRODUCT_CONFIG.maxFileBytes}:${DIGITAL_PRODUCT_CONFIG.maxUploadIntentTtlSeconds}:${DIGITAL_PRODUCT_CONFIG.previewProcessingLeaseSeconds}`,
    );
  });

  it("keeps concurrency lifecycle functions service-role only", () => {
    expect(
      runSql(
        "fresh",
        `select
          has_function_privilege('anon', 'public.expire_digital_asset_upload_intent(uuid,uuid)', 'execute')::text || ':' ||
          has_function_privilege('anon', 'public.finalize_digital_asset_upload_intent(uuid,uuid,bigint,text,text)', 'execute')::text || ':' ||
          has_function_privilege('anon', 'public.begin_digital_product_preview(uuid,uuid,uuid)', 'execute')::text || ':' ||
          has_function_privilege('anon', 'public.complete_digital_product_preview(uuid,uuid,uuid,text,uuid)', 'execute')::text || ':' ||
          has_function_privilege('anon', 'public.fail_digital_product_preview(uuid,uuid,uuid,text)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.expire_digital_asset_upload_intent(uuid,uuid)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.complete_digital_product_preview(uuid,uuid,uuid,text,uuid)', 'execute')::text`,
      ),
    ).toBe("false:false:false:false:false:true:true");
  });

  it("normalizes duplicate pending replacements when upgrading existing data", () => {
    expect(
      runSql(
        "upgrade",
        `select string_agg(version_number::text || ':' || status, ',' order by version_number)
         from public.digital_asset_upload_intents
         where asset_id = '60000000-0000-4000-8000-000000000030'
           and operation = 'replace'`,
      ),
    ).toBe("2:failed,3:pending");
  });

  it("persists an owned upload intent and finalizes it exactly once", () => {
    const intentId = "d0000000-0000-4000-8000-000000000001";
    const assetId = "60000000-0000-4000-8000-000000000010";
    const versionId = "70000000-0000-4000-8000-000000000010";
    const path = `${ids.storeB}/${ids.productB}/${assetId}/v1/new-file.pdf`;
    const intent = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(i) from public.create_digital_asset_upload_intent(
          '${intentId}', '${ids.storeB}', '${ids.productB}', '${ids.variantB}',
          '${assetId}', '${versionId}', null, 'New file', 'new-file.pdf',
          'application/pdf', 10, '${path}', 'create', now() + interval '30 minutes'
        ) i`,
      ),
    ) as Record<string, unknown>;
    expect(intent).toMatchObject({
      intent_id: intentId,
      asset_id: assetId,
      asset_version_id: versionId,
      storage_path: path,
      intent_status: "pending",
      version_number: 1,
    });

    const first = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(v) from public.finalize_digital_asset_upload_intent(
          '${intentId}', '${ids.storeB}', 10, 'application/pdf', repeat('9', 64)
        ) v`,
      ),
    ) as Record<string, unknown>;
    const repeated = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(v) from public.finalize_digital_asset_upload_intent(
          '${intentId}', '${ids.storeB}', 10, 'application/pdf', repeat('9', 64)
        ) v`,
      ),
    ) as Record<string, unknown>;
    expect(first).toMatchObject({
      asset_id: assetId,
      asset_version_id: versionId,
      was_already_completed: false,
    });
    expect(repeated).toMatchObject({
      asset_id: assetId,
      asset_version_id: versionId,
      was_already_completed: true,
    });
    expect(
      runSql(
        "upgrade",
        `select count(*) from public.digital_product_asset_versions where id = '${versionId}'`,
      ),
    ).toBe("1");
  });

  it("rejects cross-store and wrong-product variant intents without exposing a writable path", () => {
    expectRejected(
      "upgrade",
      `select * from public.create_digital_asset_upload_intent(
        'd0000000-0000-4000-8000-000000000002', '${ids.storeA}', '${ids.productB}', '${ids.variantB}',
        '60000000-0000-4000-8000-000000000011', '70000000-0000-4000-8000-000000000011',
        null, 'Wrong store', 'wrong.pdf', 'application/pdf', 10,
        '${ids.storeA}/${ids.productB}/60000000-0000-4000-8000-000000000011/v1/wrong.pdf',
        'create', now() + interval '30 minutes'
      )`,
    );
    expectRejected(
      "upgrade",
      `select * from public.create_digital_asset_upload_intent(
        'd0000000-0000-4000-8000-000000000003', '${ids.storeA}', '${ids.productA}', '${ids.variantA2}',
        '60000000-0000-4000-8000-000000000012', '70000000-0000-4000-8000-000000000012',
        null, 'Wrong variant', 'wrong.pdf', 'application/pdf', 10,
        '${ids.storeA}/${ids.productA}/60000000-0000-4000-8000-000000000012/v1/wrong.pdf',
        'create', now() + interval '30 minutes'
      )`,
    );
    expectRejected(
      "upgrade",
      `select * from public.create_digital_asset_upload_intent(
        'd0000000-0000-4000-8000-000000000009', '${ids.storeA}', '${ids.productA}', '${ids.variantA}',
        '60000000-0000-4000-8000-000000000019', '70000000-0000-4000-8000-000000000019',
        null, 'Tampered path', 'safe.pdf', 'application/pdf', 10,
        '${ids.storeB}/${ids.productA}/60000000-0000-4000-8000-000000000019/v1/safe.pdf',
        'create', now() + interval '30 minutes'
      )`,
    );
  });

  it("returns the stable intent contract when retrying a safely failed upload", () => {
    const intentId = "d0000000-0000-4000-8000-000000000005";
    const assetId = "60000000-0000-4000-8000-000000000014";
    runSql(
      "upgrade",
      `select * from public.create_digital_asset_upload_intent(
        '${intentId}', '${ids.storeB}', '${ids.productB}', '${ids.variantB}',
        '${assetId}', '70000000-0000-4000-8000-000000000014', null,
        'Retry file', 'retry.pdf', 'application/pdf', 10,
        '${ids.storeB}/${ids.productB}/${assetId}/v1/retry.pdf',
        'create', now() + interval '30 minutes'
      );
      select public.fail_digital_asset_upload_intent(
        '${ids.storeB}', '${intentId}', 'Stored object verification failed'
      )`,
    );
    expect(
      runSql(
        "upgrade",
        `select (cleanup_after is not null)::text from public.digital_asset_upload_intents
         where id = '${intentId}' and status = 'failed'`,
      ),
    ).toBe("true");
    const retried = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(i) from public.retry_digital_asset_upload_intent(
          '${ids.storeB}', '${intentId}', now() + interval '30 minutes'
        ) i`,
      ),
    ) as Record<string, unknown>;
    expect(retried).toMatchObject({
      intent_id: intentId,
      asset_id: assetId,
      intent_status: "pending",
    });
    expect(retried).not.toHaveProperty("id");
  });

  it("replaces immutably and preserves the exact purchased version", () => {
    const replacementIntent = "d0000000-0000-4000-8000-000000000004";
    const replacementVersion = "70000000-0000-4000-8000-000000000013";
    const intent = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(i) from public.create_digital_asset_upload_intent(
          '${replacementIntent}', '${ids.storeA}', null, null, '${ids.assetA}',
          '${replacementVersion}', '${ids.assetA}', null, 'replacement.pdf',
          'application/pdf', 11, null, 'replace', now() + interval '30 minutes'
        ) i`,
      ),
    ) as Record<string, unknown>;
    expect(intent.version_number).toBe(4);
    runSql(
      "upgrade",
      `select * from public.finalize_digital_asset_upload_intent(
        '${replacementIntent}', '${ids.storeA}', 11, 'application/pdf', repeat('8', 64)
      )`,
    );
    expect(
      runSql(
        "upgrade",
        `select asset_version_id from public.digital_order_entitlements where id = '${ids.entitlementA}'`,
      ),
    ).toBe(ids.versionA);
    expect(
      runSql(
        "upgrade",
        `select count(*) from public.digital_product_asset_versions
         where asset_id = '${ids.assetA}' and id in ('${ids.versionA}', '${replacementVersion}')`,
      ),
    ).toBe("2");
  });

  it("deactivates catalog assets without deleting versions or entitlements", () => {
    const result = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(r) from public.deactivate_digital_product_asset(
          '${ids.storeA}', '${ids.assetA}'
        ) r`,
      ),
    ) as Record<string, unknown>;
    expect(result).toMatchObject({
      deactivated: true,
      entitlement_count: 2,
    });
    expect(
      runSql(
        "upgrade",
        `select active::text from public.digital_product_assets where id = '${ids.assetA}'`,
      ),
    ).toBe("false");
    expect(
      runSql(
        "upgrade",
        `select count(*) from public.digital_order_entitlements where id = '${ids.entitlementA}'`,
      ),
    ).toBe("1");
  });

  it("enforces the active plus pending file limit while holding the product lock", () => {
    runSql(
      "upgrade",
      `insert into public.digital_product_assets(store_id, product_id, product_variant_id, label)
       select '${ids.storeA}', '${ids.productA2}', '${ids.variantA2}', 'Limit ' || value
       from generate_series(1, 19) value`,
    );
    expectRejected(
      "upgrade",
      `select * from public.create_digital_asset_upload_intent(
        'd0000000-0000-4000-8000-000000000006', '${ids.storeA}', '${ids.productA2}', '${ids.variantA2}',
        '60000000-0000-4000-8000-000000000015', '70000000-0000-4000-8000-000000000015',
        null, 'File 21', 'limit.pdf', 'application/pdf', 10,
        '${ids.storeA}/${ids.productA2}/60000000-0000-4000-8000-000000000015/v1/limit.pdf',
        'create', now() + interval '30 minutes'
      )`,
    );
  });

  it("durably expires an elapsed intent without rolling back cleanup state", () => {
    const intentId = "d0000000-0000-4000-8000-000000000020";
    const assetId = "60000000-0000-4000-8000-000000000020";
    const versionId = "70000000-0000-4000-8000-000000000020";
    runSql(
      "upgrade",
      `select * from public.create_digital_asset_upload_intent(
        '${intentId}', '${ids.storeB}', '${ids.productB}', '${ids.variantB}',
        '${assetId}', '${versionId}', null, 'Expires', 'expires.pdf',
        'application/pdf', 10,
        '${ids.storeB}/${ids.productB}/${assetId}/v1/expires.pdf',
        'create', now() + interval '30 minutes'
      );
      update public.digital_asset_upload_intents
      set created_at = now() - interval '2 hours',
          expires_at = now() - interval '1 hour'
      where id = '${intentId}'`,
    );

    expect(
      runSql(
        "upgrade",
        `select public.expire_digital_asset_upload_intent('${ids.storeB}', '${intentId}')::text`,
      ),
    ).toBe("true");
    expect(
      runSql(
        "upgrade",
        `select status || ':' || (cleanup_after <= now())::text
         from public.digital_asset_upload_intents where id = '${intentId}'`,
      ),
    ).toBe("expired:true");
    const finalized = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(result) from public.finalize_digital_asset_upload_intent(
          '${intentId}', '${ids.storeB}', 10, 'application/pdf', repeat('7', 64)
        ) result`,
      ),
    ) as Record<string, unknown>;
    expect(finalized.finalization_status).toBe("expired");
    expect(
      runSql(
        "upgrade",
        `select count(*) from public.digital_product_asset_versions where id = '${versionId}'`,
      ),
    ).toBe("0");
  });

  it("leases one preview processor and rejects stale completion and failure after override", () => {
    const first = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(result) from public.begin_digital_product_preview(
          '${ids.storeA}', '${ids.productA2}', '${ids.versionA2}'
        ) result`,
      ),
    ) as Record<string, unknown>;
    expect(first).toMatchObject({
      preview_status: "processing",
      processing_acquired: true,
    });
    const generation = String(first.processing_generation);
    expect(generation).toMatch(/^[a-f0-9-]{36}$/);

    const concurrent = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(result) from public.begin_digital_product_preview(
          '${ids.storeA}', '${ids.productA2}', '${ids.versionA2}'
        ) result`,
      ),
    ) as Record<string, unknown>;
    expect(concurrent).toMatchObject({
      preview_status: "processing",
      processing_acquired: false,
      processing_generation: null,
    });

    const overridePath = `${ids.storeA}/${ids.productA2}/merchant-override-${"a".repeat(64)}.jpg`;
    runSql(
      "upgrade",
      `select public.complete_digital_preview_override(
        '${ids.storeA}', '${ids.productA2}', '${overridePath}'
      )`,
    );
    expect(
      runSql(
        "upgrade",
        `select public.complete_digital_product_preview(
          '${ids.storeA}', '${ids.productA2}', '${ids.versionA2}',
          '${ids.storeA}/${ids.productA2}/watermarked-${ids.versionA2}-${generation}.jpg',
          '${generation}'
        )::text`,
      ),
    ).toBe("false");
    expect(
      runSql(
        "upgrade",
        `select public.fail_digital_product_preview(
          '${ids.storeA}', '${ids.productA2}', '${generation}', 'Stale worker failed'
        )::text`,
      ),
    ).toBe("false");
    expect(
      runSql(
        "upgrade",
        `select status || ':' || is_merchant_override::text || ':' || public_preview_path
         from public.digital_product_previews
         where product_id = '${ids.productA2}'`,
      ),
    ).toBe(`ready:true:${overridePath}`);
  });

  it("persists only the renewed preview generation after a processing lease expires", () => {
    const stale = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(result) from public.begin_digital_product_preview(
          '${ids.storeA}', '${ids.productA2}', '${ids.versionA2}'
        ) result`,
      ),
    ) as Record<string, unknown>;
    const staleGeneration = String(stale.processing_generation);
    expect(stale.processing_acquired).toBe(true);

    runSql(
      "upgrade",
      `update public.digital_product_previews
       set processing_lease_expires_at = now() - interval '1 second'
       where product_id = '${ids.productA2}'`,
    );
    const winner = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(result) from public.begin_digital_product_preview(
          '${ids.storeA}', '${ids.productA2}', '${ids.versionA2}'
        ) result`,
      ),
    ) as Record<string, unknown>;
    const winningGeneration = String(winner.processing_generation);
    const stalePath = `${ids.storeA}/${ids.productA2}/watermarked-${ids.versionA2}-${staleGeneration}.jpg`;
    const winningPath = `${ids.storeA}/${ids.productA2}/watermarked-${ids.versionA2}-${winningGeneration}.jpg`;
    expect(winner.processing_acquired).toBe(true);
    expect(winningGeneration).not.toBe(staleGeneration);

    expect(
      runSql(
        "upgrade",
        `select public.complete_digital_product_preview(
          '${ids.storeA}', '${ids.productA2}', '${ids.versionA2}',
          '${winningPath}', '${winningGeneration}'
        )::text`,
      ),
    ).toBe("true");
    expect(
      runSql(
        "upgrade",
        `select public.complete_digital_product_preview(
          '${ids.storeA}', '${ids.productA2}', '${ids.versionA2}',
          '${stalePath}', '${staleGeneration}'
        )::text`,
      ),
    ).toBe("false");
    expect(
      runSql(
        "upgrade",
        `select public_preview_path from public.digital_product_previews
         where product_id = '${ids.productA2}'`,
      ),
    ).toBe(winningPath);
  });

  it("rejects a preview path that does not match the completing generation", () => {
    const begun = JSON.parse(
      runSql(
        "upgrade",
        `select to_jsonb(result) from public.begin_digital_product_preview(
          '${ids.storeB}', '${ids.productB}', '${ids.versionB}'
        ) result`,
      ),
    ) as Record<string, unknown>;
    const generation = String(begun.processing_generation);
    const foreignGeneration = "a0000000-0000-4000-8000-000000000099";
    const mismatchedPath = `${ids.storeB}/${ids.productB}/watermarked-${ids.versionB}-${foreignGeneration}.jpg`;

    expectRejected(
      "upgrade",
      `select public.complete_digital_product_preview(
        '${ids.storeB}', '${ids.productB}', '${ids.versionB}',
        '${mismatchedPath}', '${generation}'
      )`,
    );
    expect(
      runSql(
        "upgrade",
        `select status || ':' || coalesce(public_preview_path, 'none') || ':' || processing_generation::text
         from public.digital_product_previews where product_id = '${ids.productB}'`,
      ),
    ).toBe(`processing:none:${generation}`);
  });

  it("prevents overlapping replacements and stale older finalization from regressing current version", () => {
    const olderIntent = "d0000000-0000-4000-8000-000000000021";
    const olderVersion = "70000000-0000-4000-8000-000000000021";
    const newerIntent = "d0000000-0000-4000-8000-000000000022";
    const newerVersion = "70000000-0000-4000-8000-000000000022";
    runSql(
      "upgrade",
      `select * from public.create_digital_asset_upload_intent(
        '${olderIntent}', '${ids.storeB}', null, null, '${ids.assetB}',
        '${olderVersion}', '${ids.assetB}', null, 'older.pdf',
        'application/pdf', 10, null, 'replace', now() + interval '30 minutes'
      )`,
    );
    expectRejected(
      "upgrade",
      `select * from public.create_digital_asset_upload_intent(
        '${newerIntent}', '${ids.storeB}', null, null, '${ids.assetB}',
        '${newerVersion}', '${ids.assetB}', null, 'newer.pdf',
        'application/pdf', 10, null, 'replace', now() + interval '30 minutes'
      )`,
    );

    runSql(
      "upgrade",
      `select public.fail_digital_asset_upload_intent(
        '${ids.storeB}', '${olderIntent}', 'Replacement superseded'
      );
      select * from public.create_digital_asset_upload_intent(
        '${newerIntent}', '${ids.storeB}', null, null, '${ids.assetB}',
        '${newerVersion}', '${ids.assetB}', null, 'newer.pdf',
        'application/pdf', 10, null, 'replace', now() + interval '30 minutes'
      );
      select * from public.finalize_digital_asset_upload_intent(
        '${newerIntent}', '${ids.storeB}', 10, 'application/pdf', repeat('6', 64)
      )`,
    );
    expectRejected(
      "upgrade",
      `select * from public.retry_digital_asset_upload_intent(
        '${ids.storeB}', '${olderIntent}', now() + interval '30 minutes'
      )`,
    );
    expectRejected(
      "upgrade",
      `select * from public.finalize_digital_asset_upload_intent(
        '${olderIntent}', '${ids.storeB}', 10, 'application/pdf', repeat('5', 64)
      )`,
    );
    expect(
      runSql(
        "upgrade",
        `select id from public.digital_product_asset_versions
         where asset_id = '${ids.assetB}' and retired_at is null`,
      ),
    ).toBe(newerVersion);
    expect(
      runSql(
        "upgrade",
        `select count(*) from public.digital_product_asset_versions where id = '${olderVersion}'`,
      ),
    ).toBe("0");
  });
});

describe("transactional digital product publishing", () => {
  const publishingIds = {
    user: "01000000-0000-4000-8000-000000000001",
    store: "11000000-0000-4000-8000-000000000001",
    product: "21000000-0000-4000-8000-000000000001",
    secondProduct: "21000000-0000-4000-8000-000000000002",
    variantOne: "31000000-0000-4000-8000-000000000001",
    variantTwo: "31000000-0000-4000-8000-000000000002",
    assetOne: "61000000-0000-4000-8000-000000000001",
    assetTwo: "61000000-0000-4000-8000-000000000002",
    secondProductAsset: "61000000-0000-4000-8000-000000000003",
    versionOne: "71000000-0000-4000-8000-000000000001",
    versionTwo: "71000000-0000-4000-8000-000000000002",
  } as const;

  beforeAll(() => {
    runSql(
      "full_chain",
      `insert into auth.users(id, email) values
         ('${publishingIds.user}', 'publisher@example.test');
       insert into public.stores(id, owner_user_id, name, slug, status) values
         ('${publishingIds.store}', '${publishingIds.user}', 'Publishing Test', 'publishing-test', 'live');
       update public.billing_plans
       set feature_flags_json = feature_flags_json || '{"digitalProducts": true}'::jsonb
       where id = (
         select billing_plan_id from public.store_billing_profiles
         where store_id = '${publishingIds.store}'
       );
       insert into public.store_feature_flags(store_id, digital_products)
       values ('${publishingIds.store}', true);
       insert into public.products(
         id, store_id, title, description, slug, sku, price_cents,
         inventory_qty, status, product_type, digital_rights_affirmed_at,
         digital_rights_affirmed_by_user_id
       ) values
         ('${publishingIds.product}', '${publishingIds.store}', 'Digital bundle', 'Files',
          'digital-bundle', null, 1200, 0, 'draft', 'digital', now(), '${publishingIds.user}'),
         ('${publishingIds.secondProduct}', '${publishingIds.store}', 'Physical print', 'Print',
          'physical-print', 'PHYSICAL-PRINT', 2200, 4, 'draft', 'physical', null, null);
       insert into public.product_variants(
         id, store_id, product_id, title, sku, sku_mode, image_urls,
         group_image_urls, option_values, price_cents, inventory_qty,
         is_made_to_order, is_default, status, sort_order
       ) values
         ('${publishingIds.variantOne}', '${publishingIds.store}', '${publishingIds.product}',
          'Blue', 'DIGITAL-BLUE', 'manual', '{}', '{}', '{"Color":"Blue"}', 1200, 0,
          false, true, 'active', 0),
         ('${publishingIds.variantTwo}', '${publishingIds.store}', '${publishingIds.product}',
          'Red', 'DIGITAL-RED', 'manual', '{}', '{}', '{"Color":"Red"}', 1200, 0,
          false, false, 'active', 1);
       insert into public.digital_product_assets(
         id, store_id, product_id, product_variant_id, label, active
       ) values
         ('${publishingIds.assetOne}', '${publishingIds.store}', '${publishingIds.product}',
          '${publishingIds.variantOne}', 'Blue file', true),
         ('${publishingIds.assetTwo}', '${publishingIds.store}', '${publishingIds.product}',
          '${publishingIds.variantTwo}', 'Red processing file', true);
       insert into public.digital_product_asset_versions(
         id, asset_id, product_id, store_id, version_number, storage_path,
         customer_filename, mime_type, byte_size, checksum_sha256, status
       ) values
         ('${publishingIds.versionOne}', '${publishingIds.assetOne}', '${publishingIds.product}',
          '${publishingIds.store}', 1,
          '${publishingIds.store}/${publishingIds.product}/${publishingIds.assetOne}/v1/blue.pdf',
          'blue.pdf', 'application/pdf', 10, repeat('a', 64), 'ready'),
         ('${publishingIds.versionTwo}', '${publishingIds.assetTwo}', '${publishingIds.product}',
          '${publishingIds.store}', 1,
          '${publishingIds.store}/${publishingIds.product}/${publishingIds.assetTwo}/v1/red.pdf',
          'red.pdf', 'application/pdf', 10, repeat('b', 64), 'processing');
       insert into public.digital_product_previews(
         product_id, store_id, public_preview_path, status, is_merchant_override
       ) values (
         '${publishingIds.product}', '${publishingIds.store}',
         '${publishingIds.store}/${publishingIds.product}/merchant-override-${"c".repeat(64)}.jpg',
         'ready', true
       );`,
    );
  });

  function prepareRelationMoveFixture() {
    runSql(
      "full_chain",
      `update public.products
       set status = 'draft'
       where id = '${publishingIds.product}';
       update public.products
       set product_type = 'digital',
           digital_rights_affirmed_at = now(),
           digital_rights_affirmed_by_user_id = '${publishingIds.user}'
       where id = '${publishingIds.secondProduct}';
       update public.product_variants
       set status = 'archived'
       where product_id = '${publishingIds.product}';
       update public.digital_product_assets
       set product_variant_id = null, active = true
       where id = '${publishingIds.assetOne}';
       update public.digital_product_asset_versions
       set asset_id = '${publishingIds.assetOne}',
           storage_path = '${publishingIds.store}/${publishingIds.product}/${publishingIds.assetOne}/v1/blue.pdf',
           status = 'ready', retired_at = null
       where id = '${publishingIds.versionOne}';
       update public.digital_product_previews
       set product_id = '${publishingIds.product}',
           public_preview_path = '${publishingIds.store}/${publishingIds.product}/merchant-override-${"c".repeat(64)}.jpg',
           status = 'ready'
       where product_id in ('${publishingIds.product}', '${publishingIds.secondProduct}');
       update public.products
       set status = 'active'
       where id = '${publishingIds.product}';`,
    );
  }

  it("normalizes digital inventory invariants through the catalog RPC and direct database writes", () => {
    const proposedVariants = JSON.stringify([
      {
        id: publishingIds.variantOne,
        title: "Blue",
        sku: "DIGITAL-BLUE",
        sku_mode: "manual",
        image_urls: [],
        group_image_urls: [],
        option_values: { Color: "Blue" },
        price_cents: 1200,
        inventory_qty: 99,
        is_made_to_order: true,
        is_default: true,
        status: "active",
        sort_order: 0,
      },
      {
        id: publishingIds.variantTwo,
        title: "Red",
        sku: "DIGITAL-RED",
        sku_mode: "manual",
        image_urls: [],
        group_image_urls: [],
        option_values: { Color: "Red" },
        price_cents: 1200,
        inventory_qty: 88,
        is_made_to_order: true,
        is_default: false,
        status: "active",
        sort_order: 1,
      },
    ]).replaceAll("'", "''");
    expect(JSON.parse(runSql(
      "full_chain",
      `select public.apply_digital_product_catalog_update(
        '${publishingIds.store}', '${publishingIds.product}', '${publishingIds.user}',
        '{"inventory_qty":77}'::jsonb, '${proposedVariants}'::jsonb, '["Color"]'::jsonb
      )::text`,
    ))).toEqual({ applied: true, code: "applied", reasons: [] });
    expect(runSql(
      "full_chain",
      `select p.inventory_qty::text || ':' || string_agg(
         pv.inventory_qty::text || ':' || pv.is_made_to_order::text, ',' order by pv.sort_order
       )
       from public.products p
       join public.product_variants pv on pv.product_id = p.id
       where p.id = '${publishingIds.product}'
       group by p.inventory_qty`,
    )).toBe("0:0:false,0:false");

    runSql(
      "full_chain",
      `update public.products set inventory_qty = 55 where id = '${publishingIds.product}';
       update public.product_variants set inventory_qty = 44, is_made_to_order = true
       where id = '${publishingIds.variantOne}';`,
    );
    expect(runSql(
      "full_chain",
      `select p.inventory_qty::text || ':' || pv.inventory_qty::text || ':' || pv.is_made_to_order::text
       from public.products p
       join public.product_variants pv on pv.id = '${publishingIds.variantOne}'
       where p.id = '${publishingIds.product}'`,
    )).toBe("0:0:false");
    runSql(
      "full_chain",
      `delete from public.product_variant_option_values mapping
       using public.product_variants variant
       where mapping.variant_id = variant.id
         and variant.product_id = '${publishingIds.product}';
       delete from public.product_option_values where product_id = '${publishingIds.product}';
       delete from public.product_option_axes where product_id = '${publishingIds.product}';`,
    );
  });

  it("rejects an uncovered proposed variant before changing product, variants, or option metadata", () => {
    const proposedVariants = JSON.stringify([
      {
        id: publishingIds.variantOne,
        title: "Blue changed",
        sku: "DIGITAL-BLUE",
        sku_mode: "manual",
        image_urls: [],
        group_image_urls: [],
        option_values: { Color: "Blue" },
        price_cents: 1200,
        inventory_qty: 0,
        is_made_to_order: false,
        is_default: true,
        status: "active",
        sort_order: 0,
      },
      {
        id: publishingIds.variantTwo,
        title: "Red",
        sku: "DIGITAL-RED",
        sku_mode: "manual",
        image_urls: [],
        group_image_urls: [],
        option_values: { Color: "Red" },
        price_cents: 1200,
        inventory_qty: 0,
        is_made_to_order: false,
        is_default: false,
        status: "active",
        sort_order: 1,
      },
    ]).replaceAll("'", "''");
    const result = JSON.parse(
      runSql(
        "full_chain",
        `select public.apply_digital_product_catalog_update(
          '${publishingIds.store}', '${publishingIds.product}', '${publishingIds.user}',
          '{"status":"active","title":"Mutated title"}'::jsonb,
          '${proposedVariants}'::jsonb, '["Color"]'::jsonb
        )::text`,
      ),
    ) as { applied: boolean; code: string; reasons: string[] };

    expect(result).toEqual({
      applied: false,
      code: "digital_product_not_ready",
      reasons: [`variant_missing_file:${publishingIds.variantTwo}`],
    });
    expect(
      runSql(
        "full_chain",
        `select p.status || ':' || p.title || ':' || pv.title || ':' ||
          (select count(*) from public.product_option_axes a where a.product_id = p.id)::text
         from public.products p
         join public.product_variants pv on pv.id = '${publishingIds.variantOne}'
         where p.id = '${publishingIds.product}'`,
      ),
    ).toBe("draft:Digital bundle:Blue:0");
  });

  it("publishes when every active variant has an applicable ready version", () => {
    runSql(
      "full_chain",
      `update public.digital_product_asset_versions
       set status = 'ready', upload_completed_at = coalesce(upload_completed_at, now())
       where id = '${publishingIds.versionTwo}'`,
    );

    const result = JSON.parse(
      runSql(
        "full_chain",
        `select public.apply_digital_product_catalog_update(
          '${publishingIds.store}', '${publishingIds.product}', '${publishingIds.user}',
          '{"status":"active"}'::jsonb, null, null
        )::text`,
      ),
    ) as { applied: boolean; reasons: string[] };

    expect(result).toEqual({ applied: true, code: "applied", reasons: [] });
    expect(
      runSql(
        "full_chain",
        `select status from public.products where id = '${publishingIds.product}'`,
      ),
    ).toBe("active");
  });

  it("rejects later catalog changes that would make an active digital product undeliverable", () => {
    expectRejected(
      "full_chain",
      `update public.digital_product_asset_versions
       set status = 'processing'
       where id = '${publishingIds.versionTwo}'`,
    );
    expectRejected(
      "full_chain",
      `update public.digital_product_assets
       set active = false
       where id = '${publishingIds.assetOne}'`,
    );
    expectRejected(
      "full_chain",
      `update public.digital_product_previews
       set status = 'failed', public_preview_path = null, failure_reason = 'Preview failed'
       where product_id = '${publishingIds.product}'`,
    );
    expect(
      runSql(
        "full_chain",
        `select
          (select status from public.digital_product_asset_versions where id = '${publishingIds.versionTwo}') || ':' ||
          (select active::text from public.digital_product_assets where id = '${publishingIds.assetOne}') || ':' ||
          (select status from public.digital_product_previews where product_id = '${publishingIds.product}')`,
      ),
    ).toBe("ready:true:ready");
  });

  it("rolls back earlier variant and metadata work when a later product constraint fails", () => {
    const proposedVariants = JSON.stringify([
      {
        id: publishingIds.variantOne,
        title: "Should roll back",
        sku: "DIGITAL-BLUE",
        sku_mode: "manual",
        image_urls: [],
        group_image_urls: [],
        option_values: { Color: "Azure" },
        price_cents: 1200,
        inventory_qty: 0,
        is_made_to_order: false,
        is_default: true,
        status: "active",
        sort_order: 0,
      },
      {
        id: publishingIds.variantTwo,
        title: "Red",
        sku: "DIGITAL-RED",
        sku_mode: "manual",
        image_urls: [],
        group_image_urls: [],
        option_values: { Color: "Red" },
        price_cents: 1200,
        inventory_qty: 0,
        is_made_to_order: false,
        is_default: false,
        status: "active",
        sort_order: 1,
      },
    ]).replaceAll("'", "''");

    expectRejected(
      "full_chain",
      `select public.apply_digital_product_catalog_update(
        '${publishingIds.store}', '${publishingIds.product}', '${publishingIds.user}',
        '{"slug":"physical-print"}'::jsonb,
        '${proposedVariants}'::jsonb, '["Color"]'::jsonb
      )`,
    );
    expect(
      runSql(
        "full_chain",
        `select title || ':' || (option_values->>'Color')
         from public.product_variants where id = '${publishingIds.variantOne}'`,
      ),
    ).toBe("Blue:Blue");
  });

  it("blocks fulfillment conversion with order history and requires fresh rights after a round trip", () => {
    runSql(
      "full_chain",
      `insert into public.orders(
         id, store_id, customer_email, currency, subtotal_cents, total_cents, status
       ) values (
         '41000000-0000-4000-8000-000000000001', '${publishingIds.store}',
         'buyer@example.test', 'usd', 1200, 1200, 'paid'
       );
       insert into public.order_items(
         id, order_id, store_id, product_id, product_variant_id, quantity,
         unit_price_cents, product_type
       ) values (
         '51000000-0000-4000-8000-000000000001',
         '41000000-0000-4000-8000-000000000001', '${publishingIds.store}',
         '${publishingIds.product}', '${publishingIds.variantOne}', 1, 1200, 'digital'
       );`,
    );
    expectRejected(
      "full_chain",
      `update public.products set product_type = 'physical'
       where id = '${publishingIds.product}'`,
    );
    const blocked = JSON.parse(
      runSql(
        "full_chain",
        `select public.apply_digital_product_catalog_update(
          '${publishingIds.store}', '${publishingIds.product}', '${publishingIds.user}',
          '{"product_type":"physical"}'::jsonb, null, null
        )::text`,
      ),
    ) as { applied: boolean; code: string; reasons: string[] };
    expect(blocked).toEqual({
      applied: false,
      code: "product_type_has_order_history",
      reasons: [],
    });

    const toDigitalWithoutRights = JSON.parse(
      runSql(
        "full_chain",
        `select public.apply_digital_product_catalog_update(
          '${publishingIds.store}', '${publishingIds.secondProduct}', '${publishingIds.user}',
          '{"product_type":"digital"}'::jsonb, null, null
        )::text`,
      ),
    ) as { applied: boolean; code: string; reasons: string[] };
    expect(toDigitalWithoutRights).toEqual({
      applied: false,
      code: "fresh_rights_affirmation_required",
      reasons: ["rights_missing"],
    });

    expect(
      JSON.parse(
        runSql(
          "full_chain",
          `select public.apply_digital_product_catalog_update(
            '${publishingIds.store}', '${publishingIds.secondProduct}', '${publishingIds.user}',
            '{"product_type":"digital","digital_rights_affirmed_at":"2026-08-12T12:00:00.000Z","digital_rights_affirmed_by_user_id":"${publishingIds.user}"}'::jsonb,
            null, null
          )::text`,
        ),
      ),
    ).toEqual({ applied: true, code: "applied", reasons: [] });
    expect(
      JSON.parse(
        runSql(
          "full_chain",
          `select public.apply_digital_product_catalog_update(
            '${publishingIds.store}', '${publishingIds.secondProduct}', '${publishingIds.user}',
            '{"product_type":"physical"}'::jsonb, null, null
          )::text`,
        ),
      ),
    ).toEqual({ applied: true, code: "applied", reasons: [] });
    expect(
      runSql(
        "full_chain",
        `select product_type || ':' || (digital_rights_affirmed_at is null)::text || ':' ||
          (digital_rights_affirmed_by_user_id is null)::text
         from public.products where id = '${publishingIds.secondProduct}'`,
      ),
    ).toBe("physical:true:true");

    const secondAttemptWithoutFreshRights = JSON.parse(
      runSql(
        "full_chain",
        `select public.apply_digital_product_catalog_update(
          '${publishingIds.store}', '${publishingIds.secondProduct}', '${publishingIds.user}',
          '{"product_type":"digital"}'::jsonb, null, null
        )::text`,
      ),
    ) as { applied: boolean; code: string; reasons: string[] };
    expect(secondAttemptWithoutFreshRights).toEqual({
      applied: false,
      code: "fresh_rights_affirmation_required",
      reasons: ["rights_missing"],
    });
  });

  it("keeps the mutation service-role-only and returns neutral cross-tenant denial", () => {
    expect(
      runSql(
        "full_chain",
        `select
          has_function_privilege('anon', 'public.apply_digital_product_catalog_update(uuid,uuid,uuid,jsonb,jsonb,jsonb)', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.apply_digital_product_catalog_update(uuid,uuid,uuid,jsonb,jsonb,jsonb)', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.apply_digital_product_catalog_update(uuid,uuid,uuid,jsonb,jsonb,jsonb)', 'execute')::text`,
      ),
    ).toBe("false:false:true");
    expect(
      runSql(
        "full_chain",
        `select
          has_function_privilege('anon', 'public.acquire_digital_readiness_mutation_lock()', 'execute')::text || ':' ||
          has_function_privilege('authenticated', 'public.acquire_digital_readiness_mutation_lock()', 'execute')::text || ':' ||
          has_function_privilege('service_role', 'public.acquire_digital_readiness_mutation_lock()', 'execute')::text`,
      ),
    ).toBe("false:false:false");
    expect(
      JSON.parse(
        runSql(
          "full_chain",
          `select public.apply_digital_product_catalog_update(
            '11000000-0000-4000-8000-000000000099', '${publishingIds.product}', '${publishingIds.user}',
            '{"title":"Forbidden"}'::jsonb, null, null
          )::text`,
        ),
      ),
    ).toEqual({ applied: false, code: "product_unavailable", reasons: [] });
    expect(
      JSON.parse(
        runSql(
          "full_chain",
          `select public.apply_digital_product_catalog_update(
            '${publishingIds.store}', '${publishingIds.product}',
            '01000000-0000-4000-8000-000000000099',
            '{"title":"Forbidden"}'::jsonb, null, null
          )::text`,
        ),
      ),
    ).toEqual({ applied: false, code: "product_unavailable", reasons: [] });
  });

  it("serializes publishing against a concurrent update of the sole ready version", async () => {
    runSql(
      "full_chain",
      `update public.products set status = 'draft'
       where id = '${publishingIds.product}';
       update public.product_variants set status = 'archived'
       where id = '${publishingIds.variantTwo}';
       update public.digital_product_asset_versions set status = 'ready'
       where id = '${publishingIds.versionOne}';`,
    );

    const versionMutation = runSqlAsync(
      "full_chain",
      `begin;
       update public.digital_product_asset_versions set status = 'processing'
       where id = '${publishingIds.versionOne}';
       set constraints enforce_active_digital_product_readiness immediate;
       select pg_sleep(1.5);
       commit;`,
      "digital-readiness-version-race",
    );
    await waitForPostgresSession("full_chain", "digital-readiness-version-race");

    const publish = runSqlAsync(
      "full_chain",
      `select public.apply_digital_product_catalog_update(
        '${publishingIds.store}', '${publishingIds.product}', '${publishingIds.user}',
        '{"status":"active"}'::jsonb, null, null
      )::text`,
      "digital-readiness-publish-race",
    );

    const [versionResult, publishResult] = await Promise.all([
      versionMutation,
      publish,
    ]);
    expect(versionResult).toBe("");
    expect(JSON.parse(publishResult)).toEqual({
      applied: false,
      code: "digital_product_not_ready",
      reasons: [`variant_missing_file:${publishingIds.variantOne}`],
    });
    expect(
      runSql(
        "full_chain",
        `select p.status || ':' || v.status
         from public.products p
         join public.digital_product_asset_versions v
           on v.id = '${publishingIds.versionOne}'
         where p.id = '${publishingIds.product}'`,
      ),
    ).toBe("draft:processing");
  });

  it("serializes catalog variant writes with direct variant updates without deadlocking", async () => {
    const proposedVariants = JSON.stringify([
      {
        id: publishingIds.variantOne,
        title: "Catalog wins after serialization",
        sku: "DIGITAL-BLUE",
        sku_mode: "manual",
        image_urls: [],
        group_image_urls: [],
        option_values: { Color: "Blue" },
        price_cents: 1200,
        inventory_qty: 0,
        is_made_to_order: false,
        is_default: true,
        status: "active",
        sort_order: 0,
      },
      {
        id: publishingIds.variantTwo,
        title: "Red",
        sku: "DIGITAL-RED",
        sku_mode: "manual",
        image_urls: [],
        group_image_urls: [],
        option_values: { Color: "Red" },
        price_cents: 1200,
        inventory_qty: 0,
        is_made_to_order: false,
        is_default: false,
        status: "archived",
        sort_order: 1,
      },
    ]).replaceAll("'", "''");

    const catalogUpdate = runSqlAsync(
      "full_chain",
      `begin;
       set local deadlock_timeout = '100ms';
       set local lock_timeout = '5s';
       do $catalog$
       begin
         perform pg_advisory_xact_lock(
           hashtextextended('myrivo:digital-product-readiness:v1', 0)
         );
         perform 1 from public.products
         where id = '${publishingIds.product}'
         for update;
       end;
       $catalog$;
       select pg_sleep(1.5);
       select public.apply_digital_product_catalog_update(
         '${publishingIds.store}', '${publishingIds.product}', '${publishingIds.user}',
         '{}'::jsonb, '${proposedVariants}'::jsonb, '["Color"]'::jsonb
       )::text;
       commit;`,
      "digital-readiness-catalog-variant-race",
    );
    await waitForPostgresSession(
      "full_chain",
      "digital-readiness-catalog-variant-race",
    );

    const directVariantUpdate = runSqlAsync(
      "full_chain",
      `begin;
       set local deadlock_timeout = '100ms';
       set local lock_timeout = '5s';
       update public.product_variants
       set status = 'archived'
       where id = '${publishingIds.variantOne}';
       commit;`,
      "digital-readiness-direct-variant-race",
    );
    await waitForPostgresLock(
      "full_chain",
      "digital-readiness-direct-variant-race",
    );

    const [catalogResult, directResult] = await Promise.all([
      catalogUpdate,
      directVariantUpdate,
    ]);
    expect(directResult).toBe("");
    expect(JSON.parse(catalogResult)).toEqual({
      applied: true,
      code: "applied",
      reasons: [],
    });
    expect(
      runSql(
        "full_chain",
        `select p.status || ':' || v.status || ':' || v.title
         from public.products p
         join public.product_variants v on v.product_id = p.id
         where p.id = '${publishingIds.product}'
           and v.id = '${publishingIds.variantOne}'`,
      ),
    ).toBe("draft:archived:Catalog wins after serialization");
  });

  it("rejects moving the sole ready preview away from an active digital product", () => {
    prepareRelationMoveFixture();

    expectRejected(
      "full_chain",
      `begin;
       update public.digital_product_previews
       set product_id = '${publishingIds.secondProduct}',
           public_preview_path = '${publishingIds.store}/${publishingIds.secondProduct}/merchant-override-${"d".repeat(64)}.jpg'
       where product_id = '${publishingIds.product}';
       set constraints enforce_active_digital_product_readiness immediate;
       rollback;`,
    );
    expect(
      runSql(
        "full_chain",
        `select p.status || ':' || preview.product_id::text
         from public.products p
         join public.digital_product_previews preview on preview.product_id = p.id
         where p.id = '${publishingIds.product}'`,
      ),
    ).toBe(`active:${publishingIds.product}`);
  });

  it("rejects moving the sole ready asset version away from an active digital product", () => {
    prepareRelationMoveFixture();
    runSql(
      "full_chain",
      `insert into public.digital_product_assets(
         id, store_id, product_id, product_variant_id, label, active
       ) values (
         '${publishingIds.secondProductAsset}', '${publishingIds.store}',
         '${publishingIds.secondProduct}', null, 'Destination asset', true
       ) on conflict (id) do nothing;`,
    );

    expectRejected(
      "full_chain",
      `begin;
       update public.digital_product_asset_versions
       set asset_id = '${publishingIds.secondProductAsset}',
           storage_path = '${publishingIds.store}/${publishingIds.secondProduct}/${publishingIds.secondProductAsset}/v1/blue.pdf'
       where id = '${publishingIds.versionOne}';
       set constraints enforce_active_digital_product_readiness immediate;
       rollback;`,
    );
    expect(
      runSql(
        "full_chain",
        `select p.status || ':' || version.asset_id::text || ':' || version.product_id::text
         from public.products p
         join public.digital_product_asset_versions version on version.product_id = p.id
         where p.id = '${publishingIds.product}'
           and version.id = '${publishingIds.versionOne}'`,
      ),
    ).toBe(
      `active:${publishingIds.assetOne}:${publishingIds.product}`,
    );
  });
});
