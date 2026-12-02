"use client";
// Page-level motion: scroll progress, back-to-top, cursor glow, magnetic, tilt, spotlight, parallax, press.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { cn } from "../../lib/utils";

const finePointer = () => typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 5. Thin chrome line across the top that fills as you scroll. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.3 });
  return <motion.div aria-hidden className="fixed left-0 right-0 top-0 z-[60] h-[2px] origin-left" style={{ scaleX: x, background: "linear-gradient(90deg,#7d838a,#fff,#9fa5ab)" }} />;
}

/** 6. Round chrome button that appears after a screen of scrolling. */
export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 1.2);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" })}
          initial={{ opacity: 0, y: 16, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.8 }}
          whileHover={{ y: -3 }} whileTap={{ scale: 0.9 }} transition={{ type: "spring", stiffness: 380, damping: 24 }}
          className="fixed left-4 md:left-6 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-50 w-11 h-11 rounded-full grid place-items-center border border-white/25 bg-[#0a0b0c]/85 text-bone hover:border-white/60">
          <ArrowUp className="w-4 h-4" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/** 10. Light that follows the cursor inside a box. */
export function Spotlight({ children, className, size = 360 }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);
  return (
    <div ref={ref} className={cn("relative", className)}
      onPointerMove={(e) => { if (!finePointer()) return; const r = ref.current.getBoundingClientRect(); setPos([e.clientX - r.left, e.clientY - r.top]); }}
      onPointerLeave={() => setPos(null)}>
      <span aria-hidden className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300" style={{
        opacity: pos ? 1 : 0, background: pos ? `radial-gradient(${size}px circle at ${pos[0]}px ${pos[1]}px,#ffffff14,#0000 70%)` : "none" }} />
      {children}
    </div>
  );
}

/** 11. Moves its child slower than the page while it scrolls past. */
export function Parallax({ children, distance = 40, className }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance]);
  return <motion.div ref={ref} style={reduced() ? undefined : { y }} className={className}>{children}</motion.div>;
}

/** 12. Springy press on any tappable thing. */
export function Press({ children, className, as = "div" }) {
  const M = motion[as];
  return <M whileTap={{ scale: 0.96 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} className={className}>{children}</M>;
}

/** 13. Fades and lifts its child the first time it scrolls into view. */
export function Reveal({ children, delay = 0, y = 24, className }) {
  return (
    <motion.div initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay }} className={className}>{children}</motion.div>
  );
}

/** 14. Floats gently up and down (ornaments). */
export function Float({ children, className, amp = 8, dur = 6 }) {
  return <motion.div animate={reduced() ? undefined : { y: [0, -amp, 0] }} transition={{ duration: dur, repeat: Infinity, ease: "easeInOut" }} className={className}>{children}</motion.div>;
}
