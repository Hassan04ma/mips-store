# Marketing & Tracking

Owners configure tracking in the admin under **Paramètres du site → Marketing & Tracking** (`/fr/admin?tab=tracking`). No code change or redeploy is needed after the first deployment of this feature.

## Database

Apply `supabase/migrations/20261210200000_marketing_tracking.sql` (additive, re-runnable). It creates:

- `public.marketing_tracking`: one row with the public IDs (Meta Pixel, TikTok Pixel, GA4, GTM), on/off switches, consent and advanced-matching options and the last connection test. RLS: only `owner` staff can read or write; `anon` has no access. The storefront reads it server-side with the service role.
- `public.marketing_secrets`: the Meta Conversions API access token, encrypted with AES-256-GCM by the application. No `anon`/`authenticated` grants; only the service role reads it. The token is never sent to the browser or shown again in the admin (only its last 4 characters).

Until the migration is applied the store works exactly as before and the admin tab shows a migration notice.

## Encryption key

The token is encrypted with a key derived (HKDF-SHA-256) from `MARKETING_SECRET_KEY` when set, otherwise from the existing `ORDER_IP_SECRET` Worker secret. If that secret is rotated, re-enter the access token in the admin.

## Events

| Storefront action | Meta | TikTok | GA4 / GTM |
| --- | --- | --- | --- |
| Page load and client navigation | PageView | page | page_view (automatic) / `mips_page_view` |
| Product page / colour change | ViewContent | ViewContent | view_item |
| Search (after typing stops) | Search | Search | search |
| Add to cart | AddToCart | AddToCart | add_to_cart |
| Checkout opened | InitiateCheckout | InitiateCheckout | begin_checkout |
| Thank You page after a real order | Purchase | CompletePayment | purchase |

Purchase uses the real order ID, SKUs, quantities, order total and `MAD`. It is fired only on the Thank You page, which requires the signed receipt cookie set after the order was created. The browser remembers tracked order IDs so a refresh does not send it again.

With the Conversions API enabled, the checkout endpoint sends the server Purchase with the event ID `purchase.<order id>`, the same one as the browser pixel, so Meta deduplicates them. Other events are relayed by `/api/track` with the browser event ID.

## Consent

By default pixels load only after the visitor accepts the banner (cookie `mips_consent`, 180 days). Declining loads nothing and the server sends nothing. Advanced matching (hashed phone and city) is off by default and is only used for consenting visitors.

## Verifying

1. Save the Pixel ID and enable it.
2. Open the store with `?mips_track_debug=1` and watch the console, or use Meta Pixel Helper.
3. For the Conversions API, add the Test Event Code from Events Manager, click **Test Meta connection**, then clear the code after testing.
