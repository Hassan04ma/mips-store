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

5. Check that the five Signature colors have sizes 40 to 44, the selling price is 220 MAD, individual stock levels match physical inventory, and the catalog is active. The migration preserves stock counts and historic order totals. Record counts against the backup or staging baseline. Checkout uses zero shipping and zero discount. The nationwide delivery setting supplies an optional estimate.
6. Confirm staff users in Supabase Auth and grant access by verified Auth UUID. Use the Admin staff section for catalog and fulfillment grants and revocations. On an installation with no existing owner, an authorized database administrator can bootstrap a verified Auth user.

   ```sql
   insert into public.staff(id, role) values ('<verified-auth-user-uuid>', 'owner');
   ```

7. Complete and approve the localized privacy, terms, and returns texts in **Website settings → Pages and policies**. Confirm the legal identity and contact details of the seller, retention and recipients of personal data, and the applicable return and refund terms. Confirm that the configured WhatsApp contact is `+212624529737`.

## 2. Build and deploy a staging Worker

1. Run `npm ci`, `npm run lint`, `npm run build`, `npm run check`, `npm run test:db`, and `npm test` on the release commit.
2. Authenticate Wrangler to the Cloudflare account that will run staging. From an authorized terminal run `npx wrangler login` or use the account's approved CI token. Use a Worker named `mips-store-staging` and a staging Supabase project.
3. Add `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the staging build environment and Worker variables. Use the full HTTPS staging origin for the site URL. Set `STORE_EDGE=cloudflare` in the deployed Worker and keep `STORE_INDEXING=0`. Set `SUPABASE_SERVICE_ROLE_KEY` and `ORDER_IP_SECRET` as Worker secrets. Generate a separate secret for each deployment with `openssl rand -hex 32`. For local Worker preview place variables in ignored `.dev.vars`; include the public variables at build time as well.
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
3. With explicit approval, attach or switch the approved Cloudflare custom domain, update the production Supabase Auth site URL and allowlist, and enable `STORE_INDEXING=1` in the production build and runtime. Verify checkout and account flows on the actual domain. Monitor order creation, stock changes, authorization failures and Worker errors.
4. If application rollback is required, restore the previous Worker version and check its status compatibility before routing traffic. The migration adds fulfillment statuses that older dashboards may not recognize. Keep post-launch orders and inventory records intact. Restore data from backup only with a reviewed recovery plan.

[Cloudflare OpenNext deployment guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)
