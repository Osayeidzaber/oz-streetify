// Scheduled: every 30 minutes, pull delivery status for parcels in transit.
import { db } from "../lib/core.mjs";
import { applyCourierStatus, parcelStatus, steadfastConfigured } from "../lib/steadfast.mjs";

export default async () => {
  if (!(await steadfastConfigured())) return;
  const { data: orders } = await db()
    .from("orders").select("*")
    .in("fulfillment_status", ["booked", "in_transit"])
    .not("consignment_id", "is", null)
    .order("updated_at", { ascending: true })
    .limit(40);
  for (const o of orders ?? []) {
    try {
      await applyCourierStatus(o, await parcelStatus(o.consignment_id));
    } catch (e) {
      console.warn(`status check failed for #${o.number}:`, e.message);
    }
  }
};

export const config = { schedule: "*/30 * * * *" };
