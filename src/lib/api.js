// Calls to our Netlify functions. Admin calls send the Supabase session token.
import { supabase } from "./supabase";

async function request(method, url, body, { auth = false } = {}) {
  const headers = { "content-type": "application/json" };
  if (auth) {
    const { data } = await supabase.auth.getSession();
    if (data.session) headers.authorization = `Bearer ${data.session.access_token}`;
  }
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.data = data;
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  post: (u, b) => request("POST", u, b),
  admin: (u, b) => request("POST", u, b, { auth: true }),
};
