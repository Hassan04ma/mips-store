# MIPS STORE administration

Sign in at `/fr/admin`, `/ar/admin`, or `/en/admin` with a Supabase Auth account assigned to staff. Owners can manage staff and website settings. Catalog staff can manage products, collections, variants, homepage content, media, coupons, and reviews. Fulfillment staff can manage orders, customers, and nationwide delivery rules and carrier records. Create or invite staff identities in Supabase Auth, then assign their verified user UUID and role in the dashboard. Removing a staff grant revokes store access without removing the Auth account.

## Orders and sales

- Status cards show counts across the order history and link to filtered orders. The 7-, 30-, and 90-day views group incoming orders and delivered revenue by order date in the Africa/Casablanca time zone. Delivered revenue includes orders currently marked delivered.
- Search by reference, customer name, phone, city, or tracking number. Export CSV to download the current search and status filter. Exports contain customer data and require an owner or fulfillment account.
- Advance an order through the fulfillment states and record the carrier, tracking number, or internal note from the order. Update to **Retour** when returned stock can be sold again. Cancellation, refusal and return restore inventory once through the database. The carrier list supplies options for manual assignment and tracking reference entry.
- Customer records group order history and currently delivered revenue by phone. Open the associated order search from the customer card.

## Catalog and website

- Each variant has its own SKU, size, color, price, stock and publication status. The five Signature colors are initially priced at 220 MAD with a 280 MAD comparison price. Active variants at five units or fewer appear in the dashboard low-stock list.
- Category records control the storefront collections. Upload media to the library or directly from a product or slide editor.
- Marketing contains the coupon, homepage announcement, and product publishing controls. The AI Studio checkout obtains a server quote for coupons. MIPS10 is initially active at 10%.
- Edit WhatsApp and contact information, localized legal pages, SEO, and AI Studio home slides and video in the site settings. The public store uses approved policy overrides.
- The Morocco rule starts with a zero fee. The delivery section controls its enabled status, fee, optional free-delivery threshold, and estimated delivery time.

## Finance and audit

Owners can record operating expenses and one full COD remittance per delivered order. The 30-day finance summary uses delivered order revenue, recorded expenses, and remittances. Outstanding COD covers delivered orders across all dates. Record product and shipping costs as expenses to measure the full result.

The audit log records authenticated staff changes to core commerce records. It stores actor, operation, record key, and time. The dashboard refreshes its database-backed statistics every 30 seconds while visible.

## Product photos, category images and reviews (December 10, 2026)

- The storefront shows only the photos saved in each product's **Media** list (`products.media`). Removing a photo in the admin removes it from the store on the next page load; a product with no photo shows the store logo. The built-in design photos are used only when the site runs without Supabase.
- **Categories** have an optional image (upload, change or remove, then **Save category**). Product and category lists show a thumbnail next to each row.
- **Reviews** can be approved, hidden, edited (display name, rating, text) or deleted. Customers whose order was delivered can post a review with an optional first name and photo from the product page; it is published after approval.
- These features need the additive migration `supabase/migrations/20261210120000_category_images_review_editing.sql` on the target Supabase project. Until it is applied, saving a category image or editing a review shows a "database needs the migration" message; everything else keeps working.

## Blog and news (December 27, 2026)

- **Website settings → Blog and news** lists the articles shown at `/fr/blog`, `/ar/blog` and `/en/blog`. Owners and catalog staff can write, edit, schedule (publication date, Morocco time) and hide them.
- French is required. Arabic and English pages exist only when both the title and the text are filled in; the sitemap follows the same rule.
- The first six articles live in `lib/blog.ts`. Saving one stores a copy in the database that replaces it. They can be hidden but not deleted.
- Editing needs `supabase/migrations/20261227120000_blog_posts.sql` on the target Supabase project. Until it is applied the built-in articles stay visible and the admin shows a notice.
