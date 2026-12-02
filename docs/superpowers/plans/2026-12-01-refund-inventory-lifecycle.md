# Refund Inventory Lifecycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Atomically cancel and restock still-unfulfilled physical orders when cumulative succeeded refunds reach the full order total.

**Architecture:** Extend the authoritative PostgreSQL financial transition with an idempotent physical-lifecycle helper backed by a unique restoration ledger. Expose `cancelled` as a fulfillment state throughout the application and use the same helper for production reconciliation of pre-release refunds.

**Tech Stack:** PostgreSQL/PLpgSQL, Supabase, Next.js, TypeScript, Vitest

**Spec:** `docs/superpowers/specs/2026-12-01-refund-inventory-lifecycle-design.md`

## Global Constraints

- Never restock partial, packing, shipped, or delivered orders automatically.
- Never infer returned quantities from refund amounts.
- All state and inventory changes must be atomic and idempotent.
- The repair path must not call Stripe or create another refund.

## Review Focus

- Replayed Stripe events must never duplicate inventory.
- Cumulative partial refunds must restore only when they reach the complete order total.
- Product-level and variant-level inventory must remain consistent.
- Digital-only orders must not create inventory movements.
- Fulfillment already in progress must not be silently cancelled or restocked.

---

### Task 1: Transactional physical refund transition

**Files:**
- Create: `supabase/migrations/20261201220000_refund_physical_inventory_lifecycle.sql`
- Modify: `apps/web/tests/digital-products-migration.test.ts`

**Interfaces:**
- Produces: `apply_full_refund_physical_lifecycle(uuid)` and `reconcile_full_refund_physical_lifecycle(uuid)` database functions plus `refund_inventory_restorations` ledger.
- Consumes: `orders`, `order_refunds`, `inventory_movements`, `products`, `product_variants`, and `audit_events`.

- [ ] Write migration tests for eligible full refunds, cumulative partial refunds, retry idempotency, ineligible fulfillment, and digital-only orders.
- [ ] Run the focused migration tests and confirm they fail before the migration exists.
- [ ] Implement the minimal migration and integrate it into `sync_refund_digital_access` without weakening existing financial/digital idempotency.
- [ ] Run focused migration tests and confirm they pass.
- [ ] Commit with `fix: restore inventory after full unfulfilled refunds`.

### Task 2: Cancelled fulfillment application contract

**Files:**
- Modify: `apps/web/types/database.ts`
- Modify: `apps/web/components/dashboard/orders-manager.tsx`
- Modify: relevant order formatting and route tests
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: database fulfillment value `cancelled` from Task 1.
- Produces: safe rendering/filtering of cancelled fulfillment with no forward transitions.

- [ ] Write failing tests that render and enforce the cancelled fulfillment state.
- [ ] Run focused tests and confirm failure.
- [ ] Update types, labels, options, transition behavior, and changelog.
- [ ] Run focused tests and confirm they pass.
- [ ] Run lint, typecheck, full test suite, and build.
- [ ] Commit with `fix: represent refunded orders as cancelled fulfillment`.

### Task 3: Review, release, and production reconciliation

**Files:**
- No product-code files expected unless review finds a defect.

**Interfaces:**
- Consumes: reviewed branch and production reconciliation RPC from Tasks 1-2.
- Produces: merged develop/main release, verified production deployment, and repaired Sophie order state.

- [ ] Request a fresh whole-branch code review and resolve all Critical/Important findings with RED-GREEN tests.
- [ ] Push the feature branch, open a PR to `develop`, wait for required checks, and squash merge.
- [ ] Open and merge the release promotion PR from `develop` to `main` with a merge commit after checks pass.
- [ ] Verify the production deployment target, commit, health, and error logs.
- [ ] Invoke the reconciliation RPC for Sophie's refunded duplicate and verify order, inventory movements, inventory totals, and Stripe refund state.
- [ ] Close/update the tracked issue and run the repository session-close checklist.
