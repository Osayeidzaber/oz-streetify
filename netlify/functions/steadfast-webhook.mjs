// POST /api/steadfast-webhook — instant status updates from Steadfast.
// In the Steadfast panel set the webhook URL to https://YOUR-SITE/api/steadfast-webhook
// and the auth token to the webhook token shown in Admin → Settings → Courier.
import { db, fail, json, perIp, readJson, safeEqual } from "../lib/core.mjs";
import { steadfastConfig } from "../lib/secrets.mjs";
import { applyCourierStatus } from "../lib/steadfast.mjs";

export default async (req) => {
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const expected = (await steadfastConfig()).webhookToken;
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!expected || !safeEqual(got, expected)) return fail("Unauthorized", 401);

  const b = await readJson(req);
  if (!b.consignment_id || !b.status) return json({ status: "ignored" });
  const { data: order } = await db().from("orders").select("*").eq("consignment_id", String(b.consignment_id)).maybeSingle();
  if (!order) return json({ status: "unknown consignment" });
  await applyCourierStatus(order, String(b.status), "courier webhook");
  return json({ status: "success" });
};

export const config = { path: "/api/steadfast-webhook", rateLimit: perIp(120, 60) };
