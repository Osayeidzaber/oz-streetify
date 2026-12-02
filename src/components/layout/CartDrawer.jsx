"use client";
import { Link } from "@/lib/router";
import { useEffect, useState } from "react";
import { Drawer } from "vaul";
import { ArrowRight, Minus, Plus, X } from "lucide-react";
import Ornament from "../ui/Ornament";
import { useCart } from "../../lib/cart";

/** True on phone-width screens; the bag becomes a bottom sheet there. */
function useIsPhone() {
  const q = "(max-width: 639px)";
  const [m, setM] = useState(false); // drawer is closed on first paint, so the server value never shows
  useEffect(() => { const mq = window.matchMedia(q); const on = () => setM(mq.matches); on(); mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); }, []);
  return m;
}

function Line({ l, setQty, remove }) {
  return (
    <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-4 py-4 border-b line">
      <div className="w-[72px] h-[90px] border line overflow-hidden bg-ink-2">
        {l.image && <img src={l.image} alt={l.name} className="w-full h-full object-cover" />}
      </div>
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <h4 className="font-display text-[15px] leading-snug">{l.name}</h4>
          <button onClick={() => remove(l.variantId)} className="text-fog hover:text-bone text-xs uppercase tracking-[.16em] shrink-0 min-h-8">Remove</button>
        </div>
        <p className="eyebrow mt-1.5 !text-xs inline-flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full border border-white/30" style={{ backgroundColor: l.hex }} />
          {l.colorName} · {l.size}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <div className="inline-flex items-center rounded-full border line">
            <button className="w-9 h-9 grid place-items-center" onClick={() => setQty(l.variantId, l.qty - 1)} aria-label="Decrease"><Minus className="w-3 h-3" /></button>
            <span className="w-6 text-center text-sm tabular-nums">{l.qty}</span>
            <button className="w-9 h-9 grid place-items-center" onClick={() => setQty(l.variantId, l.qty + 1)} aria-label="Increase"><Plus className="w-3 h-3" /></button>
          </div>
          <span className="text-sm tabular-nums">{l.price ? `৳${(l.price * l.qty).toLocaleString()}` : "Price soon"}</span>
        </div>
      </div>
    </div>
  );
}

export default function CartDrawer() {
  const { isOpen, close, lines, setQty, remove, count } = useCart();
  const priced = lines.length > 0 && lines.every((l) => l.price);
  const subtotal = priced ? `৳${lines.reduce((n, l) => n + l.price * l.qty, 0).toLocaleString()}` : "Price soon";

  const phone = useIsPhone();
  return (
    <Drawer.Root open={isOpen} onOpenChange={(o) => !o && close()} direction={phone ? "bottom" : "right"}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[70] bg-[#030304]/75" />
        <Drawer.Content aria-describedby={undefined}
          className={phone
            ? "fixed inset-x-0 bottom-0 z-[80] max-h-[calc(88vh/var(--z,1))] bg-ink border-t line flex flex-col rounded-t-[20px] outline-none"
            : "fixed right-0 top-0 bottom-0 z-[80] w-[460px] bg-ink border-l line flex flex-col outline-none"}>
          {phone && <div aria-hidden className="mx-auto mt-3 h-1 w-10 rounded-full bg-white/25" />}
          <div className="flex items-center justify-between px-6 py-5 border-b line">
            <div>
              <p className="eyebrow !text-xs">Your bag</p>
              <Drawer.Title className="gothic chrome text-[44px] mt-1">{count} {count === 1 ? "piece" : "pieces"}</Drawer.Title>
            </div>
            <button onClick={close} className="w-11 h-11 grid place-items-center rounded-full border line hover:border-white/40" aria-label="Close bag"><X className="w-4 h-4" /></button>
          </div>
          {lines.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center px-8 py-12 text-center gap-5">
              <Ornament name="barb-heart" className="h-28 w-auto opacity-80" />
              <p className="font-display text-xl">Your bag is empty.</p>
              <Link to="/shop" onClick={close} className="btn-chrome px-7 min-h-12 gap-2">Shop the collection <ArrowRight className="w-3.5 h-3.5" /></Link>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto px-6" data-lenis-prevent data-vaul-no-drag>
                {lines.map((l) => <Line key={l.variantId} l={l} setQty={setQty} remove={remove} />)}
                <Ornament name="barb-heart" className="block mx-auto my-10 h-24 w-auto opacity-60" />
              </div>
              <div className="border-t line px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <div className="flex items-baseline justify-between">
                  <span className="eyebrow">Subtotal</span>
                  <span className="font-display chrome text-2xl tabular-nums">{subtotal}</span>
                </div>
                <p className="mt-2 text-xs text-fog">Delivery and discounts are worked out at checkout.</p>
                <Link to="/checkout" onClick={close} className="btn-chrome w-full min-h-14 mt-4 gap-2">Checkout <ArrowRight className="w-3.5 h-3.5" /></Link>
              </div>
            </>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
