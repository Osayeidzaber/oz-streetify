import { db, ORIGIN, abs } from "@/lib/server/seo";

export const revalidate = 3600;

// Live /sitemap.xml built from active products and collections in Supabase.
export default async function sitemap() {
  const [products, collections] = await Promise.all([
    db("products?select=handle,updated_at,colors&status=eq.active&order=updated_at.desc", { revalidate: 3600 }),
    db("collections?select=handle", { revalidate: 3600 }),
  ]);
  const u = (path, changeFrequency, priority, extra = {}) => ({ url: ORIGIN + path, changeFrequency, priority, ...extra });
  return [
    u("/", "daily", 1.0),
    u("/shop", "daily", 0.9),
    ...(collections ?? []).map((c) => u(`/shop?c=${encodeURIComponent(c.handle)}`, "weekly", 0.7)),
    ...(products ?? []).map((p) => u(`/product/${encodeURIComponent(p.handle)}`, "weekly", 0.8, {
      lastModified: p.updated_at ? new Date(p.updated_at) : undefined,
      images: (p.colors ?? []).flatMap((c) => c?.images ?? []).filter(Boolean).slice(0, 5).map(abs),
    })),
    u("/about", "monthly", 0.4),
    u("/contact", "monthly", 0.4),
    u("/privacy", "yearly", 0.2),
    u("/terms", "yearly", 0.2),
  ];
}
