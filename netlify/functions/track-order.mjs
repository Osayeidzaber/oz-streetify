// POST /api/track-order  { number, key }  or  { number, phone }
// Public order status page data (no staff-only fields).
import { db, fail, json, normalizePhone, perIp, readJson, safeEqual } from "../lib/core.mjs";

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const b = await readJson(req);
  const number = /^\d{1,9}$/.test(String(b.number ?? "").trim()) ? parseInt(b.number, 10) : 0;
  if (!number) return fail("Enter your order number.");

  const { data: o } = await db().from("orders").select("*, order_items(*)").eq("number", number).maybeSingle();
  const phone = normalizePhone(b.phone);
  const allowed = o && (safeEqual(String(b.key ?? ""), o.access_key) || (phone && safeEqual(phone, o.phone)));
  if (!allowed) return fail("We couldn't find an order with those details.", 404);

  const { data: st } = await db().from("store_settings").select("notifications").eq("id", 1).single();
  const { data: events } = await db().from("order_events").select("kind, message, created_at")
    .eq("order_id", o.id).in("kind", ["placed", "confirmed", "courier", "cancelled"]).order("created_at");

  return json({
    number: o.number,
    created_at: o.created_at,
    status: o.status,
    payment_status: o.payment_status,
    fulfillment_status: o.fulfillment_status,
    name: o.name,
    address: `${o.address}, ${o.district}`,
    zone_name: o.zone_name,
    subtotal: o.subtotal, discount_total: o.discount_total, shipping_total: o.shipping_total, total: o.total,
    paid_amount: o.paid_amount, upfront_amount: o.upfront_amount, payment_plan: o.payment_plan, payment_method: o.payment_method,
    tracking_code: o.tracking_code,
    courier_status: o.courier_status,
    updates: { sms: !!(st?.notifications?.sms_enabled), email: !!(st?.notifications?.email_enabled && o.email) },
    phone_hint: o.phone ? `${o.phone.slice(0, 3)}••••${o.phone.slice(-3)}` : null,
    items: o.order_items.map((i) => ({ title: i.title, color: i.color, size: i.size, qty: i.qty, image: i.image, line_total: i.line_total })),
    events: (events ?? []).filter((e) => e.kind !== "courier" || /tracking|Courier status/.test(e.message))
      .map((e) => ({ ...e, message: e.message.replace(/ · COD ৳\d+/, "") })),
  });
};

// Order number + phone is guessable, so lookups are tightly rate limited per IP.
export const config = { path: "/api/track-order", rateLimit: perIp(10, 60) };
