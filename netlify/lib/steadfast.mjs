// Steadfast Courier API — https://portal.packzy.com/api/v1
import { addEvent, db, paymentStatusFor } from "./core.mjs";
import { steadfastConfig } from "./secrets.mjs";

// Credentials come from Supabase (Admin → Settings → Courier).
export async function steadfastConfigured() {
  const c = await steadfastConfig();
  return !!(c.apiKey && c.secretKey);
}

async function call(method, path, body) {
  const cfg = await steadfastConfig();
  if (!cfg.apiKey || !cfg.secretKey) throw new Error("Add your Steadfast API key and secret in Settings → Courier.");
  const res = await fetch(`${cfg.base}${path}`, {
    method,
    headers: {
      "Api-Key": cfg.apiKey,
      "Secret-Key": cfg.secretKey,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data.status && Number(data.status) >= 400)) {
    const msg = data?.message || (data?.errors ? Object.values(data.errors).flat().join(" ") : null);
    throw new Error(msg || `Steadfast error (${res.status})`);
  }
  return data;
}

/** Book a parcel for an order row. COD = whatever the customer still owes. */
export async function bookParcel(order, { prefix = "SF", note = "" } = {}) {
  if (order.consignment_id) throw new Error("This order is already booked with the courier.");
  const cod = Math.max(0, order.total - order.paid_amount);
  const data = await call("POST", "/create_order", {
    invoice: `${prefix}${order.number}`,
    recipient_name: order.name.slice(0, 100),
    recipient_phone: order.phone,
    recipient_address: `${order.address}, ${order.district}`.slice(0, 250),
    cod_amount: cod,
    note: [order.notes, note].filter(Boolean).join(" · ").slice(0, 250),
  });
  const c = data.consignment;
  if (!c?.consignment_id) throw new Error(data.message || "Steadfast did not return a consignment.");
  return { consignment_id: String(c.consignment_id), tracking_code: c.tracking_code, status: c.status, cod };
}

export async function balance() {
  const data = await call("GET", "/get_balance");
  return data.current_balance;
}

export async function parcelStatus(consignmentId) {
  const data = await call("GET", `/status_by_cid/${encodeURIComponent(consignmentId)}`);
  return data.delivery_status;
}

/** Map a Steadfast delivery_status onto our order and save it. */
export async function applyCourierStatus(order, status, actor = "courier") {
  if (!status || status === order.courier_status) return false;
  const patch = { courier_status: status };
  const s = String(status);
  if (s === "delivered" || s === "partial_delivered") {
    patch.fulfillment_status = "delivered";
    patch.status = order.status === "cancelled" ? "cancelled" : "completed";
    // COD collected by the courier → the order is fully paid
    if (s === "delivered") {
      patch.paid_amount = order.total;
      patch.payment_status = "paid";
    }
  } else if (s === "cancelled") {
    patch.fulfillment_status = "returned";
  } else if (["pending", "in_review", "hold", "unknown"].includes(s) || s.endsWith("approval_pending")) {
    patch.fulfillment_status = order.fulfillment_status === "booked" && s === "in_review" ? "booked" : "in_transit";
  }
  if (patch.paid_amount != null) patch.payment_status = paymentStatusFor(patch.paid_amount, order.total);
  await db().from("orders").update(patch).eq("id", order.id);
  await addEvent(order.id, "courier", `Courier status: ${s.replaceAll("_", " ")}.`, actor);
  if (patch.fulfillment_status === "delivered") {
    const { notify } = await import("./notify.mjs");
    await notify(order.id, "delivered");
  }
  return true;
}
