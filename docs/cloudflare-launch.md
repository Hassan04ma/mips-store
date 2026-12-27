# Cloudflare launch runbook

The app runs as a Cloudflare Worker through the pinned OpenNext adapter. Supabase remains the database, Auth and Storage provider. Vercel continues to use the ordinary Next.js build and its existing branch rules.

## 1. Verify the database target

1. In Supabase, identify the project already holding the production catalog, stock, customer records and orders. Take a backup and verify that it can be restored. The connected project named `mips-store-preview` is a preview project. The other connected project was paused at inspection time. Confirm ownership and the production project reference before activation or migration.
2. With an authorized Supabase CLI session, list the remote migration ledger and run a dry run against a staging copy of the verified project.

   ```sh
   supabase link --project-ref <staging-project-ref>
   supabase migration list --linked
   supabase db push --linked --dry-run
   ```

3. Compare existing schema, constraints, functions, grants and storage policies against the checked-in SQL. The inspected preview project has some base schema objects that were created outside the repository's migration ledger. Later changes appear under different version numbers. In a database with this history, reconcile the ledger before using `db push`. Only mark a checked-in version applied after verifying its effects. Retain a copy of the original ledger and have the database owner review any version mapping.
4. After staging verifies cleanly, apply pending migrations on the intended project. For a legacy ledger that cannot yet be reconciled, an authorized operator can apply the single launch SQL using a transaction in the Supabase SQL Editor after verifying its prerequisites, then record that launch version as applied. On a fresh disposable Supabase instance, apply all tracked migrations in order.

   ```sh
   supabase db push --linked --dry-run
   supabase db push --linked
   supabase migration list --linked
   ```

5. Check that the five Signature colors have sizes 40 to 44, the selling price is 220 MAD, individual stock levels match physical inventory, and the catalog is active. The migration preserves stock counts and historic order totals. Record counts against the backup or staging baseline. Checkout defaults to free nationwide delivery and supports the active MIPS10 coupon. The nationwide delivery rule supplies the fee, free-delivery threshold and optional estimate. Verify both quote and order totals before launch.
6. Confirm staff users in Supabase Auth and grant access by verified Auth UUID. Use the Admin staff section for catalog and fulfillment grants and revocations. On an installation with no existing owner, an authorized database administrator can bootstrap a verified Auth user.

   ```sql
   insert into public.staff(id, role) values ('<verified-auth-user-uuid>', 'owner');
   ```

7. Complete and approve the localized privacy, terms, and returns texts in **Website settings → Pages and policies**. Confirm the legal identity and contact details of the seller, retention and recipients of personal data, and the applicable return and refund terms. Confirm that the configured WhatsApp contact is `+212663368805`.

## 2. Build and deploy a staging Worker

1. Run `npm ci`, `npm run lint`, `npm run build`, `npm run check`, `npm run test:db`, and `npm test` on the release commit.
2. Authenticate Wrangler to the Cloudflare account that will run staging. From an authorized terminal run `npx wrangler login` or use the account's approved CI token. Use a Worker named `mips-store-staging` and a staging Supabase project.
3. Add `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the staging build environment and Worker variables. Use the full HTTPS staging origin for the site URL. Set `STORE_EDGE=cloudflare` in the deployed Worker and keep `STORE_INDEXING=1`: since December 2026 this Worker serves the public mipsstore.com, and `0` would remove the store from Google (`*.workers.dev` previews are never indexed either way). Set `SUPABASE_SERVICE_ROLE_KEY` and `ORDER_IP_SECRET` as Worker secrets. Generate a separate secret for each deployment with `openssl rand -hex 32`. For local Worker preview place variables in ignored `.dev.vars`; include the public variables at build time as well.
4. Deploy the staging environment. The OpenNext deploy command accepts the named Wrangler environment.

   ```sh
   npm run build:cloudflare
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --env staging
   npx wrangler secret put ORDER_IP_SECRET --env staging
   npm run deploy:cloudflare -- --env staging
   ```

5. Add the staging origin and callback URLs for French, Arabic, and English to Supabase Auth's redirect allowlist. Exercise registration/recovery if enabled, staff sign-in, role checks, upload, all checkout steps and inventory updates using clearly marked test orders. Verify that the Worker receives `CF-Connecting-IP` from Cloudflare and that the checkout, receipt and admin pages work over HTTPS. Verify that staging remains out of search results.

## 3. Launch after approval

1. Capture the approved release SHA, known-good Worker version and verified backup. Repeat the database preflight and migration against the authorized production project.
2. Configure the production Worker with production Supabase values, the exact approved HTTPS site URL and production secrets. Run the Cloudflare build with those public values. Deploy the approved release to the production Worker without routing the live domain to it until the staging checks pass.
3. Complete the DNS and rollback preflight below. After staging passes, configure `mipsstore.com` as the canonical origin and `www.mipsstore.com` as an HTTPS redirect to the apex that preserves the path and query string. Update the production Supabase Auth site URL and allowlist. Verify HTTPS, storefront, checkout, staff and customer sign-in on the live domain before enabling indexing. Monitor order creation, stock changes, authorization failures and Worker errors.
4. If application rollback is required, restore the previous Worker version and check its status compatibility before routing traffic. The migration adds fulfillment statuses that older dashboards may not recognize. Keep post-launch orders and inventory records intact. Restore data from backup only with a reviewed recovery plan.

## 4. Netlify cutover and rollback

The public DNS and HTTPS baseline observed on December 8, 2026 was:

| Host | Public DNS | HTTPS behavior |
| --- | --- | --- |
| `mipsstore.com` | `A 75.2.60.5`, TTL 300 seconds | Netlify returns HTTP 200 |
| `www.mipsstore.com` | `CNAME mipsstore.netlify.app.`, TTL 300 seconds | HTTP 301 to `https://mipsstore.com/` |

1. Immediately before changing either host, export the Cloudflare zone and record the exact dashboard settings for both hostnames, including proxy status, TTL, any redirect rules and Worker routes. Confirm that these settings account for the current public answers. Record the active Netlify production deploy ID and verify its deployment URL. Keep the deploy, custom domains and certificate active throughout the change.
2. Verify staging with a successful staff sign-in, a completed COD test order, the expected inventory change and cancellation/restocking. Confirm the production database backup and preserve the current DNS and deployment records with the release ID.
3. After routing both hosts, check TLS on each hostname and verify that the www redirect preserves the path and query. Check the store, account and staff pages at the canonical host. Roll back on TLS errors, repeated server errors, or a failure to persist orders or update stock.
4. To restore Netlify, remove only the Worker custom domains and redirect rules introduced by the cutover. Restore the two DNS records and prior rule settings from the dashboard export. Keep unrelated DNS records intact. Allow for DNS caching, then verify the authoritative answers, apex HTTP 200 and www HTTPS redirect. Preserve all orders and stock changes recorded by the Worker for reconciliation before reopening checkout.

[Cloudflare OpenNext deployment guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)

## Dedicated administration hostname

The storefront is hosted at `https://mipsstore.com`; staff can use `https://admin.mipsstore.com/fr/admin` on the **same** Next.js application and Supabase backend. The admin host is a separate browser address, not an unreviewed second database. Both hosts must be routed to the approved production Worker in Cloudflare **after** staging tests succeed. Set the Worker variable `ADMIN_HOST=admin.mipsstore.com` on production. Do not set it on staging unless a dedicated staging admin host is already configured. Verify HTTPS for both hosts, Auth cookies, sign-in and sign-out, media uploads, role checks, and cross-host links. The production storefront redirects admin routes to the admin host; the admin host redirects non-admin pages to its staff login. Confirm that order exports and uploads do not depend on storefront-only Origin checks. Do not turn on production routing or change DNS until the rollout is approved.

For catalog SEO, the additive migration `20261209005451_product_seo_fields.sql` must be applied to the staging project before the new editor can save SEO data. Apply to production only after its backup and migration ledger have been reviewed.

The preview Supabase project's migration ledger contains `20261209005451 product_seo_fields` and the columns were verified. The repository migration has the matching version. Production migration remains pending and requires a verified backup and target review.

Preview security review: the `public.rls_auto_enable()` event-trigger function no longer grants EXECUTE to `anon` or `authenticated` after `20261209005625_secure_rls_event_trigger.sql`. Other SECURITY DEFINER functions are used by application authorization and require an individual review before privileges are changed.
