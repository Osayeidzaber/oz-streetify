"use client";
// Text effects: word reveal, scramble, shimmer, glitch, count-up, animated price, typewriter, rotating words.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useInView } from "framer-motion";
import { cn } from "../../lib/utils";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = [0.16, 1, 0.3, 1];

/** 15. Words rise in one after another when scrolled into view. Text stays readable to screen readers. */
export function SplitReveal({ text, className, stagger = 0.06 }) {
  const words = String(text).split(" ");
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden align-bottom">
          <motion.span className="inline-block" initial={{ y: "105%" }} whileInView={{ y: 0 }} viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.8, ease: EASE, delay: i * stagger }}>{w}{i < words.length - 1 ? " " : ""}</motion.span>
        </span>
      ))}
    </span>
  );
}

const GLYPHS = "†✝︎#%&@$*+=?/\\|<>ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** 17. A silver highlight sweeps across text. */
export function ShimmerText({ children, className }) {
  return (
    <span className={cn("relative inline-block bg-clip-text text-transparent animate-[shimmer-text_3.5s_linear_infinite]", className)}
      style={{ backgroundImage: "linear-gradient(110deg,#9aa0a6 35%,#fff 50%,#9aa0a6 65%)", backgroundSize: "250% 100%", WebkitBackgroundClip: "text" }}>
      {children}
    </span>
  );
}

/** 18. RGB-split glitch for headlines (404). */
export function GlitchText({ children, className }) {
  return (
    <span className={cn("glitch relative inline-block", className)} data-text={typeof children === "string" ? children : ""}>{children}</span>
  );
}

/** 19. Counts up from 0 once in view. */
export function CountUp({ to, suffix = "", className, duration = 1.6 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView || !ref.current) return;
    if (reduced()) { ref.current.textContent = `${to}${suffix}`; return; }
    const c = animate(0, to, { duration, ease: EASE, onUpdate: (v) => { if (ref.current) ref.current.textContent = `${Math.round(v)}${suffix}`; } });
    return () => c.stop();
  }, [inView, to, suffix, duration]);
  return <span ref={ref} className={cn("tabular-nums", className)}>{to}{suffix}</span>;
}

/** 20. Number that rolls to its new value (prices, totals). */
export function AnimatedNumber({ value, format = (n) => Math.round(n).toLocaleString("en-US"), className }) {
  const ref = useRef(null);
  const prev = useRef(value);
  useEffect(() => {
    if (!ref.current) return;
    if (reduced() || prev.current === value) { ref.current.textContent = format(value); prev.current = value; return; }
    const c = animate(prev.current, value, { duration: 0.6, ease: EASE, onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v); } });
    prev.current = value;
    return () => c.stop();
  }, [value, format]);
  return <span ref={ref} className={cn("tabular-nums", className)}>{format(value)}</span>;
}

/** 21. Types a line out once in view. */
export function Typewriter({ text, className, speed = 32 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduced()) { setN(text.length); return; }
    const id = setInterval(() => setN((x) => (x >= text.length ? (clearInterval(id), x) : x + 1)), speed);
    return () => clearInterval(id);
  }, [inView, text, speed]);
  return <span ref={ref} className={className} aria-label={text}><span aria-hidden>{text.slice(0, n)}<span className="inline-block w-[1ch] animate-pulse">{n < text.length ? "▍" : ""}</span></span></span>;
}

/** 22. Cycles through words in place. */
export function RotatingWords({ words, className, every = 2400 }) {
  const [i, setI] = useState(0);
  useEffect(() => { if (reduced()) return; const id = setInterval(() => setI((x) => (x + 1) % words.length), every); return () => clearInterval(id); }, [words, every]);
  return (
    <span className={cn("relative inline-grid", className)} aria-live="off">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={i} initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0 }} transition={{ duration: 0.5, ease: EASE }}>{words[i]}</motion.span>
      </AnimatePresence>
    </span>
  );
}
