// GET /api/bkash-callback?paymentID=...&status=success|failure|cancel
// bKash sends the customer here after paying. We execute the payment
// server-side, record it and send the customer to their order page.
import { addEvent, db, paymentStatusFor, perIp } from "../lib/core.mjs";
import { executePayment, queryPayment } from "../lib/bkash.mjs";
import { notify } from "../lib/notify.mjs";

const go = (url) => new Response(null, { status: 302, headers: { location: url } });

export default async (req) => {
  const u = new URL(req.url);
  const paymentID = u.searchParams.get("paymentID");
  const status = u.searchParams.get("status");
  if (!paymentID) return go("/");

  const { data: order } = await db().from("orders").select("*").eq("bkash_payment_id", paymentID).maybeSingle();
  if (!order) return go("/");
  const page = (s) => `/order/${order.number}?key=${order.access_key}&payment=${s}`;

  // Already handled (customer refreshed the page)
  if (order.bkash_trx_id) return go(page("success"));

  if (status !== "success") {
    if (order.payment_status !== "awaiting_payment") return go(page("failed"));
    await db().from("orders").update({ payment_status: "failed" }).eq("id", order.id);
    await db().rpc("cancel_order", { p_order: order.id, p_actor: "system", p_reason: `bKash payment ${status === "cancel" ? "cancelled by customer" : "failed"}.` });
    return go(page(status === "cancel" ? "cancelled" : "failed"));
  }

  let result;
  try {
    result = await executePayment(paymentID);
  } catch (e) {
    // execute can time out even when the payment went through — ask bKash
    console.error("bKash execute failed, querying", e);
    try { result = await queryPayment(paymentID); } catch { result = null; }
  }

  const ok = result?.transactionStatus === "Completed" && result?.trxID;
  const amount = Math.round(Number(result?.amount ?? 0));
  if (!ok) {
    await db().from("orders").update({ payment_status: "failed" }).eq("id", order.id);
    await db().rpc("cancel_order", { p_order: order.id, p_actor: "system", p_reason: `bKash payment not completed (${result?.statusMessage ?? "unknown"}).` });
    return go(page("failed"));
  }

  // Claim the transaction atomically: two concurrent callbacks (double
  // redirect, refresh) must not both add the amount.
  const paid = order.paid_amount + amount;
  const { data: claimed } = await db().from("orders").update({
    bkash_trx_id: result.trxID,
    paid_amount: paid,
    payment_status: paymentStatusFor(paid, order.total),
  }).eq("id", order.id).is("bkash_trx_id", null).select("id");
  if (!claimed?.length) return go(page("success"));
  await addEvent(order.id, "payment", `bKash payment received: ৳${amount} · TrxID ${result.trxID}.`, "bkash");
  if (amount !== order.upfront_amount) {
    await addEvent(order.id, "payment", `Warning: expected ৳${order.upfront_amount} but bKash reported ৳${amount}.`, "system");
  }
  await notify(order.id, "placed");
  return go(page("success"));
};

export const config = { path: "/api/bkash-callback", rateLimit: perIp(30, 60) };
