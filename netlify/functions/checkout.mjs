// POST /api/checkout — validates and places an order.
import { addEvent, db, fail, getSettings, json, normalizePhone, perIp, readJson, siteUrl } from "../lib/core.mjs";
import { CartError, priceCart } from "../lib/cart.mjs";
import { bkashConfigured, createPayment } from "../lib/bkash.mjs";
import { enabledPlans } from "../../shared/pricing.js";
import { notify } from "../lib/notify.mjs";

const clean = (v, max = 300) => String(v ?? "").trim().slice(0, max);

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const b = await readJson(req);

  let settings;
  try { settings = await getSettings(); } catch (e) { console.error(e); return fail("Store is unavailable right now.", 503); }
  const { payments = {}, checkout = {} } = settings;

  // ---- customer details ----
  const name = clean(b.customer?.name, 100);
  const phone = normalizePhone(b.customer?.phone);
  const address = clean(b.customer?.address, 400);
  const district = clean(b.customer?.district, 80);
  const instagram = clean(b.customer?.instagram, 60).replace(/^@/, "");
  const email = clean(b.customer?.email, 120);
  if (!name) return fail("Full name is required.");
  if (!phone) return fail("Enter a valid Bangladesh phone number.");
  if (address.length < 10) return fail("Enter your full delivery address.");
  if (!district) return fail("District is required.");
  if (checkout.require_instagram && !instagram) return fail("Instagram username is required.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("That email address doesn't look right.");
  if (checkout.require_policy_ack && !b.ack) return fail("Please accept the order policy.");

  // ---- payment choice ----
  const plan = b.plan;
  if (!enabledPlans(payments).includes(plan)) return fail("Choose a payment option.");

  let r;
  try {
    r = await priceCart({ items: b.items, discountCode: b.discount_code, zoneId: b.zone_id, plan, settings, phone });
  } catch (e) {
    if (e instanceof CartError) return fail(e.message, 409);
    console.error(e);
    return fail("Could not price your bag. Please try again.", 500);
  }
  if (!r.zone) return fail("Choose your delivery area.");
  if (plan === "cod" && r.zone.cod === false) return fail(`Cash on delivery isn't available for ${r.zone.name}. Choose another payment option.`);
  if (r.discountError) return fail(r.discountError);

  const { totals } = r;
  let method = null;
  let manualAccount = null;
  let manualTxn = null;
  if (totals.upfront > 0) {
    method = b.method;
    const m = payments.methods ?? {};
    if (method === "bkash_online") {
      if (!m.bkash_online || !(await bkashConfigured())) return fail("bKash online payment is not available right now.");
    } else if (method === "manual") {
      if (!m.manual) return fail("Manual payment is not available.");
      manualAccount = clean(b.manual_account, 40);
      manualTxn = clean(b.manual_txn, 40).toUpperCase();
      const acct = (payments.manual_accounts ?? []).find((a) => a.label === manualAccount && a.enabled !== false);
      if (!acct) return fail("Choose which number you paid to.");
      manualAccount = `${acct.label} · ${acct.number}`;
      if (!/^[A-Z0-9]{6,20}$/.test(manualTxn)) return fail("Enter the Transaction ID from your payment.");
      const { count } = await db().from("orders").select("id", { count: "exact", head: true }).eq("manual_txn", manualTxn).neq("status", "cancelled");
      if (count > 0) return fail("That Transaction ID was already used on another order.");
    } else {
      return fail("Choose how you'll pay.");
    }
  }

  const orderRow = {
    name, phone, email, instagram, address, district,
    zone_id: r.zone.id, zone_name: r.zone.name,
    notes: checkout.order_notes === false ? "" : clean(b.notes, 500),
    subtotal: totals.subtotal, discount_total: totals.discountTotal, shipping_total: totals.shippingTotal, total: totals.total,
    payment_plan: plan, payment_method: method ?? "", upfront_amount: totals.upfront,
    payment_status: totals.upfront === 0 ? "unpaid" : method === "manual" ? "pending_verification" : "awaiting_payment",
    manual_account: manualAccount ?? "", manual_txn: manualTxn ?? "",
    discount_code: r.discount?.code ?? "", discount_id: r.discount?.id ?? null,
  };
  const items = r.lines.map((l) => ({
    product_id: l.product_id, variant_id: l.variant_id, title: l.title, color: l.color, size: l.size,
    sku: l.sku ?? "", image: l.image ?? "", unit_price: l.unit_price, qty: l.qty, line_total: l.line_total,
  }));

  const { data, error } = await db().rpc("create_order", { p_order: orderRow, p_items: items });
  if (error) {
    const msg = error.message || "";
    if (msg.includes("OUT_OF_STOCK")) return fail(`Sorry — ${msg.split("OUT_OF_STOCK:")[1] || "an item"} just sold out.`, 409);
    if (msg.includes("DISCOUNT_ALREADY_USED")) return fail("You've already used this code.");
    if (msg.includes("DISCOUNT_LIMIT_REACHED")) return fail("This code has reached its usage limit.");
    console.error(error);
    return fail("Could not place your order. Please try again.", 500);
  }
  const order = data[0];
  if (manualTxn) await addEvent(order.id, "payment", `Customer sent ৳${totals.upfront} to ${manualAccount} · TXN ${manualTxn}. Needs verification.`, "customer");

  const orderUrl = `/order/${order.number}?key=${order.access_key}`;

  if (method === "bkash_online") {
    try {
      const prefix = settings.general?.order_prefix || "SF";
      const p = await createPayment({
        amount: totals.upfront,
        invoice: `${prefix}${order.number}`,
        payerReference: phone,
        callbackURL: `${siteUrl(req)}/api/bkash-callback`,
      });
      await db().from("orders").update({ bkash_payment_id: p.paymentID }).eq("id", order.id);
      await addEvent(order.id, "payment", `bKash payment of ৳${totals.upfront} started.`, "system");
      return json({ number: order.number, redirect: p.bkashURL });
    } catch (e) {
      console.error("bKash create failed", e);
      await db().from("orders").update({ payment_status: "failed" }).eq("id", order.id);
      await db().rpc("cancel_order", { p_order: order.id, p_actor: "system", p_reason: "bKash payment could not be started." });
      return fail("bKash is not responding right now. Please try again or choose another payment option.", 502);
    }
  }

  await notify(order.id, "placed");
  return json({ number: order.number, url: orderUrl });
};

export const config = { path: "/api/checkout", rateLimit: perIp(8, 60) };
