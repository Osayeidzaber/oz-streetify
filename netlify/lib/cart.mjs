// Server-side cart pricing: loads real prices/stock from the database and
// never trusts amounts sent by the browser.
import { computeTotals, discountProblem, unitPrice } from "../../shared/pricing.js";
import { db } from "./core.mjs";

export class CartError extends Error {}

export async function priceCart({ items, discountCode, zoneId, plan, settings, phone }) {
  if (!Array.isArray(items) || items.length === 0) throw new CartError("Your bag is empty.");
  if (items.length > 30) throw new CartError("Too many items in one order.");

  // merge duplicate variants
  const qty = new Map();
  for (const it of items) {
    const n = Math.floor(Number(it?.qty));
    if (!/^[0-9a-f-]{36}$/i.test(String(it?.variant_id ?? "")) || !Number.isFinite(n) || n < 1 || n > 20) throw new CartError("Invalid quantity in your bag.");
    qty.set(it.variant_id, (qty.get(it.variant_id) ?? 0) + n);
  }

  const { data: variants, error } = await db()
    .from("product_variants")
    .select("id, product_id, color_id, size, sku, price, stock, product:products(id, title, status, price, colors, product_collections(collection_id))")
    .in("id", [...qty.keys()]);
  if (error) throw error;

  const lines = [];
  for (const [id, n] of qty) {
    const v = variants.find((x) => x.id === id);
    if (!v || !v.product || v.product.status !== "active") throw new CartError("An item in your bag is no longer available. Please remove it.");
    const color = (v.product.colors ?? []).find((c) => c.id === v.color_id);
    const title = v.product.title;
    if (v.stock != null && v.stock < n)
      throw new CartError(v.stock === 0 ? `${title} (${color?.name ?? ""} / ${v.size}) is sold out.` : `Only ${v.stock} left of ${title} (${color?.name ?? ""} / ${v.size}).`);
    const price = unitPrice(v.product, v);
    if (price == null) throw new CartError(`${title} doesn't have a price yet. Please contact us to order it.`);
    lines.push({
      product_id: v.product.id,
      variant_id: v.id,
      collection_ids: (v.product.product_collections ?? []).map((c) => c.collection_id),
      title,
      color: color?.name ?? "Default",
      size: v.size,
      sku: v.sku,
      image: color?.images?.[0] ?? null,
      unit_price: price,
      qty: n,
    });
  }

  // discount
  let discount = null;
  let discountError = null;
  const code = String(discountCode ?? "").trim().toUpperCase();
  if (code) {
    const { data } = await db().from("discounts").select("*").eq("code", code).maybeSingle();
    const subtotal = lines.reduce((s, l) => s + l.unit_price * l.qty, 0);
    discountError = data ? discountProblem(data, { subtotal }) : "Invalid discount code.";
    if (!discountError && data.once_per_customer && phone) {
      const { count } = await db().from("orders").select("id", { count: "exact", head: true })
        .eq("phone", phone).eq("discount_id", data.id).neq("status", "cancelled");
      if (count > 0) discountError = "You've already used this code.";
    }
    if (!discountError) {
      const t = computeTotals({ lines, discount: data, payments: settings.payments });
      if (t.discountTotal === 0 && data.type !== "free_shipping") discountError = "This code doesn't apply to the items in your bag.";
      else if (data.type === "free_shipping" && !t.freeShip) discountError = "This code doesn't apply to the items in your bag.";
      else discount = data;
    }
  }

  const zone = (settings.shipping?.zones ?? []).find((z) => z.id === zoneId && z.enabled !== false) ?? null;
  const totals = computeTotals({ lines, discount, zone, payments: settings.payments, shipping: settings.shipping, plan });
  return { lines: totals.lines, totals, discount, discountError, zone };
}
