# MIPS STORE operations release

This branch keeps the AI Studio storefront as the default. The operations migration is additive and keeps the earlier migrations and checkout functions. It updates the active Signature variants to 220 MAD with a 280 MAD comparison price while preserving stock counts and previous order amounts. The official business phone and WhatsApp are +212663368805. Earlier migrations remain in the historical ledger and the new migration updates the active contact setting.

## Checkout and operations

- The Studio cart and Buy Now use Supabase SKU and stock data. Buy Now keeps an independent selection so it cannot replace the customer's existing cart. Guests can submit a COD order. The quote and transactional order use the same database rules for MIPS10, shipping, and totals. The order transaction locks the variants and stores a price snapshot and coupon. Receipt access uses a signed HTTP-only cookie, and public tracking returns status only.
- Shipping starts at zero across Morocco. The administration editor can change the fee, optional free-delivery threshold, active status and localized estimate. Carrier records are manual configuration, with tracking references recorded per order.
- Authorized staff use the sidebar for database-backed sales, variants and inventory, order transitions, customer totals, media, reviews and approved content. A visible dashboard refreshes every 30 seconds. The AI Studio homepage has its own setting for slides, video and editorial content. Orders can be exported with their current search and status filters.
- Owners can record expenses and reconcile full COD remittances for delivered orders. The finance view reports delivered revenue, recorded expenses, their difference, COD remitted and outstanding COD. Record product and delivery costs as expenses when calculating profit. Audit entries identify the staff actor and affected record without storing customer values.

## Verification

| Check | Result |
| --- | --- |
| AI Studio visual reference | Compared Chromium screenshots against the original source application at 390 px (Arabic RTL), 768 px (English), and 1440 px (French). Hero title, type family/size/weight, image dimensions, direction and overflow checks matched. Mobile and tablet screenshots had zero differing pixels. The desktop screenshot differed only in the upper-page band, including the header spacing retained from the integration branch. The reference ran with a local storefront fixture and inert Firebase code. |
| Connected Studio browser suite | Five cases passed. Verified the 25 color/size selections, Add to Cart, mobile Buy Now, invalid coupon rejection, MIPS10, live variant pricing, COD persistence, stock decrement, receipt, tracking, owner sign-in, carrier creation, expense entry and audit visibility. |
| PostgreSQL | Applied all migrations to a fresh test database. Verified server repricing, shipping thresholds, duplicate protection, stock restoration after refusal, settlement restrictions, expense permissions, finance totals and audit records. |
| Security and static checks | ESLint, TypeScript, origin validation and the active npm dependency audit passed. The audit reported zero known vulnerabilities. |
| Build | Next.js and OpenNext build, plus Wrangler staging dry run. The private Worker preview passed a discounted COD order, signed receipt, duplicate retry, status-only tracking, stock decrement, staff login and restricted CSV export. Authentication cookies were verified as Secure and HTTP-only in the Worker browser session. |

## Deployment boundary

The Cloudflare CLI reported a signed-out session. The private Worker preview uses local test PostgreSQL and authentication. Hosted deployment requires authentication for `mips-store-staging`, a staging Supabase project with the operations migration applied, and the Worker configured with that project's credentials and exact HTTPS origin. Hosted media uploads and email delivery remain unverified. Carrier configuration and tracking are manual. Production Netlify, DNS and the production database remain in service under the existing [cutover and rollback plan](cloudflare-launch.md).
