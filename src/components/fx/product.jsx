"use client";
// Product-page pieces: magnifier lens, recently viewed.
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "@/lib/router";
import { formatTaka, lowestPrice } from "../../lib/products";

/** Round magnifier that follows the cursor over a product photo (desktop only). */
export function Lens({ src, zoom = 2.2, size = 180, children }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);
  const fine = typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;
  return (
    <div ref={ref} className="relative" onPointerLeave={() => setPos(null)}
      onPointerMove={(e) => { if (!fine || !src) return; const r = ref.current.getBoundingClientRect(); setPos({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }); }}>
      {children}
      {pos && (
        <motion.span aria-hidden initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.2 }}
          className="pointer-events-none absolute z-10 rounded-full border border-white/60 shadow-[0_20px_50px_-20px_#000]"
          style={{ width: size, height: size, left: pos.x - size / 2, top: pos.y - size / 2,
            backgroundImage: `url(${src})`, backgroundRepeat: "no-repeat",
            backgroundSize: `${pos.w * zoom}px ${pos.h * zoom}px`,
            backgroundPosition: `${-(pos.x * zoom - size / 2)}px ${-(pos.y * zoom - size / 2)}px` }} />
      )}
    </div>
  );
}

const KEY = "sfy-recent";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };

/** Remember a product slug as viewed (max 12). */
export function useRememberViewed(slug) {
  useEffect(() => {
    if (!slug) return;
    try { localStorage.setItem(KEY, JSON.stringify([slug, ...read().filter((s) => s !== slug)].slice(0, 12))); } catch { /* private mode */ }
  }, [slug]);
}

/** Strip of the last pieces you looked at, minus the current one. */
export function RecentlyViewed({ all, exclude }) {
  const [slugs, setSlugs] = useState([]);
  useEffect(() => setSlugs(read()), [exclude]);
  const items = slugs.filter((s) => s !== exclude).map((s) => all.find((p) => p.slug === s)).filter((p) => p?.images?.[0]).slice(0, 8);
  if (items.length < 2) return null;
  return (
    <section className="mx-auto max-w-[1440px] px-5 md:px-10 mt-16 md:mt-24" aria-labelledby="recent-h">
      <h2 id="recent-h" className="font-display text-2xl md:text-4xl">Recently <span className="accent chrome text-[1.12em]">viewed.</span></h2>
      <div className="no-scrollbar mt-6 flex gap-3 md:gap-5 overflow-x-auto snap-x snap-mandatory pb-2">
        {items.map((p, i) => (
          <motion.div key={p.slug} initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="snap-start shrink-0 w-[42vw] sm:w-[220px]">
            <Link to={`/product/${p.slug}`} className="block">
              <div className="border line aspect-[4/5] overflow-hidden bg-ink-2"><img src={p.images[0]} alt={p.name} loading="lazy" className="w-full h-full object-cover" /></div>
              <p className="font-display text-sm mt-2 truncate">{p.name}</p>
              <p className="text-sm text-fog tabular-nums">{formatTaka(lowestPrice(p))}</p>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
