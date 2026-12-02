"use client";
import { useState } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate } from "@/lib/router";
import { ArrowUpRight } from "lucide-react";
import { formatTaka, isSoldOut, lowestPrice, variantsOf } from "../lib/products";
import { cn } from "../lib/utils";

/**
 * Product card. `framed` draws the thin light frame used on grids.
 * Hover: frame brightens and lifts, photo eases in and crossfades to the second shot,
 * a "View piece" bar slides up. Sold out: greyed and dimmed, label in the middle.
 */
export default function ProductCard({ product: p, index = 0, framed = false, className }) {
  const variants = variantsOf(p);
  const [active, setActive] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const v = variants[active] ?? variants[0];
  const img = v?.images[0] ?? p.images[0];
  const hoverImg = v?.images[1];
  const soldOut = isSoldOut(p);
  const price = (typeof v?.price === "number" && v.price > 0 ? v.price : null) ?? lowestPrice(p);
  const href = `/product/${p.slug}${v && v.id !== "default" ? `?color=${encodeURIComponent(v.id)}` : ""}`;
  const kicker = [p.category, v && v.name !== "Default" ? v.name : null].filter(Boolean).join(" · ");

  // the tapped photo grows into the product page's main photo (View Transitions)
  const [opening, setOpening] = useState(false);
  const navigate = useNavigate();
  const open = (e) => {
    if (!document.startViewTransition || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    flushSync(() => setOpening(true));
    document.startViewTransition(() => flushSync(() => { setOpening(false); navigate(href); }));
  };

  return (
    <div className={cn(soldOut && "opacity-60 hover:opacity-90 transition-opacity", className)}>
      <Link to={href} onClick={open} className="group block">
        <div className={cn("transition-[border-color,transform,box-shadow] duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
          framed ? "frame" : "border line",
          !soldOut && "group-hover:-translate-y-1 group-hover:border-white group-hover:shadow-[0_24px_50px_-28px_#000,0_0_24px_-12px_#ffffff40]")}>
          <div className="relative aspect-[4/5] overflow-hidden bg-ink-2" style={opening ? { viewTransitionName: "product-photo" } : undefined}>
            {!loaded && <div className="skeleton absolute inset-0" />}
            {img && (
              <img key={img} src={img} alt={p.name} loading={index < 4 ? "eager" : "lazy"} decoding="async"
                onLoad={() => setLoaded(true)} onError={() => setLoaded(true)}
                className={cn("absolute inset-0 w-full h-full object-cover transition-[transform,opacity,filter] duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)]",
                  loaded ? "opacity-100 blur-0" : "opacity-0 blur-md",
                  soldOut ? "grayscale" : "group-hover:scale-[1.06]",
                  hoverImg && !soldOut && "group-hover:opacity-0")} />
            )}
            {hoverImg && !soldOut && (
              <img src={hoverImg} alt="" loading="lazy" decoding="async"
                className="absolute inset-0 w-full h-full object-cover opacity-0 scale-[1.06] group-hover:opacity-100 group-hover:scale-100 transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)]" />
            )}
            {soldOut ? (
              <div className="absolute inset-0 grid place-items-center bg-[#050506]/45">
                <span className="px-4 py-1.5 border border-white/40 text-[10px] uppercase tracking-[.26em] text-bone bg-[#050506]/70">Sold out</span>
              </div>
            ) : (
              <>
                {p.badge && <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[image:var(--silver)] text-ink text-[9px] font-semibold uppercase tracking-[.2em]">{p.badge.replace("-", " ")}</span>}
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-between px-4 py-3 bg-[#050506]/80 backdrop-blur-sm text-[10px] uppercase tracking-[.24em] translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]">
                  View piece <ArrowUpRight className="w-3.5 h-3.5" aria-hidden />
                </span>
              </>
            )}
          </div>
        </div>
        {kicker && <p className="eyebrow !text-[9px] mt-4 truncate">{kicker}</p>}
        <h3 className="font-display text-base md:text-[17px] leading-snug mt-2 line-clamp-2">{p.name}</h3>
        <p className="mt-2 flex items-baseline justify-between gap-3 text-sm tabular-nums">
          <span className={soldOut ? "text-fog line-through decoration-white/30" : ""}>
            {price !== null ? formatTaka(price) : "Price soon"}
            {!soldOut && p.compareAt > (price ?? 0) && <span className="ml-2 text-fog line-through">{formatTaka(p.compareAt)}</span>}
          </span>
          {p.gsm && /\d/.test(p.gsm) && <span className="text-fog text-xs">{String(p.gsm).replace(/gsm/i, "").trim()} GSM</span>}
        </p>
      </Link>
      {variants.length > 1 && (
        <div className="mt-3 flex items-center gap-3">
          {variants.map((x, i) => (
            <button key={x.id} type="button" aria-label={`Preview ${x.name}`} aria-pressed={i === active}
              onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
              className={cn("relative h-5 w-5 rounded-full border transition before:absolute before:-inset-2.5 before:content-['']",
                i === active ? "border-bone ring-1 ring-bone ring-offset-2 ring-offset-ink" : "border-white/25 hover:border-white/60")}
              style={x.swatchImage ? { backgroundImage: `url(${x.swatchImage})`, backgroundSize: "cover", backgroundPosition: "center" } : { backgroundColor: x.hex }} />
          ))}
        </div>
      )}
    </div>
  );
}
