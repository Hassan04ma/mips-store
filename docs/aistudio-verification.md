# AI Studio storefront integration

Reference: [AI Studio source at 0c7b8b3](https://github.com/Hassan04ma/Hassan04ma-s-Org/tree/0c7b8b3e90b988a183ba989cf68c6d02dd70dbc0). Integration branch: `feature/aistudio-store-integration`.

The public homepage, five Signature product pages, checkout, contact, and size guide use the AI Studio components, Tailwind styles, fonts, and editorial data. The three locale prefixes supply French, Arabic RTL, and English. All 46 source public assets match the reference byte for byte. Desktop and mobile browser tests cover the hero art, sizing, carousel, and locale rendering. Visual verification used source-asset checks and two representative browser viewports.

The previous storefront remains in the branch and is available by setting `STORE_FRONTEND=legacy`. The archived source remains in `original-app/`. The existing Next.js account, tracking, signed receipt, policies, and administration screens remain active. Additional products outside the five Signature colors use the existing catalog and product route. The Studio checkout follows the existing COD contract with free delivery. Its fields match the persisted order schema, and totals use live variant prices. Reviews use the existing signed-in buyer eligibility and moderation flow.

## Verification

| Check | Coverage |
| --- | --- |
| ESLint, production build, and TypeScript | Passed on the integration branch |
| PostgreSQL migration suite | Applied the unchanged migrations to a fresh PostgreSQL engine. Verified RLS, idempotency, order history, stock protection, cancellation, and restocking |
| Studio browser suite with isolated PostgreSQL, GoTrue, and PostgREST | Verified desktop and mobile localized rendering and carousel. Verified mobile COD at a synthetic variant price distinct from the base price, persisted SKU and quantity, stock decrement, signed receipt, and status-only tracking |
| Cloudflare Worker and origin checks | OpenNext build and Wrangler staging dry run passed. Local Worker verified COD, signed receipt, idempotent retry, stock decrement, status-only tracking, forbidden-origin rejection, staff sign-in, and role-gated exports. The staging bundle was about 1.62 MiB compressed |
| Dependency audit | Zero reported vulnerabilities in the active npm lockfile. Terser was overridden to 5.51.3 for [GHSA-6jpm-p5cq-9q44](https://github.com/advisories/GHSA-6jpm-p5cq-9q44) without downgrading OpenNext |
| Legacy application and administrative browser tests | Eight storefront regressions and four connected checks passed. Verified staff sign-in, denial for a signed-in non-staff user, fulfillment access, filtered CSV export, and order status updates |

The connected browser tests require the isolated API on `127.0.0.1:54321`. They create synthetic accounts and orders. They use the app's normal Supabase and HTTP entry points. Hosted email delivery and the hosted media upload service are outside this local test run.

To reproduce from a production build, run `npm test` for the Studio rendering tests and `STORE_FRONTEND=legacy npm test` for the previous storefront. For connected tests, run those commands with `MIPS_TEST_DB=1`, the local test database variables, and `-- --workers=1`. The checks are described in [Verification](verification.md).

## Release boundaries

The preview runs the OpenNext Worker in the owner-only Codex environment and uses the isolated QA database. When deploying to a Cloudflare account, set `NEXT_PUBLIC_SITE_URL` to that environment's exact HTTPS origin so the Worker can validate checkout and tracking requests. Wrangler reported a signed-out Cloudflare account. The owner-only Worker preview is available during this Codex environment session. Hosted Worker deployment awaits Cloudflare authentication and the hosted staging Supabase configuration. A production database migration and DNS cutover remain outside this branch delivery. The current Netlify site and [rollback procedure](cloudflare-launch.md#4-netlify-cutover-and-rollback) remain available.
