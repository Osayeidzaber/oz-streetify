"use client";
// Buttons, feedback and small UI pieces in the chrome style.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";
import { Check, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "../../lib/utils";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = [0.16, 1, 0.3, 1];

/** Chrome light travelling round the edge of a pill. */
export function BorderBeam({ className, radius = 999 }) {
  return <span aria-hidden className={cn("border-beam pointer-events-none absolute -inset-px", className)} style={{ borderRadius: radius }} />;
}

/** Copy text with a tick that pops in. */
export function CopyButton({ text, label = "Copy", className }) {
  const [ok, setOk] = useState(false);
  const go = async () => {
    try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1600); } catch { toast.error("Couldn't copy."); }
  };
  return (
    <button type="button" onClick={go} aria-label={ok ? "Copied" : label}
      className={cn("inline-flex items-center gap-1.5 min-h-11 px-3 text-xs uppercase tracking-[.16em] text-fog hover:text-bone", className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={ok ? "ok" : "c"} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ duration: 0.2 }}>
          {ok ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </motion.span>
      </AnimatePresence>
      {ok ? "Copied" : label}
    </button>
  );
}

/** Native share sheet on phones, copy-link fallback elsewhere. */
export function ShareButton({ title, url, className }) {
  const go = async () => {
    const link = url || window.location.href;
    if (navigator.share) { try { await navigator.share({ title, url: link }); } catch { /* dismissed */ } return; }
    try { await navigator.clipboard.writeText(link); toast.success("Link copied"); } catch { toast.error("Couldn't copy the link."); }
  };
  return (
    <motion.button type="button" onClick={go} whileTap={{ scale: 0.92 }} aria-label="Share"
      className={cn("inline-flex items-center gap-2 min-h-11 px-3 text-xs uppercase tracking-[.16em] text-fog hover:text-bone", className)}>
      <Share2 className="w-4 h-4" /> Share
    </motion.button>
  );
}

/** Drawn tick in a chrome circle. */
export function SuccessCheck({ size = 72, className }) {
  return (
    <motion.svg width={size} height={size} viewBox="0 0 72 72" className={className} initial="a" animate="b" aria-hidden>
      <defs><linearGradient id="sc-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#7d838a" /><stop offset="1" stopColor="#f2f4f6" /></linearGradient></defs>
      <motion.circle cx="36" cy="36" r="33" fill="none" stroke="url(#sc-g)" strokeWidth="2.5"
        variants={{ a: { pathLength: 0 }, b: { pathLength: 1 } }} transition={{ duration: 0.7, ease: EASE }} />
      <motion.path d="M22 37l9 9 19-20" fill="none" stroke="#ecedef" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"
        variants={{ a: { pathLength: 0 }, b: { pathLength: 1 } }} transition={{ duration: 0.45, ease: EASE, delay: 0.55 }} />
    </motion.svg>
  );
}

/** Three dots that breathe (loading). */
export function LoadingDots({ className }) {
  return (
    <span className={cn("inline-flex gap-1", className)} role="status" aria-label="Loading">
      {[0, 1, 2].map((i) => <motion.span key={i} className="w-1.5 h-1.5 rounded-full bg-current" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }} />)}
    </span>
  );
}

/** Step progress with a chrome bar that slides between steps. */
export function Stepper({ steps, current, className }) {
  return (
    <ol className={cn("flex items-center gap-2", className)} aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} className="flex-1 min-w-0" aria-current={i === current ? "step" : undefined}>
          <div className="relative h-[3px] bg-white/10 overflow-hidden rounded-full">
            <motion.div className="absolute inset-y-0 left-0 rounded-full" style={{ background: "linear-gradient(90deg,#7d838a,#fff)" }}
              initial={false} animate={{ width: i < current ? "100%" : i === current ? "50%" : "0%" }} transition={{ duration: 0.6, ease: EASE }} />
          </div>
          <span className={cn("mt-2 block truncate text-xs uppercase tracking-[.14em]", i <= current ? "text-bone" : "text-fog")}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

/** Twinkling four-point stars scattered over an area. */
export function Sparkles({ count = 14, className }) {
  const [stars] = useState(() => Array.from({ length: count }, () => ({ x: Math.random() * 100, y: Math.random() * 100, s: Math.random() * 8 + 5, d: Math.random() * 3 })));
  return (
    <span aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
      {stars.map((p, i) => (
        <motion.svg key={i} viewBox="0 0 10 10" width={p.s} height={p.s} className="absolute" style={{ left: `${p.x}%`, top: `${p.y}%` }}
          animate={reduced() ? { opacity: 0.5 } : { opacity: [0, 1, 0], scale: [0.6, 1, 0.6], rotate: [0, 45, 90] }} transition={{ duration: 2.6, repeat: Infinity, delay: p.d }}>
          <path d="M5 0L6 4L10 5L6 6L5 10L4 6L0 5L4 4Z" fill="#ecedef" />
        </motion.svg>
      ))}
    </span>
  );
}

/** Faint dot grid that fades at the edges. */
export function DotPattern({ className }) {
  return <span aria-hidden className={cn("pointer-events-none absolute inset-0", className)} style={{
    backgroundImage: "radial-gradient(#ffffff1f 1px,transparent 1px)", backgroundSize: "18px 18px",
    maskImage: "radial-gradient(ellipse at center,#000 30%,transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse at center,#000 30%,transparent 75%)" }} />;
}

/** Marquee whose speed and direction follow how fast you scroll. */
export function VelocityMarquee({ children, base = 40, className }) {
  const x = useMotionValue(0);
  const { scrollY } = useScroll();
  const v = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(v, [-1500, 0, 1500], [-4, 1, 4], { clamp: false });
  const ref = useRef(null);
  useAnimationFrame((_, dt) => {
    if (reduced() || !ref.current) return;
    const w = ref.current.scrollWidth / 2;
    let nx = x.get() - (base * dt / 1000) * Math.max(0.4, Math.abs(factor.get())) * Math.sign(factor.get() || 1);
    if (nx <= -w) nx += w; if (nx > 0) nx -= w;
    x.set(nx);
  });
  return <motion.div ref={ref} style={{ x }} className={cn("flex w-max", className)}>{children}{children}</motion.div>;
}

/** Underline that slides between nav items (shared layoutId). */
export function NavUnderline({ id = "nav-underline" }) {
  return <motion.span layoutId={id} aria-hidden className="absolute left-0 right-0 -bottom-px h-px bg-bone" transition={{ type: "spring", stiffness: 420, damping: 34 }} />;
}

/** Keyboard key hint. */
export const Kbd = ({ children, className }) => (
  <kbd className={cn("inline-grid place-items-center min-w-6 h-6 px-1.5 rounded-md border border-white/20 bg-white/5 text-[11px] font-mono text-fog", className)}>{children}</kbd>
);

/** Ring that fills to a fraction. */
export function ProgressRing({ value = 0, size = 40, stroke = 3, className, label }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className={className} role="img" aria-label={label ?? `${Math.round(value * 100)}%`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ffffff1a" strokeWidth={stroke} />
      <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ecedef" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0, value))) }}
        transition={{ duration: 0.9, ease: EASE }} style={{ rotate: -90, transformOrigin: "50% 50%" }} />
    </svg>
  );
}
