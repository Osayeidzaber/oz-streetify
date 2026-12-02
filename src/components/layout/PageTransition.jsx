"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { TransitionContext } from "@/lib/router";
import { createSmoke } from "./SmokeCurtain";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Page change: grainy smoke grows from the centre of the screen until it covers it,
 * the page swaps underneath while the crown shows, then the smoke clears from
 * the centre outwards and reveals the new page. The old page stays put until fully covered.
 * Links call navigate() from TransitionContext; the route only changes once covered.
 * Same-page ?query changes (filters, colour picks) and back/forward skip the curtain.
 */
export default function PageTransition({ children }) {
  const pathname = usePathname();
  const [crown, setCrown] = useState(false);
  const canvas = useRef(null);
  const smoke = useRef(null);
  const run = useRef(0);
  const arrived = useRef(null); // resolves when the new pathname renders
  const pending = useRef(null);
  const first = useRef(pathname); // no fade on the server-rendered first page

  useEffect(() => { smoke.current = createSmoke(canvas.current); }, []);

  useEffect(() => {
    if (pathname !== first.current) first.current = null;
    if (arrived.current) { arrived.current(); arrived.current = null; }
  }, [pathname]);

  const navigate = useCallback((to, go) => {
    if (reduced() || !smoke.current) { go(); window.scrollTo(0, 0); return; }
    const id = ++run.current;
    const live = () => id === run.current;
    pending.current = to;
    (async () => {
      await smoke.current.cover();
      if (!live()) return;
      setCrown(true);
      const landed = new Promise((r) => { arrived.current = r; });
      go();
      await Promise.race([landed, wait(8000)]);
      if (!live()) return;
      window.scrollTo({ top: 0, behavior: "auto" });
      await wait(260);
      if (!live()) return;
      setCrown(false);
      await smoke.current.uncover();
      if (!live()) return;
      smoke.current.clear();
    })();
  }, []);

  const ctx = useMemo(() => ({ navigate }), [navigate]);

  return (
    <TransitionContext.Provider value={ctx}>
      <motion.div key={pathname} initial={pathname === first.current ? false : { opacity: 0.6 }} animate={{ opacity: 1, transition: { duration: 0.6 } }}>
        {children}
      </motion.div>
      <canvas ref={canvas} aria-hidden className="fixed inset-0 w-full h-full z-[150] pointer-events-none" style={{ imageRendering: "auto" }} />
      <AnimatePresence>
        {crown && (
          <motion.div key="crown" aria-hidden className="fixed inset-0 z-[151] grid place-items-center pointer-events-none"
            initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.2 } }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
            <div className="flex flex-col items-center">
              <img src="/ornaments/crown.webp" alt="" className="h-12 w-auto" />
              <div className="mt-4 h-px w-40 bg-white/10 overflow-hidden">
                <motion.div className="h-full bg-[image:var(--silver)]" initial={{ x: "-100%" }} animate={{ x: "0%" }} transition={{ duration: 0.3, ease: [0.65, 0, 0.35, 1] }} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </TransitionContext.Provider>
  );
}
