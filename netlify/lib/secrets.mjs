// Integration credentials (bKash merchant, Steadfast) live ONLY in Supabase,
// in the integration_secrets table. They're edited from Admin → Settings and
// read here with the service role. Nothing is taken from Netlify env.
import { db } from "./core.mjs";

const cache = new Map(); // provider -> { at, data }

export async function getSecrets(provider) {
  const hit = cache.get(provider);
  if (hit && Date.now() - hit.at < 60_000) return hit.data;
  const { data: row, error } = await db().from("integration_secrets").select("data").eq("provider", provider).maybeSingle();
  if (error) throw error;
  const data = row?.data ?? {};
  cache.set(provider, { at: Date.now(), data });
  return data;
}

export function clearSecrets(provider) { cache.delete(provider); }

export const BKASH_URLS = {
  sandbox: "https://tokenized.sandbox.bka.sh/v1.2.0-beta",
  live: "https://tokenized.pay.bka.sh/v1.2.0-beta",
};
export const STEADFAST_URL = "https://portal.packzy.com/api/v1";

export async function bkashConfig() {
  const s = await getSecrets("bkash");
  const mode = s.mode === "live" ? "live" : "sandbox";
  return { mode, base: BKASH_URLS[mode], username: s.username, password: s.password, appKey: s.app_key, appSecret: s.app_secret };
}

export async function steadfastConfig() {
  const s = await getSecrets("steadfast");
  return { base: s.base_url || STEADFAST_URL, apiKey: s.api_key, secretKey: s.secret_key, webhookToken: s.webhook_token };
}

/** "abcd1234wxyz" -> "••••wxyz" */
export const mask = (v) => (!v ? "" : String(v).length > 10 ? `••••${String(v).slice(-4)}` : "••••");

// Which fields are secret (masked when shown in the admin)
export const FIELDS = {
  bkash: { mode: false, username: true, password: true, app_key: true, app_secret: true },
  steadfast: { api_key: true, secret_key: true, webhook_token: true, base_url: false },
  email: { api_key: true, from: false, reply_to: false, domain: false },
  sms: { provider: false, api_key: true, sender_id: false, url: false },
};
