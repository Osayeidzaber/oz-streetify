// One-off: load the storefront catalogue (src/dev/demo-catalog.json) into Supabase,
// re-host its images in our own "media" bucket, and remove the zz-test example data.
//   node --env-file=.env scripts/import-catalog.mjs
// Safe to re-run: products upsert on handle and their variants are rebuilt.
import { readFileSync } from "node:fs";

const U = process.env.SUPABASE_URL.replace(/\/$/, "");
const K = process.env.SUPABASE_SECRET_KEY;
const H = { apikey: K, authorization: `Bearer ${K}` };
const cat = JSON.parse(readFileSync(new URL("../src/dev/demo-catalog.json", import.meta.url), "utf8"));

async function rest(method, path, body, extra = {}) {
  const res = await fetch(`${U}/rest/v1/${path}`, {
    method, headers: { ...H, "content-type": "application/json", prefer: "return=representation", ...extra },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

/* 1. images → media bucket */
const urls = new Set(cat.collections.map((c) => c.image_url).filter(Boolean));
for (const p of cat.products) for (const v of p.variants) { v.images.forEach((i) => urls.add(i)); if (v.swatchImage) urls.add(v.swatchImage); }
const moved = new Map();
let failed = 0;
const list = [...urls];
async function move(u) {
  try {
    const r = await fetch(u);
    if (!r.ok) throw new Error(r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    const name = decodeURIComponent(new URL(u).pathname.split("/").pop()).replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `products/${name}`;
    const up = await fetch(`${U}/storage/v1/object/media/${path}`, {
      method: "POST", headers: { ...H, "content-type": r.headers.get("content-type") || "image/webp", "cache-control": "31536000", "x-upsert": "true" }, body: buf,
    });
    if (!up.ok) throw new Error(`upload ${up.status} ${await up.text()}`);
    moved.set(u, `/media/${path}`);
  } catch (e) { failed++; console.warn("image kept at source:", u, e.message); }
}
for (let i = 0; i < list.length; i += 8) {
  await Promise.all(list.slice(i, i + 8).map(move));
  process.stdout.write(`\rimages ${Math.min(i + 8, list.length)}/${list.length}`);
}
console.log(`\nimages re-hosted: ${moved.size}, kept at source: ${failed}`);
const img = (u) => (u ? moved.get(u) ?? u : u);

/* 2. remove example data */
const gone = await rest("DELETE", "products?handle=like.zz-test-*");
console.log("deleted example products:", gone.map((p) => p.handle).join(", ") || "none");
const goneC = await rest("DELETE", "collections?handle=like.zz-test-*");
console.log("deleted example collections:", goneC.map((c) => c.handle).join(", ") || "none");

/* 3. collections (reuse by handle) */
const cols = await rest("POST", "collections?on_conflict=handle", cat.collections.map((c, i) => ({
  handle: c.handle, title: c.title, image_url: img(c.image_url), show_on_home: c.show_on_home ?? true,
  size_guide: c.size_guide === "pants" ? "pants" : "tshirt", sort_order: i, published: true,
})), { prefer: "return=representation,resolution=merge-duplicates" });
const colId = Object.fromEntries(cols.map((c) => [c.handle, c.id]));

/* 4. products, variants, collection links */
const rows = cat.products.map((p, i) => {
  const seen = new Set();
  const colors = p.variants.map((v) => {
    let id = v.id; while (seen.has(id)) id += "x"; seen.add(id); v._cid = id;
    return { id, name: v.name, hex: v.hex, swatch: img(v.swatchImage) || null, images: v.images.map(img), price: v.price ?? null };
  });
  return {
    handle: p.slug, title: p.name, description: p.description || "", status: "active",
    badge: p.status === "pre-order" ? "pre-order" : "", price: p.price ?? null, compare_at_price: p.compareAt ?? null,
    details: { gsm: p.gsm || "", fabric: p.fabric || "", print: p.print || "", fit: p.fit || "", fit_notes: p.fitNotes || "" },
    colors, sizes: p.sizes, size_guide: "auto", sort_order: i, updated_at: new Date().toISOString(),
  };
});
const saved = [];
for (let i = 0; i < rows.length; i += 50) {
  saved.push(...await rest("POST", "products?on_conflict=handle&select=id,handle", rows.slice(i, i + 50), { prefer: "return=representation,resolution=merge-duplicates" }));
}
const pid = Object.fromEntries(saved.map((p) => [p.handle, p.id]));
const ids = Object.values(pid);
for (let i = 0; i < ids.length; i += 50) {
  const inList = `in.(${ids.slice(i, i + 50).join(",")})`;
  await rest("DELETE", `product_variants?product_id=${inList}`);
  await rest("DELETE", `product_collections?product_id=${inList}`);
}
const variants = cat.products.flatMap((p) => p.variants.flatMap((v) => p.sizes.map((s) => ({
  product_id: pid[p.slug], color_id: v._cid, size: s, price: null, stock: v.stock?.[s] ?? null,
}))));
for (let i = 0; i < variants.length; i += 500) await rest("POST", "product_variants", variants.slice(i, i + 500), { prefer: "return=minimal" });
const links = cat.products.flatMap((p) => (p.collectionHandles || []).filter((h) => colId[h]).map((h, pos) => ({ product_id: pid[p.slug], collection_id: colId[h], position: pos })));
if (links.length) await rest("POST", "product_collections", links, { prefer: "return=minimal" });

console.log(`products: ${saved.length}, variants: ${variants.length}, collection links: ${links.length}`);
