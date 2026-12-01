import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { formatTaka, isSoldOut, lowestPrice, variantsOf } from "../lib/products";
import { cn, EASE } from "../lib/utils";

export default function ProductCard({ product: p, index = 0 }) {
  const variants = variantsOf(p);
  const [active, setActive] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const v = variants[active] ?? variants[0];
  const img = v.images[0] ?? p.images[0];
  const hoverImg = v.images[1];
  const soldOut = isSoldOut(p);
  const price = (typeof v.price === "number" && v.price > 0 ? v.price : null) ?? lowestPrice(p);
  const href = `/product/${p.slug}${v.id !== "default" ? `?color=${encodeURIComponent(v.id)}` : ""}`;

  return (
    <motion.div initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, delay: Math.min(index, 6) * 0.05, ease: EASE }}>
      <Link to={href} className="group block card-lift relative overflow-hidden bg-ink-2 border border-white/5">
        <div className="relative aspect-[4/5] overflow-hidden bg-ink">
          {!loaded && <div className="img-skeleton absolute inset-0" />}
          {img && (
            <img key={img} src={img} alt={p.name} loading={index < 2 ? "eager" : "lazy"} decoding="async"
              onLoad={() => setLoaded(true)} onError={() => setLoaded(true)}
              className={cn("absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]",
                soldOut && "grayscale-[0.55] opacity-70")} />
          )}
          {hoverImg && (
            <img src={hoverImg} alt="" loading="lazy" decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
          )}
          {soldOut ? (
            <>
              <div className="absolute inset-0 bg-ink/35" />
              <div className="absolute inset-0 grid place-items-center">
                <span className="eyebrow text-[10px] md:text-[11px] px-4 py-2 bg-ink/85 border border-chrome/50 text-bone tracking-[0.3em] backdrop-blur-sm">Sold out</span>
              </div>
            </>
          ) : p.badge ? (
            <div className="absolute top-3 right-3 eyebrow px-2.5 py-1 bg-[oklch(0.42_0.16_25/0.85)] border border-white/10">{p.badge.replace("-", " ")}</div>
          ) : null}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink to-transparent pointer-events-none" />
        </div>
        <div className="px-4 py-4 md:px-5 md:py-5 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow text-fog/70 mb-1.5 truncate">{p.category} · {v.name}</p>
              <h3 className="font-display text-lg tracking-wide leading-tight">{p.name}</h3>
            </div>
            <span className="chrome-text font-mono text-[11px] tracking-[0.16em] whitespace-nowrap pt-2 tabular-nums">
              {price !== null ? formatTaka(price) : "PRICE SOON"}
              {p.compareAt > (price ?? 0) && <span className="block text-fog/50 line-through text-[10px]">{formatTaka(p.compareAt)}</span>}
            </span>
          </div>
          {variants.length > 1 && (
            <div className="mt-2 flex items-center gap-2">
              {variants.map((x, i) => (
                <button key={x.id} type="button" aria-label={`Preview ${x.name}`}
                  onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}
                  onClick={(e) => { e.preventDefault(); setActive(i); }}
                  className={cn("relative h-5 w-5 rounded-full border transition",
                    i === active ? "border-chrome ring-2 ring-chrome/40 ring-offset-2 ring-offset-ink-2" : "border-white/25 hover:border-white/60")}
                  style={x.swatchImage ? { backgroundImage: `url(${x.swatchImage})`, backgroundSize: "cover", backgroundPosition: "center" } : { backgroundColor: x.hex }} />
              ))}
            </div>
          )}
          <div className="flex items-center gap-3 mt-1">
            <span className="eyebrow text-fog/60">{p.gsm}</span>
            {p.print && (
              <>
                <span className="w-1 h-1 rounded-full bg-fog/40" />
                <span className="eyebrow text-fog/60">{p.print}</span>
              </>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
