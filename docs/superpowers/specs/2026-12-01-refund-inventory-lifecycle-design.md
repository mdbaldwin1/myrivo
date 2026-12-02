# Refund Inventory Lifecycle Design

## Intent

Complete the physical-order lifecycle when a still-unfulfilled order becomes cumulatively fully refunded. The successful financial transition must also stop fulfillment and restore inventory exactly once, including when Stripe webhooks retry.

## Goals

- When cumulative succeeded refunds reach the order total and fulfillment is still pending, set the order and fulfillment lifecycle to `cancelled`.
- Restore the exact physical inventory deducted by checkout, using the order's recorded sale movements.
- Write compensating `restock` movements and an auditable restoration record in the same transaction as the refund transition.
- Make retries and concurrent refund events idempotent.
- Repair the already-refunded Sophie duplicate through the released database transition without charging the customer.

## Non-goals

- Do not automatically restock partial refunds.
- Do not automatically restock orders already packing, shipped, or delivered; those require an explicit return/disposition workflow.
- Do not infer item quantities from refund dollars.
- Do not change Stripe charge or refund behavior.

## Approaches

1. Restock every succeeded refund. Rejected because partial refunds and delivered/damaged goods do not imply returned stock.
2. Add a manual restock action only. Rejected because duplicate unfulfilled full refunds should be safe and automatic, and a second operator step caused this incident.
3. Use an atomic conditional database transition. Selected because the database already owns refund idempotency and inventory mutations, and it can lock the order, verify cumulative full refund plus pending fulfillment, and apply one compensating transition.

## Design

Add `cancelled` to the fulfillment state constraint and application types. Add a restoration ledger keyed uniquely by order ID. A database function invoked from the authoritative refund synchronization transaction will:

1. Lock the order.
2. Confirm the order is paid, fulfillment is `pending_fulfillment`, and cumulative succeeded refunds meet or exceed the order total.
3. Claim the unique restoration ledger row.
4. Aggregate the order's negative `sale` inventory movements.
5. Restore variant inventory where a variant was sold, restore product inventory consistently with checkout's aggregate model, and insert compensating `restock` movements tied to the order.
6. Set order status and fulfillment status to `cancelled` and write an audit event.

The claim and all mutations occur in one transaction. If any mutation fails, the refund synchronization rolls back so Stripe webhook replay can retry safely. Existing already-succeeded refunds can be repaired by a service-role RPC that runs the same transition; it does not call Stripe.

## Validation

- Migration tests cover full pending physical refunds, cumulative partial refunds, retry idempotency, digital-only orders, and ineligible fulfillment states.
- Route and UI tests cover the new cancelled fulfillment state.
- Repository lint, typecheck, test, and build gates pass.
- Preview/production deployment is verified before the production repair RPC is invoked.
