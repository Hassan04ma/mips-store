# MIPS STORE

Next.js App Router and TypeScript storefront for the Signature catalog. COD is the only order method. French, Arabic and English have independent routes. The selected currency is MAD.

```sh
npm ci
npm run check
npm run build
npm start
node --test tests/postgres.test.mjs
npx playwright install chromium
npm test
```

Without Supabase the original asset catalog is visible and checkout is disabled. The previous SQLite-based release is retained on the base Git branch and in its original backup. This release imports the original Signature product identifiers, prices, sizes and assets, and recognizes the old browser cart on the same origin. It does not import existing private customer or order data.

- [Preview deployment and owner setup](docs/deployment.md)
- [Admin guide](docs/admin.md)
- [Security and verification](docs/verification.md)
