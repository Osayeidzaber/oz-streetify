"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const MIN_MS = 900;   // just long enough to register the mark
const MAX_MS = 2500;  // never hold the store hostage

/**
 * First-visit intro, once per browser session: a small logo fades in over a thin
 * line, then the whole thing fades out. Quiet on purpose.
 *
 * Rendered in the server HTML so first-time visitors never see the page flash first.
 * Returning visitors: an inline <head> script sets html.sfy-seen, which hides it via CSS.
 */
export default function Loader() {
  const [show, setShow] = useState(true);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    let seen = false;
    try { seen = !!sessionStorage.getItem("sfy-intro"); } catch { seen = true; }
    if (seen) { setGone(true); return; }
    try { sessionStorage.setItem("sfy-intro", "1"); } catch { /* private mode */ }

    const fonts = document.fonts?.ready ?? Promise.resolve();
    const min = new Promise((r) => setTimeout(r, MIN_MS));
    const max = new Promise((r) => setTimeout(r, MAX_MS));
    let alive = true;
    Promise.race([Promise.all([fonts, min]), max]).then(() => alive && setShow(false));
    return () => { alive = false; };
  }, []);

  if (gone) return null;
  return (
    <AnimatePresence onExitComplete={() => setGone(true)}>
      {show && (
        <motion.div key="intro" aria-hidden data-intro-loader
          className="fixed inset-0 z-[200] grid place-items-center bg-[#040405] pointer-events-none"
          exit={{ opacity: 0, transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] } }}>
          <div className="flex flex-col items-center">
            <motion.img src="/brand/logo-chrome.webp" alt="" width={634} height={337} className="w-[120px] md:w-[140px] h-auto"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, ease: "easeOut" }} />
            <div className="mt-5 h-px w-16 bg-white/10 overflow-hidden">
              <motion.div className="h-full bg-white/60 origin-left"
                initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: MIN_MS / 1000, ease: "easeInOut" }} />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
