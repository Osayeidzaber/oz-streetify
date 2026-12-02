// Pure maths for admin bulk edits (tested with node --test).
// Prices resolve variant → colour → product, so a price change must touch every level to be visible.

const clamp = (n) => Math.max(1, Math.round(n));

/** op: {mode:"set"|"add"|"pct", value}. Returns new {price, colors, variants}; never mutates. */
export function applyPrice(product, op) {
  const colors = (product.colors ?? []).map((c) => ({ ...c }));
  const variants = (product.product_variants ?? []).map((v) => ({ ...v }));
  if (op.mode === "set") {
    for (const c of colors) c.price = null;
    for (const v of variants) v.price = null;
    return { price: clamp(op.value), colors, variants };
  }
  const f = op.mode === "pct" ? (n) => clamp(n * (1 + op.value / 100)) : (n) => clamp(n + op.value);
  for (const c of colors) if (c.price != null) c.price = f(c.price);
  for (const v of variants) if (v.price != null) v.price = f(v.price);
  return { price: product.price == null ? null : f(product.price), colors, variants };
}

/** Set stock on the variant rows that already exist (null = not tracked). Never adds rows. */
export function applyStock(product, n) {
  return (product.product_variants ?? []).map((v) => ({ ...v, stock: n }));
}

/** Deep copy of everything a bulk edit can change, for Undo. */
export function snapshot(products) {
  return products.map((p) => structuredClone({
    id: p.id, price: p.price, colors: p.colors ?? [], variants: p.product_variants ?? [],
    collectionIds: (p.product_collections ?? []).map((c) => c.collection_id), badge: p.badge, status: p.status,
  }));
}

/** Parse the bulk price box. Returns an op for applyPrice, or null when the input can't be applied. */
export function parsePriceOp(mode, text) {
  const value = Number(String(text).trim());
  if (!String(text).trim() || !Number.isFinite(value)) return null;
  if (mode === "set" ? value <= 0 : value === 0) return null;
  return { mode, value };
}
