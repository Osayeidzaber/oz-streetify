# Admin: quick-add, bulk edit, payment check list

Date: 2026-12-02 · Scope: admin at `/adminsawab` only. The storefront does not change.

## Why

The owner runs the store from a phone. The slow daily jobs are:
1. **Adding products.** Today it is one long form: add a colour, upload photos into it, set sizes, stock, collections and price. The owner wants to snap photos and type a price and be done.
2. **Editing many products.** Bulk actions today only change status (active / draft / archived) or delete.
3. **Confirming orders.** Manual bKash orders need the transaction ID checked one order at a time. Booking Steadfast in bulk already exists ("Send to Steadfast & print labels").

The owner said new pieces are almost always **one colour, standard sizes**.

## Goals

- Add a product from a phone in about 15–20 seconds: photos, name, price, save.
- Change price, stock, collection, badge or status on many products at once.
- Check every pending bKash transaction on one screen without opening each order.

## Non-goals

- Batch "drop" mode (many products from one photo session). Owner chose quick-add only.
- Home-screen app / share-from-gallery.
- Restyling the existing admin pages. That is the next, separate job (the new screens here already use the storefront look).
- Automatic bKash verification against the bKash API.

## Anti-goals (a failure even if it works)

- A quick-added product that looks or behaves differently on the store from one made with the full form.
- Photos uploaded at full camera size (slow on mobile data, heavy pages).
- Bulk edits that silently overwrite per-variant prices or stock the owner set by hand without saying so.
- Marking a payment verified with one mis-tap and no way to undo.

## Constraints (from the code)

- Products: `products` row with `colors` JSON `[{id,name,hex,swatch,images[],price}]`, `sizes text[]`, `price int`, `status`, `badge` (`''|pre-order|new|limited`), `details` JSON. Variants: `product_variants` one row per colour × size, `stock null` = not tracked. Collections: `product_collections`.
- Photos: `uploadMedia(files, folder)` in `src/lib/supabase.js` uploads to the `media` bucket and returns `/media/...` paths.
- The full editor's `save()` in `src/admin/pages/Products.jsx` (ProductEdit) is the reference for what a valid product is: handle slugified from title and unique, at least one colour and one size before `active`, colour name required.
- Payment verification: `POST /api/admin/order-action` with `action: "verify_payment"` (`netlify/functions/order-action.mjs`). Orders tab "Verify payment" already filters `payment_status = pending_verification`.
- Default sizes in the editor today: `["M","L","XL"]`. The store's standard set seen in products is M, L, XL, XXL.

## Approaches considered

1. **Quick-add screen** (chosen). Camera → photos → name + price → save, reusing the existing product shape. Fast for one or two pieces, small to build.
2. Batch drop mode. Shoot a whole drop, then fill a grid. Fastest for 10+ pieces, more to build, slower for one piece. Declined for now.
3. Home-screen app with share target. Nicest daily, most work. Later, on top of 1.

## Design

### 1. Quick add (`/adminsawab/products/quick`)

Entry: a large "+" button on the Products list (fixed bottom-right on phones) and on the Dashboard.

One screen, top to bottom:
- **Photos**: a big "Take photos" tile using `<input type="file" accept="image/*" capture="environment" multiple>`, plus "Choose from gallery" (same input without `capture`). Up to 4 photos. Thumbnails can be reordered (first = main) and removed.
  - Before upload, each photo is resized on the phone to max 1600 px on the long side and re-encoded as WebP (JPEG fallback) at ~0.82 quality.
  - Uploads start as soon as photos are picked, with a progress ring per thumbnail, so they are done by the time the form is filled.
- **Name** (required). Handle is slugified from it; if taken, append `-2`, `-3`.
- **Price** (required, BDT, numeric keypad). Optional "Was" price for a strike-through.
- **Colour name**: one field, default "Black". Creates the single colour with the photos. Its swatch colour comes from a small name→hex table (black, white, grey, charcoal, navy, olive, brown, cream, red, maroon, blue, green, pink, purple, beige); unknown names get a neutral grey and can be fixed in the full editor. *(builder's call)*
- **Details** (GSM, print, fit): pre-filled from the last product added and shown collapsed as one line ("250 GSM · DTF · Oversized — change"), so the product page shows the same spec row as products made with the full form. *(builder's call)*
- **Sizes**: chips M, L, XL, XXL pre-selected; tap to toggle; small "+ size" for others.
- **Stock**: one number applied to every size, blank = not tracked.
- **Collection**: optional single pick from existing collections, remembering the last one used.
- **Badge**: optional chips New / Limited / Pre-order.
- **Status**: "Publish now" (active) is the main button; "Save as draft" secondary.

After save: toast "Added", and the form resets for the next piece, keeping collection, sizes, stock and colour name. "Edit full details" link opens the existing editor for that product.

Writes exactly what the full editor writes: product row, one colour with images, variants for each size with the shared stock, collection link. Shared save logic should be extracted from `ProductEdit.save()` so both paths use it.

### 2. Bulk edit (Products list)

The existing selection bar gains "Edit…" which opens a sheet with fields, each with an "apply" checkbox so only ticked fields change:
- Price (set to ৳X, or raise/lower by ৳X or %).
- Stock (set every size to N, or "not tracked"). Applies only to variant rows that already exist; it never creates new colour × size combinations, so no new sizes become buyable by accident. *(builder's call)*
- Collection (add to / remove from).
- Badge (set / clear).
- Status (existing buttons stay).

Prices resolve variant → colour → product, so changing only `products.price` may not move what shoppers see. Bulk price therefore applies to every price level of each selected product: "set to ৳X" sets the product price and clears colour/variant overrides; "raise/lower by ৳X or %" applies the change to the product price and to each existing override. The summary says "This changes the price shoppers see on 14 products." *(builder's call)*

Before applying, a summary line: "Change price on 14 products". After applying, a toast with Undo for 10 seconds, which restores the previous values.

### 3. Payment check list (Orders → "Verify payment" tab)

The tab becomes a card list instead of the table on phones. It shows manual-payment orders only (`manual_txn` / `manual_account`); bKash online payments verify themselves through the callback. *(builder's call)* Each card shows order number, customer phone, amount expected, transaction ID (`manual_txn`) in large monospace (tap to copy), wallet it was sent to (`manual_account`), and time.
- "Verified" button calls `verify_payment`. "Doesn't match" opens the order.
- "Verified" confirms the exact expected amount (`upfront_amount`). If the customer sent a different amount, the owner taps "Doesn't match" and uses the existing order page, which already accepts an amount. *(builder's call)*
- After verifying, the card collapses with an Undo for 10 seconds. Undo calls a new admin-only `unverify_payment` action that subtracts the same amount from `paid_amount`, puts `payment_status` back to `pending_verification`, and logs it in the order timeline. *(builder's call)*
- Verified orders then appear under "To pack & ship", where the existing bulk Steadfast button books them.

### Left to the builder

- Exact image library or hand-written canvas resize.
- Component structure and file names.
- Visual styling details. Owner asked (2026-12-02) that the new screens match the storefront look (black, chrome pills, Cinzel, ornaments) with plenty of animation, using framer-motion and respecting reduced motion.
- How undo snapshots are held (in memory is fine).
