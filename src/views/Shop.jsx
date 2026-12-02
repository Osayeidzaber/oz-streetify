"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "@/lib/router";
import { AnimatePresence, motion } from "framer-motion";
import ProductCard from "../components/ProductCard";
import CollectionHeader from "../components/shop/CollectionHeader";
import FilterBar from "../components/shop/FilterBar";
import Ornament from "../components/ui/Ornament";
import { usePageTitle } from "./Info";
import { isSoldOut, useCatalog } from "../lib/products";
import { ProductCardSkeleton } from "../components/ui/Skeleton";

const PAGE = 16;

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [cat, setCat] = useState(params.get("c") ?? "All"); // collection handle or "All"
  const [sort, setSort] = useState("featured");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const { products, collections, loading } = useCatalog();
  const sentinel = useRef(null);
  const current = collections.find((c) => c.handle === cat);
  const title = cat === "All" ? "All products" : current?.title ?? cat;
  usePageTitle(cat === "All" ? "Shop all | Streetify" : `${title} | Streetify`);

  // keep ?c in sync with the selected collection
  useEffect(() => {
    const p = new URLSearchParams(params);
    cat === "All" ? p.delete("c") : p.set("c", cat);
    setParams(p, { replace: true });
  }, [cat]); // eslint-disable-line react-hooks/exhaustive-deps

  // follow ?c when it changes from a link (footer, homepage tiles)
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
    // sold-out pieces always sink to the bottom (stable, keeps the chosen order inside each group)
    return [...l.filter((p) => !isSoldOut(p)), ...l.filter((p) => isSoldOut(p))];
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
    <div>
      <CollectionHeader title={title} count={list.length} loading={loading && products.length === 0} />
      <FilterBar collections={collections} cat={cat} setCat={setCat} sort={sort} setSort={setSort} q={q} setQ={setQ}
        autoFocusSearch={params.get("focus") === "search"} />

      <section className="mx-auto max-w-[1440px] px-5 md:px-10 pt-8 md:pt-10">
        <AnimatePresence mode="popLayout">
          <motion.div key={cat + sort} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
            className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-10 md:gap-x-7 md:gap-y-12">
            {shown.map((p, i) => <ProductCard key={p.slug} product={p} index={i} framed />)}
            {loading && products.length === 0 && Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={`sk-${i}`} />)}
          </motion.div>
        </AnimatePresence>
        <div ref={sentinel} className="h-px" />
        {more && (
          <div className="flex flex-col items-center mt-14">
            <Ornament name="drape" className="h-14 md:h-20 w-auto" />
            <button onClick={() => setLimit((n) => n + PAGE)} className="btn-ghost mt-5 px-8 min-h-12">Load {Math.min(PAGE, list.length - shown.length)} more</button>
          </div>
        )}
        {!loading && list.length === 0 && (
          <div className="py-24 text-center">
            <Ornament name="eye-horn" className="mx-auto h-36 w-auto opacity-60" />
            <p className="mt-6 text-fog">{q.trim() ? `No pieces match “${q.trim()}”.` : "Nothing in this rack yet."}</p>
          </div>
        )}
      </section>
    </div>
  );
}
