# Verification

## Default checks

Run the commands in the [README](../README.md) without Supabase credentials. The browser suite covers desktop and mobile, locale/RTL, catalog and original photos, inaccessible receipt links, disabled checkout without storage, and access control on administration endpoints.

## Connected checkout checks

Use a disposable Supabase installation on the local CLI API port 54321, with all migrations applied and the local publishable and service-role keys set in your terminal. Use a fresh database for each full QA run. The connected browser tests create clearly labeled QA orders and temporarily assign a QA staff account. They intentionally modify stock in the disposable database. The suite refuses any Supabase API URL other than local loopback port 54321.

```sh
npm run build
MIPS_TEST_DB=1 npm test -- --workers=1
STORE_FRONTEND=legacy MIPS_TEST_DB=1 npm test -- --workers=1
```

On a machine with system Chromium, set `CHROMIUM_PATH` to its binary. The connected tests exercise the five colors and sizes, mobile checkout for an unlisted locality, quantity and totals, order snapshots, confirmation access, real database persistence, concurrent last-unit orders, idempotent retries, staff permissions, filtered CSV data, reporting windows and fulfillment updates.

Verify the full staging path before launch, including hosted Auth email, media bucket uploads, a Worker checkout, backup recovery, and final approved policy text.
