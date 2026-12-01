import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal, X } from "lucide-react";
import ProductCard from "../components/ProductCard";
import { useCatalog } from "../lib/products";
import { cn, EASE } from "../lib/utils";

const PAGE = 16;

function SearchBox({ value, onChange, className }) {
  return (
    <div className={cn("relative group", className)}>
      <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-fog/60 transition-colors group-focus-within:text-chrome" strokeWidth={1.6} />
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Search the archive..." aria-label="Search products"
        className="w-full rounded-full bg-white/[0.04] backdrop-blur-md border border-white/10 pl-10 pr-9 py-2.5 text-sm text-bone placeholder:text-fog/50 outline-none transition-all focus:border-chrome/50 focus:bg-white/[0.07] focus:shadow-[0_0_0_3px_oklch(0.85_0.01_250/0.08)]" />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-fog/60 hover:text-bone transition-colors">
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

function SortSelect({ value, onChange, className }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={className}>
      <option value="featured">Featured</option>
      <option value="az">Name · A → Z</option>
      <option value="za">Name · Z → A</option>
    </select>
  );
}

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [cat, setCat] = useState(params.get("c") ?? "All"); // collection handle or "All"
  const [sort, setSort] = useState("featured");
  const [sheet, setSheet] = useState(false);
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const { products, collections, loading } = useCatalog();
  const catTitle = (h) => (h === "All" ? "All" : collections.find((c) => c.handle === h)?.title ?? h);
  const options = ["All", ...collections.map((c) => c.handle)];
  const sentinel = useRef(null);

  // keep ?cat in sync with the selected category
  useEffect(() => {
    const p = new URLSearchParams(params);
    cat === "All" ? p.delete("c") : p.set("c", cat);
    setParams(p, { replace: true });
  }, [cat]); // eslint-disable-line react-hooks/exhaustive-deps

  // follow ?cat when it changes from a link (e.g. footer / home tiles)
  useEffect(() => {
    const c = params.get("c") ?? "All";
    if (c !== cat) setCat(c);
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => {
    let l = cat === "All" ? products : products.filter((p) => p.collectionHandles.includes(cat));
    const term = q.trim().toLowerCase();
    if (term) l = l.filter((p) => [p.name, p.category, p.colorway, p.print ?? ""].join(" ").toLowerCase().includes(term));
    if (sort === "az") l = [...l].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "za") l = [...l].sort((a, b) => b.name.localeCompare(a.name));
    return l;
  }, [cat, sort, products, q]);

  useEffect(() => setLimit(PAGE), [cat, sort, q]);
  const shown = list.slice(0, limit);
  const more = list.length > shown.length;

  useEffect(() => {
    if (!more || !sentinel.current) return;
    const io = new IntersectionObserver((es) => es[0]?.isIntersecting && setLimit((n) => n + PAGE), { rootMargin: "600px 0px" });
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, [more, shown.length]);

  return (
    <div className="pt-32 md:pt-40">
      <section className="relative">
        <div className="mx-auto max-w-[1400px] px-6 md:px-10">
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="eyebrow text-fog">The archive</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 }} className="mt-3 font-display text-5xl md:text-7xl leading-[0.9]">
            Shop <span className="chrome-text italic">everything.</span>
          </motion.h1>
        </div>
      </section>

      <section className="mt-16">
        <div className="mx-auto max-w-[1400px] px-6 md:px-10 grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-10">
          <aside className="hidden lg:block sticky top-32 self-start">
            <SearchBox value={q} onChange={setQ} className="mb-8" />
            <p className="eyebrow text-fog mb-5">Category</p>
            <ul className="space-y-3">
              {options.map((c) => (
                <li key={c}>
                  <button onClick={() => setCat(c)} className={cn("w-full text-left py-1.5 border-l-2 pl-4 transition-all",
                    cat === c ? "border-chrome text-bone" : "border-transparent text-fog hover:text-bone hover:border-white/20")}>
                    <span className="font-display text-lg">{catTitle(c)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="hairline my-10" />
            <p className="eyebrow text-fog mb-5">Sort</p>
            <SortSelect value={sort} onChange={setSort} className="w-full bg-ink-2 border border-white/10 px-3 py-2.5 text-sm focus:border-white/40 outline-none" />
          </aside>

          <div className="lg:hidden"><SearchBox value={q} onChange={setQ} className="mb-4" /></div>
          <div className="lg:hidden flex items-center justify-between">
            <p className="eyebrow text-fog">{list.length} pieces</p>
            <button onClick={() => setSheet(true)} className="btn-ghost px-4 py-2.5 text-xs inline-flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filter · {catTitle(cat)}
            </button>
          </div>

          <div>
            <div className="hidden lg:flex items-center justify-between mb-6">
              <p className="eyebrow text-fog">{list.length} pieces</p>
              <p className="eyebrow text-fog/60">{cat === "All" ? "Full archive" : catTitle(cat)}</p>
            </div>
            <AnimatePresence mode="popLayout">
              <motion.div key={cat + sort} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}
                className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                {shown.map((p, i) => <ProductCard key={p.slug} product={p} index={i} />)}
                {loading && products.length === 0 && Array.from({ length: 8 }).map((_, i) => (
                  <div key={`sk-${i}`} className="border border-white/5 bg-ink-2">
                    <div className="img-skeleton aspect-[4/5] w-full" />
                    <div className="px-4 py-5 space-y-3">
                      <div className="img-skeleton h-3 w-1/3" />
                      <div className="img-skeleton h-4 w-3/4" />
                    </div>
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
            <div ref={sentinel} className="h-px" />
            {more && (
              <div className="flex justify-center mt-12">
                <button onClick={() => setLimit((n) => n + PAGE)} className="btn-ghost px-8 py-3.5 text-xs">Load more · {list.length - shown.length} left</button>
              </div>
            )}
            {!loading && list.length === 0 && (
              <p className="text-fog py-24 text-center">{q.trim() ? `No pieces match “${q.trim()}”.` : "Nothing in this rack yet."}</p>
            )}
          </div>
        </div>
      </section>

      <AnimatePresence>
        {sheet && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-ink/70 backdrop-blur-sm lg:hidden" onClick={() => setSheet(false)} />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: 0.4, ease: EASE }}
              className="fixed inset-x-0 bottom-0 z-[80] glass lg:hidden rounded-t-3xl border-t border-white/10 pb-8">
              <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
                <p className="font-display text-xl">Filter & sort</p>
                <button onClick={() => setSheet(false)} className="p-2" aria-label="Close"><X className="w-5 h-5" /></button>
              </div>
              <div className="px-6 py-6 space-y-6">
                <div>
                  <p className="eyebrow text-fog mb-3">Category</p>
                  <div className="flex flex-wrap gap-2">
                    {options.map((c) => (
                      <button key={c} onClick={() => { setCat(c); setSheet(false); }}
                        className={cn("px-4 py-2 border text-xs uppercase tracking-widest", cat === c ? "chrome-fill border-transparent" : "border-white/15 text-fog")}>
                        {catTitle(c)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="eyebrow text-fog mb-3">Sort</p>
                  <SortSelect value={sort} onChange={setSort} className="w-full bg-ink-2 border border-white/10 px-3 py-3 text-sm" />
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
