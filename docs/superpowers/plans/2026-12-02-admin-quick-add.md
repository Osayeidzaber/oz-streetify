# Admin Quick-Add, Bulk Edit, Payment Check List Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the owner add a product from a phone in ~15–20 s, edit many products at once, and verify manual bKash payments from one screen.

**Architecture:** Pure logic (slugs, colour lookup, image sizing, bulk price/stock maths, undo snapshots) lives in `shared/admin/*.js` and is unit-tested with `node --test`. A single `saveProduct()` in `src/admin/productSave.js` is extracted from `ProductEdit.save()` and used by both the full editor and quick add. UI is three admin surfaces: a Quick add page, a Bulk edit sheet on the Products list, and a card list on the Orders "Verify payment" tab, backed by a new `unverify_payment` server action.

**Tech Stack:** Next.js 15 / React 19, Supabase JS, Netlify functions (`.mjs`), Tailwind, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-02-admin-quick-add-design.md`

## Global Constraints

- Admin only (`/adminsawab`). No storefront file changes.
- No new npm dependencies (image resize uses canvas).
- Quick-added products must be written exactly like full-editor products: product row, one colour `{id,name,hex,swatch,images[],price}`, one variant per size, collection link.
- Photos: max 4, long side ≤ 1600 px, WebP (JPEG fallback) quality 0.82, uploaded via `uploadMedia(files, "products")`.
- Default sizes `["M","L","XL","XXL"]`; default colour name `"Black"`.
- Badge values: `''|'new'|'limited'|'pre-order'`.
- Bulk price changes every price level of each selected product; bulk stock never creates variant rows.
- Undo windows: 10 seconds.
- Copy: "Publish now", "Save as draft", "Edit full details", "Verified", "Doesn't match", summary "This changes the price shoppers see on N products."
- Tests: `npm test` must run every `shared/**/*.test.js`.
- Look (owner request, 2026-12-02): the three new screens match the storefront, not the current admin: black ground, chrome pill buttons (`btn-chrome` / `btn-ghost` look), Cinzel headings, Space Grotesk labels ≥12px, hairline frames, ornaments sparingly (see `DESIGN.md`). Scope these styles to the new components; do not restyle other admin pages in this plan.
- Components (owner request): build the new screens from the React component libraries already installed, across several sources: `vaul` (bottom drawer for the bulk sheet and "change details"), `embla-carousel-react` (swipeable photo strip in quick add), `framer-motion` (`Reorder` for photo order, `AnimatePresence`/`layout` for cards), `sonner` (toasts with Undo action), `@radix-ui/react-accordion` (bulk sheet sections), `@radix-ui/react-tooltip`, `lucide-react` icons. No new dependencies.
- Motion: framer-motion (already a dependency) with the storefront's ease `cubic-bezier(.16,1,.3,1)`: thumbnails and cards rise in, quick-add success plays a short chrome sheen on the saved card, verified cards collapse with a height/opacity animation, bulk sheet slides up from the bottom. All motion respects `prefers-reduced-motion` (wrap in `MotionConfig reducedMotion="user"`).

## Review Focus

- Title that slugifies to empty (e.g. all Bangla or emoji): save must still produce a valid unique handle, not fail. → test in Task 1.
- Phone photo upload fails mid-way (bad network): the form must keep the other photos and let the owner retry that one, never save a product pointing at a missing image. → Task 4 step.
- Bulk "lower by 20%" on a ৳99 item: price must stay a positive whole number. → test in Task 2.
- Undo after the page re-fetched: undo must restore from the snapshot, not from re-fetched data. → test in Task 2.
- `unverify_payment` on an order whose payment was already moved to paid/partially paid by a second payment: must subtract only the amount it verified and never go below 0. → test in Task 5.

---

### Task 1: Shared helpers (slug, colour hex, image size)

**Files:**
- Create: `shared/admin/quick.js`
- Test: `shared/admin/quick.test.js`
- Modify: `package.json` (`"test": "node --test shared/"`)

**Interfaces:**
- Produces:
  - `uniqueHandle(title: string, taken: Set<string>) -> string` — slugify (same rule as `slugify` in `src/admin/ui.jsx`); empty → `"product-" + 6 random [a-z0-9]`; if taken append `-2`, `-3`, …
  - `colorHex(name: string) -> string` — case-insensitive lookup in table: black `#111111`, white `#f4f4f2`, grey/gray `#8a8d91`, charcoal `#36393d`, navy `#1f2a44`, olive `#5b5e3a`, brown `#5a4032`, cream `#efe6d2`, red `#b3262b`, maroon `#5b1a1e`, blue `#2f5fa8`, green `#2f6b45`, pink `#e7a6b8`, purple `#5c3d7a`, beige `#d8c8ad`; matches first known word in multi-word names ("washed black" → black); else `#8a8d91`.
  - `fitWithin(w: number, h: number, max = 1600) -> {w: number, h: number}` — integer, aspect kept, never upscales.

- [ ] **Step 1: Write failing tests**

```js
test("uniqueHandle", () => {
  assert.equal(uniqueHandle("Flywin Tee", new Set()), "flywin-tee");
  assert.equal(uniqueHandle("Flywin Tee", new Set(["flywin-tee", "flywin-tee-2"])), "flywin-tee-3");
  assert.match(uniqueHandle("টাফ 🔥", new Set()), /^product-[a-z0-9]{6}$/);
});
test("colorHex", () => {
  assert.equal(colorHex("Black"), "#111111");
  assert.equal(colorHex("washed black"), "#111111");
  assert.equal(colorHex("Mauve"), "#8a8d91");
});
test("fitWithin", () => {
  assert.deepEqual(fitWithin(4032, 3024), { w: 1600, h: 1200 });
  assert.deepEqual(fitWithin(800, 600), { w: 800, h: 600 });
});
```

- [ ] **Step 2:** Run `npm test` → FAIL (module not found).
- [ ] **Step 3:** Implement the three functions in `shared/admin/quick.js`; update `package.json` test script.
- [ ] **Step 4:** Run `npm test` → all pass, including existing `shared/pricing.test.js`.
- [ ] **Step 5:** Commit `feat(admin): quick-add helpers`.

### Task 2: Bulk edit maths and undo snapshots

**Files:**
- Create: `shared/admin/bulk.js`
- Test: `shared/admin/bulk.test.js`

**Interfaces:**
- Consumes: product rows shaped `{id, price, colors:[{id, price, ...}], product_variants:[{id, price, stock}]}`.
- Produces:
  - `applyPrice(product, op) -> {price, colors, variants}` where `op` is `{mode:"set", value}` | `{mode:"add", value}` (value may be negative) | `{mode:"pct", value}` (e.g. -20). `set` → product price = value, every colour/variant price → `null`. `add`/`pct` → applied to product price and every non-null override; results `Math.round`, minimum 1.
  - `applyStock(product, n: number|null) -> variants` — sets `stock` on existing variants only.
  - `snapshot(products) -> Array<{id, price, colors, variants, collectionIds, badge, status}>` — deep copy for undo.

- [ ] **Step 1: Write failing tests**

```js
const p = { id: "a", price: 1000, colors: [{ id: "c", price: 1200 }], product_variants: [{ id: "v", price: null, stock: 3 }] };
test("set clears overrides", () => {
  assert.deepEqual(applyPrice(p, { mode: "set", value: 900 }), { price: 900, colors: [{ id: "c", price: null }], variants: [{ id: "v", price: null, stock: 3 }] });
});
test("pct hits every level, stays >=1", () => {
  const r = applyPrice({ ...p, price: 99 }, { mode: "pct", value: -20 });
  assert.equal(r.price, 79); assert.equal(r.colors[0].price, 960);
  assert.equal(applyPrice({ ...p, price: 1 }, { mode: "add", value: -50 }).price, 1);
});
test("stock only touches existing rows", () => {
  assert.deepEqual(applyStock(p, 5), [{ id: "v", price: null, stock: 5 }]);
});
test("snapshot is a deep copy", () => {
  const s = snapshot([p]); p.colors[0].price = 1; assert.equal(s[0].colors[0].price, 1200); p.colors[0].price = 1200;
});
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement in `shared/admin/bulk.js`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(admin): bulk price/stock maths`.

### Task 3: Extract shared product save

**Files:**
- Create: `src/admin/productSave.js`
- Modify: `src/admin/pages/Products.jsx` (`ProductEdit.save`, ~lines 229–275)

**Interfaces:**
- Produces: `saveProduct({ product, variants, collectionIds, prev?: {variants, collectionIds} }) -> Promise<string /* product id */>` — the insert/update, variant upsert + stale delete, collection add/remove now inside `ProductEdit.save`. Validation (title, active needs colour + size, colour names) stays in callers. Throws the Supabase error; duplicate-handle message mapping stays in callers.

- [ ] **Step 1:** Move the database writes into `saveProduct`; `ProductEdit.save` calls it with the same data. No behaviour change.
- [ ] **Step 2:** Manual check in dev (`streetify` preview): edit an existing product's price and a stock cell, save, reload — values persist; create a new product via the full editor — it appears in the list.
- [ ] **Step 3:** Commit `refactor(admin): shared saveProduct`.

### Task 4: Quick add page

**Files:**
- Create: `src/admin/pages/QuickAdd.jsx`, `src/admin/imageResize.js`
- Modify: `src/admin/AdminApp.jsx` (route `products/quick` before `products/:id`), `src/admin/pages/Products.jsx` (list "+" button, fixed bottom-right below `md`), `src/admin/pages/Dashboard.jsx` (Quick add button)

**Interfaces:**
- Consumes: `uniqueHandle`, `colorHex`, `fitWithin` (Task 1); `saveProduct` (Task 3); `uploadMedia` (`src/lib/supabase.js`).
- Produces: `resizeImage(file: File) -> Promise<File>` in `src/admin/imageResize.js` (canvas, `fitWithin`, `toBlob("image/webp", 0.82)`, JPEG fallback when WebP blob is null; keeps original if decode fails).

- [ ] **Step 1:** Build the form exactly as the spec's "Quick add" section: two file inputs (camera `capture="environment"`, gallery), ≤4 thumbnails with reorder (first = main) and remove; name; price + optional "Was"; colour name (default "Black"); details line pre-filled from the newest product's `details` (`gsm`, `print`, `fit`), collapsed with "change"; size chips M/L/XL/XXL selected + "+ size"; one stock field (blank = not tracked); optional collection (remember last in `localStorage` key `sfy-qa-collection`, wrapped in try/catch); badge chips; "Publish now" / "Save as draft".
- [ ] **Step 2:** Upload on pick: each photo goes through `resizeImage` then `uploadMedia([file], "products")`, with per-thumbnail state `uploading|done|error`; an errored thumbnail shows "Retry" and remove. Publish/Save are disabled while any photo is uploading or errored, and Publish needs ≥1 done photo, name and price > 0.
- [ ] **Step 3:** Save: build product `{title, handle: uniqueHandle(title, takenHandles), price, compare_at_price, status, badge, details, sizes, colors:[{id:"c1", name, hex: colorHex(name), swatch:"", images, price:null}]}`, variants one per size `{color_id:"c1", size, stock}`, collection ids; call `saveProduct`. Then toast "Added", reset photos/name/price, keep colour name, sizes, stock, collection, details; show "Edit full details" link to the new id; refresh catalogue cache with `loadCatalog(true)`.
- [ ] **Step 4:** Manual check on a 390×844 viewport in the preview: add a product with 2 photos as draft; it appears in the Products list with photo, price, 4 sizes; open it in the full editor — colour, images, variants, collection all present. Then add one with "Publish now" and confirm it shows on `/shop` with the same card as other products.
- [ ] **Step 5:** Commit `feat(admin): quick add from phone`.

### Task 5: `unverify_payment` action

**Files:**
- Modify: `netlify/functions/order-action.mjs` (new case beside `verify_payment`, ~line 73)
- Create: `shared/admin/payments.js`, `shared/admin/payments.test.js`

**Interfaces:**
- Produces:
  - `unverifyAmount(paid: number, amount: number) -> number` in `shared/admin/payments.js` → `Math.max(0, paid - amount)`.
  - Server action `{action:"unverify_payment", order_id, amount}` → `paid_amount = unverifyAmount(...)`, `payment_status = "pending_verification"`, timeline event `payment`: `"Payment verification of ৳{amount} undone."`. Admin role only (same guard as other admin-only actions in that file).

- [ ] **Step 1: Failing test**

```js
test("unverifyAmount", () => {
  assert.equal(unverifyAmount(500, 300), 200);
  assert.equal(unverifyAmount(100, 300), 0);
});
```

- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** implement helper + action. **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(orders): unverify_payment for undo`.

### Task 6: Payment check card list

**Files:**
- Create: `src/admin/pages/VerifyList.jsx`
- Modify: `src/admin/pages/Orders.jsx` (render `VerifyList` when tab is `verify`; tab query adds `.not("manual_txn", "is", null)`)

**Interfaces:**
- Consumes: `api.admin("/api/admin/order-action", {...})`; `verify_payment`, `unverify_payment` (Task 5).

- [ ] **Step 1:** Card per order: number, phone, `upfront_amount`, `manual_txn` large monospace with tap-to-copy (toast "Copied"), `manual_account`, time ago. Buttons "Verified" (calls `verify_payment` with `amount: upfront_amount`) and "Doesn't match" (links to `orders/:number`). Cards on all widths; table hidden on this tab.
- [ ] **Step 2:** After "Verified": card collapses to a one-line row "Verified ৳X · Undo" for 10 s; Undo calls `unverify_payment` with the same amount and restores the card. Two quick taps on "Verified" send one request (button disabled while pending).
- [ ] **Step 3:** Manual check at 390×844 with a test order in `pending_verification`: verify → it moves to "To pack & ship"; undo within 10 s → back in the list, `paid_amount` restored.
- [ ] **Step 4:** Commit `feat(orders): one-screen payment checks`.

### Task 7: Bulk edit sheet

**Files:**
- Create: `src/admin/pages/BulkEdit.jsx`
- Modify: `src/admin/pages/Products.jsx` (selection bar "Edit…" opens sheet; list query also selects `product_variants(id, price, stock)` and `colors`)

**Interfaces:**
- Consumes: `applyPrice`, `applyStock`, `snapshot` (Task 2).

- [ ] **Step 1:** Sheet with five sections, each behind an "apply" checkbox: Price (mode set / ± ৳ / ± %), Stock (number or "not tracked"), Collection (add to / remove from one collection), Badge (set / clear), Status. Summary line before apply, e.g. "This changes the price shoppers see on 14 products." Apply disabled when nothing ticked.
- [ ] **Step 2:** Apply: take `snapshot(selected)`; write `products` (price, colors, badge, status), `product_variants` (price, stock) by id, `product_collections` insert/delete. Toast "Updated N products" with Undo for 10 s that writes the snapshot back. Then `loadCatalog(true)` and reload the list.
- [ ] **Step 3:** Manual check: select 3 products, lower price 10% and set stock 5; prices on `/shop` change; Undo restores originals.
- [ ] **Step 4:** Commit `feat(admin): bulk edit products`.
