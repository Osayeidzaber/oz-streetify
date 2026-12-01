import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Instagram, MapPin, MessageCircle } from "lucide-react";
import { useSettings } from "../lib/site";
import { EASE } from "../lib/utils";

const up = (delay = 0) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay, ease: EASE } });

export function About() {
  return (
    <div className="pt-32 md:pt-40 pb-24 min-h-screen">
      <div className="mx-auto max-w-[1000px] px-6 md:px-10 text-center">
        <motion.p {...up()} className="eyebrow text-fog">About Streetify</motion.p>
        <motion.h1 {...up(0.1)} className="mt-5 font-display text-6xl md:text-8xl leading-[0.88]">
          Making <span className="chrome-text italic">History.</span>
        </motion.h1>
        <motion.p {...up(0.25)} className="mt-10 text-lg md:text-xl text-fog leading-relaxed max-w-2xl mx-auto">
          Elevating Bangladesh's fashion scene with bold, premium gothic apparel crafted for those who refuse to blend in.
        </motion.p>
        <motion.div {...up(0.4)} className="mt-14">
          <Link to="/shop" className="btn-chrome px-8 py-4 text-xs inline-flex items-center gap-3">Shop the collection <ArrowRight className="w-4 h-4" /></Link>
        </motion.div>
        <motion.div {...up(0.55)} className="mt-24 grid grid-cols-3 gap-6 max-w-lg mx-auto">
          {[{ k: "2025", v: "Founded" }, { k: "20K+", v: "Followers" }, { k: "64", v: "Districts" }].map((s) => (
            <div key={s.v} className="stat-block">
              <p className="chrome-text font-display text-3xl md:text-4xl">{s.k}</p>
              <p className="eyebrow text-fog/80 mt-1">{s.v}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}

export function Contact() {
  const { general, policies } = useSettings();
  const { instagram: INSTAGRAM, instagram_alt: INSTAGRAM_ALT, phone: PHONE, whatsapp: WHATSAPP } = general;
  return (
    <div className="pt-32 md:pt-40 pb-24 min-h-screen">
      <div className="mx-auto max-w-[1100px] px-6 md:px-10">
        <motion.p {...up()} className="eyebrow text-fog">Get in touch</motion.p>
        <motion.h1 {...up(0.1)} className="mt-3 font-display text-5xl md:text-7xl leading-[0.9]">
          Reach the <span className="chrome-text italic">team.</span>
        </motion.h1>

        <motion.a {...up(0.2)} href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer"
          className="mt-14 block border border-chrome/40 bg-gradient-to-br from-white/[0.06] to-transparent p-8 md:p-10 card-lift">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <MessageCircle className="w-5 h-5 text-chrome" strokeWidth={1.6} />
                <p className="eyebrow text-chrome">Primary · fastest reply</p>
              </div>
              <p className="font-display text-3xl md:text-4xl chrome-text">WhatsApp us</p>
              <p className="mt-2 font-mono tracking-widest text-bone">{PHONE}</p>
            </div>
            <span className="btn-chrome px-7 py-4 text-xs">Open WhatsApp</span>
          </div>
        </motion.a>

        <motion.div {...up(0.3)} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-white/10 p-8 bg-ink-2/30">
            <Instagram className="w-4 h-4 text-fog mb-5" strokeWidth={1.5} />
            <p className="eyebrow text-fog/60 mb-2">Optional · secondary</p>
            <p className="font-display text-xl text-bone">Instagram DM</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[INSTAGRAM, INSTAGRAM_ALT].filter(Boolean).map((h) => (
                <a key={h} href={`https://instagram.com/${h}`} target="_blank" rel="noopener noreferrer"
                  className="rounded-full border border-white/15 hover:border-chrome/50 px-4 py-2 text-xs font-mono text-fog hover:text-bone transition-colors">@{h}</a>
              ))}
            </div>
          </div>
          <div className="border border-white/10 p-8 bg-ink-2/40">
            <MapPin className="w-5 h-5 text-chrome mb-5" strokeWidth={1.5} />
            <p className="eyebrow text-fog mb-2">Where we ship</p>
            <p className="font-display text-2xl">Bangladesh · Nationwide</p>
            <p className="text-fog mt-3 text-sm">All 64 districts. Delivery charge paid on delivery.</p>
          </div>
        </motion.div>

        <motion.div {...up(0.4)} className="mt-16 border border-white/10 p-8 md:p-12 bg-ink-2/40">
          <p className="eyebrow text-fog mb-4">Shipping & returns</p>
          <div className="grid md:grid-cols-3 gap-6 text-sm text-fog">
            {[["Orders", policies.orders], ["Delivery", policies.shipping], ["Returns", policies.returns]].filter(([, t]) => t).map(([k, t]) => (
              <p key={k}><span className="text-bone font-medium">{k}</span> — {t}</p>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center">
      <div className="concrete grain absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/40 to-ink" />
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE }} className="relative z-10 text-center px-6 max-w-2xl">
        <p className="eyebrow text-fog">Error · 404</p>
        <h1 className="mt-4 font-display text-[22vw] md:text-[14vw] leading-[0.8] chrome-text">404</h1>
        <h2 className="font-display text-3xl md:text-5xl mt-6 leading-tight">Ghost page. <span className="chrome-text italic">Nothing here.</span></h2>
        <p className="mt-6 text-fog max-w-md mx-auto">The link you followed either never existed or was buried in the archive. Head back before it finds you.</p>
        <Link to="/" className="mt-10 btn-chrome px-8 py-4 text-xs inline-flex items-center gap-2">Back to Streetify <ArrowRight className="w-4 h-4" /></Link>
      </motion.div>
    </div>
  );
}
