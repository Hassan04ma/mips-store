# Verification boundary

The project includes PostgreSQL-based migrations and executable tests against an embedded PostgreSQL engine, plus Chromium end-to-end checks of the unconfigured Preview experience. Hosted Supabase Auth, Storage and Vercel deployment require separately verified project access. Only measured results should be used when approving launch.

Order security uses validated inputs, same-origin write checks, rate limits, server-side recalculation, row locks by SKU, an idempotency fingerprint and transactional stock updates. RLS protects private tables and limits staff data access. The first owner is bootstrapped outside the public application through the database console. Tracking reveals status only and requires the high-entropy order UUID. Apply MFA and review persistence, order abuse and data retention for the live environment. No security penetration test or commercial readiness certification was performed.

## Measured results

- Next.js production-mode build, TypeScript and four Chromium tests passed. Chromium covered desktop and mobile storefront rendering, slide controls, language switching, RTL, gallery, search, category and distinct checkout and admin routes. The no-credentials case was verified to fail closed.
- The embedded PostgreSQL test passed. It applies all migrations and checks stale prices, one-unit inventory, repeated order IDs, order access restrictions and cancellation restocking. It exercises serialized database calls and does not substitute for a multi-session load test against hosted PostgreSQL.
- Mobile Lighthouse, local French home, simulated network: Performance 83, Accessibility 96, Best Practices 100 and SEO 69. LCP 4.6 seconds and CLS 0. The preview intentionally blocks indexing. These are laboratory results, not field Core Web Vitals.
- Before commercial launch: verify hosted roles and media upload, complete a hosted test order and return, perform concurrent checkout checks, improve mobile LCP, re-run Lighthouse on the final host, and confirm inventory, delivery prices, and store policies.
