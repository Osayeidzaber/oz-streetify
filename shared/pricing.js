// Pricing rules shared by the storefront (for display) and the Netlify
// checkout function (the source of truth — the server always recalculates).
// All money is whole BDT (integers).

/** Price for one variant: variant override → color price → product base price. */
export function unitPrice(product, variant) {
  const color = (product.colors ?? []).find((c) => c.id === variant?.color_id);
  for (const p of [variant?.price, color?.price, product.price]) {
    if (typeof p === "number" && p > 0) return Math.round(p);
  }
  return null;
}

/**
 * Why a discount code can't be used, or null if it's fine.
 * lines: [{product_id, collection_ids[], line_total}]
 */
export function discountProblem(d, { subtotal, now = new Date() }) {
  if (!d || !d.active) return "This code is not active.";
  if (d.starts_at && new Date(d.starts_at) > now) return "This code isn't active yet.";
  if (d.ends_at && new Date(d.ends_at) < now) return "This code has expired.";
  if (d.usage_limit != null && d.used_count >= d.usage_limit) return "This code has reached its usage limit.";
  if (d.min_subtotal && subtotal < d.min_subtotal) return `Spend at least ৳${d.min_subtotal} to use this code.`;
  return null;
}

/** Subtotal of the lines a discount applies to. */
export function eligibleSubtotal(d, lines) {
  if (!d || d.scope === "all") return lines.reduce((n, l) => n + l.line_total, 0);
  if (d.scope === "products") {
    const ids = new Set(d.product_ids ?? []);
    return lines.filter((l) => ids.has(l.product_id)).reduce((n, l) => n + l.line_total, 0);
  }
  const cids = new Set(d.collection_ids ?? []);
  return lines.filter((l) => (l.collection_ids ?? []).some((c) => cids.has(c))).reduce((n, l) => n + l.line_total, 0);
}

/**
 * Full order maths.
 *   lines    : [{product_id, collection_ids, unit_price, qty}]
 *   discount : discount row or null (already checked with discountProblem)
 *   zone     : {id, name, rate} or null
 *   payments : settings.payments
 *   shipping : settings.shipping
 *   plan     : 'full' | 'advance' | 'cod'
 */
export function computeTotals({ lines, discount = null, zone = null, payments = {}, shipping = {}, plan = "full" }) {
  const priced = lines.map((l) => ({ ...l, line_total: l.unit_price * l.qty }));
  const subtotal = priced.reduce((n, l) => n + l.line_total, 0);

  let discountTotal = 0;
  let freeShip = false;
  if (discount) {
    const base = eligibleSubtotal(discount, priced);
    if (discount.type === "percent") discountTotal = Math.round((base * Math.min(100, Math.max(0, discount.value))) / 100);
    else if (discount.type === "fixed") discountTotal = Math.min(base, Math.max(0, discount.value));
    else if (discount.type === "free_shipping") freeShip = base > 0;
  }
  discountTotal = Math.min(discountTotal, subtotal);
  const afterDiscount = subtotal - discountTotal;

  const freeOver = shipping.free_shipping_over;
  if (typeof freeOver === "number" && freeOver > 0 && afterDiscount >= freeOver) freeShip = true;
  const shippingTotal = zone ? (freeShip ? 0 : Math.max(0, Math.round(zone.rate))) : 0;
  const total = afterDiscount + shippingTotal;

  const pct = Math.min(100, Math.max(0, Number(payments.advance_percent ?? 30)));
  const advance = Math.min(total, Math.round((afterDiscount * pct) / 100) + (payments.advance_includes_shipping ? shippingTotal : 0));

  let upfront = total;
  if (plan === "advance") upfront = advance;
  if (plan === "cod") {
    const rule = payments.cod_upfront ?? "none";
    upfront = rule === "shipping" ? shippingTotal : rule === "advance" ? advance : 0;
  }

  return {
    lines: priced,
    subtotal,
    discountTotal,
    freeShip,
    shippingTotal,
    total,
    advance,
    upfront,
    dueOnDelivery: total - upfront,
  };
}

/** Which payment plans are on, in display order. */
export function enabledPlans(payments = {}) {
  const p = payments.plans ?? {};
  return ["full", "advance", "cod"].filter((k) => p[k]);
}

export const PLAN_LABEL = {
  full: "Pay in full now",
  advance: "Pay advance, rest on delivery",
  cod: "Cash on delivery",
};
