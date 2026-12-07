# Preview deployment

Use a dedicated free Supabase project and a dedicated Vercel Preview deployment. Avoid setting a production alias or adding the commercial domain at this stage.

1. Link the Supabase CLI to the explicit preview project ref, then apply the checked-in migrations with the CLI's remote-target option. The migrations also create and configure the mips-media bucket.
2. Configure the four keys in .env.example in Vercel's Preview environment. Generate ORDER_IP_SECRET from at least 32 random bytes. The service role key and ORDER_IP_SECRET are server-only secrets. Set NEXT_PUBLIC_SITE_URL to the chosen Preview origin where feasible.
3. Deploy the preview branch without the production flag. Verify the deployment URL and append /fr/admin for the dashboard.
4. In Supabase, disable public sign-ups for this staff-only project. Create an Auth user through the console with a verified business email. Use a private password or invite flow handled by the owner. In the SQL editor of the preview project, add the verified user's UUID to public.staff with role owner. Never use an email address in place of the UUID. Sign in through the preview dashboard.
5. Enable explicitly designated test shipping zones and inventory quantities. Use test customer data only. Confirm the hosted login, Store Settings edit, asset upload, shopping flow, cancellation and order tracking before any production decision.

Example owner assignment for the verified Auth UUID:

```sql
insert into public.staff(id, role) values ('<verified-auth-user-uuid>', 'owner');
```

The order rate-limiter relies on the Vercel-provided forwarded IP header and has a conservative fallback bucket for unidentified requests. On another host use the gateway's trusted IP mechanism. Review staff MFA, abuse protection, backups, retention, commercial content, actual inventory and shipping rates before launch. Preview pages deliberately send noindex.
