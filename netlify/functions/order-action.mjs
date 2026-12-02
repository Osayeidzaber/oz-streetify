// POST /api/admin/order-action  (staff only)
// body: { order_id, action, ...args }
//   verify_payment {amount?}  · unverify_payment {amount} · mark_paid · confirm · book_courier
//   refresh_courier · set_fulfillment {fulfillment_status} · cancel {reason}
import { addEvent, db, fail, getSettings, json, paymentStatusFor, readJson, requireStaff } from "../lib/core.mjs";
import { applyCourierStatus, bookParcel, parcelStatus, steadfastConfigured } from "../lib/steadfast.mjs";
import { notify } from "../lib/notify.mjs";
import { canUnverify, unverifyAmount } from "../../shared/admin/payments.js";

async function load(id) {
  const { data } = await db().from("orders").select("*").eq("id", id).maybeSingle();
  return data;
}

async function book(order, settings, actor) {
  const r = await bookParcel(order, {
    prefix: settings.general?.order_prefix || "SF",
    note: settings.courier?.default_note || "",
  });
  await db().from("orders").update({
    courier: "steadfast", consignment_id: r.consignment_id, tracking_code: r.tracking_code,
    courier_status: r.status, fulfillment_status: "booked",
  }).eq("id", order.id);
  await addEvent(order.id, "courier", `Booked with Steadfast · tracking ${r.tracking_code} · COD ৳${r.cod}.`, actor);
  await notify(order.id, "shipped");
  return r;
}

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const auth = await requireStaff(req);
  if (auth instanceof Response) return auth;
  const actor = auth.staff.email;
  const b = await readJson(req);
  const settings0 = await getSettings();

  // ---- bulk: confirm and/or book many orders at once ----
  if (b.action === "bulk") {
    const ids = Array.isArray(b.order_ids) ? b.order_ids.slice(0, 50) : [];
    const results = [];
    for (const id of ids) {
      const o = await load(id);
      if (!o) continue;
      try {
        if (o.status === "cancelled") throw new Error("cancelled");
        if (b.confirm && o.status === "open") {
          if (["pending_verification", "awaiting_payment", "failed"].includes(o.payment_status) && !b.force) throw new Error("payment not verified");
          await db().from("orders").update({ status: "confirmed", confirmed_at: new Date().toISOString() }).eq("id", o.id);
          await addEvent(o.id, "confirmed", "Order confirmed (bulk).", actor);
          o.status = "confirmed";
          if (!b.book) await notify(o.id, "confirmed");
        }
        if (b.book && !o.consignment_id) {
          if (o.status !== "confirmed") throw new Error("not confirmed");
          await db().from("order_items").update({ packed: true }).eq("order_id", o.id);
          await book(o, settings0, actor);
        } else if (b.book && o.consignment_id) {
          // already booked: fine, it'll just be included in the label print
        }
        results.push({ id: o.id, number: o.number, ok: true, tracking_code: o.tracking_code });
      } catch (e) {
        results.push({ id: o.id, number: o.number, ok: false, error: e.message });
      }
    }
    return json({ ok: true, results });
  }

  const order = await load(b.order_id);
  if (!order) return fail("Order not found.", 404);
  const settings = settings0;

  try {
    switch (b.action) {
      case "verify_payment": {
        // the check list sends expect_pending so a repeated tap can't add the amount twice
        if (b.expect_pending && order.payment_status !== "pending_verification") return fail("This payment was already handled.", 409);
        const amount = Math.round(Number(b.amount ?? order.upfront_amount));
        if (!(amount > 0)) return fail("Enter the amount you received.");
        const paid = order.paid_amount + amount;
        await db().from("orders").update({ paid_amount: paid, payment_status: paymentStatusFor(paid, order.total) }).eq("id", order.id);
        await addEvent(order.id, "payment", `Payment of ৳${amount} verified${order.manual_txn ? ` (TXN ${order.manual_txn})` : ""}.`, actor);
        break;
      }
      case "unverify_payment": {
        // Undo for the payment check list: take the verified amount back off and wait for a check again.
        const amount = Math.round(Number(b.amount ?? order.upfront_amount));
        if (!(amount > 0)) return fail("Missing amount to undo.");
        if (!canUnverify(order, amount)) return fail("This payment changed since it was verified. Open the order to fix it.", 409);
        await db().from("orders").update({ paid_amount: unverifyAmount(order.paid_amount, amount), payment_status: "pending_verification" }).eq("id", order.id);
        await addEvent(order.id, "payment", `Payment verification of ৳${amount} undone.`, actor);
        break;
      }
      case "mark_paid": {
        await db().from("orders").update({ paid_amount: order.total, payment_status: "paid" }).eq("id", order.id);
        await addEvent(order.id, "payment", `Marked fully paid (৳${order.total}).`, actor);
        break;
      }
      case "confirm": {
        if (order.status !== "open") return fail(`Only open orders can be confirmed (this one is ${order.status}).`);
        if (["pending_verification", "awaiting_payment", "failed"].includes(order.payment_status) && !b.force)
          return json({ needs_force: true, error: "Payment hasn't been verified yet. Confirm anyway?" }, 409);
        await db().from("orders").update({ status: "confirmed", confirmed_at: new Date().toISOString() }).eq("id", order.id);
        await addEvent(order.id, "confirmed", "Order confirmed.", actor);
        await notify(order.id, "confirmed");
        if (settings.courier?.auto_book_on_confirm && (await steadfastConfigured()) && !order.consignment_id) {
          try {
            await book({ ...order, status: "confirmed" }, settings, "system");
          } catch (e) {
            await addEvent(order.id, "courier", `Auto-booking failed: ${e.message}`, "system");
            return json({ ok: true, warning: `Confirmed, but courier booking failed: ${e.message}` });
          }
        }
        break;
      }
      case "ship": {
        // pick & pack → confirm (if needed) → book Steadfast, in one step
        if (order.status === "cancelled") return fail("This order is cancelled.");
        if (order.consignment_id) return json({ ok: true, already: true });
        const { data: items } = await db().from("order_items").select("id, packed").eq("order_id", order.id);
        const packedIds = Array.isArray(b.item_ids) ? b.item_ids : items.map((i) => i.id);
        if (packedIds.length) await db().from("order_items").update({ packed: true }).in("id", packedIds).eq("order_id", order.id);
        const unpacked = items.filter((i) => !i.packed && !packedIds.includes(i.id)).length;
        if (unpacked && !b.partial) return json({ needs_force: true, error: `${unpacked} item(s) aren't packed yet. Send anyway?` }, 409);
        if (order.status === "open") {
          if (["pending_verification", "awaiting_payment", "failed"].includes(order.payment_status) && !b.force)
            return json({ needs_force: true, error: "Payment hasn't been verified yet. Send to shipping anyway?" }, 409);
          await db().from("orders").update({ status: "confirmed", confirmed_at: new Date().toISOString() }).eq("id", order.id);
          await addEvent(order.id, "confirmed", "Order confirmed.", actor);
          order.status = "confirmed";
        }
        await addEvent(order.id, "status", unpacked ? `Packed ${packedIds.length} of ${items.length} items.` : "All items packed.", actor);
        const r = await book(order, settings, actor);
        return json({ ok: true, tracking_code: r.tracking_code });
      }
      case "book_courier": {
        if (order.status === "cancelled") return fail("This order is cancelled.");
        await book(order, settings, actor);
        break;
      }
      case "refresh_courier": {
        if (!order.consignment_id) return fail("This order isn't booked with a courier yet.");
        const s = await parcelStatus(order.consignment_id);
        const changed = await applyCourierStatus(order, s, actor);
        return json({ ok: true, courier_status: s, changed });
      }
      case "set_fulfillment": {
        const s = b.fulfillment_status;
        if (!["unfulfilled", "booked", "in_transit", "delivered", "returned"].includes(s)) return fail("Unknown status.");
        const patch = { fulfillment_status: s };
        if (s === "delivered" && order.status !== "cancelled") patch.status = "completed";
        await db().from("orders").update(patch).eq("id", order.id);
        await addEvent(order.id, "status", `Fulfillment set to ${s.replace("_", " ")}.`, actor);
        if (s === "delivered") await notify(order.id, "delivered");
        break;
      }
      case "reopen": {
        if (order.status !== "completed") return fail("Only completed orders can be reopened.");
        await db().from("orders").update({ status: "confirmed" }).eq("id", order.id);
        await addEvent(order.id, "status", "Order reopened.", actor);
        break;
      }
      case "cancel": {
        if (order.status === "cancelled") return fail("Already cancelled.");
        const { error } = await db().rpc("cancel_order", { p_order: order.id, p_actor: actor, p_reason: String(b.reason ?? "").slice(0, 200) });
        if (error) throw error;
        if (order.consignment_id) await addEvent(order.id, "courier", "Remember to cancel the parcel in the Steadfast panel too.", "system");
        if (order.paid_amount > 0) await addEvent(order.id, "payment", `Customer had paid ৳${order.paid_amount}. Refund if needed.`, "system");
        await notify(order.id, "cancelled");
        break;
      }
      default:
        return fail("Unknown action.");
    }
  } catch (e) {
    console.error(e);
    return fail(e.message || "Action failed.", 500);
  }
  return json({ ok: true });
};

export const config = { path: "/api/admin/order-action" };
