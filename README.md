# Babyglee: landing page

Kids' sneakers sold on a three-step landing page, built for phones (visitors come from Facebook ads in Bangladesh). Everything is in English; prices are in taka (৳) with a € international price line.

| Step | File | What happens |
|---|---|---|
| 1 | `index.html` | Macaw banner, all styles, customer reviews, why Babyglee®, partners, how ordering works, FAQ |
| 1 | `macaw.html`, `blue-beige.html`, `grey.html`, `navy.html`, `black.html`, `multi-color.html` | One page per style: photos, size, size finder, Add to bag / Buy now. A product added in Admin is shown by `product.html?p=<slug>` and appears on the home page by itself |
| 2 | `checkout.html` | Edit the cart, name, +88 mobile number, district, address, Cash on Delivery, place order |
| 3 | `thank-you.html` | Order confirmation; the `purchase` event fires here once |

Plus `shipping-returns.html`, `privacy.html`, `terms.html`.

## How it is built

- Pages are generated: edit `tools/build.py`, then run `python3 tools/build.py`. Do not hand-edit the generated `.html` files.
- `assets/main.js` (behaviour), `assets/style.css` (base styles), `assets/shop.css` (design), `assets/tracking.js` (GTM data layer, see `docs/gtm-tracking.md`).
- Backend: PHP 7.4+/8 + MySQL on cPanel hosting: `api/` (orders, live data, incomplete orders, optional Meta Conversions API) and `admin/` (orders, status, invoices, stickers, ads/UTM, stock, staff logins, reviews, photo gallery). Setup: `docs/backend-setup.md`.
- Without the backend (for example GitHub Pages) the site still works as a demo: orders are kept only in the visitor's browser and a demo notice is shown.

## Content you need to supply

- **Customer reviews:** Admin → Reviews (text or a screenshot of a real review). The section stays hidden until you add one. No reviews or statistics are made up.
- **More product photos:** Admin → Products → a product → *More photos*.
- Placeholders to confirm: price ৳1,290 (list ৳1,800), €45 (Macaw €75), delivery ৳60 inside / ৳120 outside Dhaka, WhatsApp number (Admin → Settings).

## Rules

See `CLAUDE.md`: record every change below, back up before changing, mobile first, never commit `api/config.php`.

## Changelog

### 2026-12-29: Macaw regular price, international prices, Grey first photo, size change in checkout
- Backup of the live site before the change: `backups/site-2026-12-29-before-prices-and-size-change.zip`.
- **Macaw Series:** regular price ৳3,000 (confirmed by the owner), offer price ৳2,190, so the shop shows "Save ৳810".
- **International price:** Macaw €75, the five Bounce styles €45 (was €35). Shown for reference only; orders are charged in taka.
- **Charcoal Grey:** the front view of the pair is the first photo; the photo with the outsole moved to third.
- **Checkout:** the size of each pair is a menu, so it can be changed without going back. Sold-out sizes cannot be chosen. Changing to a size already in the bag joins the two lines (at most 10 pairs of one size). It sends `select_size`, not a second `add_to_cart`, and an incomplete order is saved with the new size.
- Database step 17 (runs once) sets the prices and the photo only where the earlier value is still there; prices set in Admin are kept.
- Files: `api/lib.php`, `admin/index.php` (default for a new product), `assets/main.js`, `assets/shop.css`, `assets/config.js`, `assets/products.js`, `tools/build.py`, all pages.

### 2026-12-29: On-foot photo as the second photo of every style (BG07)
- Backup of the live site before the change: `backups/site-2026-12-29-before-on-foot-photos.zip`.
- New photos `img/<style>-on-foot.webp` (1200 x 900) for the six styles. They are AI-made, compared with the real product photos; the real shoe stays photo 1 and no existing photo is removed.
- Database step 16 (runs once) adds them; afterwards they are managed in Admin > Products > More photos.
- The white photo dots on the Macaw page have a dark outline, so they show on the light photo.
- Files: `img/`, `api/lib.php`, `assets/shop.css`, `tools/build.py`, `assets/products.js`, all pages (new CSS version).

### 2026-12-29: Shorter checkout, new product copy, no floating WhatsApp (brief BG06)
- Backup of the live site before the change: `backups/site-2026-12-29-before-short-checkout.zip`.
- **Checkout:** one heading, one line per pair (Edit opens quantity, remove, add another pair), then name, mobile, district, address, delivery charge. Item, name and phone fit on the first 360 x 740 screen. Email and country are no longer asked. Short footer, no WhatsApp on this page.
- **Orders:** `api/order.php` accepts only orders for Bangladesh. The same order sent again after a lost answer keeps its ID, so it is stored once. The orders CSV has a new last column `Shipping country`; the existing `Country` column is still the visitor's country from the IP address.
- **Macaw price:** the old price ৳4,500 is removed (database step 15, runs once). Set a verified regular price in Admin > Products > Old price. The discount label is now an amount ("Save ৳510"), also on the home cards.
- **Copy:** new home banner, "Look, I did it myself!" replaces the old Why Babyglee section with its health claims, a text for each style, a small feature block, "Questions from parents". Macaw shows only strap and sole until the other two features are confirmed (`HAS` in `tools/build.py`).
- **WhatsApp:** the floating button is replaced by links under the size button and under the home collection. `whatsapp_click` now has `link_location` `sizing_help`, `collection_help` or `page_link` (`floating_button` is no longer sent).
- Admin > Products: up to 7 extra photos (was 6). Checkout form and thank-you details carry `data-clarity-mask`.
- Not published: the six AI on-foot drafts. The five Bounce drafts differ from the real shoes (second strap, materials, colours).
- Files: `tools/build.py`, `assets/main.js`, `assets/shop.css`, all pages, `api/order.php`, `api/lib.php`, `admin/index.php`, `docs/`, `CLAUDE.md`.

### 2026-12-28: New front end: the BG04 design is now the live shop
- Backup of the live site before the change: `backups/site-2026-12-28-before-new-front-end.zip`.
- The previewed design replaces the old pages at the same addresses (`/`, `/checkout.html`, `/thank-you.html`, policies), connected to the same backend: products, prices, sizes, stock, delivery charges and reviews come from Admin; orders and incomplete orders go to Admin. `api/`, `admin/` and the database are unchanged.
- New: a page for each style, and `product.html?p=<slug>` for products added later in Admin.
- Kept from the old home page: why Babyglee®, partners, how ordering works, FAQ, contact details, WhatsApp button, euro reference price. Removed: the 3D showcase, the product cards with a size picker on the home page, the cart pop-up (the bag opens checkout) and the Google Fonts download.
- Tracking: same events. `view_item` is now sent on the product page with that product (before: on the home page, always the first product). `page_type` can also be `product`. Buy now sends `add_to_cart` with `buy_now: true`.
- Old links keep working: `#p-<slug>` opens the product page (UTMs kept), `#shop`, `#why`, `#faq`, `#size` as before, and `/preview/` goes to the live pages.
- The picture and address used when a page is shared on Facebook now point to the live domain.
- Files: `tools/build.py`, `assets/main.js`, `assets/shop.css` (was `preview/style.css`), all pages, `.htaccess`, `tools/deploy.sh`, `docs/gtm-tracking.md`; `preview/` removed.

### 2026-12-28: Live shop: photo galleries for the five Bounce products
- Backup of the live site before the change: `backups/site-2026-12-28-before-live-bounce-photos.zip`.
- The owner's 22 photos are now in the product cards of the live shop, with the same swipe slider as Macaw: Black 5, Dark Navy 5, Blue & Beige 4, Charcoal Grey 4, Multi Color 4. The hero keeps the cut-out photos.
- Migration 14 sets the photos once, only for a product that still has its original cut-out photo and no gallery. Photos can be changed in Admin → Products. Prices, sizes and stock are not touched.
- The photos moved from `preview/img/` to `img/`; the preview now shows the product data's own gallery, and its style cards are 4:3 so no shoe is cut off.
- The hover tilt of the single cut-out photos is off in the photo sliders (it left a gap at the edge).
- Files: `img/`, `api/lib.php`, `assets/style.css`, `assets/products.js` (generated fallback), `tools/build.py`, `index.html`, `preview/`.

### 2026-12-28: BG04 preview: the owner's photo selection for the Bounce styles
- Backup of the live site before the change: `backups/site-2026-12-28-before-bounce-photos.zip`.
- The 22 photos chosen by the owner, in the owner's order: Black 5, Dark Navy 5, Blue & Beige 4, Charcoal Grey 4, Multi Color 4. They replace the 18 from the previous round.
- The grey side bars of the supplied files are removed, so every photo fills the 4:3 slider (1200x900).
- Files: `preview/img/`, `preview/*.html`, `tools/build.py` (reads the photo list from the folder). The live pages are unchanged.

### 2026-12-28: BG04 preview: more photos for the five Bounce styles
- Backup of the live site before the change: `backups/site-2026-12-28-before-bg04-photos.zip`.
- Blue & Beige, Dark Navy and Black now have 3 photos each, Multi Color 4 and Charcoal Grey 5 (before: one each). They are Babyglee's own product photos, cropped to 1200x900.
- A style that gets its own gallery in the admin shows that gallery instead. Product cards and the bag keep the cut-out photo.
- Files: `preview/img/` (new), `preview/setup.js`, `preview/product.js`, `preview/shop.js`, `preview/style.css`, `tools/build.py`. The live pages are unchanged.

### 2026-12-28: BG04 preview: home page, all six styles and fixes from the owner's review
- Backup of the live site before the change: `backups/site-2026-12-28-before-bg04-home.zip`.
- `/preview/` is now a home page (Macaw banner, all six styles, customer reviews); each style has its own page: `macaw`, `multi-color`, `grey`, `blue-beige`, `navy`, `black` (`.html`).
- Size finder: a size the style does not have can no longer be selected; the styles that do have it are offered instead, with the size already chosen. The size chart fits small screens and greys out sizes the style does not have.
- "Add more pairs" goes to the list of all styles. The order summary at checkout starts open.
- Reviews shown are the real ones from Admin → Reviews; nothing is written in the code.
- Files: `preview/` (new `shop.js`), `tools/build.py`. The live pages, `assets/main.js` and `assets/style.css` are unchanged; the preview still sends no orders or tracking.

### 2026-12-28: BG04 design preview (separate, unlisted pages)
- Backup of the live site before the change: `backups/site-2026-12-28-before-bg04-preview.zip`.
- New folder `preview/`: a Macaw product page (photo slider, "Select size" sheet, Add to bag, Buy now) and the shop's own checkout and thank-you page in the BG04 colours. Address after deploy: `/preview/`.
- Live prices, sizes and stock are used, but no order, lead or tracking event is sent (`preview/setup.js` switches the endpoints off, `assets/tracking.js` is not loaded), and the preview has its own cart. The pages are `noindex` and nothing on the shop links to them.
- The live pages, `assets/main.js` and `assets/style.css` are unchanged. The `.html` files in `preview/` are generated by `tools/build.py` (`page_preview`); `setup.js`, `product.js` and `style.css` there are edited directly.
- `tools/deploy.sh` also copies `preview/`. To remove the preview, delete the folder here and on the server.

### 2026-12-19: Default delivery charges set to ৳60 / ৳120
- Backup of the live site before the change: `backups/site-2026-12-19-before-delivery-defaults.zip`.
- The built-in fallback delivery charges (used only if Admin → Settings has no value) changed from ৳80 / ৳130 to ৳60 / ৳120 to match the live charges (Inside Dhaka ৳60, Outside Dhaka ৳120). The live site is unaffected, it reads the values from Admin → Settings.
- Files: `api/lib.php`, `assets/config.js`, `README.md`.

### 2026-12-19: user_data pushed to the dataLayer as soon as the checkout form is filled
- Backup of the live site before the change: `backups/site-2026-12-19-before-user-data.zip`.
- On the checkout page, `user_data` (plain `ph` 880 format, `fn`, `ln`, and `em`, `ct`, `country` when given) and the hashed `meta_user_data` are now pushed to the dataLayer (a push with no event name, so no tag fires) as soon as the name and phone are filled, and again when a detail changes. Every later event (`add_shipping_info`, `add_payment_info`, `purchase`) carries the same data as before. `begin_checkout` still fires when the page opens (so the event count is unchanged) and carries `user_data` when the visitor's details are already known.
- `view_cart` is unchanged: the site always pushes `view_cart`; the `ViewCart` name comes from the browser Meta Pixel tag in GTM and has to be aligned there.
- Files: `assets/main.js`.

### 2026-12-14: New Macaw photos (4:3) and fixed slider ratio
- Backup of the live site before the change: `backups/site-2026-12-14-before-macaw-photos.zip`.
- The 7 Macaw photos were replaced with the owner's new 4:3 landscape photos (resized to 1200x900 WebP, 47-87 KB each). Same file names `img/macaw-1..7.webp`, so no Admin change is needed. Order: box + both shoes first, then the top view, shoe on box, front pair, back view, flat lay, box beside the shoes.
- The card slider now has a fixed 4:3 ratio, so the photos fill it with no dark side bars and no cropping on every phone width. Cards still fit one screen (checked at 360x640, 390x664, 390x780).
- The hero slide keeps the previous Macaw photo (saved as `img/macaw-hero.webp`, set in `tools/build.py` as `hero_img`); only the product card slider uses the new photos.
- Files: `img/macaw-1..7.webp`, `img/macaw-hero.webp`, `assets/style.css`, `tools/build.py`, `index.html`.

### 2026-12-14: Macaw photos no longer cropped
- Backup of the live site before the change: `backups/site-2026-12-14-before-macaw-fit.zip`.
- The photo slider cut the top and bottom of the (portrait) Macaw photos. They are now shown whole (`object-fit: contain`) on a dark background that matches the photos, so the full shoe and box are visible. Files: `assets/style.css`.

### 2026-12-14: One product card fits one phone screen, swipeable photos, "Select size" sheet
- Backup of the live site before the change: `backups/site-2026-12-14-before-card-ux.zip`.
- **One card per screen:** photo, name and price, size, trust line and quantity + Add to cart now fit in one phone screen (checked at 360x640, 390x664 and 390x780; every card is shorter than the space under the sticky header). The photo area is shorter, the price sits beside the name, and the trust lines are compact. Cards also stop right under the header when tapped from the hero.
- **Photo slider:** products with several photos (Macaw Series) show a swipeable slider with left/right arrows and dots. The thumbnail strip is gone.
- **Size:** the rows of size chips are replaced by one "Select size" button (shows the range, e.g. EU 21-36). It opens a bottom sheet with the sizes, including "Not sure? Find the right size". After choosing, the button shows "Size: EU n" with "Change". Add to cart without a size opens the same sheet. Out-of-stock and low-stock sizes are still marked. `select_size`, `select_item` and `add_to_cart` events are unchanged.
- Files: `assets/main.js`, `assets/style.css`, `tools/build.py` and the regenerated pages.

### 2026-12-13: Hero price per slide, trust signals on the cards, plain user_data
- Backup of the live site before the change: `backups/site-2026-12-13-before-fixlist.zip`.
- **Hero price:** the range is gone. The price box shows the price of the product on the front slide and changes with the slide (Macaw ৳2,190 … from Admin → Products). The "International price" line follows the slide too and is hidden for Macaw (no € price).
- **Trust signals on every product card, above Add to cart:** review count line (Admin → Settings → "Review count line", default "500+ reviews", empty = hidden), "Cash on Delivery", and "Delivery: Inside Dhaka ৳X / Outside Dhaka ৳Y". The delivery amounts are read from Admin → Settings (Delivery inside / outside Dhaka), so they always match what is charged at checkout.
- **Tracking:** `user_data` in the dataLayer is now plain text for GTM (Google user-provided data, Meta advanced matching): `ph` = 880 + 10 digits (no +, no leading 0), `em` (lower case, only if given), `fn`, `ln`, `ct` = district, `country` = `bd`; empty keys are left out; one `user_data` object per push, one email key. It is on `add_shipping_info`, `add_payment_info` and `purchase`; `begin_checkout` carries it only when the visitor's details are already known (an order placed earlier in the same tab), because the page opens before anything is typed. `purchase` always has `ecommerce.transaction_id`. `meta_user_data` (hashed) and `event_id` are unchanged. The old hashed Google `user_data` (sha256_* fields) is replaced; the order's tracking block no longer repeats `user_data` (the server builds its copy from the order).
- Files: `assets/main.js`, `assets/tracking.js`, `assets/style.css`, `assets/config.js`, `tools/build.py`, `api/lib.php`, `api/live.php`, `admin/index.php`, generated `index.html`.

### 2026-12-13: New exclusive product, Macaw Series (first in the shop, hero focus)
- Backup of the live site before the change: `backups/site-2026-12-13-before-macaw.zip`.
- New product **Macaw Series** (illustrated Macaw box), EU sizes 26–30 only, ৳2,190 with old price ৳4,500 (as on the main store listing), SKU `BMAC-01-MACAW`, label "New · Exclusive", 7 photos (`img/macaw-1.webp` … `macaw-7.webp`). No € price is shown for it. Stock is not counted.
- It is the **first product** in the shop and the **first slide** of the hero showcase (a photo slide), and the hero has a small "New · Exclusive Macaw Series" pill linking to its card. The hero price box now reads "৳1,290 – ৳2,190".
- Card: full-bleed portrait photo with a photo strip, the label on the photo, and a yellow border. Portrait photos are detected automatically, so photos added in Admin look the same way.
- Existing shop: migration v13 adds the product once (and a `tag` column). After that it is edited in Admin → Products like any other product. New admin field "Label on the photo (optional)" (empty = no label). The shop's SKU can be changed to match the Meta catalog Content ID.
- Files: `tools/build.py` (product, photo slide, hero pill, FAQ and meta text), `assets/main.js` (card label, portrait photo card), `assets/style.css`, `api/lib.php` (migration 13), `api/live.php` (label in live data), `admin/index.php` (label field), new `img/macaw-*.webp`, generated `index.html`, `assets/products.js`.

### 2026-12-08: Hero price box shows the price range
- Backup of the live site before the change: `backups/site-2026-12-08-before-hero-price-range.zip`.
- The price box in the hero no longer shows one price with a struck-through old price (it read as if every colour cost ৳1,290). It now shows the range of the colour prices, e.g. "৳1,290 – ৳1,790" (Cash on Delivery); if all colours cost the same it shows that single price. It follows the prices set in Admin → Products automatically.
- Files: `tools/build.py` (static hero + `price_range()`), `assets/main.js` (live range), `assets/style.css` (hero price box stacks on one line per row), generated `index.html`.

### 2026-12-02: Products without a discount go last (Multi Color moved to the end)
- Backup of the live site before the change: `backups/site-2026-12-02-before-multicolor-last.zip`.
- Multi Color (full price ৳1,800, no discount) is now the last product everywhere: the product grid, the hero showcase (the first shoe is now Blue & Beige) and the Admin → Products list. The discounted colours come first.
- Existing shop: migration v12 moves Multi Color to the end of the order, only while it is still the first one (an order you set in Admin → Products is kept). Fresh installs seed it last too. The order can still be changed in Admin → Products ("Sort").
- Files: `tools/build.py` (product order), `api/lib.php` (seed + migration 12), generated `assets/products.js`, `index.html`.

### 2026-12-02: Admin shows the old price only when there is a discount
- Backup of the live site before the change: `backups/site-2026-12-02-before-old-price-display.zip`.
- Admin → Products: the product list no longer shows a struck-through old price when it equals the price, and the "Old price" field is left empty (placeholder "empty = no discount") when there is no discount. Leave it empty to sell at the plain price; enter a higher number to show a discount. The storefront already shows a strike-through and "Save %" only when the old price is higher.
- Files: `admin/index.php`.

### 2026-12-02: Multi Color sold at ৳1,800, no discount
- Backup of the live site before the change: `backups/site-2026-12-02-before-multicolor-price.zip`.
- **Multi Color** is now sold at its full price, **৳1,800**, with no discount: the old price equals the price, so its card shows no strike-through and no "Save %". The other four colours are unchanged (৳1,290, old price ৳1,800). Cart, checkout, the order total and the Purchase event use ৳1,800 (the event's item discount is 0). The international price (€35) is unchanged.
- How it goes live: database migration (schema version 11) in `api/lib.php`, which runs by itself on the first request after the deploy. It changes only Multi Color and only while its price is still ৳1,290, so a price set in Admin → Products is never overwritten (tested: a colour priced ৳1,500 by hand stayed at ৳1,500). New installs also start with Multi Color at ৳1,800. The static product data in `tools/build.py` (used when the backend is off) has the same price. To change it later: Admin → Products → Multi Color → Price / Old price.
- The hero price box is unchanged: it shows the lowest price (৳1,290) with the old price ৳1,800, which is the offer of the other four colours.

### 2026-11-20: Purchase value includes delivery; tracking only on the real domain
- Backup of the live site before the change: `backups/site-2026-11-20-before-purchase-value.zip`.
- **Purchase `value` = what the customer pays** (products + delivery): 1,350 inside Dhaka, 1,410 outside, for one pair. `shipping` stays the real delivery charge (60 / 120), currency BDT, items keep their own prices. Before, `value` was the product value only. The same value is sent by the browser event, the Meta Conversions API copy and the server GTM copy, so they merge as one purchase. Files: `assets/main.js`, `api/capi.php`, `api/dispatch.php`, `docs/meta-tracking.md`.
- **Test traffic kept out:** GTM / Pixel / GA4 now start only on `babygleebd.com` and its subdomains (before: only a list of developer hosts was blocked). Localhost, staging, preview links (for example fiverr.com), other domains and IP addresses stay off; `?bggtm=1` still starts it on purpose. File: `assets/tracking.js`.
- **Product ID decision: the SKU (`BSTD-01-SKY-BLUE`, `BSTD-01-NAVY-BROWN` …) is the one ID format.** Checked in a full sandbox order: `item_id`, `content_ids` and `contents.id` are the same SKU in view_item, select_item, add_to_cart, view_cart, begin_checkout, add_shipping_info, add_payment_info and purchase, and the server copies (Conversions API, server GTM) send the same SKU. No code change needed. The Meta catalogue of this ad account is empty, so when a catalogue is made its Content ID (retailer ID) must be the SKU. The numeric IDs (for example 7392) seen in Events Manager do not come from this site.
- Not changed: one `purchase` push per order on the thank-you page only, `event_id = purchase_<order number>`, no Purchase on checkout.
- Checked in the sandbox: one purchase push with value = products + delivery and `shipping` separate; reload, new tab and back/forward send no second purchase.

### 2026-11-19: Admin: Tracking audit page
- Backup of the live site before the change: `backups/site-2026-11-19-before-tracking-audit.zip`.
- New admin-only page **Tracking** (`?p=audit`). Period buttons as on the Dashboard (Today, Yesterday, 7/30/90 days, Custom). Summary: orders in the database, orders the dashboard counts (not cancelled / returned), cancelled / returned, orders that should have a browser Purchase in Meta, staff / recovered orders (no browser Purchase), server delivery state. A box "Purchases Meta shows for this period" + Compare explains the gap between Meta and the database. Table of every order: time, order, status, from (website / staff / recovered), total, event ID, Facebook ID present, server delivery, and warnings (cancelled / returned, same event ID, same phone twice in a day, no Facebook / visitor ID). Staff accounts cannot open it. Reads saved data only, no changes to orders or tracking.
- Files: `admin/index.php`, `admin/admin.css`, `docs/backend-setup.md`. Checked at 390 px with sandbox orders: no sideways scroll, ranges and compare work, no errors.

### 2026-11-19: 3D showcase moved into the hero (one section, not two)
- Backup of the live site before the change: `backups/site-2026-11-19-before-hero-showcase.zip`.
- The separate "Five colours, one happy fit" section is removed. The 3D podium showcase now sits **inside the hero**, in the place of the single-photo stage, between the headline and the ৳1,290 price box. Name of the front pair and the dots sit in one row under it. Swipe, arrows, dots, slow auto-turn and tap-to-shop work as before. The hero stays compact on phones (price and buttons still on the first screen at 360×740 and 390×844); on desktop the scene is taller.
- Files: `tools/build.py` (`showcase_block()` now returns the hero part; old `#stage` markup removed), `assets/style.css`, rebuilt pages. Checked at 360, 390 and 1280 px: no sideways scroll, no script errors.

### 2026-11-19: 3D shoe showcase under the hero
- Backup of the live site before the change: `backups/site-2026-11-19-before-showcase.zip`.
- New section **"Five colours, one happy fit"** right below the delivery strip: the five Bounce pairs stand on pastel podiums in front of arch shapes, built with CSS and a little JavaScript (not one picture). The front pair is large, the others turn away in 3D. Swipe, arrow buttons or dots change the pair; it also turns slowly by itself while on screen (off with reduced-motion). Tapping the front pair, or "Choose your pair", scrolls to the shop. Uses the existing shoe cut-out photos.
- Files: `tools/build.py` (`showcase_block()`), `assets/style.css`, `assets/main.js`, rebuilt pages. Checked at 360 and 390 px: no sideways scroll, no script errors.

### 2026-11-19: Dashboard and Ads: Today, Yesterday and a custom date range
- Backup of the live site before the changes: `backups/site-2026-11-19-before-date-ranges.zip`.
- **Period buttons** on the Dashboard and on the Ads & UTM report: **Today, Yesterday, 7 days, 30 days, 90 days, Custom** (before: only 7, 30, 90 days). **Custom** shows two date boxes (From, To) and a Show button; the dates can be entered in either order (they are swapped), never in the future, at most one year (a longer range is cut to 366 days), and invalid dates fall back to the last 7 days. A line under the buttons says what is shown ("Showing today (19 Nov).", "Showing 13 Nov – 19 Nov 2026 (7 days).").
- **One day = hourly chart:** for Today, Yesterday or a one-day custom range the Dashboard chart shows orders **per hour** (before: bars per day only); longer ranges still show bars per day (with no gaps between bars above 90 days).
- The Ads report keeps the chosen period when another tab (Campaign, Ad set, Ad, Placement, Device, Country …) is opened, and the ad-spend list on the Campaign tab follows the period too. The dashboard's "Today" card is now always today (before it depended on the chosen period), and the "Confirmed / Cancelled by staff" cards follow the period.
- Days start and end at midnight Bangladesh time (the server clock, `Asia/Dhaka`, that stamps the orders). Old links with `?days=7|30|90` keep working. Admin CSS is now linked with a content hash like the site's CSS (a changed `admin.css` reaches the browser at once). `admin/index.php` (`report_range()`, `range_picker()`), `admin/admin.css`.
- Tests (local backend, sandbox admin, orders spread over today, yesterday, five days ago and 40 days ago): Today = 2, Yesterday = 1, 7 / 30 days = 4, 90 days = 13, custom ranges (normal, reversed, end in the future, garbage, longer than a year, one day) on both pages; the hourly chart has 24 bars, the day charts 7 / 30 / 90 / 366 bars; dimension tabs keep the range; the buttons wrap on a 390 px phone; no page error. Not tested: the real database with real orders.
- Files: `admin/index.php`, `admin/admin.css`, `docs/backend-setup.md`, `README.md`.

### 2026-11-19: Ad details and visitor details kept with every order; Ads report by placement, device, country and more
- Backup of the live site before the changes: `backups/site-2026-11-19-before-ad-details.zip`.
- **From the ad link (new):** besides `utm_source`, `utm_medium`, `utm_campaign` (campaign), `utm_term` (ad set) and `utm_content` (ad) the site now keeps `utm_id` (campaign id), `adset_id`, `ad_id`, `placement` and `site_source` (fb, ig, msg, an). The ids stay the same when a name is changed, so two ads with the same name can be told apart. The one line to paste in Meta Ads Manager (ad → Tracking → URL parameters) is on Admin → Ads and in `docs/backend-setup.md`.
- **Worked out by the server (new, `api/lib.php`):** device (Mobile / Desktop / Tablet; crawlers show as Bot), system (Android 13, iOS 17, Windows …), browser (Chrome, Samsung Internet, Safari …, and the **Facebook app, Instagram app, Messenger app and TikTok app** in-app browsers), language, and **country** from Cloudflare's `CF-IPCountry` header, trusted only for requests that really come from Cloudflare addresses (empty without Cloudflare). Tested on typical user agents of Android and iPhone phones, an iPad, Windows and Mac, and the Meta crawler.
- **Kept against every order and every incomplete order** (inside the `tracking` data): `api/order.php` and `api/lead.php` use one list of fields (`BG_TRACKING_FIELDS`). The order's **Internal note** now starts with one readable line, for example `[Ad info] Source: facebook / paid · Campaign: Eid Sale · Ad set: Dhaka 25-40 Mothers · Ad: Video 1 · Placement: Facebook_Mobile_Feed (fb) · Device: Mobile, Android 13, Facebook app` (staff can edit the note; the figures stay in the tracking data). An order made from an incomplete order gets the line too.
- **Admin:** order page "Where it came from" shows all of it; the order list has one short line under each order; the CSV download has new columns (UTM medium, campaign / ad set / ad ids, placement, site source, device, system, browser, country). **Ads report** tabs: Campaign, Ad set, Ad / creative, **Campaign › ad set › ad**, **Placement**, Source, **Device**, **Country**, **System**, **Browser** (the ad spend table stays on the Campaign tab). Orders from before this change show device, system and browser (worked out from the stored browser) but no placement or country.
- **`assets/tracking.js`:** captures the new link fields, sends them with every event and order, and a visitor's ad details now **expire after 30 days** (before: never), so an old ad click is no longer credited to a later order.
- Tests (local backend with a sandbox admin): four orders from a Facebook-app Android phone, an Instagram-app iPhone and a Windows desktop with Meta-style links (names with `|`, spaces and Bangla text) and one without UTM: every field stored, note line written, order list line, order page rows, all ten report tabs, CSV columns; helper functions on 10 user agents and the Cloudflare country rule (header from a Cloudflare address is used, the same header sent directly is ignored). Not tested: real Cloudflare country values and real Meta macro values (the sandbox has neither).
- Files: `api/lib.php`, `api/order.php`, `api/lead.php`, `admin/index.php`, `assets/tracking.js`, `docs/backend-setup.md`, generated pages (new asset hash), `README.md`.

### 2026-11-18: Favicon from the Babyglee logo
- Backup of the live site before the changes: `backups/site-2026-11-18-before-favicon.zip`.
- The small icon in the browser tab / address bar was a generic teal square with the letter "b" drawn in code. It is now made from the **Babyglee logo** (`img/logo.webp`):
  - **Browser tab:** the "B" of the logo (its own teal and white lettering) on a white rounded plate, so it stays readable on light and dark tabs: `img/favicon.ico` (16, 32 and 48 px), `img/favicon-16.png`, `img/favicon-32.png`, `img/favicon-48.png`.
  - **Phone home screen / bookmarks:** the whole "Babyglee" lettering with the baby face on white: `img/apple-touch-icon.png` (180 px) and `img/icon-192.png` (192 px). The tab icon is only the "B" because the full logo is too small to read at 16–32 px.
  - The pictures were cut from the logo file with a small script (the pale bubbles and the slogan left out); the logo file is only 234 px wide, so no larger icon was made (it would be blurry).
- `tools/build.py`: `icon_links()` writes the four `<link>` tags into every page; the files are linked with the content hash (`?v=…`, see the cache fix below) because browsers keep favicons for a very long time. `.htaccess`: a request for `/favicon.ico` is answered with `img/favicon.ico` (some programs ask for that address directly).
- Tests (browser, all six pages): the four icon links load (200) with the right type and size (ICO; PNG 32×32, 16×16, 180×180), no failed request, no console error. Not tested: how each browser draws it, and `/favicon.ico` on the real server (the rewrite rule only works there). A browser may show the old icon for a while until its own favicon cache is renewed.
- Files: `tools/build.py`, `.htaccess`, `img/favicon*`, `img/apple-touch-icon.png`, `img/icon-192.png`, the six generated pages, `README.md`.

### 2026-11-18: New CSS/JS reach every visitor at once (cache fix)
- Backup of the live site before the changes: `backups/site-2026-11-18-before-cache-busting.zip`.
- **Problem found:** the previous update (phone layout, logo slider) was live on the server, but a phone that had visited before still showed the old look. The server sends `style.css` and the images with `cache-control: public, max-age=604800` (7 days), so a returning visitor kept the old CSS for up to a week while the page itself was already new.
- **Fix:** the pages now link `assets/style.css`, `assets/tracking.js` and `assets/main.js` with a short content hash (`?v=9663010b` and so on, computed from the file when `python3 tools/build.py` runs). A changed file gets a new link, so every browser fetches it at once; an unchanged file keeps its link and stays cached. `tools/build.py` (`asset()`), all generated pages.
- **Rule from now on:** after any change to `assets/style.css`, `assets/main.js` or `assets/tracking.js`, run `python3 tools/build.py` before committing (the hash is made then).
- Not covered: product photos that are replaced under the same file name (for example the Grey photo changed on 17 Nov) can stay cached for up to 7 days for returning visitors; a new file name avoids that.
- Tests (browser, 390 and 1280 px, home, checkout, thank-you, privacy): the stylesheet loads with its hash, the logo slider and the 430 px column are active, no failed request, no console error. Not tested: Cloudflare's own cache after the deploy.
- Files: `tools/build.py`, the six generated pages, `README.md`.

### 2026-11-18: Phone layout on every screen; the partner logos slide from left to right
- Backup of the live site before the changes: `backups/site-2026-11-18-before-phone-layout.zip`.
- **One layout, the phone layout, on every device.** There is no separate desktop design any more: on a desktop, laptop or tablet the site is shown as the same phone-sized column (430 px wide, centred, soft grey surround with a light shadow). On a phone nothing changes (checked: the home page, checkout and thank-you page at 360 and 390 px are pixel-identical to before apart from the logo strip and font anti-aliasing). Done in `assets/style.css`:
  - the rules for screens up to 980 px (the phone/tablet rules) now apply to every width (`@media all`); the rules for even smaller phones (≤ 380, ≤ 360, ≤ 315 px) and the height/landscape rules stay as real queries; the desktop-only rules (`min-width`) are removed (5-column grid, centred dialogs, static checkout button);
  - `body` is limited to `--col` (430 px) and centred; everything that is `position: fixed` follows the column instead of the whole window: the checkout bar, the floating WhatsApp and cart buttons, the menu panel, the shipping menu and the bottom sheets (cart, size guide, "Added to your cart").
- **"Our Official Partners" is now a slider:** one row of the four logos that moves slowly from left to right, endlessly (about 24 s per round), with soft fading edges. The logos are smaller (24–34 px high, each in its own proportions), not links and not clickable. The row is in the page twice so the loop has no gap (the second copy is hidden from screen readers); with "reduce motion" switched on the row stands still and shows the four logos once. HTML from `partners_block()` in `tools/build.py`.
- Tests (browser): widths 1920, 1280, 768, 430, 390, 360 all give a 430 px (or narrower) column, no horizontal scroll, burger menu, one product per row, no console errors; at 1280 px the menu panel, "Added to your cart" sheet, cart sheet, checkout bar and floating buttons all sit inside the column; the logo row moves to the right; checkout, thank-you and the three policy pages are single-column at 1280 px. Not tested: real phones, real hosting.
- Files: `assets/style.css`, `tools/build.py`, generated pages, `README.md`.

### 2026-11-18: Delivery "1–3 days"; "Our Official Partners" logo strip under the reviews
- Backup of the live site before the changes: `backups/site-2026-11-18-before-partners-delivery.zip`.
- **Delivery timeframe is now "1–3 days"** everywhere (it comes from one constant, `DELIVERY` in `tools/build.py`): delivery line under the hero, order steps, FAQ, Shipping & Returns, thank-you page and the "Added to your cart" pop-up. Still no "working days".
- **"Our Official Partners" section** directly below the reviews section ("What parents say"): a short heading and four logos (ToguMogu, Shishu Poribohon, Prelegant Mall, Rokomari) supplied by the owner. The logos are not links and cannot be clicked (no `<a>`, pointer events off, not draggable) and are shown in their own proportions (checked: displayed ratio = natural ratio for all four). Two columns on phones, four on larger screens. The section is separate from the reviews, so it shows even while the reviews section is hidden.
- **Logo files** (`img/partners/togumogu.webp`, `shishu-poribohon.webp`, `prelegant-mall.webp`, `rokomari.webp`): the supplied pictures with their flat background removed (transparent) and cropped to the logo, at most 480 px wide (5–28 KB each). The section is built only from the files that exist in `img/partners/`, so a logo can be changed by replacing its file.
- Tests (browser, 360, 390 and 1280 px, with and without reviews): heading text, the section sits right after `#reviews`, 0 links, all four images loaded with unchanged aspect ratios, no horizontal scroll, no console errors.
- Files: `tools/build.py`, `assets/style.css`, `img/partners/*.webp`, generated pages, `README.md`.

### 2026-11-18: Thank-you page: customer data in the dataLayer before GTM starts; no GTM on developer hosts
- Backup of the live site before the changes: `backups/site-2026-11-18-before-prestart-data.zip`.
- **Why:** the Meta Pixel is started by the GTM container; on the thank-you page the hashed customer data only appeared in the later `purchase` push, so the Pixel began without it (the browser Purchase showed no email, phone, name or city, while the server events had them).
- **`assets/tracking.js`:** on `thank-you.html`, `{ external_id, meta_user_data }` is pushed as the very first `dataLayer` entry, before the `gtm.js` entry, from the order in `sessionStorage` (`bg_last_order`); the GTM loader now runs after it (it moved below the helpers, nothing else changed). Hashing there is synchronous (the existing pure-JS SHA-256) and uses the same normalisation as the purchase push (shared `metaNorm()`), so both entries hold identical values (tested: equal to Node's SHA-256 for `em`, `ph`, `fn`, `ln`, `ct`, `country`, `external_id`). No order (new tab, nothing placed) or a demo order: no entry. The `event_id` is not in this first entry on purpose (the PageView would otherwise read the purchase ID); it stays in the single `purchase` push, which is unchanged (key names, `event_id` = `purchase_<orderId>`, `ecommerce.transaction_id`, `ecommerce.shipping`, items, `meta_user_data`) and is still sent once per order (sessionStorage and localStorage guard).
- **Hashes (unchanged, confirmed):** SHA-256 lowercase hex; `em` lowercase and trimmed; `ph` digits with country code, no plus (`8801XXXXXXXXX`); `fn`, `ln`, `ct` lowercase without punctuation or spaces; `country` = hash of `bd`. `external_id`: the plain visitor UUID (cookie `bg_uid`) is the top-level `external_id` on every event (including the new first entry); `meta_user_data.external_id` is the SHA-256 of exactly that UUID.
- **No GTM on developer or preview hosts:** `localhost`, `127.x`, `*.local` and `*.github.io` do not load the container (so testing there cannot reach the live Pixel, dataset 928926128808306, or GA4); `?bggtm=1` starts it on purpose for the tab. The site sends no `test_event_code` from the browser (only the optional server-side Conversions API setting in Admin → Settings has one, and it is empty).
- Tests (local backend, real order path, GTM requests answered with an empty script): console snippet on the thank-you page → index 0 `meta_user_data`, index 1 `gtm.js`, index 2 `page_data`, one `purchase`; seed equals the purchase `meta_user_data`; reload sends no second `purchase`; new tab without an order has no entry; home and checkout pages unchanged; full-flow regression (purchase counts, external_id on all events). Not tested: the live Pixel and CAPI.
- Files: `assets/tracking.js`, `docs/gtm-tracking.md`, `README.md`.

### 2026-11-17: International price €35, bKash info only, new product names, new Grey photo
- Backup of the live site before the changes: `backups/site-2026-11-17-before-euro-grey-update.zip`.
- **International price is now €35** (hero line and product cards show "€35"). The database field (`price_usd`) and the JSON key (`priceUsd`) keep their old names to avoid breaking anything; the admin label reads "International price (€)". Schema v9 sets it to 35 only for products still at an old default (15 or 30); a price you set yourself is kept.
- **Payment: bKash is information only, no card.** Where the site mentioned card payment (FAQ, order steps, checkout, Shipping & Returns, Terms) the card wording is removed. bKash merchant account 01974974973 (Payment option) is shown as information; the order itself is still recorded as Cash on Delivery.
- **Product names from the backend code:** schema v9 renames the five products by slug (`bounce-sky-blue`, `bounce-blue-beige`, `bounce-grey`, `bounce-navy-brown`, `bounce-black`) to "Sneaker – Multi Color", "Sneaker – Blue & Beige", "Sneaker – Charcoal Grey", "Sneaker – Dark Navy", "Sneaker – Black" (colour names without the prefix). Slugs, SKUs and photos stay, so GA4/Meta item IDs do not change. The migration runs once, on the first request after the deploy; names edited later in Admin → Products are kept. The fresh-install seed and the static fallback use the same names.
- **New photo for the Grey product (`img/grey.webp`):** the supplied photo with the grey studio background and floor shadows removed (transparent, like the other four photos, so the card colour shows through), cropped and resized to 900 px wide (60 KB).
- **Customer reviews from the main website (given by the owner):** the ten testimonials on babygleebd.com/welcome/Bangladesh (the Facebook page reviews) are added by schema v10, name and text exactly as published. A text cut off by the main site ("quali...") is shortened to its last full sentence and nothing is added or changed. No photos (they show private people and children) and **no star rating**: the main site publishes none, so rating 0 is stored; `assets/main.js` now shows no stars for a review without a rating and counts only rated reviews in the average (the summary reads "10 reviews from our customers"). Added only when the reviews table is empty, so reviews added in Admin are never duplicated; edit, hide or delete them in Admin → Reviews.
- Partner logos: not added. They are not on the main babygleebd.com pages (checked `/`, `/shop`, `/shop/bangladesh`, `/welcome/Bangladesh`); the section appears as soon as the four logo files are placed in `img/partners/`.
- Tests: schema migration on a copy of an old database (names and colours renamed, 30 → 35, a custom price 40 kept, fresh install seeds the new names; reviews: seeded once when none exist, not when the owner already has one, schema_version 10) and a browser check at 360, 390 and 1280 px (title, "€35" in the hero and on the card, the reviews section with 10 cards and no stars, no horizontal scroll, no console errors).
- Files: `tools/build.py` (generated pages and `assets/products.js`), `api/lib.php`, `admin/index.php`, `assets/main.js`, `assets/config.js`, `img/grey.webp`, `docs/backend-setup.md`, `README.md`.

### 2026-11-17: Tracking tidy-up (dataLayer only, no key renames)
- Backup of the live site before the changes: `backups/site-2026-11-17-before-datalayer-update.zip`.
- **`external_id`:** the visitor UUID lives in the first-party cookie `bg_uid`, renewed on every visit (asked for 730 days; Chrome caps script-set cookies at 400 days, Safari is shorter). A copy in localStorage restores the cookie when it expires or is cleared, so the value stays the same on every page and visit.
- **Purchase once per order:** the order id is stored in sessionStorage and localStorage (`bg_purchased`, last 50 orders) and is checked again in the same moment the event is pushed, so a reload, back/forward or a later visit to the thank-you page sends nothing. The event_id stays `purchase_<orderId>`.
- Checked, no change needed: `meta_user_data` on `purchase` already holds SHA-256 hashes of the phone (digits with country code, `8801700000000`), first name, last name, city, country and external_id (first name and city are lowercased and stripped of punctuation and spaces, as Meta specifies). Every other event's `event_id` is unique per event (tested over a browsing session).
- Not possible as asked: `begin_checkout` fires when the checkout page opens, before the visitor has typed anything, so it has no name, phone or city to hash. The first events that carry `meta_user_data` are `add_shipping_info`, `add_payment_info`, `generate_lead` and `purchase`.
- Decided by the owner: `ecommerce.value` stays the product price without delivery (1290); delivery stays in `ecommerce.shipping` (`order_total` is sent next to it).
- Files: `assets/tracking.js`, `assets/main.js`, `docs/gtm-tracking.md`, `docs/meta-tracking.md`, `README.md`.

### 2026-11-17: Copy update from the team's "Landing page" review document
- Backup of the live site before the changes: `backups/site-2026-11-17-before-copy-update.zip`.
- **Announcement bar:** "Available in Bangladesh · Designed for European markets · Cash on Delivery · 72-Hour Easy Exchanges" plus a tap-to-call number; on phones it shows "Available in Bangladesh" and the number. Nav: Why Babyglee®, Size Guide, Shop Now.
- **Hero:** new headline and text ("Designed for active, healthy feet development."), the "International brand" pill is gone, "(Cash on Delivery)" next to the price, chip "Soft cushioning". The four trust badges under the hero are removed; only the delivery line stays.
- **Delivery everywhere is now "2–3 days"** (no "working days"): delivery line, order steps, FAQ, Shipping & Returns, thank-you page, cart pop-up.
- **Products:** section text "Choose your size, fill your cart, and check out all at once."; seed/fallback names are now Multi Color, Blue & Beige, Charcoal Grey, Dark Navy, Black. The live names come from Admin → Products and must be renamed there.
- **"Why Babyglee®" and "The details that matter" are one section:** new headline and text, the sneaker photo with numbered points next to six benefits (Breathable Microfiber, Soft & Comfortable Cushioning, Easy Front-Lock Strap, Anti-Slip Rubber Sole, Zero Toxic Chemicals, European Design).
- **Size guide:** the insole length is shown in cm and inches (table and the size finder note).
- **Order steps** reworded ("Three-Step Order Process"); a line with the payment options (Cash on Delivery, bKash merchant 01974974973, card via WhatsApp). The checkout shows the same options as information; the order itself is still recorded as Cash on Delivery.
- **FAQ** ("Got Questions? We've Got Answers.") and the **Shipping & Returns, Privacy and Terms** pages use the content of the main babygleebd.com pages, adapted to this site where the main store text does not apply (no customer accounts, Bangladesh delivery in 2–3 days, 72-hour exchange, payment options, size advice = insole = foot + 1 cm).
- **Footer:** "Ready for Healthy Growing Feet?", new blurb ("available in Bangladesh"), columns Customer Care / Shop / Company / Reach Us, office hours 11 AM – 9 PM (BST).
- **New: "Added to your cart" pop-up** after every add to cart (product, size, cart total, Continue shopping / Checkout).
- **New: partner logos section** (ToguMogu, Shishu Poribohon, Prelegant Mall, Rokomari). It appears only for logo files placed in `img/partners/` (`togumogu`, `shishu-poribohon`, `prelegant-mall`, `rokomari`, as `.svg`, `.webp`, `.png` or `.jpg`); no logos are invented.
- Fixed: the `size_guide_open` event was swallowed by a comment in `assets/main.js` and never fired.
- Not done (needs the owner): customer reviews from Facebook (add real reviews in Admin → Reviews; none are copied or invented), the international price "35 Euro" (the site still shows US$30, see the open questions), a bKash/card payment choice that is saved on the order.
- Files: `tools/build.py`, `assets/main.js`, `assets/style.css`, generated pages and `assets/products.js`, `README.md`.

### 2026-11-17: Update on request when the hosting does not allow exec()
- The real hosting (LiteSpeed) switches PHP's `exec()` off, so the webhook answered 501 and could not start the update. `api/deploy.php` now writes a request file (`~/.babyglee-update-requested`) after a signed push to `main` and answers `{"ok":true,"queued":true}`; where `exec()` works it also starts the update at once (`started`).
- `tools/auto-update.sh --on-request` (cron job, every minute): stops immediately unless the request file exists (no GitHub contact otherwise), claims the file atomically, deploys, removes it; a failed attempt is kept and retried for up to 60 minutes (then dropped and logged); paused updates keep the file; a webhook arriving mid-update is not lost. Without the argument the script behaves as before.
- `docs/deploy.md` section 4 rewritten around this flow.
- Tests: 44 sandbox checks (the earlier 29 + 15 new: no flag = nothing, no GitHub contact, flag = update and removal, nothing new, paused, retry after failure, give-up after an hour, webhook with `exec` disabled leaves the file and deploys nothing itself, other branch and wrong signature leave no file) + deploy and IP suites. Not tested: a real cPanel cron job.
- Backup before this change: `backups/site-2026-11-17-before-flag-update.zip`.
- Files: `api/deploy.php`, `tools/auto-update.sh`, `docs/deploy.md`.

### 2026-11-17: Test of the automatic update (GitHub webhook)
- New harmless file `assets/version.txt`. After this is merged, it should appear at `/assets/version.txt` on the live site within seconds without any click in cPanel; that proves the webhook, `api/deploy.php`, `tools/auto-update.sh` and `tools/deploy.sh` work together on the real hosting. Nothing else changed.
- Backup before this change: `backups/site-2026-11-17-before-update-test.zip`.
- Files: `assets/version.txt`.

### 2026-11-16: Webhook is the recommended way to update (no per-minute cron)
- `docs/deploy.md` section 4 reordered: **A** the GitHub webhook (the server updates only when `main` changes, i.e. when you say "merge"; includes how to check Recent Deliveries and what 403 / 501 mean), **B** two clicks in cPanel Git Version Control, with an optional cron every 30–60 minutes as a safety net instead of every minute, and how to hold updates with `~/.babyglee-paused`. No code changed (`api/deploy.php` and `tools/auto-update.sh` were added earlier).
- Backup before this change: `backups/site-2026-11-16-before-webhook-docs.zip`.
- Files: `docs/deploy.md`.

### 2026-11-16: US$30, delivery time line, floating cart above WhatsApp
- International price is now **US$30** (hero, product cards, product data). Schema v8 updates existing products whose US price is still the old default 15 to 30; a price you changed yourself in Admin is kept.
- New full-width line under the four trust items on the home page: "Order today, delivered in **3–5 working days** across Bangladesh". FAQ ("How does delivery work?", "Where do you deliver?") and the Shipping & returns page now say 3–5 working days too.
- Cart on phones: the bottom bar is now only the wide **Checkout · ৳…** button; the cart button is the floating round icon above the WhatsApp button (and the bag in the header). Both floating buttons hide while the hero buttons are on screen, and are smaller on short phones. The checkout page still sends `view_cart` + `begin_checkout` for every visitor who reaches it; opening the cart sheet sends one more `view_cart`.
- Tests: 55 new (delivery line at 6 widths, US$30, button order and overlap, view_cart) + all earlier browser suites (35 + 12 + 43 + 65 + 31) + 34 and 52 backend + v7 to v8 migration check.
- Backup before this change: `backups/site-2026-11-16-before-price-delivery-cart.zip` (made without the `backups/` folder).
- Files: `tools/build.py`, `assets/main.js`, `assets/style.css`, `api/lib.php`, generated pages.

### 2026-11-16: Auto-update from GitHub, instant webhook, backups, rollback
- `tools/auto-update.sh` (cron, every minute): pulls `main` and deploys only when there is a newer commit; skips while paused or while another update runs; logs to `~/deploy.log`; a failed deploy is logged and retried on the next run.
- `api/deploy.php` (optional GitHub webhook, a few seconds): needs `deploy_secret` in `api/config.php`, verifies GitHub's HMAC-SHA256 signature, reacts only to a push to `main`, runs only the fixed update script after answering; 404 without a secret, 401 for a wrong or missing signature, 501 when `exec()` is off.
- `tools/deploy.sh`: one deploy at a time (lock), a backup of the live files before every deploy over an existing site (`~/deploy-backups`, newest 10, private), records the deployed commit; no duplicate cPanel PHP block when the new `.htaccess` already has it.
- `tools/rollback.sh`: restores the previous (or a named) backup, backs up the current files first, pauses automatic updates (`~/.babyglee-paused`).
- `docs/deploy.md` section 4 rewritten: chat → PR → "merge" → live; cron, webhook, backups and rollback.
- Tests: 29 checks in a sandbox with a fake GitHub (deploy, no-op run, backup contents and permissions, retention, rollback, pause and resume, two updates at once, failed deploy retried, signed webhook accepted, wrong, missing and mismatched signatures refused, other branch ignored, ping, GET, no secret) + 36 deploy + 11 IP checks. Not tested: a real cPanel account, GitHub webhook delivery, Cloudflare.
- Backup before this change: `backups/site-2026-11-16-before-auto-deploy.zip`. This and all later backups are made without the `backups/` folder (`git archive --format=zip -o backups/<name>.zip origin/main -- . ':(exclude)backups'`): before, each backup contained every earlier one and doubled in size, and the last one (142 MB) hit GitHub's 100 MB file limit. The older zips in the repository add up to about 140 MB and make the first clone slow; they can be moved out of the repository when you decide.
- Files: `tools/auto-update.sh` (new), `tools/rollback.sh` (new), `tools/deploy.sh`, `api/deploy.php` (new), `api/config.sample.php`, `docs/deploy.md`.

### 2026-11-16: Deploy keeps the cPanel PHP version block
- `tools/deploy.sh` no longer overwrites the cPanel-generated PHP handler block (`# php -- BEGIN/END cPanel-generated handler`, which holds "PHP 8.2 / ea-php82") when it replaces the web folder's `.htaccess`: the block is read first and appended to the new file (once, also after repeated deploys). Before, a deploy could drop the domain's PHP version setting.
- The first deploy also keeps a copy of the existing `.htaccess` (for example cPanel's Force HTTPS rule) as `.htaccess.before-deploy`; it is created once and never overwritten.
- `docs/deploy.md`: when the site is the account's main domain the Document Root is usually `public_html`; check the folder exists and save the path file; Cloudflare must be on Full / Full (strict) when cPanel's Force HTTPS Redirect is on.
- Tests: deploy simulation now has an existing cPanel handler block (36 checks: original .htaccess saved once, block kept once, site rules present, nothing duplicated on a second deploy, rsync and copy fallback).
- Backup before this change: `backups/site-2026-11-16-before-htaccess-preserve.zip`.
- Files: `tools/deploy.sh`, `docs/deploy.md`.

### 2026-11-16: Hosting deploy from GitHub, real visitor IP behind Cloudflare
- New `docs/deploy.md`: Cloudflare DNS/SSL, cPanel PHP and database, cPanel Git Version Control, auto-update by cron (merged changes go live within about 5 minutes), first-run checks.
- New `tools/deploy.sh` and `.cpanel.yml`: copy only the website files (pages, `assets/`, `img/`, `admin/`, `api/`, `.htaccess`) into the web folder named in `~/.babyglee-deploy-path`; `api/config.php` and everything in `uploads/` are never touched; tools, docs, README and backups are not published; it refuses the home folder, `/` and missing folders; rsync removes files deleted from the repository, with a plain-copy fallback when rsync is missing.
- Fix for sites behind Cloudflare: `client_ip()` now uses `CF-Connecting-IP`, but only when the request comes from a Cloudflare address. Before, every visitor looked like one of a few Cloudflare addresses, which would trip the per-address order and incomplete-order limits and send wrong IPs to Meta and server GTM.
- Tests: 26 deploy checks in a simulated cPanel account (rsync and fallback, protected files, refusals, repeat run) and 11 client-IP checks (IPv4/IPv6, range edges, spoofed header); live-backend suites still pass. Not tested: a real cPanel account, cPanel Git Version Control, Cloudflare.
- Backup before this change: `backups/site-2026-11-16-before-deploy-setup.zip`.
- Files: `tools/deploy.sh`, `.cpanel.yml`, `api/lib.php`, `docs/deploy.md`, `docs/backend-setup.md`.

### 2026-11-16: Delivery retries, Meta fields, user agent (second tracking review)
- Fixed my own regression: an inline comment had cut `order_id` and `content_type` (and the rest of that line) out of the Meta Conversions API `custom_data`. A test now checks them.
- Server GTM request: Meta-ready matching fields sent separately from the Google ones (`meta_ph` is the phone as digits `880...` without `+`, plus `meta_em`, `meta_fn`, `meta_ln`, `meta_ct`, `meta_country`, `meta_external_id`); `ip_override` is also at the top level of the request; the request's User-Agent header is the customer's.
- Incomplete orders now keep the customer's user agent (`leads.user_agent`), carried into the order created from Admin → Incomplete.
- Durable delivery: `api/dispatch.php` (moved out of `capi.php`) keeps a status per destination, retries failures after 1, 5, 15, 60 and 240 minutes (six tries), never resends what already succeeded, and runs after the order answer is sent (customers never wait for it). Retries run when an admin page opens, when an order arrives, and from the optional cron endpoint `api/retry.php?key=...` (`cron_key` in `api/config.php`). Order page: status and "Try again now"; dashboard warns about failed deliveries. Schema v7 (`orders.dispatch*`, `leads.user_agent`); a v6 database upgrades in place.
- Page leave: if `sendBeacon()` refuses the save (returns false) a keepalive request is sent instead.
- Checkout waits at most 1.2 s for tracking (both steps run together), not two 2 s waits in a row.
- Tests: 31 browser checks, 34 backend checks (mock Meta and server GTM that can fail or stall), v6 to v7 upgrade, plus 35 demo + 52 backend + 12 dataLayer + 43 size + 65 small-screen pass. Not tested: a real server GTM container, Meta delivery, real EMQ.
- Backup before this change: `backups/site-2026-11-16-before-delivery-retries.zip`.
- Files: `api/dispatch.php` (new), `api/retry.php` (new), `api/capi.php`, `api/order.php`, `api/lead.php`, `api/lib.php`, `api/config.sample.php`, `.htaccess`, `admin/index.php`, `assets/main.js`, `docs/`.

### 2026-11-16: Tracking reliability (from the tracking review)
- Incomplete orders: a save counts as done only after the backend answers ok; network errors and 5xx/408/429 are retried (2, 5, 15, 40 s); the page-leave save uses `sendBeacon`; the `generate_lead` event is sent after the first confirmed save.
- `view_item_list` now fires when the first product card shows (it could never fire on a 320x568 phone before).
- `_fbc` is replaced when a new ad click (different `fbclid`) arrives; case and format are kept. `page_data` now carries a shared `event_id` for PageView de-duplication; `whatsapp_click` has an `event_id` and identifiers.
- Purchase: built from the accepted order (items, prices, shipping, total returned by `api/order.php`); marked as reported only after it is pushed; demo orders send no Purchase (`localStorage.bg_track_demo = '1'` to test); checkout never waits more than 2 s for tracking.
- Server-side Purchase delivery: `dispatch_purchase()` for web orders and for orders confirmed from Admin → Incomplete (previously none). Optional server GTM Measurement Protocol URL and mode (recovered / every order / never) in Admin → Settings; Meta value is now the product value, as in the browser event; the order stores the visitor ID (`uid`) and GA client cookie.
- Cart: "+" inside the cart sends `add_to_cart`; adding beyond 10 pairs of a size reports only the pairs added (none at the limit, with a message); the shipping step also fires when the name is the last field completed.
- Admin: the username can be an email address.
- Docs: `docs/meta-tracking.md` (trigger/tag mapping, external ID, Lead meaning, Purchase reliability) and `docs/backend-setup.md`.
- Tests: 28 new browser checks, 18 new backend checks (mock Meta and server GTM receivers) + 35 demo + 52 backend + 12 dataLayer + 43 size + 65 small-screen pass. Not tested: a real GTM container, Meta delivery, real EMQ.
- Backup before this change: `backups/site-2026-11-16-before-tracking-reliability.zip`.
- Files: `assets/main.js`, `assets/tracking.js`, `api/capi.php`, `api/order.php`, `api/lead.php`, `api/lib.php`, `admin/index.php`, `docs/`.

### 2026-11-15: Small screens, short screens and landscape
- Hero: the background circle no longer covers the heading, price or note (it is sized to the picture area); on short and landscape screens the layout is tighter (landscape phones use two columns). The WhatsApp button hides while the hero buttons are on screen and returns when you scroll.
- Checkout at 320px (and down to 300px): the form and the expanded "Order summary" no longer widen the page (grid columns and inputs can shrink; summary lines stack on very small phones).
- Header at 320px and below: logo, country button, bag and menu all fit; the bag and menu buttons keep their full size (below 315px only the flag and arrow show for the country).
- Size popup: reopening it keeps the typed measurement and shows "Select EU xx" again.
- Size guide: nothing is suggested outside the chart. A foot over 21 cm (insole over 22 cm), a wide-foot choice at EU 36, or a foot under 12 cm shows "No matching size" with a message to contact us, and no Select button.
- Tests: 65 new small-screen checks (10 screen sizes, checkout at 8 widths, popup and limits) + 43 size + 35 demo + 52 backend + 12 dataLayer pass.
- Backup before this change: `backups/site-2026-11-15-before-small-screen-fixes.zip`.
- Files: `assets/main.js`, `assets/style.css`.

### 2026-11-15: Size finder, menu, hero and checkout bar
- Size recommendations now follow the live product guide: insole length = foot length + 1 cm (a 15 cm foot gives EU 26). The size table shows foot length, insole length and age for EU 21–36 from that chart; a "wide feet or thick socks" option moves one size up.
- Size guide is now a full-width "Find the right size" button on every product card, above the EU sizes. The sheet has 3 measuring steps, a centimetre field, the suggested size and "Select EU xx". The same finder is in the Size guide section.
- Mobile menu fixed: the panel is now full height (the header blur made the fixed panel only as tall as the header); a dark backdrop shows, and tapping outside closes it.
- Hero is compact on phones: headline, shoes, price and the two buttons fit the first screen (also at 360x640); the intro paragraph and badge are hidden there.
- Persistent bottom bar "Checkout · ৳1,290" (total follows the cart) with a small cart button for the cart sheet; it replaces the floating bag icon. WhatsApp stays on the right above it.
- Tests: 43 new (size logic against every chart row, hero, menu, bar) + 35 demo + 52 backend + 12 dataLayer pass.
- Backup before this change: `backups/site-2026-11-15-before-size-menu-hero.zip`.
- Files: `tools/build.py`, `assets/main.js`, `assets/style.css`, regenerated `index.html`.

### 2026-11-15: Complete dataLayer for GTM / Meta (server-side GTM)
- Every e-commerce event now carries `event_id`, `event_time`, `event_source_url`, `external_id`, `fbp`, `fbc`, UTMs/click IDs and a ready-made `meta_custom_data` (content_ids = SKUs, contents, num_items, value, BDT).
- New `generate_lead` event (incomplete order) when a valid mobile number is typed in checkout; carries the hashed customer data and cart. Works with or without the backend.
- `_fbp` is created by the site when the Pixel has not made it yet; `_fbc` keeps its case.
- Admin → Settings: the Meta Conversions API box now says to leave it empty when server-side GTM sends the events.
- New `docs/meta-tracking.md` (events, fields, what the server container adds, EMQ checklist, how to test); `docs/gtm-tracking.md` updated.
- Tests: 12 new dataLayer checks (hashing, identifiers, custom_data, lead, purchase) + the earlier 32 + 49 pass.
- Backup before this change: `backups/site-2026-11-15-before-meta-tracking.zip`.
- Files: `assets/tracking.js`, `assets/main.js`, `admin/index.php`, `docs/`.

### 2026-11-15: Mobile polish (flag, floating cart, receipt, footer)
- Bangladesh flag icon replaces the "BD" badge (header country button, country menu, phone and country fields).
- WhatsApp button moved to the right; a floating cart button sits above it (shown when the cart has items). Tapping it, or the bag in the header, opens a cart sheet with names, sizes, quantities, edit/remove, total and Checkout. The old bottom cart bar is removed.
- Thank-you page redesigned for phones: stacked receipt (items with quantity on the right, delivery address, amount to pay).
- Footer made shorter on phones: brand row, two-column links, two-column contact details.
- Backup before this change: `backups/site-2026-11-15-before-mobile-polish.zip`.
- Files: `tools/build.py`, `assets/main.js`, `assets/style.css`, regenerated `.html`. Tests: 32 (demo) + 49 (backend) pass.

### 2026-11-15: New landing-page site (this repository)
- Rebuilt the earlier store site as a three-step landing page: choose products and sizes on page 1 (several products in one cart, sticky cart bar), checkout on page 2 (Cash on Delivery), thank-you on page 3.
- Page 1 content: hero with ৳ and US$ price, trust strip, product cards with photo gallery and size chips, size guide sheet, why sneakers for kids, why Babyglee, sole anatomy with hotspots, size finder, reviews section (hidden until reviews exist), 3-step ordering, FAQ.
- Backend adapted (schema v6): product photo gallery (`products.images`), reviews table and Admin → Reviews page (text or screenshot), `assets/reviews.js` served from the database, backup JSON includes reviews, products seeded with the landing-page URL.
- Tracking: `view_item_list`, `select_item`, `add_to_cart`, `view_cart`, `begin_checkout` (page 2), `purchase` on the thank-you page (once, with `event_id`, hashed customer data).
- Tested with Playwright: 32 checks in demo mode and 49 against the PHP backend (multi-product order, admin, reviews, gallery, stock, incomplete orders), no overflow at 1360/820/390/360px.
- Backup of the previous store site: `backups/babyglee-store-site-2026-11-15-source.zip`.
- Files: everything (new repository). Removed: store pages (shop, product, cart), the five separate ad pages, About/Contact pages.
