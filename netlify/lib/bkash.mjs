// bKash Tokenized Checkout (merchant PGW). Credentials come from Supabase
// (Admin → Settings → Payments → bKash merchant).
import { bkashConfig } from "./secrets.mjs";

export async function bkashConfigured() {
  const c = await bkashConfig();
  return !!(c.username && c.password && c.appKey && c.appSecret);
}

let cached = null; // { key, token, exp } — reused while the function instance is warm

async function call(cfg, path, body, headers) {
  const res = await fetch(`${cfg.base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.statusMessage || data?.errorMessage || data?.message || `bKash error (${res.status})`);
  return data;
}

async function token(cfg, force = false) {
  const key = `${cfg.mode}:${cfg.appKey}`;
  if (!force && cached && cached.key === key && cached.exp > Date.now()) return cached.token;
  const data = await call(cfg, "/tokenized/checkout/token/grant",
    { app_key: cfg.appKey, app_secret: cfg.appSecret },
    { username: cfg.username, password: cfg.password });
  if (!data.id_token) throw new Error(data.statusMessage || "bKash rejected the merchant credentials.");
  cached = { key, token: data.id_token, exp: Date.now() + 50 * 60_000 };
  return cached.token;
}

const authed = async (cfg) => ({ authorization: await token(cfg), "x-app-key": cfg.appKey });

/** Used by the admin "Test connection" button. */
export async function testBkash() {
  const cfg = await bkashConfig();
  if (!cfg.username || !cfg.password || !cfg.appKey || !cfg.appSecret) throw new Error("Fill in all four bKash credentials first.");
  await token(cfg, true);
  return { mode: cfg.mode };
}

export async function createPayment({ amount, invoice, payerReference, callbackURL }) {
  const cfg = await bkashConfig();
  const data = await call(cfg, "/tokenized/checkout/create",
    { mode: "0011", payerReference, callbackURL, amount: amount.toFixed(2), currency: "BDT", intent: "sale", merchantInvoiceNumber: invoice },
    await authed(cfg));
  if (!data.bkashURL || !data.paymentID) throw new Error(data.statusMessage || "Could not start bKash payment.");
  return { paymentID: data.paymentID, bkashURL: data.bkashURL };
}

export async function executePayment(paymentID) {
  const cfg = await bkashConfig();
  return call(cfg, "/tokenized/checkout/execute", { paymentID }, await authed(cfg));
}

export async function queryPayment(paymentID) {
  const cfg = await bkashConfig();
  return call(cfg, "/tokenized/checkout/payment/status", { paymentID }, await authed(cfg));
}
