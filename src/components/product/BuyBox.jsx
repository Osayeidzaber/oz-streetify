"use client";
import SpecularButton from "../reactbits/SpecularButton";
import { AnimatedNumber } from "../fx/text";
import { ShareButton } from "../fx/ui";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { formatTaka, sizeAvailable, sizesOf } from "../../lib/products";
import { cn } from "../../lib/utils";

export const MAX_QTY = 20; // matches the server-side per-line limit

/** Price, colour, size, quantity and the two buttons. */
export default function BuyBox({ p, v, variants, setColorId, size, setSize, qty, setQty, price, sizeLeft, onAdd, onBuy }) {
  const cap = Math.min(MAX_QTY, sizeLeft ?? MAX_QTY);
  return (
    <div>
      <p className="font-display chrome text-4xl md:text-[44px] tabular-nums leading-none">
        {price ? <>৳<AnimatedNumber value={price} /></> : <span className="text-base text-fog">Price coming soon</span>}
        {p.compareAt > (price ?? 0) && <span className="ml-3 text-base text-fog line-through [-webkit-text-fill-color:currentColor]">{formatTaka(p.compareAt)}</span>}
      </p>
      <div className="mt-2 flex items-center justify-between gap-3"><p className="eyebrow !text-xs">Cash on delivery · bKash</p><ShareButton title={p.name} className="-mr-3" /></div>
      {p.badge === "pre-order" && <p className="mt-3 text-sm text-bone">Pre-order: ships when the drop arrives.</p>}

      {v && variants.length > 1 && (
        <div className="mt-7">
          <p className="eyebrow !text-bone !text-xs mb-3">Colour — {v.name}</p>
          <div className="flex flex-wrap gap-3">
            {variants.map((x) => (
              <button key={x.id} onClick={() => setColorId(x.id)} aria-label={x.name} aria-pressed={v.id === x.id} title={x.name}
                className={cn("h-11 w-11 rounded-full border transition", v.id === x.id ? "border-bone ring-1 ring-bone ring-offset-[3px] ring-offset-ink" : "border-white/25 hover:border-white/60")}
                style={x.swatchImage ? { backgroundImage: `url(${x.swatchImage})`, backgroundSize: "cover", backgroundPosition: "center" } : { backgroundColor: x.hex }} />
            ))}
          </div>
        </div>
      )}

      <div className="mt-6">
        <p id="size-label" className="eyebrow !text-bone !text-xs mb-3">Size{size ? ` — ${size}` : ""}</p>
        <div className="grid grid-cols-4 gap-2" role="group" aria-labelledby="size-label">
          {sizesOf(p).map((s) => {
            const ok = v ? sizeAvailable(p, v, s) : true;
            return (
              <button key={s} onClick={() => ok && setSize(s)} disabled={!ok} aria-pressed={size === s} aria-label={ok ? `Size ${s}` : `Size ${s}, sold out`}
                className={cn("min-h-12 rounded-full border text-[11px] uppercase tracking-[.16em] tabular-nums transition active:scale-95",
                  size === s ? "chrome-fill border-transparent" : "border-white/15 text-bone hover:border-white/45",
                  !ok && "text-[#5f646a] line-through cursor-not-allowed hover:border-white/15")}>
                {s}
              </button>
            );
          })}
        </div>
        {sizeLeft !== null && sizeLeft <= 5 && <p className="eyebrow !text-xs mt-3" aria-live="polite">Only {sizeLeft} left in {size}</p>}
      </div>

      <div className="mt-6 flex gap-2.5">
        <div className="inline-flex items-center rounded-full border border-white/15" role="group" aria-label="Quantity">
          <button className="w-11 h-12 grid place-items-center disabled:opacity-30" disabled={qty <= 1} onClick={() => setQty((n) => Math.max(1, n - 1))} aria-label="Decrease quantity"><Minus className="w-4 h-4" /></button>
          <span className="w-6 text-center tabular-nums" aria-live="polite">{qty}</span>
          <button className="w-11 h-12 grid place-items-center disabled:opacity-30" disabled={qty >= cap} onClick={() => setQty((n) => Math.min(cap, n + 1))} aria-label="Increase quantity"><Plus className="w-4 h-4" /></button>
        </div>
        <span className="hidden md:flex flex-1"><SpecularButton onClick={onAdd} size="sm" radius={999} lineColor="#ffffff" baseColor="#3a3e43" textColor="#ecedef" tintOpacity={0.02} idleIntensity={0.25} className="w-full min-h-12 !text-[11px] uppercase tracking-[.18em]"><ShoppingBag className="w-4 h-4" aria-hidden /> Add to bag</SpecularButton></span>
      </div>
      <button onClick={onBuy} className="hidden md:inline-flex btn-chrome w-full min-h-[52px] mt-2.5">Buy now</button>
    </div>
  );
}
