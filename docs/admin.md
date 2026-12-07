# MIPS STORE administration

Use /fr/admin, /ar/admin or /en/admin on the same preview host. Create the first owner through the secured procedure in deployment.md.

- Dashboard: counts and delivered totals based on the latest 300 orders.
- Products: product ID, category ID, publish flag, three titles and descriptions, and the image/video gallery. Add a media URL per line or upload to Storage.
- Categories: use a unique slug, three titles and the publish flag.
- Prices, sizes and stock: add or edit a SKU with its product ID, translated colour, size, current price, optional previous price, stock and publish flag. Sale prices appear under Offers only when the previous price exceeds the current price.
- Delivery: assign an ID to each city, enter its names, fee and optional free-delivery minimum, then enable the city.
- Coupons: configure a code and percent and enable it. The shopper sees the server quote before submitting.
- Orders: validate a new order, mark confirmed orders shipped and shipped orders delivered. Cancelling a new or confirmed order restores stock. Mark delivered orders returned only after the returned items are available to sell again.
- Customers: phone-grouped history within the latest 300 orders. Customer details are limited to owner and fulfillment roles.
- Home: edit announcement, images, story, three locale texts and clip. Move slides up or down with the controls.
- Contact: edit WhatsApp, email, Instagram and TikTok as owner.
- Staff: owner assigns catalog or fulfillment to a pre-existing Supabase Auth user UUID. Use the Supabase console with verified identities for account creation and revocation. Never share credentials between staff.
