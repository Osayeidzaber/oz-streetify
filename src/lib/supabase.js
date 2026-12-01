import { createClient } from "@supabase/supabase-js";

// The browser talks only to our own domain (/_d/*, /media/*). The Netlify edge function
// in netlify/edge-functions/db-proxy.js forwards to Supabase and adds the real
// key, so no Supabase URL or key is shipped in the site's code.
const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost";
const BASE = `${origin}/_d`;

// Map the client's standard paths onto neutral ones handled by the proxy.
const neutralFetch = (input, init) => {
  const url = typeof input === "string" ? input : input.url;
  const mapped = url
    .replace(`${BASE}/rest/v1/`, `${BASE}/r/`)
    .replace(`${BASE}/auth/v1/`, `${BASE}/a/`)
    .replace(`${BASE}/storage/v1/`, `${BASE}/s/`);
  return fetch(mapped, init);
};

export const supabase = createClient(BASE, "public", {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: "sf-session" },
  global: { fetch: neutralFetch, headers: { "X-Client-Info": "sf-web" } },
});
export const supabaseReady = true;

/** Upload images to the public "media" bucket; returns /media/... URLs on our domain. */
export async function uploadMedia(files, folder = "products") {
  const urls = [];
  for (const file of files) {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from("media").upload(path, file, { cacheControl: "31536000", upsert: false, contentType: file.type || undefined });
    if (error) throw error;
    urls.push(`/media/${path}`);
  }
  return urls;
}
