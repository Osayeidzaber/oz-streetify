// POST /api/cart-quote — live totals + discount check for the checkout page.
import { fail, getSettings, json, normalizePhone, perIp, readJson } from "../lib/core.mjs";
import { CartError, priceCart } from "../lib/cart.mjs";

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const b = await readJson(req);
  try {
    const settings = await getSettings();
    const r = await priceCart({
      items: b.items, discountCode: b.discount_code, zoneId: b.zone_id, plan: b.plan, settings, phone: normalizePhone(b.phone),
    });
    return json({
      lines: r.lines.map(({ variant_id, unit_price, qty, line_total }) => ({ variant_id, unit_price, qty, line_total })),
      totals: r.totals,
      discount: r.discount ? { code: r.discount.code, type: r.discount.type, value: r.discount.value } : null,
      discount_error: r.discountError,
    });
  } catch (e) {
    if (e instanceof CartError) return json({ error: e.message }, 409);
    console.error(e);
    return fail("Could not price your bag. Please try again.", 500);
  }
};

export const config = { path: "/api/cart-quote", rateLimit: perIp(60, 60) };
