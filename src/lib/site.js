import { useEffect, useState } from "react";
import { supabase } from "./supabase";

// Fallbacks used until settings load (and if Supabase isn't configured yet).
export const DEFAULT_SETTINGS = {
  general: {
    store_name: "Streetify", phone: "01723427226", whatsapp: "8801723427226",
    instagram: "streetify.shop.bd", instagram_alt: "someone.toast224", support_hours: "10am – 11pm, every day.", order_prefix: "SF",
  },
  payments: { plans: { full: true, advance: true, cod: false }, advance_percent: 30, cod_upfront: "shipping", methods: { manual: true }, manual_accounts: [] },
  shipping: { zones: [] },
  checkout: { policy_points: [], require_policy_ack: true, order_notes: true },
  policies: {},
  courier: { label_qr: true, label_size: "a6" },
  storefront: { announcement: { enabled: false }, countdown: { enabled: false }, size_guides: { tshirt: [], pants: [] }, featured_count: 4 },
};

let cache = null;
const listeners = new Set();

async function load() {
  const { data } = await supabase.from("store_settings").select("*").eq("id", 1).maybeSingle();
  if (!data) return;
  cache = Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map((k) => [k, { ...DEFAULT_SETTINGS[k], ...(data[k] ?? {}) }]));
  listeners.forEach((fn) => fn(cache));
}

export function refreshSettings() { return load(); }

export function useSettings() {
  const [s, setS] = useState(cache ?? DEFAULT_SETTINGS);
  useEffect(() => {
    listeners.add(setS);
    if (!cache) load().catch(() => {});
    const t = setInterval(() => load().catch(() => {}), 120_000);
    return () => { listeners.delete(setS); clearInterval(t); };
  }, []);
  return s;
}

export const igUrl = (handle) => `https://instagram.com/${handle}`;
