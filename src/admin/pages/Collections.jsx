"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Tags, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { loadCatalog } from "../../lib/products";
import { Badge, Button, Card, Empty, Field, ImageDrop, Input, Modal, PageHeader, Select, Spinner, Textarea, Toggle, slugify } from "../ui";

const NEW = { title: "", handle: "", description: "", image_url: null, published: true, show_on_home: true, size_guide: "tshirt" };

export default function Collections() {
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);
  const [products, setProducts] = useState([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("collections").select("*, product_collections(product_id)").order("sort_order");
    if (error) toast.error(error.message);
    setRows(data ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const open = async (c) => {
    setEdit({ ...c });
    setProducts([]);
    if (c.id) {
      const { data } = await supabase.from("product_collections").select("position, product:products(id, title, status, colors)").eq("collection_id", c.id).order("position");
      setProducts((data ?? []).filter((x) => x.product));
    }
  };

  const move = async (i, dir) => {
    const list = [...rows];
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    setRows(list);
    await Promise.all(list.map((c, k) => supabase.from("collections").update({ sort_order: k }).eq("id", c.id)));
    loadCatalog(true).catch(() => {});
  };

  const save = async () => {
    if (!edit.title.trim()) return toast.error("Title is required.");
    setSaving(true);
    const { id, product_collections, created_at, ...row } = edit;
    row.handle = slugify(row.handle || row.title);
    const res = id ? await supabase.from("collections").update(row).eq("id", id) : await supabase.from("collections").insert({ ...row, sort_order: rows.length });
    if (!res.error && id && products.length) {
      await Promise.all(products.map((p, k) => supabase.from("product_collections").update({ position: k }).eq("collection_id", id).eq("product_id", p.product.id)));
    }
    setSaving(false);
    if (res.error) return toast.error(/duplicate/.test(res.error.message) ? "That handle is already used." : res.error.message);
    toast.success("Collection saved.");
    setEdit(null); load(); loadCatalog(true).catch(() => {});
  };

  const remove = async () => {
    if (!confirm(`Delete "${edit.title}"? Products stay, they're just removed from this collection.`)) return;
    const { error } = await supabase.from("collections").delete().eq("id", edit.id);
    if (error) return toast.error(error.message);
    setEdit(null); load();
  };

  const moveProduct = (i, dir) => setProducts((l) => { const n = [...l]; const j = i + dir; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n; });

  return (
    <>
      <PageHeader title="Collections" subtitle="Group products into categories. Their order here is the order on your store." actions={<Button variant="primary" onClick={() => open(NEW)}><Plus className="w-4 h-4" /> Create collection</Button>} />
      <Card pad={false}>
        {!rows ? <div className="py-16 grid place-items-center"><Spinner /></div> : rows.length === 0 ? <Empty icon={Tags} title="No collections yet" /> : (
          <div className="divide-y divide-[#1C1F24]">
            {rows.map((c, i) => (
              <div key={c.id} className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.03]">
                <div className="flex flex-col">
                  <button onClick={() => move(i, -1)} className="text-[#6E747E] hover:text-[#ECEEF1] text-xs leading-none">▲</button>
                  <button onClick={() => move(i, 1)} className="text-[#6E747E] hover:text-[#ECEEF1] text-xs leading-none">▼</button>
                </div>
                <div className="w-12 h-14 rounded-md bg-[#16181C] overflow-hidden shrink-0">{c.image_url && <img src={c.image_url} alt="" className="w-full h-full object-cover" />}</div>
                <button onClick={() => open(c)} className="flex-1 text-left min-w-0">
                  <p className="text-sm text-[#ECEEF1] hover:underline">{c.title}</p>
                  <p className="text-xs text-[#9AA0AA]">{c.product_collections.length} products · /shop?c={c.handle}</p>
                </button>
                {!c.published && <Badge>Hidden</Badge>}
                {c.show_on_home && c.published && <Badge tone="blue">On home page</Badge>}
              </div>
            ))}
          </div>
        )}
      </Card>

      {edit && (
        <Modal wide title={edit.id ? "Edit collection" : "Create collection"} onClose={() => setEdit(null)}
          footer={<>{edit.id && <Button variant="danger" className="mr-auto" onClick={remove}><Trash2 className="w-4 h-4" /></Button>}<Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" loading={saving} onClick={save}>Save</Button></>}>
          <Field label="Title"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value, handle: edit.id ? edit.handle : slugify(e.target.value) })} /></Field>
          <Field label="URL handle"><Input value={edit.handle} onChange={(e) => setEdit({ ...edit, handle: slugify(e.target.value) })} className="font-mono text-xs" /></Field>
          <Field label="Description"><Textarea value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} className="min-h-[70px]" /></Field>
          <Field label="Cover image" hint="Shown on the home page tile. If empty, the first product photo is used.">
            <div className="flex items-center gap-3">
              {edit.image_url && <img src={edit.image_url} alt="" className="w-16 h-20 object-cover rounded-md" />}
              <ImageDrop compact multiple={false} folder="collections" label={edit.image_url ? "Replace" : "Upload"} onUploaded={([u]) => setEdit({ ...edit, image_url: u })} />
              {edit.image_url && <Button size="sm" variant="ghost" onClick={() => setEdit({ ...edit, image_url: null })}>Remove</Button>}
            </div>
          </Field>
          <Field label="Default size guide"><Select value={edit.size_guide} onChange={(e) => setEdit({ ...edit, size_guide: e.target.value })}><option value="tshirt">T-shirt</option><option value="pants">Pants</option></Select></Field>
          <Toggle checked={edit.published} onChange={(v) => setEdit({ ...edit, published: v })} label="Visible on store" />
          <Toggle checked={edit.show_on_home} onChange={(v) => setEdit({ ...edit, show_on_home: v })} label="Show on home page" hint="In the “Pick your poison” grid." />
          {products.length > 0 && (
            <Field label={`Products (${products.length}) · order in this collection`}>
              <div className="rounded-lg border border-[#24272D] divide-y divide-[#1C1F24] max-h-64 overflow-y-auto">
                {products.map((x, i) => (
                  <div key={x.product.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                    <span className="text-[#6E747E] w-5">{i + 1}</span>
                    <span className="flex-1 truncate text-[#ECEEF1]">{x.product.title}</span>
                    {x.product.status !== "active" && <Badge>{x.product.status}</Badge>}
                    <button onClick={() => moveProduct(i, -1)} className="px-1 text-[#9AA0AA] hover:text-[#ECEEF1]">↑</button>
                    <button onClick={() => moveProduct(i, 1)} className="px-1 text-[#9AA0AA] hover:text-[#ECEEF1]">↓</button>
                  </div>
                ))}
              </div>
            </Field>
          )}
        </Modal>
      )}
    </>
  );
}
