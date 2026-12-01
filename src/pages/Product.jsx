import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ChevronDown, Minus, Plus, Ruler, ShoppingBag, Zap } from "lucide-react";
import { toast } from "sonner";
import ProductCard from "../components/ProductCard";
import { formatTaka, lowestPrice, sizeAvailable, sizesOf, useProduct, variantsOf } from "../lib/products";
import { useCart } from "../lib/cart";
import { useSettings } from "../lib/site";
import { cn } from "../lib/utils";

function SizeTable({ head, rows }) {
  return (
    <div className="mt-6 border border-white/10 overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="bg-ink-2 text-left">{head.map((h) => <th key={h} className="p-3 eyebrow whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody className="text-fog">
          {rows.map((r, i) => (
            <tr key={r[0] + i} className="border-t border-white/5">
              {r.map((c, j) => <td key={j} className={j === 0 ? "p-3 text-bone font-mono whitespace-nowrap" : "p-3"}>{c || "—"}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SizeGuide({ product: p }) {
  const [open, setOpen] = useState(false);
  const { storefront } = useSettings();
  const guides = storefront.size_guides ?? {};
  const custom = p.sizeGuide === "custom" && (p.customSizes?.length ?? 0) > 0;
  const pants = custom || p.sizeGuide === "pants";
  const rows = custom
    ? p.customSizes.map((r) => [r.size, r.waist, r.length, r.legOpening])
    : pants
      ? (guides.pants ?? []).map((r) => [r.size, r.waist, r.length, r.legOpening])
      : (guides.tshirt ?? []).map((r) => [r.size, r.chest, r.length]);
  const head = pants ? ["Size", "Waist", "Length", "Leg opening"] : ["Size", "Chest", "Length"];

  useEffect(() => {
    if (!open) return;
    const on = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open]);

  return (
    <>
      <button onClick={() => setOpen(true)} className="eyebrow text-fog hover:text-bone inline-flex items-center gap-1.5">
        <Ruler className="w-3 h-3" /> Size guide
      </button>
      {open && (
        <>
          <div className="fixed inset-0 bg-ink/70 backdrop-blur-sm z-[90]" onClick={() => setOpen(false)} />
          <div role="dialog" aria-modal="true" aria-label="Size guide" data-lenis-prevent
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] w-[min(94vw,620px)] max-h-[85vh] overflow-y-auto glass p-8">
            <h2 className="font-display text-2xl">Size guide</h2>
            <p className="eyebrow text-fog mt-2">{custom ? "Custom sizing for this piece · all measurements in inches" : "All measurements in inches"}</p>
            {rows.length === 0 ? <p className="mt-6 text-sm text-fog">Size chart coming soon.</p> : <SizeTable head={head} rows={rows} />}
            <button onClick={() => setOpen(false)} className="mt-6 btn-ghost px-5 py-2.5 text-xs">Close</button>
          </div>
        </>
      )}
    </>
  );
}

export default function Product() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const { product: p, loading, all } = useProduct(slug);
  const [imgIdx, setImgIdx] = useState(0);
  const [colorId, setColorId] = useState(params.get("color"));
  const [size, setSize] = useState(null);
  const [qty, setQty] = useState(1);
  const cart = useCart();
  const navigate = useNavigate();
  const variants = useMemo(() => (p ? variantsOf(p) : []), [p]);
  const v = useMemo(() => variants.find((x) => x.id === colorId) ?? variants[0] ?? null, [variants, colorId]);

  useEffect(() => { setImgIdx(0); setSize(null); }, [v?.id]);
  useEffect(() => {
    if (!v) return;
    const next = new URLSearchParams(params);
    v.id === "default" ? next.delete("color") : next.set("color", v.id);
    setParams(next, { replace: true });
  }, [v?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (p) document.title = `${p.name} · Streetify`; return () => { document.title = "Streetify - Streetify your closet today."; }; }, [p]);

  if (!p) {
    return loading
      ? <div className="pt-40 pb-40 text-center eyebrow text-fog">Loading…</div>
      : <Navigate to="/not-found" replace />;
  }

  const images = v?.images.length ? v.images : p.images;
  const more = all.filter((x) => x.slug !== p.slug).slice(0, 4);
  const price = (size && v?.prices?.[size]) || (typeof v?.price === "number" && v.price > 0 ? v.price : null) || lowestPrice(p);
  const sizeLeft = size && v && Object.prototype.hasOwnProperty.call(v.stock, size) ? v.stock[size] : null;

  const validate = () => {
    if (!v) return false;
    if (!size) { toast.error("Pick a size first."); return false; }
    if (!sizeAvailable(p, v, size)) { toast.error("That size is sold out in this color."); return false; }
    if (sizeLeft !== null && qty > sizeLeft) { toast.error(`Only ${sizeLeft} left in this size.`); return false; }
    return true;
  };
  const addToBag = () => {
    if (!validate()) return;
    cart.add(p, v, size, qty);
    toast.success(`Added · ${v.name} / ${size}`);
  };
  const buyNow = () => {
    if (!validate()) return;
    cart.add(p, v, size, qty);
    cart.close();
    navigate("/checkout");
  };

  return (
    <div className="pt-28 md:pt-36 pb-24">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <Link to="/shop" className="eyebrow text-fog hover:text-bone inline-flex items-center gap-2 mb-8"><ArrowLeft className="w-3.5 h-3.5" /> Back to shop</Link>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
          <div>
            <div className="relative aspect-[4/5] bg-ink-2 overflow-hidden border border-white/5">
              <AnimatePresence mode="wait">
                {images[imgIdx] && (
                  <motion.img key={`${v?.id}-${imgIdx}`} src={images[imgIdx]} alt={p.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.45 }} className="absolute inset-0 w-full h-full object-cover" />
                )}
              </AnimatePresence>
            </div>
            {images.length > 1 && (
              <div className="mt-4 grid grid-cols-4 gap-3">
                {images.map((src, i) => (
                  <button key={src + i} onClick={() => setImgIdx(i)} className={cn("aspect-square overflow-hidden border transition", i === imgIdx ? "border-chrome" : "border-white/10 hover:border-white/30")}>
                    <img src={src} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="md:sticky md:top-32 self-start">
            <p className="eyebrow text-fog">{p.category}</p>
            <h1 className="mt-3 font-display text-4xl md:text-5xl leading-[0.95]">{p.name}</h1>
            <div className="mt-5 chrome-text font-mono text-sm tracking-[0.28em]">{price ? formatTaka(price) : "PRICE UPDATING SOON"}
              {p.compareAt > (price ?? 0) && <span className="ml-3 text-fog/50 line-through">{formatTaka(p.compareAt)}</span>}
            </div>
            {p.badge === "pre-order" && <p className="mt-3 eyebrow text-[oklch(0.72_0.14_40)]">Pre-order · ships when the drop lands</p>}
            <div className="hairline my-8" />

            {v && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                  <p className="eyebrow text-fog">Color: <span className="text-bone">{v.name}</span></p>
                  <p className="eyebrow text-fog/60">{variants.length} {variants.length === 1 ? "colorway" : "colorways"}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {variants.map((x) => (
                    <button key={x.id} onClick={() => setColorId(x.id)} aria-label={x.name} title={x.name}
                      className={cn("relative h-10 w-10 rounded-full border transition",
                        v.id === x.id ? "border-chrome ring-2 ring-chrome/40 ring-offset-2 ring-offset-ink" : "border-white/25 hover:border-white/60")}
                      style={x.swatchImage ? { backgroundImage: `url(${x.swatchImage})`, backgroundSize: "cover", backgroundPosition: "center" } : { backgroundColor: x.hex }} />
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 text-xs">
              {[["Weight", p.gsm], ["Print", p.print ?? "N/A"], ["Wash", "No Shrink"]].map(([k, val]) => (
                <div key={k} className="border border-white/10 p-3">
                  <p className="eyebrow text-fog/70 mb-1">{k}</p>
                  <p className="chrome-text font-mono">{val}</p>
                </div>
              ))}
            </div>

            <div className="mt-8">
              <div className="flex items-center justify-between mb-3">
                <p className="eyebrow text-fog">Size</p>
                <SizeGuide product={p} />
              </div>
              <div className="flex flex-wrap gap-2">
                {sizesOf(p).map((s) => {
                  const ok = v ? sizeAvailable(p, v, s) : true;
                  return (
                    <button key={s} onClick={() => ok && setSize(s)} disabled={!ok}
                      className={cn("min-w-[54px] px-4 py-3 border text-sm font-mono tracking-widest transition relative",
                        size === s ? "chrome-fill border-transparent" : "border-white/15 text-bone hover:border-white/40",
                        !ok && "opacity-40 line-through cursor-not-allowed hover:border-white/15")}>
                      {s}
                    </button>
                  );
                })}
              </div>
              {sizeLeft !== null && sizeLeft <= 5 && <p className="mt-3 eyebrow text-[oklch(0.72_0.14_40)]">Only {sizeLeft} left in this size</p>}
            </div>

            <div className="mt-8">
              <p className="eyebrow text-fog mb-3">Quantity</p>
              <div className="inline-flex items-center border border-white/15">
                <button className="p-3 hover:bg-white/5" onClick={() => setQty((n) => Math.max(1, n - 1))} aria-label="Decrease"><Minus className="w-3.5 h-3.5" /></button>
                <span className="w-12 text-center font-mono">{qty}</span>
                <button className="p-3 hover:bg-white/5" onClick={() => setQty((n) => n + 1)} aria-label="Increase"><Plus className="w-3.5 h-3.5" /></button>
              </div>
            </div>


            <div className="mt-10 grid grid-cols-2 gap-3">
              <button onClick={addToBag} className="btn-ghost py-4 text-xs inline-flex items-center justify-center gap-2"><ShoppingBag className="w-4 h-4" /> Add to bag</button>
              <button onClick={buyNow} className="btn-chrome py-4 text-xs inline-flex items-center justify-center gap-2"><Zap className="w-4 h-4" /> Buy now</button>
            </div>

            <div className="hairline my-10" />
            <details className="group">
              <summary className="flex items-center justify-between cursor-pointer"><span className="eyebrow">Description</span><ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" /></summary>
              <p className="mt-4 text-fog leading-relaxed whitespace-pre-line">{p.description}</p>
            </details>
            <div className="hairline my-6" />
            <details className="group">
              <summary className="flex items-center justify-between cursor-pointer"><span className="eyebrow">Fit & fabric</span><ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" /></summary>
              <div className="mt-4 space-y-2 text-fog">
                <p>{p.fitNotes}</p>
                <p className="text-sm">Fabric: {p.fabric}.</p>
              </div>
            </details>
          </div>
        </div>

        {more.length > 0 && (
          <section className="mt-24">
            <p className="eyebrow text-fog">Wear it with</p>
            <h2 className="mt-3 font-display text-3xl md:text-4xl">More from the archive.</h2>
            <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {more.map((x, i) => <ProductCard key={x.slug} product={x} index={i} />)}
            </div>
          </section>
        )}
      </div>

      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 glass border-t border-white/10 p-3 grid grid-cols-2 gap-2">
        <button onClick={addToBag} className="btn-ghost py-3.5 text-xs inline-flex items-center justify-center gap-2">Add to bag</button>
        <button onClick={buyNow} className="btn-chrome py-3.5 text-xs inline-flex items-center justify-center gap-2">Buy now</button>
      </div>
    </div>
  );
}
