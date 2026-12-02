import { supabase } from "../lib/supabase";

/**
 * Writes a product the way the full editor does: product row, the colour × size variant grid
 * (upsert + delete combos that no longer exist), and collection links.
 * Validation stays with the caller. Throws the Supabase error. Returns the product id.
 *   product   — products row (no id for new; id for existing)
 *   variants  — [{color_id, size, sku?, price?, stock?}]
 *   collectionIds — collection ids the product should be in
 *   prev      — {variants:[{id,color_id,size}], collectionIds} as last saved (omit for new)
 */
export async function saveProduct({ product, variants, collectionIds, prev = { variants: [], collectionIds: [] } }) {
  const { id, created_at: _c, updated_at: _u, ...row } = product;
  let pid = id;
  if (!pid) {
    const { data, error } = await supabase.from("products").insert(row).select("id").single();
    if (error) throw error;
    pid = data.id;
  } else {
    const { error } = await supabase.from("products").update(row).eq("id", pid);
    if (error) throw error;
  }

  const rows = variants.map((v) => ({ product_id: pid, color_id: v.color_id, size: v.size, sku: v.sku || null, price: v.price ?? null, stock: v.stock ?? null }));
  if (rows.length) {
    const { error } = await supabase.from("product_variants").upsert(rows, { onConflict: "product_id,color_id,size" });
    if (error) throw error;
  }
  const keep = new Set(rows.map((r) => `${r.color_id}|${r.size}`));
  const stale = prev.variants.filter((v) => !keep.has(`${v.color_id}|${v.size}`)).map((v) => v.id);
  if (stale.length) await supabase.from("product_variants").delete().in("id", stale);

  const add = collectionIds.filter((c) => !prev.collectionIds.includes(c));
  const rem = prev.collectionIds.filter((c) => !collectionIds.includes(c));
  if (add.length) await supabase.from("product_collections").insert(add.map((c) => ({ product_id: pid, collection_id: c, position: 9999 })));
  if (rem.length) await supabase.from("product_collections").delete().eq("product_id", pid).in("collection_id", rem);
  return pid;
}
