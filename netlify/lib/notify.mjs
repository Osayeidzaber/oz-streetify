// Customer notifications: email (Resend) and SMS (BulkSMSBD, SMS.net.bd /
// Alpha SMS, or any HTTP gateway). Credentials come from Supabase
// (integration_secrets: "email", "sms"); templates from store_settings.notifications.
// Never throws: a failed message must not break an order.
import { addEvent, db, env } from "./core.mjs";
import { getSecrets } from "./secrets.mjs";

export const EVENTS = ["placed", "confirmed", "shipped", "delivered", "cancelled"];
const SUBJECT = {
  placed: "We got your order #{number}",
  confirmed: "Order #{number} is confirmed",
  shipped: "Order #{number} is on the way",
  delivered: "Order #{number} was delivered",
  cancelled: "Order #{number} was cancelled",
};
const tk = (n) => `৳${Math.round(n ?? 0).toLocaleString("en-US")}`;

export function siteBase() {
  return (env("SITE_URL") || env("URL") || "http://localhost:8888").replace(/\/$/, "");
}

export function fill(text, vars) {
  return String(text ?? "").replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
}

function varsFor(order, settings) {
  return {
    name: order.name?.split(" ")[0] ?? "",
    number: order.number,
    total: tk(order.total),
    due: tk(Math.max(0, order.total - order.paid_amount)),
    tracking: order.tracking_code ?? "",
    link: `${siteBase()}/order/${order.number}?key=${order.access_key}`,
    store: settings.general?.store_name ?? "Streetify",
    store_phone: settings.general?.phone ?? "",
  };
}

/** 01XXXXXXXXX → 8801XXXXXXXXX */
const intl = (phone) => `88${String(phone).replace(/\D/g, "").replace(/^88/, "")}`;

// ---------------- channels ----------------
export async function sendSms(to, message) {
  const s = await getSecrets("sms");
  if (!s.provider || !s.api_key) throw new Error("SMS gateway is not set up.");
  if (s.provider === "bulksmsbd") {
    const u = new URL("http://bulksmsbd.net/api/smsapi");
    u.search = new URLSearchParams({ api_key: s.api_key, type: "text", number: intl(to), senderid: s.sender_id ?? "", message }).toString();
    const r = await fetch(u);
    const d = await r.json().catch(() => ({}));
    if (Number(d.response_code) !== 202) throw new Error(d.error_message || d.success_message || `BulkSMSBD error ${d.response_code ?? r.status}`);
    return;
  }
  if (s.provider === "smsnetbd") {
    const body = new URLSearchParams({ api_key: s.api_key, msg: message, to: intl(to) });
    if (s.sender_id) body.set("sender_id", s.sender_id);
    const r = await fetch("https://api.sms.net.bd/sendsms", { method: "POST", body });
    const d = await r.json().catch(() => ({}));
    if (d.error !== 0 && d.error !== "0") throw new Error(d.msg || `SMS.net.bd error (${r.status})`);
    return;
  }
  if (s.provider === "custom") {
    if (!s.url) throw new Error("Custom SMS gateway URL is missing.");
    const r = await fetch(s.url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${s.api_key}` },
      body: JSON.stringify({ to: intl(to), message, sender_id: s.sender_id ?? undefined }),
    });
    if (!r.ok) throw new Error(`SMS gateway error (${r.status})`);
    return;
  }
  throw new Error("Unknown SMS provider.");
}

function emailHtml({ heading, text, link, order, store }) {
  const items = (order.order_items ?? []).map((i) =>
    `<tr><td style="padding:6px 0;color:#ECEEF1">${i.qty} × ${i.title} <span style="color:#9AA0AA">— ${i.color} / ${i.size}</span></td><td style="padding:6px 0;text-align:right;color:#ECEEF1">${tk(i.line_total)}</td></tr>`).join("");
  return `<!doctype html><html><body style="margin:0;background:#0A0B0D;font-family:Inter,Arial,sans-serif">
  <div style="max-width:520px;margin:0 auto;padding:32px 20px">
    <p style="margin:0 0 24px;font-weight:700;letter-spacing:.2em;color:#C9CED6;font-size:12px">${store.toUpperCase()}</p>
    <div style="background:#131518;border:1px solid #24272D;border-radius:16px;padding:28px">
      <h1 style="margin:0 0 12px;color:#fff;font-size:22px">${heading}</h1>
      <p style="margin:0 0 20px;color:#C9CED6;font-size:15px;line-height:1.55">${text}</p>
      ${order.tracking_code ? `<p style="margin:0 0 20px;color:#9AA0AA;font-size:13px">Steadfast tracking: <b style="color:#fff;font-family:monospace">${order.tracking_code}</b></p>` : ""}
      ${items ? `<table style="width:100%;border-collapse:collapse;font-size:14px;border-top:1px solid #24272D;margin-bottom:12px">${items}
        <tr><td style="padding:10px 0 0;color:#9AA0AA;border-top:1px solid #24272D">Total</td><td style="padding:10px 0 0;text-align:right;color:#fff;font-weight:700;border-top:1px solid #24272D">${tk(order.total)}</td></tr></table>` : ""}
      <a href="${link}" style="display:inline-block;margin-top:12px;background:#F2F4F7;color:#0A0B0D;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:10px;font-size:14px">Track your order</a>
    </div>
  </div></body></html>`;
}

export async function sendEmail(to, subject, html) {
  const s = await getSecrets("email");
  if (!s.api_key || !s.from) throw new Error("Email is not set up.");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${s.api_key}` },
    body: JSON.stringify({ from: s.from, to: [to], subject, html, reply_to: s.reply_to || undefined }),
  });
  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    throw new Error(d.message || `Resend error (${r.status})`);
  }
}

// ---------------- main entry ----------------
/** Send the customer update for `event`. Each event/channel goes out at most once per order. */
export async function notify(orderId, event) {
  try {
    const [{ data: order }, { data: st }] = await Promise.all([
      db().from("orders").select("*, order_items(*)").eq("id", orderId).maybeSingle(),
      db().from("store_settings").select("general, notifications").eq("id", 1).single(),
    ]);
    if (!order) return;
    const cfg = st?.notifications ?? {};
    const ev = cfg.events?.[event];
    if (!ev) return;
    const vars = varsFor(order, st);
    const text = fill(ev.text, vars);
    const jobs = [];
    if (cfg.sms_enabled && ev.sms && order.phone) jobs.push(["sms", order.phone, () => sendSms(order.phone, text)]);
    if (cfg.email_enabled && ev.email && order.email) {
      jobs.push(["email", order.email, () => sendEmail(order.email, fill(SUBJECT[event], vars),
        emailHtml({ heading: fill(SUBJECT[event], vars), text, link: vars.link, order, store: vars.store }))]);
    }
    for (const [channel, recipient, send] of jobs) {
      // claim the slot first so retries / double clicks never send twice
      const { error: dup } = await db().from("notifications").insert({ order_id: orderId, event, channel, recipient, status: "sent" });
      if (dup) continue;
      try {
        await send();
        await addEvent(orderId, "notify", `${channel === "sms" ? "SMS" : "Email"} sent to customer: ${event}.`, "system");
      } catch (e) {
        await db().from("notifications").update({ status: "failed", error: String(e.message).slice(0, 300) })
          .eq("order_id", orderId).eq("event", event).eq("channel", channel);
        await addEvent(orderId, "notify", `${channel === "sms" ? "SMS" : "Email"} (${event}) failed: ${e.message}`, "system");
      }
    }
  } catch (e) {
    console.warn("notify failed", event, e.message);
  }
}
