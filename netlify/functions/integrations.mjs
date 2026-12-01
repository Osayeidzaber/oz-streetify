// POST /api/admin/integrations   (owner/admin only)
// { action: "get" }                              → masked status of every provider
// { action: "save", provider, data }             → saves; empty fields keep their old value,
//                                                  { field: null } clears a field
// { action: "test", provider }                   → checks the saved credentials work
// { action: "rotate_webhook" }                   → new Steadfast webhook token (shown once)
import crypto from "node:crypto";
import { db, fail, json, readJson, requireStaff } from "../lib/core.mjs";
import { FIELDS, clearSecrets, getSecrets, mask } from "../lib/secrets.mjs";
import { testBkash } from "../lib/bkash.mjs";
import { balance } from "../lib/steadfast.mjs";
import { sendEmail, sendSms } from "../lib/notify.mjs";

async function view(provider) {
  const s = await getSecrets(provider);
  const out = {};
  for (const [k, secret] of Object.entries(FIELDS[provider])) {
    out[k] = secret ? { set: !!s[k], hint: mask(s[k]) } : s[k] ?? null;
  }
  return out;
}

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const auth = await requireStaff(req, ["owner", "admin"]);
  if (auth instanceof Response) return auth;
  const b = await readJson(req);

  if (b.action === "get") {
    const { data: rows } = await db().from("integration_secrets").select("provider, updated_at, updated_by");
    const meta = Object.fromEntries((rows ?? []).map((r) => [r.provider, { updated_at: r.updated_at, updated_by: r.updated_by }]));
    const out = {};
    for (const p of Object.keys(FIELDS)) out[p] = { ...(await view(p)), meta: meta[p] };
    return json(out);
  }

  const provider = b.provider;
  if (b.action !== "rotate_webhook" && !FIELDS[provider]) return fail("Unknown provider.");

  if (b.action === "save") {
    const current = await getSecrets(provider);
    const next = { ...current };
    for (const k of Object.keys(FIELDS[provider])) {
      if (!(k in (b.data ?? {}))) continue;
      const v = b.data[k];
      if (v === null) delete next[k];
      else if (typeof v === "string" && v.trim() !== "") next[k] = v.trim();
    }
    if (provider === "bkash" && next.mode && !["sandbox", "live"].includes(next.mode)) return fail("Mode must be sandbox or live.");
    const { error } = await db().from("integration_secrets").upsert({ provider, data: next, updated_by: auth.staff.email, updated_at: new Date().toISOString() });
    if (error) return fail(error.message, 500);
    clearSecrets(provider);
    return json({ ok: true, ...(await view(provider)) });
  }

  if (b.action === "test") {
    clearSecrets(provider);
    try {
      if (provider === "bkash") {
        const r = await testBkash();
        return json({ ok: true, message: `Connected to bKash (${r.mode}).` });
      }
      if (provider === "sms") {
        const to = String(b.to ?? "").replace(/\D/g, "");
        if (!/^(?:88)?01[3-9]\d{8}$/.test(to)) return json({ ok: false, message: "Enter a Bangladeshi mobile number to send the test to." });
        await sendSms(to.replace(/^88/, ""), "Test message from your Streetify admin. SMS updates are working.");
        return json({ ok: true, message: `Test SMS sent to ${to}.` });
      }
      if (provider === "email") {
        const to = String(b.to ?? "").trim();
        if (!/^\S+@\S+\.\S+$/.test(to)) return json({ ok: false, message: "Enter an email address to send the test to." });
        await sendEmail(to, "Streetify test email", "<p>Your Streetify order emails are working.</p>");
        return json({ ok: true, message: `Test email sent to ${to}.` });
      }
      const bal = await balance();
      return json({ ok: true, message: `Connected to Steadfast. Balance: ৳${bal ?? 0}.` });
    } catch (e) {
      return json({ ok: false, message: e.message });
    }
  }

  if (b.action === "rotate_webhook") {
    const token = crypto.randomBytes(24).toString("hex");
    const current = await getSecrets("steadfast");
    await db().from("integration_secrets").upsert({ provider: "steadfast", data: { ...current, webhook_token: token }, updated_by: auth.staff.email, updated_at: new Date().toISOString() });
    clearSecrets("steadfast");
    return json({ ok: true, token });
  }

  return fail("Unknown action.");
};

export const config = { path: "/api/admin/integrations" };
