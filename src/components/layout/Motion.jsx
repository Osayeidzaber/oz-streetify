"use client";
import { useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";
import Lenis from "lenis";
import { EASE } from "../../lib/utils";

/** Fade/slide-in when scrolled into view. */
export function Reveal({ children, delay = 0, y = 24, className, once = true }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once, margin: "-80px" });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y }} animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: 0.9, delay, ease: EASE }} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Scroll-triggered group: children wrapped in <InItem> rise in one after another
 * the first time the group scrolls into view.
 */
export function InGroup({ as = "div", children, className, stagger = 0.08, amount = 0.15 }) {
  const M = motion[as];
  return (
    <M className={className} initial="out" whileInView="in" viewport={{ once: true, amount }}
      variants={{ out: {}, in: { transition: { staggerChildren: stagger } } }}>
      {children}
    </M>
  );
}

export function InItem({ as = "div", children, className, y = 40, x = 0, scale = 1, style }) {
  const M = motion[as];
  return (
    <M className={className} style={style}
      variants={{ out: { opacity: 0, y, x, scale }, in: { opacity: 1, y: 0, x: 0, scale: 1, transition: { duration: 0.8, ease: EASE } } }}>
      {children}
    </M>
  );
}

/** Smooth wheel scrolling on desktop pointers only. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window) return;
    // light touch: high lerp so the page follows the wheel closely instead of lagging behind it
    const lenis = new Lenis({ lerp: 0.16, wheelMultiplier: 1, smoothWheel: true });
    let id = 0;
    const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
    id = requestAnimationFrame(raf);
    return () => { cancelAnimationFrame(id); lenis.destroy(); };
  }, []);
  return null;
}
