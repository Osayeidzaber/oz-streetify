"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, Reorder, motion } from "framer-motion";
import { Drawer } from "vaul";
import { ArrowLeft, Camera, Check, ImagePlus, Plus, RotateCw, X } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/lib/router";
import { supabase, uploadMedia } from "../../lib/supabase";
import { loadCatalog } from "../../lib/products";
import { colorHex, uniqueHandle } from "../../../shared/admin/quick.js";
import { BASE } from "../AdminApp";
import { resizeImage } from "../imageResize";
import { saveProduct } from "../productSave";
import { Chip, ChromeHeading, EASE, Label, Pill, fieldCls, rise } from "../chrome";

const SIZES = ["M", "L", "XL", "XXL"];
const BADGES = [["new", "New"], ["limited", "Limited"], ["pre-order", "Pre-order"]];
const MAX = 4;
const LS = "sfy-qa-collection";
const ls = { get: () => { try { return localStorage.getItem(LS) || ""; } catch { return ""; } }, set: (v) => { try { localStorage.setItem(LS, v); } catch { /* private mode */ } } };
const pid = () => Math.random().toString(36).slice(2, 9);

/** Phone-first: snap photos, name, price, publish. One colour, standard sizes. */
export default function QuickAdd() {
  const [photos, setPhotos] = useState([]);      // [{id, preview, url?, state: uploading|done|error, file}]
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [was, setWas] = useState("");
  const [color, setColor] = useState("Black");
  const [sizes, setSizes] = useState(SIZES);
  const [extra, setExtra] = useState("");
  const [stock, setStock] = useState("");
  const [cols, setCols] = useState([]);
  const [col, setCol] = useState("");
  const [badge, setBadge] = useState("");
  const [details, setDetails] = useState({ gsm: "", print: "", fit: "" });
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [saving, setSaving] = useState("");
  const [last, setLast] = useState(null);         // {id, title, image}
  const taken = useRef(new Set());
  const cam = useRef(null), gal = useRef(null);

  useEffect(() => {
    setCol(ls.get());
    (async () => {
      const [{ data: c }, { data: h }, { data: newest }] = await Promise.all([
        supabase.from("collections").select("id, title").order("sort_order"),
        supabase.from("products").select("handle"),
        supabase.from("products").select("details").order("created_at", { ascending: false }).limit(1),
      ]);
      setCols(c ?? []);
      taken.current = new Set((h ?? []).map((x) => x.handle));
      const d = newest?.[0]?.details ?? {};
      setDetails({ gsm: d.gsm ?? "", print: d.print ?? "", fit: d.fit ?? "" });
    })();
  }, []);

  const upload = async (ph) => {
    setPhotos((ps) => ps.map((p) => (p.id === ph.id ? { ...p, state: "uploading" } : p)));
    try {
      const small = await resizeImage(ph.file);
      const [url] = await uploadMedia([small], "products");
      setPhotos((ps) => ps.map((p) => (p.id === ph.id ? { ...p, url, state: "done" } : p)));
    } catch {
      setPhotos((ps) => ps.map((p) => (p.id === ph.id ? { ...p, state: "error" } : p)));
    }
  };
  const pick = (files) => {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith("image/")).slice(0, MAX - photos.length);
    const added = list.map((file) => ({ id: pid(), file, preview: URL.createObjectURL(file), state: "uploading" }));
    setPhotos((ps) => [...ps, ...added]);
    added.forEach(upload);
    if (cam.current) cam.current.value = "";
    if (gal.current) gal.current.value = "";
  };
  const removePhoto = (id) => setPhotos((ps) => ps.filter((p) => p.id !== id));

  const busy = photos.some((p) => p.state !== "done");
  const ready = photos.length > 0 && !busy && title.trim() && Number(price) > 0 && sizes.length > 0 && color.trim();

  const save = async (status) => {
    if (busy) return toast.error("Wait for the photos to finish uploading.");
    if (!title.trim()) return toast.error("Add a name.");
    if (!(Number(price) > 0)) return toast.error("Add a price.");
    if (status === "active" && !photos.length) return toast.error("Add at least one photo to publish.");
    setSaving(status);
    try {
      const handle = uniqueHandle(title, taken.current);
      const images = photos.map((p) => p.url);
      const st = stock === "" ? null : Math.max(0, Math.round(Number(stock)));
      const product = {
        title: title.trim(), handle, status, badge, price: Math.round(Number(price)),
        compare_at_price: Number(was) > Number(price) ? Math.round(Number(was)) : null,
        description: "", details: Object.fromEntries(Object.entries(details).map(([k, v]) => [k, String(v).trim()])),
        sizes, size_guide: "auto", custom_sizes: [], tags: [],
        colors: [{ id: "c1", name: color.trim(), hex: colorHex(color), swatch: "", images, price: null }],
      };
      const id = await saveProduct({ product, variants: sizes.map((size) => ({ color_id: "c1", size, stock: st })), collectionIds: col ? [col] : [] });
      taken.current.add(handle);
      ls.set(col);
      setLast({ id, title: product.title, image: photos[0]?.preview, status });
      toast.success(status === "active" ? "Added and live." : "Saved as draft.");
      photos.forEach((p) => URL.revokeObjectURL(p.preview));
      setPhotos([]); setTitle(""); setPrice(""); setWas(""); setBadge("");
      loadCatalog(true).catch(() => {});
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      toast.error(e.message ?? "Couldn't save.");
    } finally { setSaving(""); }
  };

  const toggleSize = (s) => setSizes((xs) => (xs.includes(s) ? xs.filter((x) => x !== s) : [...xs, s]));
  const addSize = () => { const s = extra.trim().toUpperCase(); if (s && !sizes.includes(s)) setSizes((xs) => [...xs, s]); setExtra(""); };
  const detailLine = [details.gsm && `${String(details.gsm).replace(/gsm/i, "").trim()} GSM`, details.print, details.fit].filter(Boolean).join(" · ") || "Add GSM, print, fit";

  return (
    <MotionConfig reducedMotion="user">
      <div className="-mx-4 md:mx-0 px-4 md:px-0 pb-40 md:pb-16 max-w-[640px] text-[#ecedef]" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
        <motion.div {...rise(0)}>
          <Link to={`${BASE}/products`} className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[.2em] text-[#9aa0a6] hover:text-white min-h-11"><ArrowLeft className="w-4 h-4" /> Products</Link>
          <ChromeHeading accent="fast.">Add a piece</ChromeHeading>
          <p className="mt-2 text-[15px] text-[#9aa0a6]">Photos, name, price. Everything else is optional.</p>
        </motion.div>

        {/* last saved: chrome sheen sweeps across */}
        <AnimatePresence>
          {last && (
            <motion.div key={last.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.5, ease: EASE }} className="overflow-hidden">
              <div className="relative mt-6 flex items-center gap-3 border border-white/15 p-3 overflow-hidden">
                <motion.span aria-hidden className="absolute inset-0 pointer-events-none" initial={{ x: "-100%" }} animate={{ x: "100%" }} transition={{ duration: 1.1, ease: EASE }}
                  style={{ background: "linear-gradient(110deg,#0000 30%,#ffffff33 50%,#0000 70%)" }} />
                {last.image && <img src={last.image} alt="" className="w-12 h-14 object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm truncate"><Check className="inline w-4 h-4 mr-1" />{last.title}</p>
                  <p className="text-xs text-[#9aa0a6]">{last.status === "active" ? "Live on the store" : "Draft"}</p>
                </div>
                <Link to={`${BASE}/products/${last.id}`} className="text-xs uppercase tracking-[.16em] underline underline-offset-4 min-h-11 inline-flex items-center">Edit full details</Link>
                <button type="button" aria-label="Dismiss" onClick={() => setLast(null)} className="w-11 h-11 grid place-items-center text-[#9aa0a6]"><X className="w-4 h-4" /></button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* photos */}
        <motion.section {...rise(1)} className="mt-8">
          <Label>Photos · {photos.length}/{MAX} · first is the main one, drag to reorder</Label>
          <input ref={cam} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => pick(e.target.files)} />
          <input ref={gal} type="file" accept="image/*" multiple hidden onChange={(e) => pick(e.target.files)} />
          <Reorder.Group axis="x" values={photos} onReorder={setPhotos} className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            <AnimatePresence initial={false}>
              {photos.map((p, i) => (
                <Reorder.Item key={p.id} value={p} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.35, ease: EASE }}
                  className="relative shrink-0 w-[132px] aspect-[4/5] border border-white/20 bg-[#121316] overflow-hidden cursor-grab active:cursor-grabbing touch-pan-y">
                  <img src={p.preview} alt="" draggable={false} className={`w-full h-full object-cover transition-opacity ${p.state === "done" ? "opacity-100" : "opacity-50"}`} />
                  {i === 0 && <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[11px] uppercase tracking-[.14em] text-[#0a0b0c]" style={{ background: "linear-gradient(#f4f5f7,#aeb3b8)" }}>Main</span>}
                  {p.state === "uploading" && <motion.span className="absolute inset-x-0 bottom-0 h-1 bg-white/80 origin-left" initial={{ scaleX: 0 }} animate={{ scaleX: 0.9 }} transition={{ duration: 2.5, ease: "easeOut" }} />}
                  {p.state === "error" && (
                    <button type="button" onClick={() => upload(p)} className="absolute inset-0 grid place-items-center bg-black/60 text-xs uppercase tracking-[.14em]">
                      <span className="inline-flex items-center gap-1.5"><RotateCw className="w-4 h-4" /> Retry</span>
                    </button>
                  )}
                  <button type="button" aria-label="Remove photo" onClick={() => removePhoto(p.id)} className="absolute top-1 right-1 w-9 h-9 grid place-items-center rounded-full bg-black/70"><X className="w-4 h-4" /></button>
                </Reorder.Item>
              ))}
            </AnimatePresence>
            {photos.length < MAX && (
              <motion.div layout className="shrink-0 w-[132px] aspect-[4/5] grid grid-rows-2 gap-2">
                <button type="button" onClick={() => cam.current?.click()} className="border border-dashed border-white/30 hover:border-white grid place-items-center text-xs uppercase tracking-[.14em] gap-1">
                  <span className="grid place-items-center gap-1.5"><Camera className="w-5 h-5" />Camera</span>
                </button>
                <button type="button" onClick={() => gal.current?.click()} className="border border-dashed border-white/30 hover:border-white grid place-items-center text-xs uppercase tracking-[.14em]">
                  <span className="grid place-items-center gap-1.5"><ImagePlus className="w-5 h-5" />Gallery</span>
                </button>
              </motion.div>
            )}
          </Reorder.Group>
        </motion.section>

        <motion.section {...rise(2)} className="mt-8 grid gap-6">
          <label><Label>Name</Label>
            <input className={fieldCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Flywin Long Sleeve" autoCapitalize="words" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label><Label>Price ৳</Label>
              <input className={fieldCls} inputMode="numeric" pattern="[0-9]*" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} placeholder="1290" />
            </label>
            <label><Label>Was ৳ (optional)</Label>
              <input className={fieldCls} inputMode="numeric" pattern="[0-9]*" value={was} onChange={(e) => setWas(e.target.value.replace(/\D/g, ""))} placeholder="1590" />
            </label>
          </div>
          <label><Label>Colour</Label>
            <div className="flex items-center gap-3">
              <motion.span layout className="w-12 h-12 shrink-0 rounded-full border border-white/30" style={{ background: colorHex(color) }} />
              <input className={fieldCls} value={color} onChange={(e) => setColor(e.target.value)} placeholder="Black" />
            </div>
          </label>

          <div><Label>Sizes</Label>
            <div className="flex flex-wrap gap-2">
              {[...new Set([...SIZES, ...sizes])].map((s) => <Chip key={s} on={sizes.includes(s)} onClick={() => toggleSize(s)}>{s}</Chip>)}
              <span className="inline-flex">
                <input value={extra} onChange={(e) => setExtra(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSize())} placeholder="Other" aria-label="Other size"
                  className="w-20 min-h-11 bg-transparent border border-white/20 border-r-0 rounded-l-full pl-4 text-sm outline-none focus:border-white" />
                <button type="button" onClick={addSize} aria-label="Add size" className="min-h-11 w-11 grid place-items-center border border-white/20 rounded-r-full"><Plus className="w-4 h-4" /></button>
              </span>
            </div>
          </div>

          <label><Label>Stock per size (blank = not tracked)</Label>
            <input className={fieldCls} inputMode="numeric" pattern="[0-9]*" value={stock} onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))} placeholder="Not tracked" />
          </label>

          {cols.length > 0 && (
            <div><Label>Collection</Label>
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                <Chip on={!col} onClick={() => setCol("")}>None</Chip>
                {cols.map((c) => <Chip key={c.id} on={col === c.id} onClick={() => setCol(c.id)} className="shrink-0">{c.title}</Chip>)}
              </div>
            </div>
          )}

          <div><Label>Badge</Label>
            <div className="flex flex-wrap gap-2">
              <Chip on={!badge} onClick={() => setBadge("")}>None</Chip>
              {BADGES.map(([v, l]) => <Chip key={v} on={badge === v} onClick={() => setBadge(v)}>{l}</Chip>)}
            </div>
          </div>

          {/* details live in a bottom drawer (vaul) */}
          <Drawer.Root open={detailsOpen} onOpenChange={setDetailsOpen}>
            <div><Label>Details</Label>
              <Drawer.Trigger asChild>
                <button type="button" className="w-full min-h-12 px-4 border border-white/15 flex items-center justify-between text-left text-[15px] hover:border-white/40">
                  <span className="truncate">{detailLine}</span><span className="text-xs uppercase tracking-[.16em] text-[#9aa0a6] shrink-0 ml-3">Change</span>
                </button>
              </Drawer.Trigger>
            </div>
            <Drawer.Portal>
              <Drawer.Overlay className="fixed inset-0 z-[120] bg-black/60" />
              <Drawer.Content className="fixed inset-x-0 bottom-0 z-[121] bg-[#0a0b0c] border-t border-white/15 px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#ecedef] outline-none" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
                <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/25" />
                <div className="mx-auto max-w-[560px] grid gap-4">
                  <Drawer.Title asChild><h2 className="text-2xl" style={{ fontFamily: "Cinzel, serif", fontWeight: 700 }}>Details</h2></Drawer.Title>
                  {[["gsm", "Weight (GSM)", "250"], ["print", "Print", "DTF"], ["fit", "Fit", "Oversized"]].map(([k, l, ph]) => (
                    <label key={k}><Label>{l}</Label><input className={fieldCls} value={details[k]} placeholder={ph} onChange={(e) => setDetails((d) => ({ ...d, [k]: e.target.value }))} /></label>
                  ))}
                  <Pill onClick={() => setDetailsOpen(false)} className="mt-2">Done</Pill>
                </div>
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>
        </motion.section>

        {/* sticky actions on phones */}
        <div className="fixed md:static inset-x-0 bottom-0 z-40 md:z-auto mt-10 px-4 md:px-0 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] bg-[#0a0b0c]/95 md:bg-transparent border-t md:border-0 border-white/10 grid grid-cols-[1fr_auto] gap-3">
          <Pill loading={saving === "active"} disabled={!ready || !!saving} onClick={() => save("active")}>Publish now</Pill>
          <Pill variant="ghost" loading={saving === "draft"} disabled={busy || !title.trim() || !!saving} onClick={() => save("draft")}>Save as draft</Pill>
          {busy && photos.length > 0 && <p className="col-span-2 text-xs text-[#9aa0a6] text-center" aria-live="polite">{photos.some((p) => p.state === "error") ? "A photo failed. Tap it to retry or remove it." : "Uploading photos…"}</p>}
        </div>
      </div>
    </MotionConfig>
  );
}
