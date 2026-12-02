// Server-only helpers for page metadata, JSON-LD and the sitemap (ported from the
// former Netlify seo-meta / sitemap edge functions). Reads public catalogue data
// straight from Supabase with the publishable key, which never reaches the browser.
import "server-only";

export const SITE = "Streetify";
export const ORIGIN = "https://streetifybd.com";
export const DEFAULT_TITLE = "Streetify - Streetify your closet today.";
export const DEFAULT_DESCRIPTION = "Bangladesh-based streetwear. Heavyweight oversized tees, wide-leg pants, retro jerseys and limited drops. Nationwide delivery.";

export const clip = (s, n = 160) => {
  const t = String(s ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
};
export const abs = (u) => (!u ? null : /^https?:\/\//.test(u) ? u : ORIGIN + (u.startsWith("/") ? u : "/" + u));

export async function db(q, { revalidate = 300 } = {}) {
  const upstream = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!upstream || !key) return null;
  try {
    const res = await fetch(`${upstream}/rest/v1/${q}`, { headers: { apikey: key, accept: "application/json" }, next: { revalidate } });
    return res.ok ? res.json() : null;
  } catch { return null; }
}

/** Static page metadata: title, description, canonical, Open Graph and Twitter. */
export function pageMeta({ title, description = DEFAULT_DESCRIPTION, path = "/", noindex = false, image, type = "website", other } = {}) {
  const t = title || DEFAULT_TITLE;
  const url = ORIGIN + path;
  const images = image ? [{ url: image, alt: t }] : undefined;
  return {
    title: t,
    description,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: false } : undefined,
    openGraph: { title: t, description, url, ...(type ? { type } : {}), ...(images ? { images } : {}) },
    twitter: { title: t, description, ...(image ? { images: [image] } : {}) },
    ...(other ? { other } : {}),
  };
}

export async function productSeo(slug) {
  const rows = await db(`products?select=id,title,description,price,compare_at_price,badge,colors,details,product_variants(stock,sku)&handle=eq.${encodeURIComponent(slug)}&limit=1`);
  const p = rows?.[0];
  if (!p) return null;
  const images = (p.colors ?? []).flatMap((c) => c?.images ?? []).filter(Boolean).map(abs);
  const variants = p.product_variants ?? [];
  const tracked = variants.filter((v) => v.stock != null);
  const inStock = !tracked.length || tracked.some((v) => v.stock > 0);
  const availability = p.badge === "pre-order" ? "PreOrder" : inStock ? "InStock" : "OutOfStock";
  const price = p.price != null ? ` · ৳${p.price}` : "";
  const description = clip(p.description) || `${p.title} by ${SITE}. Nationwide delivery across Bangladesh.`;
  const path = `/product/${encodeURIComponent(slug)}`;
  const url = ORIGIN + path;
  const validUntil = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
  const ld = [
    {
      "@context": "https://schema.org", "@type": "Product",
      name: p.title, description, image: images.slice(0, 8), sku: variants.find((v) => v.sku)?.sku || p.id,
      brand: { "@type": "Brand", name: SITE },
      ...(p.details?.fabric ? { material: p.details.fabric } : {}),
      offers: p.price != null ? {
        "@type": "Offer", url, priceCurrency: "BDT", price: String(p.price), priceValidUntil: validUntil,
        availability: `https://schema.org/${availability}`, itemCondition: "https://schema.org/NewCondition",
        seller: { "@type": "Organization", name: SITE },
        shippingDetails: { "@type": "OfferShippingDetails", shippingDestination: { "@type": "DefinedRegion", addressCountry: "BD" } },
      } : undefined,
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: ORIGIN + "/" },
        { "@type": "ListItem", position: 2, name: "Shop", item: ORIGIN + "/shop" },
        { "@type": "ListItem", position: 3, name: p.title, item: url },
      ],
    },
  ];
  const meta = pageMeta({
    title: `${p.title}${price} | ${SITE}`, description, path, image: images[0] || undefined, type: null,
  });
  // Open Graph product tags need property= (Next's metadata "other" emits name=), so the page renders them.
  const og = [["og:type", "product"], ...(p.price != null ? [
    ["product:price:amount", String(p.price)],
    ["product:price:currency", "BDT"],
    ["product:availability", availability === "InStock" ? "in stock" : availability === "PreOrder" ? "preorder" : "out of stock"],
  ] : [])];
  return { meta, ld, og };
}

export async function collectionSeo(handle) {
  const rows = await db(`collections?select=title,description&handle=eq.${encodeURIComponent(handle)}&limit=1`);
  const c = rows?.[0];
  if (!c) return null;
  return pageMeta({
    title: `${c.title} | Shop ${SITE}`,
    description: clip(c.description) || `Shop ${c.title} from ${SITE}. Heavyweight streetwear, nationwide delivery across Bangladesh.`,
    path: `/shop?c=${encodeURIComponent(handle)}`,
  });
}

/** JSON-LD script tag content, safe to inline. */
export const ldJson = (data) => JSON.stringify(data).replace(/</g, "\u003c");
