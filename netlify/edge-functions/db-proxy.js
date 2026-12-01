// Proxies /_d/* and /media/* to Supabase so the browser never sees the Supabase project
// URL or its API key. Both live only in Netlify environment variables.
//   SUPABASE_URL              = https://<project>.supabase.co
//   SUPABASE_PUBLISHABLE_KEY  = sb_publishable_…
// Per Supabase docs, API keys go only in the `apikey` header; the
// Authorization header is reserved for a signed-in user's JWT.
const PUBLIC_TOKEN = "public"; // placeholder key the frontend sends

const STRIP_RESPONSE = /^(sb-|x-sb-|x-supabase|server$|via$|cf-|alt-svc$|report-to$|nel$)/i;

export default async (request) => {
  const upstream = Netlify.env.get("SUPABASE_URL");
  const anon = Netlify.env.get("SUPABASE_PUBLISHABLE_KEY") || Netlify.env.get("SUPABASE_ANON_KEY");
  if (!upstream || !anon) return new Response(JSON.stringify({ message: "Store backend is not configured." }), { status: 503 });

  const url = new URL(request.url);
  // Neutral public paths → real upstream paths
  //   /_d/r/*  → /rest/v1/*     /_d/a/* → /auth/v1/*     /_d/s/* → /storage/v1/*
  //   /media/* → /storage/v1/object/public/media/*  (product images)
  let path;
  const p = url.pathname;
  if (p.startsWith("/media/")) path = `/storage/v1/object/public/media/${p.slice(7)}`;
  else if (p.startsWith("/_d/r/")) path = `/rest/v1/${p.slice(6)}`;
  else if (p.startsWith("/_d/a/")) path = `/auth/v1/${p.slice(6)}`;
  else if (p.startsWith("/_d/s/")) path = `/storage/v1/${p.slice(6)}`;
  else return new Response("Not found", { status: 404 });
  if (p.startsWith("/media/") && !["GET", "HEAD"].includes(request.method)) return new Response("Method not allowed", { status: 405 });

  const headers = new Headers(request.headers);
  headers.set("apikey", anon);
  const auth = headers.get("authorization");
  // keep only real user JWTs (eyJ…); drop the placeholder / any API key
  if (!auth || !/^Bearer eyJ/.test(auth)) headers.delete("authorization");
  for (const h of ["host", "x-forwarded-host", "x-nf-client-connection-ip", "cookie"]) headers.delete(h);

  const res = await fetch(`${upstream.replace(/\/$/, "")}${path}${url.search}`, {
    method: request.method,
    headers,
    body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
    redirect: "manual",
  });

  const out = new Headers();
  res.headers.forEach((v, k) => { if (!STRIP_RESPONSE.test(k)) out.set(k, v); });
  // rewrite any redirect that points at Supabase back to our domain
  const loc = res.headers.get("location");
  if (loc) out.set("location", url.origin + "/");
  if (path.startsWith("/storage/v1/object/public/")) out.set("cache-control", "public, max-age=31536000, immutable");
  return new Response(res.body, { status: res.status, headers: out });
};

export const config = { path: ["/_d/*", "/media/*"] };
