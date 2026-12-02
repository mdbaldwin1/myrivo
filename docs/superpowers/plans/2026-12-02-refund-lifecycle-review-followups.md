# Refund Lifecycle Review Follow-ups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the two non-blocking refund lifecycle review findings by making cancelled fulfillment terminal throughout application types and strengthening cumulative-refund regression coverage.

**Architecture:** Extend existing route-local fulfillment unions and the shipping monotonic resolver to accept `cancelled`, with cancelled always winning over carrier updates. Expand the existing real-PostgreSQL cumulative-refund contract test with exact pre-threshold and post-threshold side-effect assertions.

**Tech Stack:** TypeScript, React, Next.js, Vitest, PostgreSQL migration contract tests.

**Spec:** `docs/superpowers/specs/2026-12-01-refund-inventory-lifecycle-design.md`

## Global Constraints

- `cancelled` is terminal and must never be advanced by stale shipment or carrier updates.
- Partial refunds must not change fulfillment or inventory.
- Cumulative succeeded refunds reaching the full order total must restore inventory exactly once.
- No database schema or refund execution behavior changes are in scope.

## Review Focus

- Carrier updates against cancelled orders preserve cancelled status.
- Route-local query result types accept cancelled production rows.
- Partial refunds leave order state and inventory unchanged before the threshold.
- The threshold-crossing refund creates exactly one restoration ledger row.
- Reprocessing after restoration does not add movements or inventory.

---

### Task 1: Terminal cancelled fulfillment propagation

**Files:**
- Modify: route-local and dashboard fulfillment unions found under `apps/web`
- Modify: `apps/web/lib/shipping/provider.ts`
- Test: `apps/web/tests/shipping-fulfillment-state.test.ts`

**Interfaces:**
- Consumes: existing `FulfillmentStatus` and `resolveMonotonicFulfillmentStatus`
- Produces: cancelled-aware local types and a resolver that returns `cancelled` unchanged

- [ ] Add a failing resolver test proving a delivered carrier event cannot resurrect a cancelled order.
- [ ] Run the targeted test and confirm the missing cancelled support fails.
- [ ] Add `cancelled` to relevant local unions and model it as terminal in the resolver.
- [ ] Run the targeted tests and typecheck.

### Task 2: Cumulative refund contract assertions

**Files:**
- Modify: `apps/web/tests/digital-products-migration.test.ts`

**Interfaces:**
- Consumes: existing physical refund fixture and refund synchronization helpers
- Produces: explicit assertions for threshold behavior and exact-once side effects

- [ ] Strengthen the cumulative-refund test with literal assertions for order state, inventory, movement counts, and restoration ledger before and after the threshold.
- [ ] Mutation-check the assertions by temporarily inverting one expected threshold result and observing the test fail.
- [ ] Restore the correct expectation and run the targeted migration test.

### Task 3: Verification and release

**Files:**
- Modify: `CHANGELOG.md`

- [ ] Document the user-visible terminal cancellation hardening under `[Unreleased]`.
- [ ] Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.
- [ ] Open a feature PR into `develop`, wait for checks, and squash merge.
- [ ] Promote `develop` to `main` with a merge commit and verify CI, deployment, and the production domain.
