"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const HOLD_MS = 1150;  // reveal plays, then the doors open
const MAX_MS = 1800;   // never hold the store longer than this, even on slow fonts
const EASE = [0.76, 0, 0.24, 1];

/**
 * First-visit intro, once per browser session:
 * crosses fade in, a chrome light bar sweeps the logo into view, a small line of type,
 * then the black splits like two doors (top up, bottom down) to reveal the page.
 * Pure CSS/motion — no WebGL — so it starts instantly and stays sharp.
 *
 * Rendered in the server HTML so first-time visitors never see the page flash first.
 * Returning visitors: an inline <head> script sets html.sfy-seen, which hides it via CSS.
 */
export default function Loader() {
  const [show, setShow] = useState(true);
  const [gone, setGone] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    let seen = false;
    try { seen = !!sessionStorage.getItem("sfy-intro"); } catch { seen = true; }
    if (seen) { setGone(true); return; }
    try { sessionStorage.setItem("sfy-intro", "1"); } catch { /* private mode */ }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStill(reduce);
    const fonts = document.fonts?.ready ?? Promise.resolve();
    const hold = new Promise((r) => setTimeout(r, reduce ? 300 : HOLD_MS));
    const max = new Promise((r) => setTimeout(r, MAX_MS));
    let alive = true;
    Promise.race([Promise.all([fonts, hold]), max]).then(() => alive && setShow(false));
    return () => { alive = false; };
  }, []);

  if (gone) return null;
  const door = "absolute inset-x-0 h-1/2 bg-[#040405]";
  return (
    <AnimatePresence onExitComplete={() => setGone(true)}>
      {show && (
        <motion.div key="intro" aria-hidden data-intro-loader className="fixed inset-0 z-[200] pointer-events-none"
          exit={still ? { opacity: 0, transition: { duration: 0.25 } } : undefined}>
          {/* the two doors */}
          <motion.div className={`${door} top-0 border-b border-white/10`} exit={still ? undefined : { y: "-100%", transition: { duration: 0.8, ease: EASE } }} />
          <motion.div className={`${door} bottom-0`} exit={still ? undefined : { y: "100%", transition: { duration: 0.8, ease: EASE } }} />

          {/* centre mark */}
          <motion.div className="absolute inset-0 grid place-items-center" exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.3 } }}>
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-5 md:gap-7">
                <motion.img src="/ornaments/cross-thin.webp" alt="" className="h-10 md:h-12 w-auto"
                  initial={{ opacity: 0, y: -10 }} animate={{ opacity: 0.8, y: 0 }} transition={{ duration: 0.5, ease: "easeOut" }} />
                <div className="relative w-[170px] md:w-[220px] aspect-[634/337] overflow-hidden">
                  <motion.img src="/brand/logo-chrome.webp" alt="" width={634} height={337} className="absolute inset-0 w-full h-full object-contain"
                    initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }}
                    transition={{ duration: still ? 0 : 0.75, delay: still ? 0 : 0.15, ease: [0.65, 0, 0.35, 1] }} />
                  {!still && (
                    <motion.span className="absolute top-0 bottom-0 w-10 -ml-5 mix-blend-screen"
                      style={{ background: "linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent)", filter: "blur(4px)", maskImage: "linear-gradient(transparent,#000 25%,#000 75%,transparent)", WebkitMaskImage: "linear-gradient(transparent,#000 25%,#000 75%,transparent)" }}
                      initial={{ left: "0%", opacity: 0 }} animate={{ left: "100%", opacity: [0, 1, 1, 0] }}
                      transition={{ duration: 0.75, delay: 0.15, ease: [0.65, 0, 0.35, 1] }} />
                  )}
                </div>
                <motion.img src="/ornaments/cross-thin.webp" alt="" className="h-10 md:h-12 w-auto"
                  initial={{ opacity: 0, y: -10 }} animate={{ opacity: 0.8, y: 0 }} transition={{ duration: 0.5, ease: "easeOut" }} />
              </div>
              <motion.p className="mt-5 text-[11px] uppercase tracking-[.4em] text-[#9aa0a6]" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
                initial={{ opacity: 0, letterSpacing: "0.6em" }} animate={{ opacity: 1, letterSpacing: "0.4em" }} transition={{ duration: 0.6, delay: 0.55, ease: "easeOut" }}>
                Est. 2025 · Dhaka
              </motion.p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
