# MIPS STORE administration

Sign in at `/fr/admin`, `/ar/admin`, or `/en/admin` with a Supabase Auth account assigned to staff. Owners can manage staff and website settings. Catalog staff can manage products, collections, variants, homepage content, media, coupons, and reviews. Fulfillment staff can manage orders, customers, and the nationwide delivery estimate. Create or invite staff identities in Supabase Auth, then assign their verified user UUID and role in the dashboard. Removing a staff grant revokes store access without removing the Auth account.

## Orders and sales

- Status cards show counts across the order history and link to filtered orders. The 7-, 30-, and 90-day views group incoming orders and delivered revenue by order date in the Africa/Casablanca time zone. Delivered revenue includes orders currently marked delivered.
- Search by reference, customer name, phone, city, or tracking number. Export CSV to download the current search and status filter. Exports contain customer data and require an owner or fulfillment account.
- Advance an order through the fulfillment states and record the carrier, tracking number, or internal note from the order. Update to **Retour** when returned stock can be sold again. Cancellation and return restore inventory once through the database.
- Customer records group order history and currently delivered revenue by phone. Open the associated order search from the customer card.

## Catalog and website

- Each variant has its own SKU, size, color, price, stock and publication status. Keep the Signature variants at the approved 220 MAD.
- Category records control the storefront collections. Upload media to the library or directly from a product or slide editor.
- Marketing contains the coupon, homepage announcement, and product publishing controls. The cash-on-delivery checkout uses the displayed total and does not redeem codes.
- Edit WhatsApp and contact information, localized legal pages, SEO, and home slides in the site settings. The public store uses approved policy overrides.
- Set the localized delivery estimate as needed. The checkout always applies zero shipping within Morocco.
