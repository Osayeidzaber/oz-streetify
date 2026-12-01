// Dev check for customer notifications. Runs a fake SMS gateway on :9911,
// points Settings → Notifications at it, drives an order through every
// event and prints what the customer would receive. Restores settings after.
//   node --env-file=.env.local scripts/notify-test.mjs
import http from "node:http";
import { createClient } from "@supabase/supabase-js";

const SITE = "http://localhost:8888";
const received = [];
const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => { received.push(JSON.parse(body || "{}")); res.end('{"ok":true}'); });
}).listen(9911);

const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
const { data: auth } = await sb.auth.signInWithPassword({ email: process.env.OWNER_EMAIL, password: process.env.OWNER_TEMP_PASSWORD });
const token = auth.session.access_token;
const post = async (path, body, t) => {
  const r = await fetch(`${SITE}${path}`, { method: "POST", headers: { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const ok = (c, m) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) process.exitCode = 1; };

const { data: st } = await admin.from("store_settings").select("notifications, payments").eq("id", 1).single();
const { data: oldSms } = await admin.from("integration_secrets").select("data").eq("provider", "sms").maybeSingle();
const { data: oldEmail } = await admin.from("integration_secrets").select("data").eq("provider", "email").maybeSingle();

try {
  console.log("\n1. Configure (fake SMS gateway, invalid Resend key)");
  let r = await post("/api/admin/integrations", { action: "save", provider: "sms", data: { provider: "custom", api_key: "test-key-1234567", url: "http://localhost:9911/sms" } }, token);
  ok(r.status === 200, "SMS gateway saved");
  r = await post("/api/admin/integrations", { action: "test", provider: "sms", to: "01711111111" }, token);
  ok(r.body.ok && received.at(-1)?.to === "8801711111111", `test SMS → ${received.at(-1)?.to}: "${received.at(-1)?.message}"`);
  r = await post("/api/admin/integrations", { action: "save", provider: "email", data: { api_key: "re_invalid_key_000000", from: "Streetify <orders@example.com>" } }, token);
  ok(r.status === 200, "email (invalid key) saved");
  await admin.from("store_settings").update({ notifications: { ...st.notifications, sms_enabled: true, email_enabled: true } }).eq("id", 1);
  received.length = 0;

  console.log("\n2. Order lifecycle");
  const { data: p } = await admin.from("products").insert({ handle: `ntest-${Date.now()}`, title: "NTEST Tee", status: "draft", price: 1000, sizes: ["M"], colors: [{ id: "c", name: "Black", hex: "#000", images: [] }] }).select("id").single();
  const { data: v } = await admin.from("product_variants").insert({ product_id: p.id, color_id: "c", size: "M", stock: 5 }).select("id").single();
  await admin.from("products").update({ status: "active" }).eq("id", p.id);
  const o = await post("/api/checkout", { items: [{ variant_id: v.id, qty: 1 }], customer: { name: "Test Buyer", phone: "01722222222", email: "buyer@example.com", address: "House 1, Road 2, Banani", district: "Dhaka" }, zone_id: "inside", plan: "full", method: "manual", manual_account: st.payments.manual_accounts[0].label, manual_txn: `NT${Date.now().toString().slice(-8)}`, ack: true });
  ok(o.status === 200, `order #${o.body.number} placed (despite email failing)`);
  const { data: ord } = await admin.from("orders").select("id, access_key").eq("number", o.body.number).single();
  ok(received.some((m) => m.message.includes(`#${o.body.number}`) && m.message.includes(`key=${ord.access_key}`)), `"placed" SMS has a tracking link: "${received.at(-1)?.message}"`);

  await post("/api/admin/order-action", { order_id: ord.id, action: "verify_payment" }, token);
  r = await post("/api/admin/order-action", { order_id: ord.id, action: "confirm" }, token);
  ok(r.status === 200, "order confirmed (confirmed SMS is off by default)");
  r = await post("/api/admin/order-action", { order_id: ord.id, action: "set_fulfillment", fulfillment_status: "delivered" }, token);
  ok(received.some((m) => /delivered/i.test(m.message)), `"delivered" SMS: "${received.at(-1)?.message}"`);
  r = await post("/api/admin/order-action", { order_id: ord.id, action: "set_fulfillment", fulfillment_status: "delivered" }, token);
  ok(received.filter((m) => /delivered/i.test(m.message)).length === 1, "no duplicate message when the same event happens twice");

  const { data: log } = await admin.from("notifications").select("event, channel, status, error").eq("order_id", ord.id).order("id");
  console.log("   log:", log.map((l) => `${l.event}/${l.channel}=${l.status}${l.error ? ` (${l.error.slice(0, 40)})` : ""}`).join(", "));
  ok(log.some((l) => l.channel === "email" && l.status === "failed"), "failed email is logged, not fatal");
  const { data: ev } = await admin.from("order_events").select("message").eq("order_id", ord.id).eq("kind", "notify");
  ok(ev.length >= 2, `staff see ${ev.length} message entries in the order timeline`);

  const track = await post("/api/track-order", { number: o.body.number, key: ord.access_key });
  ok(track.body.updates?.sms === true && track.body.phone_hint === "017••••222", `tracking page shows "updates by SMS to ${track.body.phone_hint}"`);

  // cleanup
  await admin.from("orders").delete().eq("id", ord.id);
  await admin.from("customers").delete().eq("phone", "01722222222");
  await admin.from("products").delete().eq("id", p.id);
} finally {
  await admin.from("store_settings").update({ notifications: st.notifications }).eq("id", 1);
  await admin.from("integration_secrets").upsert([
    { provider: "sms", data: oldSms?.data ?? {} },
    { provider: "email", data: oldEmail?.data ?? {} },
  ]);
  server.close();
  console.log(process.exitCode ? "\nSome checks failed." : "\nAll notification checks passed. Settings restored.");
}
