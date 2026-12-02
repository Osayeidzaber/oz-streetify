"use client";
import { useEffect, useState } from "react";
import { useLocation } from "@/lib/router";
import { AnimatePresence, motion } from "framer-motion";
import { Instagram, MessageCircle, Phone, X } from "lucide-react";
import { cn, EASE } from "../../lib/utils";
import { igUrl, useSettings } from "../../lib/site";

export default function SupportButton() {
  const [open, setOpen] = useState(false);
  const { general } = useSettings();
  // Product pages have a sticky buy bar on mobile; sit above it instead of covering "Buy now".
  const aboveBar = useLocation().pathname.startsWith("/product/");
  useEffect(() => {
    const on = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Contact support" aria-expanded={open}
        className={cn("fixed right-4 md:right-5 z-[55] group md:bottom-5", aboveBar ? "bottom-[calc(5.5rem+env(safe-area-inset-bottom))]" : "bottom-[max(1.25rem,env(safe-area-inset-bottom))]")}>
        <span className="relative grid place-items-center w-12 h-12 md:w-14 md:h-14 rounded-full chrome-fill border border-white/20 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.7)] transition-transform group-hover:scale-105 group-active:scale-95">
          <MessageCircle className="w-5 h-5" strokeWidth={2.2} />
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="fixed inset-0 z-[90] bg-ink/60" onClick={() => setOpen(false)} />
            {/* grows out of the support button (bottom-right origin) and shrinks back into it */}
            <motion.div role="dialog" aria-modal="true" aria-label="Contact support"
              style={{ transformOrigin: "bottom right" }}
              initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1, transition: { duration: 0.28, ease: EASE } }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
              className={cn("fixed z-[95] right-4 md:right-5 w-[calc(100vw-2rem)] max-w-[400px] bg-ink-2 border border-white/10 p-7 md:p-8 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]",
                aboveBar ? "bottom-[calc(9.5rem+env(safe-area-inset-bottom))] md:bottom-24" : "bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-24")}>
              <button onClick={() => setOpen(false)} className="absolute top-3 right-3 w-11 h-11 grid place-items-center text-fog hover:text-bone" aria-label="Close"><X className="w-4 h-4" /></button>
              <h3 className="font-display text-2xl md:text-3xl leading-tight pr-8">Message us on Instagram</h3>
              <p className="mt-3 text-sm text-fog leading-relaxed">For help with an order, sizing or a payment, send us a DM and the team will reply.</p>
              <div className="mt-6 divide-y divide-white/10 border-y border-white/10">
                <a href={igUrl(general.instagram)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 min-h-12 text-bone hover:text-chrome transition-colors">
                  <Instagram className="w-4 h-4 text-fog" aria-hidden /><span className="text-sm">@{general.instagram}</span>
                </a>
                <a href={`tel:+88${general.phone}`} className="flex items-center gap-3 min-h-12 text-bone hover:text-chrome transition-colors">
                  <Phone className="w-4 h-4 text-fog" aria-hidden /><span className="text-sm tabular-nums">{general.phone}</span>
                </a>
              </div>
              <p className="mt-4 text-xs text-fog">Replies {general.support_hours?.replace(/\.$/, "").toLowerCase()}</p>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
