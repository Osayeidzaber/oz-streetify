import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "node:crypto";

/** Constant-time string comparison (hashes first so length doesn't leak). */
export function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a || !b) return false;
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** Netlify platform rate limit: N requests per IP per window (seconds). */
export const perIp = (windowLimit, windowSize = 60) => ({ windowLimit, windowSize, aggregateBy: ["ip", "domain"] });

const env = (k) => (typeof Netlify !== "undefined" ? Netlify.env.get(k) : undefined) ?? process.env[k];
export { env };

let _admin;
/** Supabase client with the secret key (bypasses RLS — server only). */
export function db() {
  if (!_admin) {
    // New Supabase API keys: sb_secret_… (server only). The legacy
    // service_role JWT is still accepted as a fallback until it's retired.
    const url = env("SUPABASE_URL");
    const key = env("SUPABASE_SECRET_KEY") || env("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) throw new Error("Server is missing SUPABASE_URL / SUPABASE_SECRET_KEY.");
    _admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return _admin;
}

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export const fail = (message, status = 400) => json({ error: message }, status);

export async function readJson(req) {
  try { return await req.json(); } catch { return {}; }
}

export function siteUrl(req) {
  return env("SITE_URL") || env("URL") || new URL(req.url).origin;
}

/** Verify the caller's Supabase session and staff role. Returns {user, staff} or a Response. */
export async function requireStaff(req, roles = ["owner", "admin", "staff"]) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return fail("Not signed in.", 401);
  const { data, error } = await db().auth.getUser(token);
  if (error || !data?.user) return fail("Session expired. Sign in again.", 401);
  const hasMfa = (data.user.factors ?? []).some((f) => f.status === "verified");
  let aal = "aal1";
  try { aal = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).aal ?? "aal1"; } catch {}
  if (hasMfa && aal !== "aal2") return fail("Enter your two-factor code to continue.", 401);
  const { data: staff } = await db().from("staff").select("*").eq("user_id", data.user.id).maybeSingle();
  if (!staff) return fail("You don't have access to this store.", 403);
  if (!roles.includes(staff.role)) return fail("Your role can't do that.", 403);
  return { user: data.user, staff };
}

export async function getSettings() {
  const { data, error } = await db().from("store_settings").select("*").eq("id", 1).single();
  if (error) throw error;
  return data;
}

export async function addEvent(orderId, kind, message, actor = "system") {
  await db().from("order_events").insert({ order_id: orderId, kind, message, actor });
}

/** Bangladesh mobile number → 01XXXXXXXXX, or null if invalid. */
export function normalizePhone(raw) {
  const digits = String(raw ?? "").replace(/[^\d]/g, "").replace(/^(?:88)?(?=01)/, "");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

export const paymentStatusFor = (paid, total) => (paid <= 0 ? "unpaid" : paid >= total ? "paid" : "partially_paid");
