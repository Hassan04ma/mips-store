# MIPS STORE

MIPS STORE sells the Signature clog collection in Morocco. The storefront uses Next.js and Supabase, with French, Arabic (RTL), and English pages. Customers can order on the product page or from the cart. Prices are in MAD, delivery is free throughout Morocco, and payment is cash on delivery.

## Run locally

Use Node.js 24, npm, and the Supabase CLI. Without Supabase credentials the storefront displays the original catalog with checkout closed.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open `/fr` for the store and `/fr/admin` for staff sign-in. See the [launch runbook](docs/cloudflare-launch.md) for existing database setup, migration history, environment variables, staging, and approved production deployment.

## Verify

```sh
npm run lint
npm run build
npm run check
npm run test:db
npx playwright install chromium
npm test
npm run build:cloudflare
```

The database suite applies every tracked migration in a fresh PostgreSQL engine and checks real SQL, transactions, authorization, status updates, and stock restoration. The default browser suite exercises the storefront with checkout closed. The [verification guide](docs/verification.md) explains how to run the connected browser suite against a disposable local Supabase instance.

- [Production launch runbook](docs/cloudflare-launch.md)
- [Administration guide](docs/admin.md)
- [Vercel preview](docs/deployment.md)

<!-- Trigger Cloudflare staging deployment -->

<!-- Trigger AI Studio storefront staging deployment -->
