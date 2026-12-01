# Changelog

All notable changes to this project will be documented in this file.
## [Unreleased]

### Fixed
- Fixed promoted Stripe checkouts failing after payment capture, so paid orders, inventory movements, promotion redemptions, and fees finalize atomically and remain safe to replay before confirmation notifications are sent.

## [0.2.0] - 2026-08-18

### Added
- Made digital products generally available to every store, replacing the per-store opt-in and the release acceptance gate with an opt-out setting.
- Let fulfillment belong to a variant rather than a whole product, so one painting can be sold as a download, as a print in the post, and as the original canvas from a single listing, with shipping charged and an address collected only for the parts that ship.
- Moved customer downloads beside the SKU, at whichever unit a buyer actually buys - the product, a variant, or an option under a variant.
- Held a new variant's files in the browser until the product is saved, so a whole variant can be built in one pass, and uploaded them with the save that creates it.
- Let merchants watermark the storefront images buyers browse, and put the original back afterwards, so the picture on show can be the artwork being sold.
- Opened product images at full size, and gathered featuring, replacing, watermarking, and removal into one menu on each image.
- Asked merchants to confirm their right to sell each file once it is uploaded, rather than by a checkbox signed before any file exists.
- Published version 2 of the platform and storefront terms and the storefront privacy notice, covering digital distribution rights, delivery, and refunds.
- Added a preview-first store onboarding system with resumable setup sessions, onboarding-first first-product creation, AI/deterministic storefront generation, reveal-to-workspace handoff, launch-readiness guidance, and platform onboarding analytics.
- Added configurable per-customer promotion redemption caps with race-safe checkout enforcement, redemption ledger tracking, and merchant promotion controls for unlimited, one-per-customer, or custom customer limits.
- Added governance metadata to the Myrivo docs library, including documented ownership, review cadence, next-review dates, and an overdue-doc review process.
- Added a shared refunds/disputes contract module and new operational docs describing the intended financial statuses, refund reasons, dispute lifecycle, and merchant UX model.
- Added order-level refund request persistence, merchant refund actions in the order flyout, refund history in order detail, and audit-backed refund request recording.
- Added Stripe-backed refund execution, dispute synchronization, customer refund/dispute messaging with Email Studio templates, and billing-report visibility for refund/dispute operations.

- Added public-site marketing analytics with CTA/signup funnel tracking, admin reporting at `/dashboard/admin/marketing`, and lightweight experiment support for conversion optimization.
- Added a platform-managed cookie compliance layer with a public cookie policy, shopper cookie preferences banner, footer cookie controls, and consent-gated storefront analytics.
- Added a store privacy compliance layer with configurable point-of-collection notices, California rights surfaces, shopper privacy request intake, and operator workflow hooks in Store Settings > Legal.
- Added store-level Privacy Policy and Terms & Conditions management with Store Settings > Legal, storefront legal routes, template-backed previews, and explicit draft/publish safeguards.
- Reworked legal policy management into a two-tier model: Myrivo-managed platform Privacy/Terms documents plus admin-managed storefront legal base templates, with merchants now limited to store-specific variables and approved addenda in Store Settings > Legal.
- Seeded thorough v1 baselines for platform and storefront legal documents, backfilled missing storefront legal snapshots, and automatically seed new stores with published customer-facing Privacy Policy and Terms & Conditions documents.
- Added a public accessibility statement, global skip link support, storefront current-page semantics, reduced-motion hardening, and accessible chart fallbacks across shared storefront and dashboard shell surfaces.
- Rebuilt storefront editing around Storefront Studio, moved builder-owned content/settings into the Studio canvas, and retired duplicate legacy builder routes into redirects or Studio handoff pages while leaving operational settings outside the builder.
- Added Email Studio as the canonical transactional-template workspace, with legacy email editing routes redirected into it and sample-data preview support for lifecycle email composition.
- Initial Myrivo platform foundation with monorepo tooling, web app scaffold, Supabase schema, and Stripe integration skeleton.
- Added Tailwind-based UI foundation with componentized page sections and theme token variables.
- Added configurable pricing module for fee/tier behavior and wired Stripe handlers to plan config.
- Added automated Vercel deployment workflow for `main` (production only).
- Expanded AGENTS policy with explicit UI/componentization/configurability and CI/CD standards.
- Added Supabase project initialization/linking support with generated config and remote migration push workflow.
- Added merchant auth and onboarding flow (`signup`, `login`, auth callback, and store bootstrap with server-authenticated owner assignment).
- Hardened Vercel production deploy workflow with explicit team scope and project-access preflight checks.
- Updated Vercel production deploy workflow to link the project at runtime, removing dependency on static org/project IDs.
- Added root `vercel.json` with Next.js framework override to align Vercel build output expectations.
- Updated Vercel deploy workflow to run from `apps/web` (`--cwd`) to support monorepo Next.js output paths.
- Added `apps/web/vercel.json` so Vercel CLI treats the web workspace as Next.js during CI deploys.
- Set `turbopack.root` in web Next.js config for stable monorepo resolution in CI builds.
- Made `turbopack.root` environment-aware (Vercel workspace root vs local monorepo root).
- Updated deploy workflow to run `vercel build` with `VERCEL=1` so Next.js selects the Vercel-specific monorepo root path.
- Switched production Next.js builds to webpack (`next build --webpack`) to avoid Turbopack monorepo resolver failures in CI.
- Updated Vercel prebuilt pipeline to build with `--prod` so deploy target matches production environment.
- Simplified production deploy to direct `vercel deploy --prod` (no `--prebuilt`) to avoid prebuilt runtime path issues.
- Fixed Vercel production build resolution by adding app-scoped `apps/web/tsconfig.base.json` and wiring `apps/web/tsconfig.json` to extend it.
- Updated production deploy workflow to wait for final Vercel deploy result (removed `--no-wait`) while retaining workflow timeout guardrails.
- Replaced dashboard placeholder with authenticated tenant dashboard for product catalog and inventory management.
- Hardened `/api/products` to derive store ownership from authenticated session, removing client-controlled `storeId` and adding update support.
- Hardened Stripe checkout creation to use authenticated owner/store resolution and Stripe customer reuse instead of client-provided customer/store identifiers.
- Expanded Stripe webhook handling for checkout completion plus subscription create/update/delete lifecycle synchronization.
- Added pricing utility for Stripe price ID to plan mapping, with tests, to keep plan/fee behavior configurable and deterministic.
- Updated Vercel `ignoreCommand` to skip all Git-triggered builds so deployments are controlled solely by the `main` GitHub Actions release workflow.
- Fixed Supabase server client cookie write handling in Server Components to prevent dashboard runtime exceptions during auth session refresh.
- Fixed production dashboard/runtime crashes caused by strict global app URL env parsing; app URL is now resolved lazily with Vercel fallback when billing routes need it.
- Split env access into public/browser-safe vs server-only parsing to prevent signup/login runtime failures when service-role env vars are unavailable client-side.
- Added configurable Stripe stub mode (`STRIPE_STUB_MODE`) so local development can run full subscription and checkout flows without live Stripe calls.
- Added shared billing checkout helper and subscription plan-selection API to centralize paid/free plan transitions.
- Added merchant settings APIs and UI for store profile, branding, domain management, and storefront status control.
- Added dashboard layout navigation and new merchant operations pages for orders and settings.
- Added storefront runtime route (`/s/[slug]`) with cart and stub checkout pipeline that creates orders/order-items and decrements inventory.
- Added root host-based tenant resolution so non-platform hosts can render storefront content directly.
- Added sign-out API/button and onboarding guardrails to prevent duplicate store bootstrap for a single owner account.
- Added order totals utility and tests to keep platform-fee calculation behavior deterministic and configurable.
- Added transactional checkout migration with a service-role-only RPC that atomically creates orders, decrements inventory, and writes inventory ledger events.
- Added merchant policy settings (support email, announcement, fulfillment, shipping/return copy) with dashboard editing and storefront rendering.
- Added order details API/UI and inventory movement dashboard panel for stronger merchant operations visibility.
- Expanded dashboard overview with KPIs, low-stock alerts, and recent-order summaries.
- Expanded home/marketing page with differentiator value cards and pricing preview.
- Upgraded storefront visual design with branding-driven theme tokens and richer trust/policy content.
- Added product merchandising metadata (`sku`, `image_url`, `is_featured`) with dashboard controls and storefront image rendering.
- Added store policy data model (`store_settings`) and dashboard editor for announcements, fulfillment messaging, support, shipping, and returns.
- Added local domain-verification helper action in dashboard to support non-production domain workflow testing.
- Added release-readiness checklist doc for QA, Stripe cutover, and operations signoff.
- Added promotions system (promo codes, percent/fixed discounts, limits, active windows) with dashboard management and checkout integration.
- Added order fulfillment workflow fields and dashboard controls for `unfulfilled`, `processing`, `fulfilled`, and `shipped`.
- Added configurable storefront content blocks with dashboard editor and public storefront rendering.
- Added inventory adjustment API and dashboard actions that write explicit `restock`/`adjustment` ledger events.
- Added orders CSV export endpoint and dashboard export control for merchant reporting workflows.
- Hardened promo redemption by moving final promo validation/redemption into transactional checkout RPC for race-safe discount application.
- Added promo preview endpoint and storefront apply flow for pre-checkout discount visibility.
- Added `dashboard/insights` with revenue trend visualization and operational stock/revenue metrics.
- Added API rate limiting for checkout and promo preview endpoints to reduce abuse/spam risk.
- Added audit events model and non-blocking audit writes for high-impact merchant operations (store/product/promo/order/inventory changes).
- Added Playwright E2E harness with full merchant journey test and local-server-aware configuration.
- Added dashboard loading/error states and storefront loading state for better resilience and UX continuity.
- Added operational docs: env matrix, release runbook, and incident playbook.
- Hardened owner-store bundle loading to gracefully tolerate missing optional relation cache entries (`store_settings`, `store_content_blocks`) instead of crashing dashboard routes.
- Added owner-authenticated audit events API and dashboard Insights panel for filtering/viewing recent operational events.
- Added feature-flagged manual domain verification control (`NEXT_PUBLIC_ENABLE_MANUAL_DOMAIN_VERIFY`) for local/dev domain workflow simulation.
- Added shared Supabase error classifier and storefront-safe fallbacks so missing optional relations in schema cache no longer crash tenant storefront rendering.
- Expanded Playwright coverage with dedicated settings/domain workflow and storefront visibility-gating scenarios.
- Fixed draft-store UX so authenticated owners can preview `/s/[slug]` before activation, while public traffic remains restricted to active stores.
- Hardened authenticated mutation APIs with same-origin request enforcement (CSRF mitigation) across store/product/promotion/order/inventory/subscription actions.

### Changed
- Judged publishing readiness by the variants that are downloads, so a product is not held back by variants that ship.
- Showed buyers a digital variant only as its watermarked preview while still showing photographs of anything that ships, instead of hiding every image of a product that has a download.
- Gave files, variants, and options one shared list and row, so an action means and looks the same wherever it appears.
- Explained unavailable controls with the app's own tooltip rather than the browser's.
- Hardened digital-product acceptance with database-owned deployment configuration, canonical typed evidence, real Stripe test refunds, fail-closed dispute capability checks, and deeper keyboard/dynamic-state accessibility workflows.
- Added signed scenario-specific provider evidence, mutually authenticated dispute-test helpers, exact webhook correlation, five-session grant-boundary checks, and immutable replacement buyer verification.
- Redacted acceptance sessions with independent HMAC digests, added recursive evidence leak rejection, ledger-backed webhook signature proof, isolated dispute-opened coverage, and a nonproduction one-shot post-reservation signing fault.
- Corrected grant-boundary evidence to compare exact IDs, verified final storage bytes and filenames beyond the 303 redirect, and expanded keyboard upload/publish/checkout and replacement-dialog accessibility coverage.
- Separated issued download usage from released reservation audits, required successful post-fault retry evidence, and made zoom/download accessibility actions mandatory rather than conditional.
- Unified the release CLI and application tests on one canonical signed-evidence verifier and added dynamic axe checks for signing, limit, delivery, refund, and dispute transitions.
- Strengthened canonical verification across checkout manifests, issued grants, financial webhook/access state, Resend delivery timestamps, and exact delivery-attempt chronology.
- Added full-scenario adversarial release evidence, immutable old/new replacement observations, normalized dispute access proofs, ordered delivery timestamps, persisted unique Resend message IDs, and mandatory mobile/desktop keyboard and live-region acceptance coverage.
- Made the shared verifier the sole release semantic authority with actual CLI pass/fail integration, required released-grant/retry and persisted delivery-resend proof, corrected refund-versus-lost-dispute buyer copy, and expanded responsive failure/recovery accessibility coverage.
- Pinned the five-grant acceptance boundary to the production `409 download_limit_reached` response and required delivery-retry evidence to prove a succeeded final job, exact attempt count, and persisted merchant-resend notification.

- Bound acceptance observations to newly completed checkout orders, enabled tightly allowlisted preview builds, added Resend message/access-link retrieval, removed synthetic financial certification, and made unsupported provider scenarios fail the release gate.
- Added a service-role-only, run/store/project-bound non-production acceptance controller with tamper-resistant audit, separate evidence signing credentials, valid image fixtures, and encoded Stripe-hosted digital/mixed checkout journeys.
- Made digital-product promotion evidence current-run and signed, added a production-disabled acceptance control plane with independent state observations, moved core acceptance actions into the merchant/buyer UI, enforced unique migration versions with release/session privilege tests, and added retryable download network-timeout feedback.
- Removed digital-download bearers from request paths and browser history through fragment-to-HttpOnly-session exchange, added a database-authoritative provider/reviewer rollout interlock and fail-closed release command, and improved reduced-motion and download-progress feedback.
- Kept checkout and signed-in first access bearer-free by establishing download sessions server-side, made grant issuance a trusted-origin POST, made fragment exchange retry-safe, and bound acceptance to the exact release, evidence digest, origin, environment, and pre-merge promotion check.
- Added production-readiness validation for digital products with release security contracts, gated end-to-end and responsive axe journeys, a complete operations/incident runbook, and explicit real Stripe/Resend acceptance evidence requirements.
- Added store-scoped, default-off digital-product rollout controls with plan eligibility, database-authoritative catalog and checkout gates, Digital/Mixed Studio scenarios, editable safe delivery email copy, privacy-safe operational telemetry, and audited admin-only delivery health and repair actions.
- Added native digital products with private multi-file delivery, watermarked image previews, digital-only and mixed checkout support, 48-hour secure access links, five atomic download grants per file with 60-second same-session retry grace, personal-use licensing, and refund/dispute access controls.
- Hardened digital-product uploads with tenant-bound upload intents, streamed byte verification, immutable replacements, safe catalog removal, bounded metadata-free watermarked previews, and stable same-store preview overrides.
- Prevented undeliverable digital products from publishing with transactional rights, preview, and per-variant file readiness checks plus safe fulfillment-type conversion rules.
- Made paid digital delivery durable with transactionally queued manifest jobs, leased retries, bounded exponential backoff, atomic entitlement and purchase-token materialization, provider-idempotent email handoff, and merchant-visible terminal failures.
- Added reliable digital order-delivery notifications with enriched order confirmations, attempt-by-attempt provider auditing, durable retries, neutral 48-hour access copy, and tenant-authorized idempotent merchant resend that rotates links without resetting download grants.
- Completed customer digital access with anti-enumeration link recovery, transactionally queued 48-hour recovery emails, short authenticated order-history sessions, polished accessible download and recovery pages, and a versioned personal-use license.
- Rebuilt the merchant catalog for digital products with fulfillment-first browsing, publish-readiness guidance, multi-file upload and lifecycle management, variant-scoped deliverables, and an exact public-preview workspace that keeps originals private.
- Finished the digital buyer and order experience with safe variant file summaries, digital/physical cart grouping, post-payment first access, signed-in refund/dispute states, merchant delivery operations, and explicit digital refund consequences.

### Fixed
- Kept a mixed product's rights affirmation and its printed stock, which older rules erased whenever a product's own default disagreed with one of its variants.
- Closed a gap where a product that ships by default but sells one download escaped the digital publishing rules entirely, and could go live with no file, no rights, and no buyer preview.
- Allowed files to be attached to a download sold from an otherwise physical product.
- Paired staged files with the variant they were staged on by position rather than by a SKU that is regenerated on save.
- Explained why a live product refuses to give up its last file instead of failing with a generic server error.
- Raised the editor's own prompts, menus, and tooltips above the sheet that opens them, where a backdrop had been swallowing every click.
- Stopped a click on an image's menu from also opening the file picker behind it.
- Let an account be erased without losing the consent record the platform must retain.
- Kept end-to-end test runs away from shared backends.
- Rejected JSON null and wrong-type values for every digital-product telemetry dimension, and kept delivery-failure telemetry on the bounded repair-generation attempt count so long-lived global attempt history cannot roll back a failure transition.
- Closed digital-product rollout races by requiring active plan eligibility in the application, rechecking pending digital settlement inside the database transaction, preserving completed paid-order repair, resetting only an audited delivery repair budget, serializing duplicate operator actions, and enforcing event-specific typed telemetry dimensions.
- Made refund and dispute digital-access transitions atomic, deterministically source-ordered, idempotent, audited, retryable, and reconcilable, with one-winner refund execution, capability-aware durable financial notifications, cumulative full-refund revocation, and dispute-specific suspension/restoration.
- Kept digital checkout timeout recovery available when transient status responses are empty or malformed, while separating initial purchase-email state from later merchant resend notifications in order operations.
- Made post-payment digital preparation resilient beyond the initial polling window with a safe manual retry, preserved physical next steps for mixed-order delivery failures, restored checkout form ownership and accessible pre-submit validation, and restricted fresh-link resend to completed eligible deliveries.
- Kept merchant digital-product readiness authoritative after rights, file, and preview changes; isolated async catalog work across product switches; restored failed private uploads after reload; removed physical inventory language from digital variants; and enforced zero-stock/non-made-to-order digital invariants in both API and database writes.
- Hardened digital-link recovery with platform-trusted keyed IP throttling that survives cookie resets, bounded quantized response envelopes plus audit-free database decoy work, and removal of UUID-derived order references from bearer responses.
- Bound malformed digital-download reservation cleanup to caller-known request identity and authenticated opaque browser sessions so swapped responses and client-controlled cookies cannot release or bypass limits for another request.
- Fixed digital storefront cart handling so zero-inventory downloads remain purchasable and visibly available in product grids, persisted carts are transactionally repaired from the active catalog, stale or mismatched selections are removed, duplicate digital quantities are constrained to one, and checkout type/composition snapshots are enforced against authoritative catalog data.
- Made storefront checkout retries idempotent across double submits, reloads, legacy cart completion, mutable catalog or promotion changes, ambiguous Stripe responses, and checkout-session persistence failures; accepted Stripe session IDs are bound even without a redirect URL, paid sessions finalize from the immutable purchase snapshot regardless of later store status, and stub/free retries create one order.
- Fixed shipping-order checkout capture so Stripe-collected shipping addresses are saved onto orders and shown in the merchant order flyout.
- Fixed custom-domain storefront routing so verified domains keep clean paths like `/`, `/products`, `/about`, `/cart`, and `/checkout` instead of leaking back to `/s/:storeSlug/...`.
- Fixed storefront cart/checkout accessibility metadata and stabilized merchant E2E flows so release validation matches the current store-scoped dashboard, onboarding, and draft/live storefront behavior.
- Fixed merchant order flyouts so customer-entered order notes now appear in the order summary when present.
- Fixed storefront product detail pricing so changing quantity updates the displayed total before the item is added to cart.
