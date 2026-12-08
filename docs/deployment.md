# Vercel preview

Vercel can continue building the Next.js app. Automatic branches are controlled by `vercel.json`. For an authorized manual preview of this release, use the Preview environment and a staging Supabase project.

1. Set the public variables and server secrets from `.env.example` in the Preview environment. For Vercel leave `STORE_EDGE` unset and use the Vercel system environment variables. Leave indexing disabled.
2. Verify and apply the Supabase migrations to the staging project as described in the [launch runbook](cloudflare-launch.md).
3. Deploy as a Preview build and set the resulting URL in the Supabase Auth allowlist. Verify normal checkout, return stock, admin authorization, and media upload before any production promotion.
