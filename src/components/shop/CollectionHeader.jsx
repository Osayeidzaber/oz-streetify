"use client";
import { useEffect, useRef } from "react";
import { animate, motion } from "framer-motion";
import Ornament from "../ui/Ornament";
import PatternWaves from "../reactbits/PatternWaves";
import { EASE } from "../../lib/utils";

/** Piece count that rolls to its new value when the collection changes. */
function Count({ n, loading }) {
  const ref = useRef(null);
  const last = useRef(0);
  useEffect(() => {
    if (loading || !ref.current) return;
    const c = animate(last.current, n, { duration: 0.9, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v); } });
    last.current = n;
    return () => c.stop();
  }, [n, loading]);
  return <span ref={ref} className="tabular-nums">{loading ? "" : n}</span>;
}

/**
 * Collection title: cathedral windows slide in from the sides, the title's letters
 * sharpen in one after another, moons turn into place, the count rolls.
 */
export default function CollectionHeader({ title, count, loading }) {
  const letters = Array.from(title);
  return (
    <section className="relative overflow-hidden pt-[128px] md:pt-[170px] pb-4 text-center px-5">
      <div aria-hidden className="absolute inset-0 opacity-30">
        <PatternWaves preset="silk" pattern="glyph" color="#9aa0a6" backgroundColor="#000000" fade="edges" fadeSize={0.6} cursorStrength={0.4} />
      </div>
      <div aria-hidden className="absolute left-1/2 top-[55%] -translate-x-1/2 -translate-y-1/2 w-[800px] max-w-[130vw] aspect-[2/1] rounded-full bg-[radial-gradient(closest-side,#ffffff12,#0000)]" />
      <motion.div className="hidden md:block absolute left-[5%] top-[140px]" initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 0.35 }} transition={{ duration: 1.1, ease: EASE }}>
        <Ornament name="window" className="h-[330px] w-auto" />
      </motion.div>
      <motion.div className="hidden md:block absolute right-[5%] top-[140px]" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 0.35 }} transition={{ duration: 1.1, ease: EASE }}>
        <Ornament name="window2" className="h-[330px] w-auto" />
      </motion.div>
      <motion.p className="eyebrow relative" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>Collection</motion.p>
      <h1 key={title} aria-label={title} className="relative gothic chrome text-[19vw] md:text-[170px] leading-[1] mt-2 md:mt-3 text-balance">
        {letters.map((ch, i) => (
          <motion.span key={i} aria-hidden className="inline-block" initial={{ opacity: 0, y: 24, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.1 + i * 0.035 }}>
            {ch === " " ? " " : ch}
          </motion.span>
        ))}
      </h1>
      <div className="relative flex items-center justify-center gap-3 md:gap-5 mt-2">
        <motion.span initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} transition={{ duration: 0.9, ease: EASE, delay: 0.3 }}><Ornament name="moons" className="h-7 md:h-10 w-auto" /></motion.span>
        <span className="eyebrow !text-bone">{loading ? "Loading" : <><Count n={count} loading={loading} /> {count === 1 ? "piece" : "pieces"}</>}</span>
        <motion.span initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} transition={{ duration: 0.9, ease: EASE, delay: 0.3 }}><Ornament name="moons" className="h-7 md:h-10 w-auto" /></motion.span>
      </div>
    </section>
  );
}
