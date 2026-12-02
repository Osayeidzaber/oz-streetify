"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "@/lib/router";
import { motion } from "framer-motion";
import { ArrowLeft, Camera, Copy, Download, GripVertical, Package, Plus, Search, Star, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { loadCatalog } from "../../lib/products";
import { cn } from "../../lib/utils";
import { BASE } from "../AdminApp";
import { saveProduct } from "../productSave";
import BulkEdit from "./BulkEdit";
import HoldButton from "../../components/reactbits/HoldButton";
import {
  Badge, Button, Card, Empty, Field, ImageDrop, Input, Modal, NumberInput, PageHeader, RowsEditor, SaveBar, Select,
  Segmented, Spinner, Textarea, slugify, tk, useDirty,
} from "../ui";

const STATUS_TONE = { active: "green", draft: "gray", archived: "red" };
const rid = () => Math.random().toString(36).slice(2, 8);

// ------------------------------------------------------------------ list
export function Products() {
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [collections, setCollections] = useState([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [col, setCol] = useState("all");
  const [sel, setSel] = useState(new Set());
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    const [{ data: p, error }, { data: c }] = await Promise.all([
      supabase.from("products").select("*, product_variants(id, price, stock), product_collections(collection_id)").order("sort_order").order("created_at", { ascending: false }),
      supabase.from("collections").select("id, title").order("sort_order"),
    ]);
    if (error) toast.error(error.message);
    setRows(p ?? []); setCollections(c ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => (rows ?? []).filter((p) =>
    (status === "all" || p.status === status) &&
    (col === "all" || p.product_collections.some((pc) => pc.collection_id === col)) &&
    (!q || `${p.title} ${p.handle} ${(p.tags ?? []).join(" ")}`.toLowerCase().includes(q.toLowerCase()))), [rows, status, col, q]);

  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const bulk = async (patch) => {
    const { error } = await supabase.from("products").update(patch).in("id", [...sel]);
    if (error) return toast.error(error.message);
    toast.success(`${sel.size} product${sel.size > 1 ? "s" : ""} updated.`);
    setSel(new Set()); load(); loadCatalog(true).catch(() => {});
  };
  const bulkDelete = async (held) => {
    if (held !== true && !confirm(`Delete ${sel.size} product(s) forever? Past orders keep their details.`)) return;
    const { error } = await supabase.from("products").delete().in("id", [...sel]);
    if (error) return toast.error(error.message);
    setSel(new Set()); load();
  };

  const exportCsv = async () => {
    const { data } = await supabase.from("product_variants").select("sku, size, color_id, price, stock, product:products(handle, title, status, price, colors)");
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [["handle", "title", "status", "color", "size", "sku", "price", "stock"].join(",")];
    for (const v of data ?? []) {
      const c = (v.product.colors ?? []).find((x) => x.id === v.color_id);
      lines.push([v.product.handle, v.product.title, v.product.status, c?.name, v.size, v.sku, v.price ?? c?.price ?? v.product.price, v.stock].map(esc).join(","));
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = "inventory.csv"; a.click();
  };

  return (
    <>
      <PageHeader title="Products" actions={<>
        <Button onClick={exportCsv}><Download className="w-4 h-4" /> Export</Button>
        <Button onClick={() => setImporting(true)}><Upload className="w-4 h-4" /> Import stock</Button>
        <Button onClick={() => navigate(`${BASE}/products/new`)}><Plus className="w-4 h-4" /> Full form</Button>
        <Button variant="primary" onClick={() => navigate(`${BASE}/products/quick`)}><Camera className="w-4 h-4" /> Quick add</Button>
      </>} />
      <BulkEdit open={editing} onOpenChange={setEditing} products={(rows ?? []).filter((p) => sel.has(p.id))} collections={collections} onDone={() => { setSel(new Set()); load(); }} />
      <motion.button type="button" onClick={() => navigate(`${BASE}/products/quick`)} aria-label="Quick add a product"
        initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 320, damping: 22, delay: 0.2 }} whileTap={{ scale: 0.9 }}
        className="md:hidden fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 w-16 h-16 rounded-full grid place-items-center text-[#0a0b0c] shadow-[inset_0_1px_#fff9,0_14px_34px_-10px_#000]"
        style={{ background: "linear-gradient(#f4f5f7,#aeb3b8)" }}>
        <Plus className="w-7 h-7" strokeWidth={2.2} />
      </motion.button>
      <Card pad={false}>
        <div className="flex flex-wrap gap-2 p-3 border-b border-[#24272D]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6E747E]" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="pl-9" />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36"><option value="all">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></Select>
          <Select value={col} onChange={(e) => setCol(e.target.value)} className="w-44"><option value="all">All collections</option>{collections.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select>
        </div>
        {sel.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 px-4 py-2 bg-white/[0.04] border-b border-[#24272D] text-sm">
            <span className="text-[#ECEEF1] mr-2">{sel.size} selected</span>
            <Button size="sm" variant="primary" onClick={() => setEditing(true)}>Edit…</Button>
            <Button size="sm" onClick={() => bulk({ status: "active" })}>Set active</Button>
            <Button size="sm" onClick={() => bulk({ status: "draft" })}>Set draft</Button>
            <Button size="sm" onClick={() => bulk({ status: "archived" })}>Archive</Button>
            <HoldButton size="sm" radius={10} holdTime={1500} backgroundColor="#241214" fillColor="#ff6b6b" textColor="#FF8A8A" doneLabel="Deleted" onHold={() => bulkDelete(true)}>Hold to delete</HoldButton>
          </div>
        )}
        {!rows ? <div className="py-16 grid place-items-center"><Spinner /></div>
          : shown.length === 0 ? <Empty icon={Package} title={rows.length ? "No products match" : "Add your first product"} body={rows.length ? "Try a different filter." : "Products you add show up in your store once they're Active."}
              action={!rows.length && <Button variant="primary" onClick={() => navigate(`${BASE}/products/new`)}>Add product</Button>} />
          : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-[#9AA0AA]"><tr className="border-b border-[#24272D]">
                  <th className="px-4 py-2.5 w-8"><input type="checkbox" checked={sel.size === shown.length} onChange={() => setSel(sel.size === shown.length ? new Set() : new Set(shown.map((p) => p.id)))} className="accent-white" /></th>
                  {["Product", "Status", "Inventory", "Price", "Collections"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}
                </tr></thead>
                <tbody>
                  {shown.map((p) => {
                    const tracked = p.product_variants.filter((v) => v.stock != null);
                    const stock = tracked.reduce((n, v) => n + v.stock, 0);
                    const img = p.colors?.[0]?.images?.[0];
                    return (
                      <tr key={p.id} className="border-b border-[#1C1F24] hover:bg-white/[0.03]">
                        <td className="px-4 py-3"><input type="checkbox" checked={sel.has(p.id)} onChange={() => toggle(p.id)} className="accent-white" /></td>
                        <td className="px-4 py-3">
                          <Link to={`${BASE}/products/${p.id}`} className="flex items-center gap-3 group">
                            <div className="w-10 h-12 rounded-md bg-[#16181C] overflow-hidden shrink-0">{img && <img src={img} alt="" className="w-full h-full object-cover" />}</div>
                            <div className="min-w-0"><p className="text-[#ECEEF1] group-hover:underline truncate">{p.title}</p><p className="text-xs text-[#6E747E]">{p.colors?.length ?? 0} colors · {p.sizes?.length ?? 0} sizes</p></div>
                          </Link>
                        </td>
                        <td className="px-4 py-3"><Badge tone={STATUS_TONE[p.status]}>{p.status}</Badge></td>
                        <td className={cn("px-4 py-3", tracked.length && stock === 0 ? "text-red-300" : "text-[#9AA0AA]")}>
                          {tracked.length ? `${stock} in stock${tracked.length < p.product_variants.length ? " + untracked" : ""}` : "Not tracked"}
                        </td>
                        <td className="px-4 py-3 font-mono text-[#9AA0AA]">{p.price ? tk(p.price) : "—"}</td>
                        <td className="px-4 py-3 text-xs text-[#9AA0AA]">{p.product_collections.map((pc) => collections.find((c) => c.id === pc.collection_id)?.title).filter(Boolean).join(", ") || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      </Card>
      {importing && <ImportStock onClose={() => { setImporting(false); load(); }} />}
    </>
  );
}

/** CSV stock/price import: matches rows by SKU, or handle + color + size. */
function ImportStock({ onClose }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async () => {
    const lines = text.trim().split(/\r?\n/).map((l) => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"').trim()));
    const head = lines.shift()?.map((h) => h.toLowerCase());
    if (!head?.includes("stock") && !head?.includes("price")) return toast.error("CSV needs a header row with stock and/or price columns.");
    const idx = (k) => head.indexOf(k);
    setBusy(true);
    const { data: variants } = await supabase.from("product_variants").select("id, sku, size, color_id, product:products(handle, colors)");
    let ok = 0, miss = 0;
    for (const row of lines) {
      const get = (k) => (idx(k) >= 0 ? row[idx(k)] : undefined);
      const v = variants.find((x) => (get("sku") && x.sku === get("sku")) ||
        (x.product.handle === get("handle") && x.size === get("size") && (x.product.colors ?? []).find((c) => c.id === x.color_id)?.name === get("color")));
      if (!v) { miss++; continue; }
      const patch = {};
      if (get("stock") !== undefined) patch.stock = get("stock") === "" ? null : Math.max(0, parseInt(get("stock"), 10) || 0);
      if (get("price") !== undefined && get("price") !== "") patch.price = parseInt(get("price"), 10) || null;
      const { error } = await supabase.from("product_variants").update(patch).eq("id", v.id);
      error ? miss++ : ok++;
    }
    setBusy(false);
    toast.success(`Updated ${ok} variant${ok === 1 ? "" : "s"}${miss ? `, ${miss} not matched` : ""}.`);
    onClose();
  };
  return (
    <Modal wide title="Import stock & prices" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={run} disabled={!text.trim()}>Import</Button></>}>
      <p className="text-sm text-[#9AA0AA]">Paste a CSV (Export gives you the right format). Rows match by <b>sku</b>, or by <b>handle + color + size</b>. Leave stock empty to stop tracking.</p>
      <input type="file" accept=".csv,text/csv" onChange={async (e) => setText(await e.target.files[0]?.text() ?? "")} className="text-xs text-[#9AA0AA]" />
      <Textarea value={text} onChange={(e) => setText(e.target.value)} className="font-mono text-xs min-h-[200px]" placeholder={"handle,title,status,color,size,sku,price,stock\nchrome-tee,Chrome Tee,active,Black,M,,1290,12"} />
    </Modal>
  );
}

// ------------------------------------------------------------------ editor
const EMPTY = {
  title: "", handle: "", description: "", status: "draft", badge: "", price: null, compare_at_price: null,
  details: { gsm: "", fabric: "", print: "", fit: "", fit_notes: "" },
  colors: [], sizes: ["M", "L", "XL"], size_guide: "auto", custom_sizes: [], tags: [],
};

export function ProductEdit() {
  const { id } = useParams();
  const isNew = id === "new";
  const navigate = useNavigate();
  const [p, setP] = useState(null);
  const [saved, setSaved] = useState(null);
  const [variants, setVariants] = useState([]);   // [{id?, color_id, size, sku, price, stock}]
  const [savedVariants, setSavedVariants] = useState([]);
  const [cols, setCols] = useState([]);           // collection ids
  const [savedCols, setSavedCols] = useState([]);
  const [allCols, setAllCols] = useState([]);
  const [saving, setSaving] = useState(false);
  const handleTouched = useRef(!isNew);

  const load = useCallback(async () => {
    const { data: c } = await supabase.from("collections").select("id, title").order("sort_order");
    setAllCols(c ?? []);
    if (isNew) { setP(EMPTY); setSaved(EMPTY); setVariants([]); setSavedVariants([]); setCols([]); setSavedCols([]); return; }
    const { data, error } = await supabase.from("products").select("*, product_variants(*), product_collections(collection_id)").eq("id", id).maybeSingle();
    if (error || !data) { setP(false); return; }
    const { product_variants: pv, product_collections: pc, ...rest } = data;
    const base = { ...EMPTY, ...rest, details: { ...EMPTY.details, ...(rest.details ?? {}) } };
    setP(base); setSaved(base);
    setVariants(pv); setSavedVariants(pv);
    const ids = pc.map((x) => x.collection_id); setCols(ids); setSavedCols(ids);
  }, [id, isNew]);
  useEffect(() => { load(); }, [load]);

  const dirty = useDirty({ p, variants, cols }, { p: saved, variants: savedVariants, cols: savedCols });
  const set = (k, v) => setP((o) => ({ ...o, [k]: v }));
  const setD = (k, v) => setP((o) => ({ ...o, details: { ...o.details, [k]: v } }));

  // keep the variant grid in sync with colors × sizes
  const grid = useMemo(() => {
    if (!p) return [];
    const out = [];
    for (const c of p.colors) for (const s of p.sizes) {
      out.push(variants.find((v) => v.color_id === c.id && v.size === s) ?? { color_id: c.id, size: s, sku: "", price: null, stock: null });
    }
    return out;
  }, [p, variants]);
  const setVariant = (color_id, size, patch) => setVariants((vs) => {
    const i = vs.findIndex((v) => v.color_id === color_id && v.size === size);
    if (i >= 0) return vs.map((v, j) => (j === i ? { ...v, ...patch } : v));
    return [...vs, { color_id, size, sku: "", price: null, stock: null, ...patch }];
  });

  const save = async () => {
    if (!p.title.trim()) return toast.error("Title is required.");
    const handle = slugify(p.handle || p.title);
    if (!handle) return toast.error("Add a URL handle.");
    if (p.status === "active" && p.colors.length === 0) return toast.error("Add at least one color before making the product active.");
    if (p.status === "active" && p.sizes.length === 0) return toast.error("Add at least one size before making the product active.");
    if (p.colors.some((c) => !c.name.trim())) return toast.error("Every color needs a name.");
    setSaving(true);
    try {
      const row = { ...p, handle };
      row.details = Object.fromEntries(Object.entries(p.details).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]));
      if (isNew) delete row.id;
      const pid = await saveProduct({ product: row, variants: grid, collectionIds: cols, prev: isNew ? undefined : { variants: savedVariants, collectionIds: savedCols } });

      toast.success(isNew ? "Product created." : "Product saved.");
      loadCatalog(true).catch(() => {});
      if (isNew) navigate(`${BASE}/products/${pid}`, { replace: true }); else await load();
    } catch (e) {
      toast.error(/duplicate key.*handle/.test(e.message) ? "That URL handle is already used by another product." : e.message);
    } finally { setSaving(false); }
  };

  const duplicate = async () => {
    const copy = { ...p, title: `${p.title} (copy)`, handle: `${p.handle}-copy-${rid()}`, status: "draft" };
    delete copy.id; delete copy.created_at; delete copy.updated_at;
    const { data, error } = await supabase.from("products").insert(copy).select("id").single();
    if (error) return toast.error(error.message);
    await supabase.from("product_variants").insert(variants.map(({ id: _, product_id, ...v }) => ({ ...v, product_id: data.id, stock: null, sku: null })));
    if (cols.length) await supabase.from("product_collections").insert(cols.map((c) => ({ product_id: data.id, collection_id: c })));
    toast.success("Duplicated as draft.");
    navigate(`${BASE}/products/${data.id}`);
  };
  const remove = async () => {
    if (!confirm(`Delete "${p.title}" forever? Past orders keep their details. Archive instead if you might sell it again.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) return toast.error(error.message);
    toast.success("Deleted."); navigate(`${BASE}/products`);
  };

  if (p === null) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  if (p === false) return <Empty title="Product not found" action={<Link to={`${BASE}/products`}><Button>Back</Button></Link>} />;

  const back = <Link to={`${BASE}/products`} className="inline-flex items-center gap-1 text-xs text-[#9AA0AA] hover:text-[#ECEEF1] mb-2"><ArrowLeft className="w-3.5 h-3.5" /> Products</Link>;

  return (
    <>
      <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={() => { setP(saved); setVariants(savedVariants); setCols(savedCols); }} />
      <PageHeader back={back} title={<span className="inline-flex items-center gap-2.5">{isNew ? "Add product" : p.title || "Untitled"}{!isNew && <Badge tone={STATUS_TONE[saved?.status ?? p.status]}>{(saved?.status ?? p.status).replace(/^./, (c) => c.toUpperCase())}</Badge>}</span>}
        actions={!isNew && <>
          {p.status === "active" && <a href={`/product/${p.handle}`} target="_blank" rel="noreferrer"><Button>View</Button></a>}
          <Button onClick={duplicate}><Copy className="w-4 h-4" /> Duplicate</Button>
          <Button variant="primary" loading={saving} onClick={save} disabled={!dirty}>Save</Button>
        </>} />

      <div className="grid xl:grid-cols-[minmax(0,1fr)_320px] gap-5">
        <div className="space-y-5">
          <Card>
            <div className="space-y-4">
              <Field label="Title"><Input value={p.title} onChange={(e) => { set("title", e.target.value); if (!handleTouched.current) set("handle", slugify(e.target.value)); }} placeholder="Chrome Logo Tee" /></Field>
              <Field label="Description"><Textarea value={p.description} onChange={(e) => set("description", e.target.value)} className="min-h-[140px]" /></Field>
            </div>
          </Card>

          <ColorsCard p={p} set={set} />

          <Card title="Sizes">
            <SizePicker sizes={p.sizes} onChange={(s) => set("sizes", s)} />
          </Card>

          <Card title="Pricing">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Price" hint="Default price for every color and size. Override per color or per variant below."><NumberInput prefix="৳" value={p.price} onChange={(v) => set("price", v)} /></Field>
              <Field label="Compare-at price" hint="Shown crossed out to signal a sale."><NumberInput prefix="৳" value={p.compare_at_price} onChange={(v) => set("compare_at_price", v)} /></Field>
            </div>
            {p.price > 0 && p.compare_at_price > p.price && (
              <div className="mt-4 flex justify-between text-[13px] px-3 py-2.5 rounded-[10px] bg-[#102318] text-[#4ADE80]">
                <span>Customer saves {tk(p.compare_at_price - p.price)}</span><b>{Math.round((1 - p.price / p.compare_at_price) * 100)}%</b>
              </div>
            )}
          </Card>

          <Card title="Inventory & variants" actions={grid.length > 0 && <BulkStock onApply={(stock) => grid.forEach((v) => setVariant(v.color_id, v.size, { stock }))} />}>
            {grid.length === 0 ? <p className="text-sm text-[#9AA0AA]">Add at least one color and one size to create variants.</p> : (
              <div className="overflow-x-auto -mx-5">
                <table className="w-full text-sm min-w-[560px]">
                  <thead className="text-left text-xs text-[#9AA0AA] bg-[#101215]"><tr>
                    <th className="px-5 py-2.5 font-medium">Variant</th><th className="px-2 py-2 font-medium w-28">Price</th><th className="px-2 py-2 font-medium w-48">Stock</th><th className="px-5 py-2 font-medium w-40">SKU</th>
                  </tr></thead>
                  <tbody>
                    {grid.map((v) => {
                      const c = p.colors.find((x) => x.id === v.color_id);
                      return (
                        <tr key={`${v.color_id}-${v.size}`} className="border-b border-[#1C1F24]">
                          <td className="px-5 py-2"><span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-full border border-white/20" style={{ background: c?.hex }} />{c?.name || "—"} / <b className="font-mono">{v.size}</b></span></td>
                          <td className="px-2 py-2"><NumberInput value={v.price} onChange={(x) => setVariant(v.color_id, v.size, { price: x })} placeholder={String(c?.price ?? p.price ?? "")} className="py-1.5" /></td>
                          <td className="px-2 py-2">
                            <div className="flex items-center gap-2">
                              <div className="w-24"><NumberInput min={0} value={v.stock} onChange={(x) => setVariant(v.color_id, v.size, { stock: x == null ? null : Math.max(0, x) })} placeholder="∞" className={cn("py-1.5", v.stock === 0 && "border-[#5A2328]")} /></div>
                              {v.stock === 0 && <Badge tone="red">Sold out</Badge>}
                              {v.stock > 0 && v.stock <= 3 && <Badge tone="yellow">Low</Badge>}
                            </div>
                          </td>
                          <td className="px-5 py-2"><Input value={v.sku ?? ""} onChange={(e) => setVariant(v.color_id, v.size, { sku: e.target.value })} className="py-1.5 font-mono text-xs" /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-[11px] text-[#6E747E] mt-3">Leave stock empty (∞) to not track it. Stock goes down automatically when an order is placed and back up if it's cancelled.</p>
          </Card>

          <Card title="Product details">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Weight / GSM"><Input value={p.details.gsm} onChange={(e) => setD("gsm", e.target.value)} placeholder="250 GSM" /></Field>
              <Field label="Print"><Input value={p.details.print} onChange={(e) => setD("print", e.target.value)} placeholder="DTF" /></Field>
              <Field label="Fabric"><Input value={p.details.fabric} onChange={(e) => setD("fabric", e.target.value)} placeholder="100% cotton" /></Field>
              <Field label="Fit"><Input value={p.details.fit} onChange={(e) => setD("fit", e.target.value)} placeholder="Oversized drop shoulder" /></Field>
            </div>
            <Field label="Fit notes" className="mt-4"><Textarea value={p.details.fit_notes} onChange={(e) => setD("fit_notes", e.target.value)} className="min-h-[70px]" /></Field>
          </Card>

          <Card title="Size guide">
            <Select value={p.size_guide} onChange={(e) => set("size_guide", e.target.value)} className="max-w-xs">
              <option value="auto">Use the collection's guide</option><option value="tshirt">T-shirt guide</option><option value="pants">Pants guide</option><option value="custom">Custom for this product</option>
            </Select>
            {p.size_guide === "custom" && (
              <div className="mt-4">
                <RowsEditor rows={p.custom_sizes} onChange={(r) => set("custom_sizes", r)} addLabel="Add size"
                  columns={[{ key: "size", label: "Size" }, { key: "waist", label: "Waist" }, { key: "length", label: "Length" }, { key: "legOpening", label: "Leg opening" }]} />
              </div>
            )}
            <p className="text-[11px] text-[#6E747E] mt-3">Edit the shared T-shirt and pants guides in Settings → Storefront.</p>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Status">
            <Segmented className="w-full" value={p.status} onChange={(v) => set("status", v)} options={[["active", "Active"], ["draft", "Draft"], ["archived", "Archived"]]} />
            <p className="text-xs text-[#9AA0AA] mt-2.5">Only Active products show in your store.</p>
          </Card>
          <Card title="Organization">
            <Field label="Collections">
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {allCols.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-sm text-[#ECEEF1] cursor-pointer">
                    <input type="checkbox" className="accent-white" checked={cols.includes(c.id)} onChange={() => setCols((x) => (x.includes(c.id) ? x.filter((y) => y !== c.id) : [...x, c.id]))} /> {c.title}
                  </label>
                ))}
              </div>
            </Field>
            <p className="text-[11px] text-[#6E747E] mt-2">The first collection is shown as the product's category.</p>
            <Field label="Badge" className="mt-4">
              <Select value={p.badge} onChange={(e) => set("badge", e.target.value)}><option value="">None</option><option value="new">New</option><option value="limited">Limited</option><option value="pre-order">Pre-order</option></Select>
            </Field>
            <Field label="Tags" className="mt-4" hint="Comma separated. Used for search."><Input value={p.tags.join(", ")} onChange={(e) => set("tags", e.target.value.split(",").map((t) => t.trim()).filter(Boolean))} /></Field>
          </Card>
          <Card title="Search & URL">
            <Field label="URL handle" hint={`streetifybd.com/product/${p.handle || "…"}`}>
              <Input value={p.handle} onChange={(e) => { handleTouched.current = true; set("handle", slugify(e.target.value)); }} className="font-mono text-xs" />
            </Field>
          </Card>
          {!isNew && <Button variant="danger" className="w-full" onClick={remove}><Trash2 className="w-4 h-4" /> Delete product</Button>}
        </div>
      </div>
    </>
  );
}

function BulkStock({ onApply }) {
  const [v, setV] = useState(null);
  return (
    <div className="flex items-center gap-2">
      <div className="w-24"><NumberInput value={v} onChange={setV} placeholder="Stock" className="py-1.5 text-xs" /></div>
      <Button size="sm" onClick={() => onApply(v)}>Set all</Button>
    </div>
  );
}

function SizePicker({ sizes, onChange }) {
  const [v, setV] = useState("");
  const presets = [["XS", "S", "M", "L", "XL", "XXL"], ["28", "30", "32", "34", "36", "38"]];
  const add = (s) => { const t = s.trim().toUpperCase(); if (t && !sizes.includes(t)) onChange([...sizes, t]); };
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-3">
        {sizes.map((s, i) => (
          <span key={s} className="inline-flex items-center gap-1 rounded-full border border-white/15 pl-3 pr-1 py-1 text-sm font-mono">
            {s}
            {i > 0 && <button type="button" title="Move left" onClick={() => { const n = [...sizes]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; onChange(n); }} className="px-1 text-[#9AA0AA] hover:text-[#ECEEF1]">‹</button>}
            <button type="button" onClick={() => onChange(sizes.filter((x) => x !== s))} className="px-1 text-[#9AA0AA] hover:text-red-300">×</button>
          </span>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(v); setV(""); } }} placeholder="Add size, press Enter" className="max-w-[200px]" />
        {presets.map((set) => <Button key={set[0]} size="sm" onClick={() => onChange([...new Set([...sizes, ...set])])}>+ {set[0]}–{set[set.length - 1]}</Button>)}
      </div>
      <p className="text-[11px] text-[#6E747E] mt-2">Removing a size deletes its variants (and their stock) when you save.</p>
    </div>
  );
}

function ColorsCard({ p, set }) {
  const [drag, setDrag] = useState(null);
  const update = (i, patch) => set("colors", p.colors.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <Card title="Colors & media" actions={<Button size="sm" onClick={() => set("colors", [...p.colors, { id: rid(), name: "", hex: "#111111", swatch: null, images: [], price: null }])}><Plus className="w-3.5 h-3.5" /> Add color</Button>}>
      {p.colors.length === 0 && <p className="text-sm text-[#9AA0AA]">Add a color to upload photos. Each color has its own photos and can have its own price.</p>}
      <div className="space-y-4">
        {p.colors.map((c, i) => (
          <div key={c.id} className="rounded-lg border border-[#24272D] p-4 space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <input type="color" value={c.hex} onChange={(e) => update(i, { hex: e.target.value })} className="h-10 w-10 rounded-md bg-transparent border border-white/15 cursor-pointer" title="Swatch color" />
              <Field label="Color name" className="flex-1 min-w-[150px]"><Input value={c.name} onChange={(e) => update(i, { name: e.target.value })} placeholder="Vintage Black" /></Field>
              <Field label="Color price (optional)" className="w-40"><NumberInput prefix="৳" value={c.price} onChange={(v) => update(i, { price: v })} placeholder={String(p.price ?? "")} /></Field>
              <div className="flex gap-1 pb-0.5">
                {i > 0 && <Button size="sm" title="Move up" onClick={() => { const n = [...p.colors]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set("colors", n); }}>↑</Button>}
                <Button size="sm" variant="danger" title="Remove color" onClick={() => confirm(`Remove ${c.name || "this color"} and its variants?`) && set("colors", p.colors.filter((_, j) => j !== i))}><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {c.images.map((src, k) => (
                <div key={src} draggable onDragStart={() => setDrag({ i, k })} onDragOver={(e) => e.preventDefault()}
                  onDrop={() => { if (drag?.i !== i) return; const imgs = [...c.images]; const [m] = imgs.splice(drag.k, 1); imgs.splice(k, 0, m); update(i, { images: imgs }); setDrag(null); }}
                  className="relative group aspect-[4/5] rounded-md overflow-hidden border border-[#24272D] bg-[#16181C] cursor-grab">
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  {k === 0 && <span className="absolute top-1 left-1 text-[9px] px-1.5 py-0.5 rounded bg-bone text-ink font-semibold">Main</span>}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between p-1 bg-black/60 opacity-0 group-hover:opacity-100 transition">
                    {k > 0 ? <button title="Make main" onClick={() => update(i, { images: [src, ...c.images.filter((x) => x !== src)] })} className="p-1 hover:text-amber-200"><Star className="w-3 h-3" /></button> : <GripVertical className="w-3 h-3 m-1 text-[#9AA0AA]" />}
                    <button title="Remove" onClick={() => update(i, { images: c.images.filter((x) => x !== src) })} className="p-1 hover:text-red-300"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
              <ImageDrop className="aspect-[4/5]" label="Add" onUploaded={(urls) => update(i, { images: [...c.images, ...urls] })} />
            </div>
            <div className="flex items-center gap-3">
              {c.swatch && <span className="w-7 h-7 rounded-full border border-white/20 bg-cover bg-center" style={{ backgroundImage: `url(${c.swatch})` }} />}
              <ImageDrop compact multiple={false} folder="swatches" label={c.swatch ? "Replace swatch image" : "Swatch image (optional)"} onUploaded={([u]) => update(i, { swatch: u })} />
              {c.swatch && <Button size="sm" variant="ghost" onClick={() => update(i, { swatch: null })}>Remove</Button>}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
