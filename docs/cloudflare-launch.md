# Cloudflare launch readiness — MIPS STORE

Status: **preparation only**. This branch does not deploy, register a domain, or change live DNS.

## Existing architecture

- Next.js 16 App Router, TypeScript, authenticated Supabase storefront and dashboard.
- Storefront in `/fr`, `/ar`, `/en`, with COD and MAD; admin under `/{lang}/admin`.
- Current preview documentation and code assume Vercel in several places; do not switch DNS without hosted end-to-end testing.
- Supabase PostgreSQL/Auth/Storage remains the system of record. Cloudflare is the intended application host, not a drop-in replacement for the database.

## Deployment approach

1. Keep Vercel preview accessible while migrating. Select a Cloudflare Workers deployment for the dynamic Next.js application (not a static Pages export).
2. As of December 2026, Cloudflare documents both `vinext` and the OpenNext adapter for Next.js. Evaluate compatibility with Next.js 16 and this project's Auth, cookies, proxy, Node crypto and file-upload endpoints before choosing an adapter. Do not change runtime dependencies blindly.
3. Configure Cloudflare Workers integration with GitHub for the approved production branch and preview branches, ensuring build output follows the selected adapter's current official instructions.
4. Set secrets in Cloudflare environment settings, **never in Git**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server only)
   - `NEXT_PUBLIC_SITE_URL` (final https origin; distinct preview origin for preview)
   - `ORDER_IP_SECRET` (server only; >= 32 random bytes)
5. Assess server-only environment variable availability at runtime with the chosen adapter. Avoid leaking Supabase service role key or IP secret into client bundles or worker logs.
6. Migrate trusted-client-IP handling for order rate limiting: `app/api/commerce/route.ts` currently uses `x-vercel-forwarded-for`; Cloudflare Workers supplies a different trusted client IP mechanism. Only accept `CF-Connecting-IP` inside a verified Cloudflare deployment, never an arbitrary spoofable forwarded header from an untrusted origin.
7. Review same-origin handling in `lib/origin.ts` (currently branches on `VERCEL`). Check HTTPS, custom domains, local development, login callback, CSRF, request host, preview domains, cookies, and Supabase redirect allowlist on Workers.
8. Confirm compatibility of `proxy.ts`, `next/headers`, Supabase SSR cookie refresh, `node:crypto`, storage/media uploads and streaming API handlers. Preserve order idempotency, locking, RLS and permission enforcement.
9. Configure GitHub build checks and run adapter build + deployed smoke tests before promotion. Before launch, test staff login, product editing, all languages, mobile UI, checkout, shipping quotes, coupons, order status transitions, cancellation/restocking, return handling, media upload and tracking.
10. Apply existing Supabase migrations only to the intended project after taking a backup, and confirm real inventory and delivery zone data. Keep production ordering disabled or unconfigured until verification completes.
11. Purchase or connect the owner-approved domain in Cloudflare, select canonical `www` or apex, attach it to the tested Worker, configure HTTPS and redirects, then update `NEXT_PUBLIC_SITE_URL`, Supabase Auth redirect URLs, sitemap, indexing policy, and analytics. Do not infer availability or purchase anything before owner approval.
12. Only after observing a healthy Cloudflare release should the old Vercel preview be retired.

## Launch blockers to verify

- There is no confirmed Cloudflare account deployment, DNS zone, domain ownership, or paid registration in this repository.
- Vercel-specific client IP and origin assumptions require migration and testing.
- Security tests, real checkout on hosted Supabase, and Cloudflare worker runtime checks are not yet evidenced on this branch.
- The new admin UI is a draft PR awaiting verification; it should not be assumed production-ready.
- Preserve old branches and ZIP archives as backups; `main` currently contains archive ZIPs, whereas the active application lives in `preview-nextjs` and the admin feature branch.

## References

- https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
- https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/
- https://developers.cloudflare.com/registrar/get-started/register-domain/
