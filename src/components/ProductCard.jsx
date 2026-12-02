"use client";
import { useState } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate } from "@/lib/router";
import { formatTaka, isSoldOut, lowestPrice, sizeAvailable, variantsOf } from "../lib/products";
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
  // hover shows this product's next photo: the colour's second shot, else the product's next one
  const hoverImg = v?.images[1] ?? [...(v?.images ?? []), ...(p.images ?? [])].find((u) => u && u !== img);
  const soldOut = isSoldOut(p);
  const price = (typeof v?.price === "number" && v.price > 0 ? v.price : null) ?? lowestPrice(p);
  const href = `/product/${p.slug}${v && v.id !== "default" ? `?color=${encodeURIComponent(v.id)}` : ""}`;
  // scarcity: total units left across sizes, only when the store tracks stock
  const tracked = !soldOut && v && Object.keys(v.stock ?? {}).length > 0;
  const left = tracked ? p.sizes.reduce((n, s) => n + (sizeAvailable(p, v, s) ? (v.stock[s] ?? 0) : 0), 0) : null;
  const badge = left !== null && left > 0 && left <= 5 ? `Only ${left} left` : p.badge?.replace("-", " ");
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
        <div className={cn(
          framed ? "frame" : "border line")}>
          <div className="relative aspect-[4/5] overflow-hidden bg-ink-2" style={opening ? { viewTransitionName: "product-photo" } : undefined}>
            {!loaded && <div className="skeleton absolute inset-0" />}
            {img && (
              <img key={img} src={img} alt={p.name} loading={index < 4 ? "eager" : "lazy"} decoding="async"
                onLoad={() => setLoaded(true)} onError={() => setLoaded(true)}
                className={cn("absolute inset-0 w-full h-full object-cover transition-[opacity,filter] duration-500 ease-out",
                  loaded ? "opacity-100 blur-0" : "opacity-0 blur-md",
                  soldOut && "grayscale")} />
            )}
            {hoverImg && !soldOut && (
              <img src={hoverImg} alt="" loading="lazy" decoding="async"
                className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-500 ease-out" />
            )}
            {soldOut ? (
              <div className="absolute inset-0 grid place-items-center bg-[#050506]/45">
                <span className="px-4 py-1.5 border border-white/40 text-xs uppercase tracking-[.26em] text-bone bg-[#050506]/70">Sold out</span>
              </div>
            ) : (
              <>
                {badge && <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[image:var(--silver)] text-ink text-xs font-semibold uppercase tracking-[.16em]">{badge}</span>}
              </>
            )}
          </div>
        </div>
        {kicker && <p className="eyebrow !text-xs !tracking-[.16em] mt-4 truncate">{kicker}</p>}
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
        <div className="mt-3 flex items-center gap-2.5">
          {variants.map((x, i) => (
            <button key={x.id} type="button" aria-label={`Preview ${x.name}`} aria-pressed={i === active}
              onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
              className={cn("relative h-7 w-7 rounded-full border transition before:absolute before:-inset-1 before:content-['']",
                i === active ? "border-bone ring-1 ring-bone ring-offset-2 ring-offset-ink" : "border-white/25 hover:border-white/60")}
              style={x.swatchImage ? { backgroundImage: `url(${x.swatchImage})`, backgroundSize: "cover", backgroundPosition: "center" } : { backgroundColor: x.hex }} />
          ))}
        </div>
      )}
    </div>
  );
}
