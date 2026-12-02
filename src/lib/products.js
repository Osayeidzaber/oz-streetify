import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { unitPrice } from "../../shared/pricing.js";

/** DB product (+ variants + collections) → the shape storefront components use. */
export function mapProduct(p, collections = []) {
  const variants = p.product_variants ?? [];
  const pcs = (p.product_collections ?? []).slice().sort((a, b) => a.position - b.position);
  const cols = pcs.map((pc) => collections.find((c) => c.id === pc.collection_id)).filter(Boolean);
  const primary = cols[0];

  const colors = (p.colors ?? []).map((c) => {
    const vs = variants.filter((v) => v.color_id === c.id);
    const stock = {};
    const ids = {};
    const prices = {};
    for (const v of vs) {
      ids[v.size] = v.id;
      if (v.stock != null) stock[v.size] = v.stock;
      prices[v.size] = unitPrice(p, v);
    }
    const known = Object.values(prices).filter((n) => n != null);
    return {
      id: c.id,
      name: c.name || "Default",
      hex: c.hex || "#8a8a8a",
      swatchImage: c.swatch || null,
      images: (c.images ?? []).filter(Boolean),
      price: known.length ? Math.min(...known) : unitPrice(p, { color_id: c.id }),
      prices,
      stock,
      ids,
    };
  });

  const details = p.details ?? {};
  return {
    id: p.id,
    slug: p.handle,
    name: p.title,
    description: p.description,
    category: primary?.title ?? "",
    collectionIds: cols.map((c) => c.id),
    collectionHandles: cols.map((c) => c.handle),
    gsm: details.gsm ?? "",
    fabric: details.fabric ?? "",
    print: details.print || null,
    fit: details.fit ?? "",
    fitNotes: details.fit_notes ?? "",
    sizes: p.sizes ?? [],
    images: colors[0]?.images ?? [],
    status: p.badge === "pre-order" ? "pre-order" : "in-stock",
    badge: p.badge,
    price: p.price,
    compareAt: p.compare_at_price,
    variants: colors,
    sizeGuide: p.size_guide === "auto" ? primary?.size_guide ?? "tshirt" : p.size_guide,
    customSizes: p.custom_sizes ?? [],
  };
}

export const variantsOf = (p) => p.variants;
export const sizesOf = (p) => p.sizes ?? [];

export function sizeAvailable(p, color, size) {
  if (!color?.ids?.[size]) return false;
  if (Object.prototype.hasOwnProperty.call(color.stock, size)) return color.stock[size] > 0;
  return true;
}

export function isSoldOut(p) {
  if (p.variants.length === 0) return true;
  return p.variants.every((c) => p.sizes.every((s) => !sizeAvailable(p, c, s)));
}

export function lowestPrice(p) {
  const all = p.variants.map((c) => c.price).filter((n) => typeof n === "number" && n > 0);
  if (all.length) return Math.min(...all);
  return typeof p.price === "number" && p.price > 0 ? p.price : null;
}

export const formatTaka = (n) => `৳${Math.round(n).toLocaleString("en-US")}`;

// ---------------- data loading (cached, shared across pages) ----------------
let cache = null;
let inflight = null;
const listeners = new Set();

export async function loadCatalog(force = false) {
  if (cache && !force) return cache;
  if (inflight && !force) return inflight;
  inflight = (async () => {
    // Local development only: VITE_DEMO_CATALOG=1 in .env.local shows the real catalogue
    // (from scripts/build-demo-catalog.py) instead of the dev database's test products.
    if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO_CATALOG === "1") {
      const demo = (await import("../dev/demo-catalog.json")).default;
      cache = demo;
      listeners.forEach((fn) => fn(demo));
      return demo;
    }
    const [{ data: collections, error: e1 }, { data: products, error: e2 }] = await Promise.all([
      supabase.from("collections").select("*").eq("published", true).order("sort_order"),
      supabase.from("products")
        .select("*, product_variants(*), product_collections(collection_id, position)")
        .eq("status", "active")
        .order("sort_order").order("created_at", { ascending: false }),
    ]);
    if (e1 || e2) throw e1 || e2;
    const result = { collections: collections ?? [], products: (products ?? []).map((p) => mapProduct(p, collections ?? [])) };
    cache = result;
    listeners.forEach((fn) => fn(result));
    return result;
  })().finally(() => { inflight = null; });
  return inflight;
}

export function useCatalog() {
  const [state, setState] = useState(cache ?? { collections: [], products: [] });
  const [loading, setLoading] = useState(!cache);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    listeners.add(setState);
    let alive = true;
    setError(null);
    loadCatalog(attempt > 0).then((r) => alive && setState(r))
      .catch((e) => { console.error(e); if (alive) setError(e); })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; listeners.delete(setState); };
  }, [attempt]);
  const retry = () => { setLoading(true); setAttempt((n) => n + 1); };
  return { ...state, loading, error, retry };
}

export function useProducts() {
  const { products, loading } = useCatalog();
  return { products, loading };
}

export function useProduct(slug) {
  const { products, loading } = useCatalog();
  return { product: products.find((p) => p.slug === slug), loading, all: products };
}
