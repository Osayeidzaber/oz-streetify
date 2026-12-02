"use client";
// Storefront look for the new admin screens: black, chrome pills, Cinzel headings, Space Grotesk labels.
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { cn } from "../lib/utils";

export const EASE = [0.16, 1, 0.3, 1];
export const SILVER = "linear-gradient(#f4f5f7,#aeb3b8)";
export const CHROME_TEXT = "linear-gradient(180deg,#fff 0%,#e3e6e9 28%,#7d838a 50%,#f2f4f6 63%,#9fa5ab 82%,#fff 100%)";
export const rise = (i = 0) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, ease: EASE, delay: i * 0.05 } });

export function ChromeHeading({ children, accent, className }) {
  return (
    <h1 className={cn("text-[28px] md:text-[40px] leading-[1.05] text-[#ecedef]", className)} style={{ fontFamily: "Cinzel, Georgia, serif", fontWeight: 700 }}>
      {children}{accent && <> <span style={{ fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic", fontWeight: 600, background: CHROME_TEXT, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{accent}</span></>}
    </h1>
  );
}

export const Label = ({ children, className }) => (
  <span className={cn("block text-xs uppercase tracking-[.2em] text-[#9aa0a6] mb-2", className)} style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>{children}</span>
);

export function Pill({ variant = "chrome", loading, className, children, ...rest }) {
  return (
    <motion.button whileTap={{ scale: 0.97 }} {...rest} disabled={rest.disabled || loading}
      className={cn("inline-flex items-center justify-center gap-2 rounded-full min-h-12 px-6 text-xs font-semibold uppercase tracking-[.2em] transition disabled:opacity-40 disabled:cursor-not-allowed",
        variant === "chrome" ? "text-[#0a0b0c] shadow-[inset_0_1px_#fff9,0_10px_30px_-14px_#000] hover:brightness-110"
          : "border border-[#d9dde1] text-[#ecedef] hover:bg-white/[0.06]", className)}
      style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif", ...(variant === "chrome" ? { background: SILVER } : {}), ...rest.style }}>
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}{children}
    </motion.button>
  );
}

export function Chip({ on, className, children, ...rest }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.94 }} layout {...rest}
      className={cn("min-h-11 px-4 rounded-full border text-xs uppercase tracking-[.16em] transition-colors",
        on ? "text-[#0a0b0c] border-transparent" : "border-white/20 text-[#ecedef] hover:border-white/50", className)}
      style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif", ...(on ? { background: SILVER } : {}) }}>
      {children}
    </motion.button>
  );
}

export const fieldCls = "w-full bg-transparent border border-white/15 rounded-none px-4 min-h-12 text-base text-[#ecedef] placeholder:text-[#6e747e] outline-none focus:border-[#ecedef] transition-colors";
