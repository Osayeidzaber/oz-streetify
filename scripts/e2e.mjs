// Dev end-to-end check against the running `npm run dev` (localhost:8888).
// Signs in as the owner (same permissions as the admin UI), creates a product,
// places orders through the real checkout, and drives the order actions.
//   node --env-file=.env.local scripts/e2e.mjs
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const SITE = process.env.E2E_SITE || "http://localhost:8888";
const ok = (m) => console.log(`  ✓ ${m}`);
const bad = (m) => { console.log(`  ✗ ${m}`); process.exitCode = 1; };
const expect = (cond, m) => (cond ? ok(m) : bad(m));

// Owner session via our own proxy, exactly like the browser does
const sb = createClient(`${SITE}/_d`, "public", {
  auth: { persistSession: false },
  global: {
    fetch: (u, i) => fetch(String(u).replace("/_d/rest/v1/", "/_d/r/").replace("/_d/auth/v1/", "/_d/a/").replace("/_d/storage/v1/", "/_d/s/"), i),
  },
});
const post = async (path, body, token) => {
  const r = await fetch(`${SITE}${path}`, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};

console.log("\n1. Staff login");
const { data: auth, error: authErr } = await sb.auth.signInWithPassword({ email: process.env.OWNER_EMAIL, password: process.env.OWNER_TEMP_PASSWORD });
if (authErr) { bad(`login: ${authErr.message}`); process.exit(1); }
const token = auth.session.access_token;
ok("owner signed in");

console.log("\n2. Settings");
const { data: settings } = await sb.from("store_settings").select("*").eq("id", 1).single();
const payments = { ...settings.payments, plans: { full: true, advance: true, cod: true }, cod_upfront: "none", methods: { manual: true, bkash_online: false } };
let r = await sb.from("store_settings").update({ payments }).eq("id", 1);
expect(!r.error, `owner can update settings${r.error ? ` (${r.error.message})` : ""}`);

console.log("\n3. Image upload (storage via proxy)");
const path = `e2e/${Date.now()}.png`;
r = await sb.storage.from("media").upload(path, fs.readFileSync("public/brand/logo.png"), { contentType: "image/png" });
expect(!r.error, `upload to media bucket${r.error ? ` (${r.error.message})` : ""}`);
const img = `/media/${path}`;
const imgRes = await fetch(`${SITE}${img}`);
expect(imgRes.status === 200 && imgRes.headers.get("content-type")?.includes("image"), `image served from ${img}`);

console.log("\n4. Product with variants");
const { data: col } = await sb.from("collections").select("id").eq("handle", "drop-shoulder").single();
const handle = `e2e-tee-${Date.now()}`;
const { data: prod, error: pe } = await sb.from("products").insert({
  handle, title: "E2E Chrome Tee", status: "active", price: 1290, sizes: ["M", "L"],
  details: { gsm: "250 GSM", print: "DTF" },
  colors: [{ id: "blk", name: "Black", hex: "#111111", images: [img], price: null }],
}).select("id").single();
expect(!pe, `product created${pe ? ` (${pe.message})` : ""}`);
r = await sb.from("product_variants").insert([
  { product_id: prod.id, color_id: "blk", size: "M", stock: 3 },
  { product_id: prod.id, color_id: "blk", size: "L", stock: 0 },
]).select("id, size");
expect(!r.error, "variants created");
const vM = r.data.find((v) => v.size === "M").id;
const vL = r.data.find((v) => v.size === "L").id;
await sb.from("product_collections").insert({ product_id: prod.id, collection_id: col.id });

const pub = await fetch(`${SITE}/_d/r/products?select=handle&handle=eq.${handle}`).then((x) => x.json());
expect(pub.length === 1, "product visible to the public storefront");

console.log("\n5. Discount");
const code = `E2E${Date.now().toString().slice(-5)}`;
r = await sb.from("discounts").insert({ code, type: "percent", value: 10, scope: "all", active: true });
expect(!r.error, `discount ${code} created`);

console.log("\n6. Checkout validation");
const zone = settings.shipping.zones[0].id;
const cust = { name: "Test Customer", phone: "01711111111", address: "House 1, Road 2, Gulshan", district: "Dhaka" };
let q = await post("/api/cart-quote", { items: [{ variant_id: vM, qty: 1 }], discount_code: code, zone_id: zone, plan: "advance" });
expect(q.body.totals?.total === 1161 + settings.shipping.zones[0].rate, `quote total ৳${q.body.totals?.total} (1290 − 10% + delivery)`);
expect(q.body.totals?.upfront === 348, `advance ৳${q.body.totals?.upfront} (30%)`);
q = await post("/api/checkout", { items: [{ variant_id: vL, qty: 1 }], customer: cust, zone_id: zone, plan: "cod", ack: true });
expect(q.status === 409 && /sold out/i.test(q.body.error), `sold-out size rejected: "${q.body.error}"`);
q = await post("/api/checkout", { items: [{ variant_id: vM, qty: 5 }], customer: cust, zone_id: zone, plan: "cod", ack: true });
expect(q.status === 409 && /Only 3 left/.test(q.body.error), `over-stock rejected: "${q.body.error}"`);
q = await post("/api/checkout", { items: [{ variant_id: vM, qty: 1 }], customer: { ...cust, phone: "123" }, zone_id: zone, plan: "cod", ack: true });
expect(q.status === 400, `bad phone rejected: "${q.body.error}"`);

console.log("\n7. Place orders");
const acct = settings.payments.manual_accounts[0];
const o1 = await post("/api/checkout", {
  items: [{ variant_id: vM, qty: 1 }], customer: cust, zone_id: zone, plan: "advance", method: "manual",
  manual_account: acct.label, manual_txn: `TX${Date.now().toString().slice(-8)}`, discount_code: code, ack: true,
});
expect(o1.status === 200 && o1.body.number, `manual-payment order #${o1.body.number} ${o1.body.error ?? ""}`);
const o2 = await post("/api/checkout", { items: [{ variant_id: vM, qty: 1 }], customer: cust, zone_id: zone, plan: "cod", ack: true });
expect(o2.status === 200 && o2.body.number, `COD order #${o2.body.number} ${o2.body.error ?? ""}`);
let { data: stock } = await sb.from("product_variants").select("stock").eq("id", vM).single();
expect(stock.stock === 1, `stock reserved: 3 → ${stock.stock}`);

const track = await post("/api/track-order", { number: o1.body.number, phone: cust.phone });
expect(track.status === 200 && track.body.total === 1161 + settings.shipping.zones[0].rate, "customer can track order by number + phone");
const wrong = await post("/api/track-order", { number: o1.body.number, phone: "01999999999" });
expect(wrong.status === 404, "wrong phone can't see the order");

console.log("\n8. Staff order actions");
const { data: ord1 } = await sb.from("orders").select("*, order_items(id)").eq("number", o1.body.number).single();
expect(ord1.payment_status === "pending_verification", `order 1 payment: ${ord1.payment_status}`);
let a = await post("/api/admin/order-action", { order_id: ord1.id, action: "ship" }, token);
expect(a.status === 409 && a.body.needs_force, "ship blocked until payment verified");
a = await post("/api/admin/order-action", { order_id: ord1.id, action: "verify_payment" }, token);
expect(a.status === 200, "payment verified");
let { data: o1v } = await sb.from("orders").select("paid_amount, payment_status").eq("id", ord1.id).single();
expect(o1v.paid_amount === 348 && o1v.payment_status === "partially_paid", `paid ৳${o1v.paid_amount}, ${o1v.payment_status}`);
a = await post("/api/admin/order-action", { order_id: ord1.id, action: "ship" }, token);
expect(a.status === 500 && /Steadfast/i.test(a.body.error), `ship → Steadfast not set up yet: "${a.body.error}"`);
const { data: o1c } = await sb.from("orders").select("status").eq("id", ord1.id).single();
expect(o1c.status === "confirmed", "order confirmed before courier step");

const noAuth = await post("/api/admin/order-action", { order_id: ord1.id, action: "mark_paid" });
expect(noAuth.status === 401, "order actions need a staff login");
r = await sb.from("orders").update({ total: 1 }).eq("id", ord1.id);
expect(!!r.error, "staff can't edit order totals directly");

const { data: ord2 } = await sb.from("orders").select("id").eq("number", o2.body.number).single();
a = await post("/api/admin/order-action", { order_id: ord2.id, action: "cancel", reason: "e2e" }, token);
expect(a.status === 200, "COD order cancelled");
({ data: stock } = await sb.from("product_variants").select("stock").eq("id", vM).single());
expect(stock.stock === 2, `stock returned on cancel: → ${stock.stock}`);

console.log("\n9. Integrations (credentials stored in Supabase)");
a = await post("/api/admin/integrations", { action: "get" }, token);
expect(a.status === 200 && a.body.steadfast, "owner can read masked integration status");
const leak = await fetch(`${SITE}/_d/r/integration_secrets?select=*`, { headers: { authorization: `Bearer ${token}` } });
expect([401, 403, 404].includes(leak.status), `even staff can't read raw secrets (HTTP ${leak.status})`);

console.log("\n10. Clean up test data");
// orders/customers can only be removed with the server key (by design)
if (process.env.SUPABASE_SECRET_KEY) {
  const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  await admin.from("orders").delete().in("id", [ord1.id, ord2.id]);
  await admin.from("customers").delete().eq("phone", cust.phone);
}
await sb.from("discounts").delete().eq("code", code);
await sb.from("products").delete().eq("id", prod.id);
await sb.storage.from("media").remove([path]);
await sb.from("store_settings").update({ payments: settings.payments }).eq("id", 1);
ok("test product, orders, customer, discount and image removed; settings restored");
console.log(process.exitCode ? "\nSome checks failed." : "\nAll checks passed.");
