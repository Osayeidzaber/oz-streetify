"use client";
import { useEffect, useRef } from "react";
import { Link } from "@/lib/router";
import { animate, motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight, Instagram } from "lucide-react";
import Ornament from "../ui/Ornament";
import FluxLines from "../reactbits/FluxLines";
import { BorderBeam, Sparkles } from "../fx/ui";
import { igUrl, useSettings } from "../../lib/site";
import { EASE } from "../../lib/utils";

const STATS = [[20, "K+", "Followers"], [250, "+", "GSM base"], [64, "", "Districts"]];

/** Number that counts up from 0 the first time it's on screen. */
function CountUp({ to, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView || !ref.current) return;
    const c = animate(0, to, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = `${Math.round(v)}${suffix}`; } });
    return () => c.stop();
  }, [inView, to, suffix]);
  return <span ref={ref} className="tabular-nums">{to}{suffix}</span>;
}

// Floating ornaments: [name, className, depth] — depth sets how far each drifts with the mouse and scroll.
const FLOAT = [
  ["butterfly", "left-[14%] top-[22%] h-24 md:h-36 opacity-30", 30],
  ["star-eye", "right-[16%] top-[18%] h-14 md:h-20 opacity-35", 45],
  ["bat-heart", "left-[20%] bottom-[18%] h-20 md:h-28 opacity-25", 60],
  ["chain-cross", "right-[22%] bottom-[16%] h-24 md:h-36 opacity-25", 25],
  ["stars", "left-[44%] top-[12%] h-10 md:h-14 opacity-40", 70],
];

function Floater({ name, className, depth, mx, my, scrollY }) {
  const x = useTransform(mx, (v) => v * depth);
  const y = useTransform([my, scrollY], ([v, s]) => v * depth - s * depth * 0.01);
  return (
    <motion.div className={`absolute hidden sm:block ${className}`} style={{ x, y }}>
      <Ornament name={name} className="h-full w-auto animate-[float_7s_ease-in-out_infinite]" style={{ animationDelay: `${-depth / 10}s` }} />
    </motion.div>
  );
}

export default function Hero() {
  const { general } = useSettings();
  const ref = useRef(null);
  const mx = useSpring(useMotionValue(0), { stiffness: 40, damping: 18 });
  const my = useSpring(useMotionValue(0), { stiffness: 40, damping: 18 });
  const { scrollY } = useScroll();
  const fade = useTransform(scrollY, [0, 600], [1, 0]);
  const lift = useTransform(scrollY, [0, 600], [0, -80]);

  const onMove = (e) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  const rise = (d) => ({ initial: { y: 28, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { duration: 0.9, ease: EASE, delay: 0.25 + d } });

  return (
    <section ref={ref} onMouseMove={onMove} className="relative overflow-hidden min-h-[calc(100svh/var(--z,1))] flex flex-col items-center justify-center text-center px-5 pt-[120px] md:pt-[140px] pb-16">
      {/* soft spotlight behind the wordmark */}
      <div aria-hidden className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 w-[900px] max-w-[140vw] aspect-square rounded-full bg-[radial-gradient(circle,#ffffff14,#0000_62%)]" />
      <div aria-hidden className="absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_72%)]">
        <FluxLines colors={["#ffffff", "#c9ced4", "#7d838a"]} speed={0.35} scale={1.8} glow={1.4} shimmer={1} lineWidth={0.8} flowDirection="down" clickSwirl={false} mouseStrength={0.6} />
      </div>
      <Sparkles count={16} className="max-w-[900px] mx-auto" />
      <Ornament name="cross-tall" className="hidden lg:block absolute left-[6%] top-1/2 -translate-y-1/2 h-[420px] w-auto opacity-45" />
      <Ornament name="cross-tall" className="hidden lg:block absolute right-[6%] top-1/2 -translate-y-1/2 h-[420px] w-auto opacity-45" />
      {FLOAT.map(([n, c, d]) => <Floater key={n} name={n} className={c} depth={d} mx={mx} my={my} scrollY={scrollY} />)}

      <motion.div style={{ opacity: fade, y: lift }} className="relative">
        <motion.p {...rise(0)} className="eyebrow">Est. 2025 · Bangladesh</motion.p>
        <motion.div {...rise(0.05)}><Ornament name="crown" className="mx-auto mt-5 h-12 md:h-20 w-auto" /></motion.div>
        <motion.h1 initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }} transition={{ duration: 1.2, ease: [0.65, 0, 0.35, 1], delay: 0.35 }}
          className="gothic chrome-sheen text-[24vw] md:text-[200px] leading-[.95] mt-1 px-[.06em]">
          Streetify
        </motion.h1>
        <motion.p {...rise(0.45)} className="font-display font-medium text-[24px] md:text-[34px] -mt-1">
          your closet <span className="accent chrome text-[1.18em]">today.</span>
        </motion.p>
        <motion.div {...rise(0.5)}><Ornament name="divider" className="mx-auto mt-3 h-9 md:h-14 w-auto" /></motion.div>

        <motion.div {...rise(0.6)} className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <span className="relative inline-flex rounded-full"><Link to="/shop" className="btn-chrome min-h-[52px] px-8 gap-2.5 w-full">Shop the collection <ArrowRight className="w-4 h-4" aria-hidden /></Link><BorderBeam /></span>
          <a href={igUrl(general.instagram)} target="_blank" rel="noopener noreferrer" className="btn-ghost min-h-[52px] px-7 gap-2.5">
            <Instagram className="w-4 h-4" aria-hidden /> @{general.instagram}
          </a>
        </motion.div>

        <motion.dl {...rise(0.75)} className="mt-12 md:mt-14 mx-auto grid grid-cols-3 max-w-[640px] border-y line">
          {STATS.map(([n, s, l], i) => (
            <div key={l} className={"py-5 md:py-6 " + (i > 0 ? "border-l line" : "")}>
              <dd className="font-display font-medium chrome text-3xl md:text-[52px] leading-none"><CountUp to={n} suffix={s} /></dd>
              <dt className="eyebrow !text-[9px] md:!text-[10px] mt-2">{l}</dt>
            </div>
          ))}
        </motion.dl>
      </motion.div>

    </section>
  );
}
