import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ChevronDown, Droplets, Image as ImageIcon, Instagram, Layers, Printer, Truck } from "lucide-react";
import ProductCard from "../components/ProductCard";
import { Reveal } from "../components/Layout";
import { useCatalog } from "../lib/products";
import { igUrl, useSettings } from "../lib/site";
import { cn, EASE } from "../lib/utils";

const FEATURES = [
  { icon: Layers, title: "Heavyweight Fabric", body: "250+ GSM tees. 600+ GSM pants. Built to survive the wash cycle and the year." },
  { icon: Droplets, title: "No Shrinkage", body: "Every piece pre-treated. What you wear on day one, you wear on day one hundred." },
  { icon: Printer, title: "DTF Print", body: "Deep-bonded prints that don't peel, crack, or apologise for existing." },
  { icon: Truck, title: "Nationwide Delivery", body: "Bangladesh-wide shipping. Delivery charge paid in advance, confirmed on order." },
];
const STATS = [
  { n: 20, suffix: "K+", v: "Followers" },
  { n: 250, suffix: "+", v: "GSM Base" },
  { n: 64, suffix: "", v: "Districts" },
];
const MARQUEE = ["STREETIFY", "EST. 2025", "DHAKA", "HEAVYWEIGHT", "DTF PRINT", "NO SHRINK", "MADE TO BE WORN HARD", "LIMITED DROPS", "NATIONWIDE"];

function CountUp({ to, suffix = "", duration = 1.8 }) {
  const ref = useRef(null);
  const started = useRef(false);
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = () => {
      if (started.current) return;
      started.current = true;
      const t0 = performance.now();
      const ms = Math.max(300, duration * 1000);
      const step = (t) => {
        const k = Math.min(1, (t - t0) / ms);
        setVal(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(step); else setVal(to);
      };
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { start(); io.disconnect(); } });
    if (ref.current) io.observe(ref.current);
    const fallback = setTimeout(start, 1200);
    return () => { cancelAnimationFrame(raf); clearTimeout(fallback); io.disconnect(); };
  }, [to, duration]);
  return <span ref={ref}>{Math.round(val).toLocaleString("en-US")}{suffix}</span>;
}

function remaining(end) {
  const ms = Math.max(0, end - Date.now());
  return { d: Math.floor(ms / 864e5), h: Math.floor((ms % 864e5) / 36e5), m: Math.floor((ms % 36e5) / 6e4), s: Math.floor((ms % 6e4) / 1e3), done: ms === 0 };
}

function Digit({ value, label }) {
  const s = value.toString().padStart(2, "0");
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[88px] w-[80px] md:h-[120px] md:w-[110px] overflow-hidden border border-white/10 bg-ink-2/70 backdrop-blur">
        <div className="concrete absolute inset-0 opacity-30" />
        <div className="grain absolute inset-0 opacity-20" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
        <div className="absolute inset-0 flex items-center justify-center">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={s} initial={{ y: "60%", opacity: 0, filter: "blur(4px)" }} animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
              exit={{ y: "-60%", opacity: 0, filter: "blur(4px)" }} transition={{ duration: 0.5, ease: EASE }}
              className="chrome-text font-display text-5xl md:text-7xl tabular-nums leading-none">{s}</motion.span>
          </AnimatePresence>
        </div>
        <span className="sheen absolute inset-0 pointer-events-none" />
      </div>
      <span className="eyebrow text-fog/70 mt-3 text-[10px] tracking-[0.32em]">{label}</span>
    </div>
  );
}

function Countdown({ endsAt, title }) {
  const end = new Date(endsAt).getTime();
  const [t, setT] = useState(() => remaining(end));
  useEffect(() => {
    if (Number.isNaN(end)) return;
    const id = setInterval(() => { const r = remaining(end); setT(r); if (r.done) clearInterval(id); }, 1000);
    return () => clearInterval(id);
  }, [end]);
  if (Number.isNaN(end) || t.done) return null;
  const colon = <span className="chrome-text font-display text-4xl md:text-6xl leading-none opacity-40">:</span>;
  return (
    <section className="relative py-20 md:py-28 border-y border-white/10 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="concrete absolute inset-0 opacity-40" />
        <div className="spotlight top-[-30%] left-[10%]" />
        <div className="spotlight bottom-[-40%] right-[5%]" style={{ animationDelay: "-5s" }} />
      </div>
      <div className="relative z-10 mx-auto max-w-[1400px] px-6 md:px-10 text-center">
        <motion.p initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="eyebrow text-fog">Incoming</motion.p>
        <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.1 }}
          className="mt-4 font-display text-4xl md:text-6xl leading-[0.95]"><span className="chrome-text italic">{title}</span></motion.h2>
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.25 }}
          className="mt-12 flex items-center justify-center gap-3 md:gap-5">
          <Digit value={t.d} label="Days" />{colon}<Digit value={t.h} label="Hours" />{colon}<Digit value={t.m} label="Mins" />{colon}<Digit value={t.s} label="Secs" />
        </motion.div>
      </div>
    </section>
  );
}

function TileImage({ src, className, alt = "" }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={cn("relative flex items-center justify-center bg-ink-2 border border-white/5 overflow-hidden", className)}>
        <div className="concrete absolute inset-0 opacity-40" />
        <div className="grain absolute inset-0 opacity-30" />
        <div className="relative z-10 flex flex-col items-center gap-2 text-fog/40">
          <ImageIcon className="w-6 h-6" strokeWidth={1.2} />
          <span className="eyebrow text-[9px] tracking-[0.28em]">Streetify</span>
        </div>
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className={className} />;
}

export default function Home() {
  const { products, collections } = useCatalog();
  const { general, storefront } = useSettings();
  const INSTAGRAM = general.instagram;
  const INSTAGRAM_URL = igUrl(general.instagram);
  const featured = products.slice(0, storefront.featured_count || 4);
  const homeCollections = collections.filter((c) => c.show_on_home);
  const cd = storefront.countdown;
  const hero = useRef(null);
  const { scrollYProgress } = useScroll({ target: hero, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <div>
      {/* Hero */}
      <section ref={hero} className="relative min-h-[100svh] overflow-hidden flex items-end">
        <motion.div style={{ y, opacity }} className="absolute inset-0">
          <div className="concrete absolute inset-0" />
          <div className="grain absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/40 via-ink/60 to-ink" />
          <div className="spotlight top-[-20%] left-[-10%]" />
          <div className="spotlight bottom-[-30%] right-[-15%]" style={{ animationDelay: "-7s" }} />
        </motion.div>
        <div className="relative z-10 mx-auto max-w-[1400px] w-full px-6 md:px-10 pb-24 md:pb-32 pt-40">
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8 }} className="eyebrow flex items-center gap-3 text-fog">
            <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.3, duration: 0.8 }} style={{ transformOrigin: "left" }} className="w-8 h-px bg-chrome/60 block" />
            {" "}Est. 2025 · Bangladesh
          </motion.p>
          <h1 className="mt-6 font-display text-[13vw] md:text-[8.5vw] leading-[0.9] tracking-tight max-w-6xl overflow-hidden">
            {[0, 1].map((i) => (
              <span key={i} className="block overflow-hidden">
                <motion.span initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ delay: 0.35 + i * 0.15, duration: 1, ease: EASE }}
                  className={`inline-block relative ${i === 0 ? "chrome-text" : ""}`}>
                  {i === 1 ? (
                    <><span className="text-bone">your closet</span>{" "}<span className="chrome-text italic">today.</span></>
                  ) : (
                    <>Streetify<span className="sheen absolute inset-0" aria-hidden /></>
                  )}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8 }} className="mt-10 flex flex-col sm:flex-row items-start gap-4">
            <Link to="/shop" className="btn-chrome px-8 py-4 text-xs inline-flex items-center gap-3 group">
              Shop the collection <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="btn-ghost px-6 py-4 text-xs inline-flex items-center gap-2 group">
              <Instagram className="w-4 h-4 transition-transform group-hover:rotate-6" /> @{INSTAGRAM}
            </a>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 1 }} className="mt-16 md:mt-24 grid grid-cols-3 max-w-lg gap-6">
            {STATS.map((s, i) => (
              <motion.div key={s.v} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 + i * 0.12, duration: 0.7 }} className="stat-block">
                <p className="chrome-text font-display text-3xl md:text-4xl tabular-nums"><CountUp to={s.n} suffix={s.suffix} /></p>
                <p className="eyebrow text-fog/80 mt-1">{s.v}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
        <motion.a href="#trust" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 1 }}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 eyebrow text-fog/60 flex flex-col items-center gap-2">
          Scroll <ChevronDown className="w-4 h-4 scroll-nudge" />
        </motion.a>
      </section>

      {/* Marquee */}
      <div className="marquee-band relative border-y border-white/10 py-5 overflow-hidden bg-ink-2/40">
        <div className="marquee-track gap-10 font-display text-2xl md:text-3xl uppercase whitespace-nowrap">
          {[...MARQUEE, ...MARQUEE].map((w, i) => (
            <span key={i} className="flex items-center gap-10">
              <span className={i % 2 === 0 ? "chrome-text" : "text-fog/40"}>{w}</span>
              <span className="text-chrome/30">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* Why Streetify */}
      <section id="trust" className="relative py-20 md:py-28 border-y border-white/10">
        <div className="mx-auto max-w-[1400px] px-6 md:px-10">
          <Reveal>
            <p className="eyebrow text-fog mb-3">Why Streetify</p>
            <h2 className="font-display text-3xl md:text-5xl max-w-3xl leading-tight">Made to be <span className="chrome-text italic">worn hard.</span></h2>
          </Reveal>
          <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-8">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.08}>
                <div className="border-t border-white/10 pt-6">
                  <f.icon className="w-6 h-6 text-chrome mb-4" strokeWidth={1.5} />
                  <h3 className="font-display text-lg mb-2">{f.title}</h3>
                  <p className="text-sm text-fog leading-relaxed">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {cd?.enabled && cd.ends_at && <Countdown endsAt={cd.ends_at} title={cd.title || "New Drop In"} />}

      {/* Categories */}
      <section className="relative py-20 md:py-28 border-t border-white/10">
        <div className="mx-auto max-w-[1400px] px-6 md:px-10">
          <Reveal>
            <p className="eyebrow text-fog mb-3">Shop by category</p>
            <h2 className="font-display text-3xl md:text-5xl">Pick your poison.</h2>
          </Reveal>
          <div className="mt-14 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
            {homeCollections.map((c, i) => {
              const first = products.find((p) => p.collectionIds.includes(c.id));
              const img = c.image_url || first?.images?.[0] || null;
              const label = c.title;
              return (
                <Reveal key={c.id} delay={i * 0.05}>
                  <Link to={`/shop?c=${c.handle}`} className="group relative block aspect-[3/4] overflow-hidden border border-white/5 card-lift">
                    <TileImage src={img} alt={label} className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1400ms] group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <p className="eyebrow text-fog/70 mb-1">Shop</p>
                      <h3 className="font-display text-2xl chrome-text">{label}</h3>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="relative py-24 md:py-36 border-t border-white/10">
        <div className="mx-auto max-w-[1400px] px-6 md:px-10">
          <div className="flex items-end justify-between gap-6 mb-14">
            <Reveal>
              <p className="eyebrow text-fog mb-3">Featured</p>
              <h2 className="font-display text-4xl md:text-6xl leading-[0.95]">In stock. <span className="chrome-text italic">Now.</span></h2>
            </Reveal>
            <Reveal delay={0.15}>
              <Link to="/shop" className="hidden md:inline-flex items-center gap-2 eyebrow text-fog hover:text-bone transition">View all <ArrowRight className="w-3.5 h-3.5" /></Link>
            </Reveal>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {featured.map((p, i) => <ProductCard key={p.slug} product={p} index={i} />)}
          </div>
        </div>
      </section>

      {/* Custom + meme drops */}
      <section className="relative py-24 md:py-36 border-t border-white/10">
        <div className="mx-auto max-w-[1400px] px-6 md:px-10 grid grid-cols-1 md:grid-cols-2 gap-8">
          <Reveal>
            <div className="relative concrete grain overflow-hidden p-10 md:p-14 h-full min-h-[360px] flex flex-col justify-between border border-white/10">
              <div>
                <p className="eyebrow text-fog">Custom prints</p>
                <h3 className="mt-4 font-display text-4xl md:text-5xl chrome-text leading-[0.95]">Your idea.<br /> Our press.</h3>
                <p className="mt-6 text-fog max-w-md">Send us your artwork or brief. DTF quality, our fabric, your name across the chest. DM to start a custom.</p>
              </div>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="mt-8 btn-chrome self-start px-6 py-3 text-xs inline-flex items-center gap-2">
                Request a custom <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="relative overflow-hidden p-10 md:p-14 h-full min-h-[360px] flex flex-col justify-between border border-white/10 bg-ink-2/60">
              <div>
                <p className="eyebrow text-fog">Limited meme drops</p>
                <h3 className="mt-4 font-display text-4xl md:text-5xl leading-[0.95]">Blink and<br /> <span className="chrome-text italic">it's gone.</span></h3>
                <p className="mt-6 text-fog max-w-md">Occasional runs of loud, unserious, always-limited meme tees. Announced on Instagram only. Sizes disappear in hours.</p>
              </div>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="mt-8 btn-ghost self-start px-6 py-3 text-xs inline-flex items-center gap-2">
                <Instagram className="w-3.5 h-3.5" /> Watch the drops
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
