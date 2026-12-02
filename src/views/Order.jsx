"use client";
import { RaysShader } from "../components/fx/shaders";
import { CopyButton, SuccessCheck } from "../components/fx/ui";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "@/lib/router";
import { ArrowRight, Check, Package, Search, X } from "lucide-react";
import Ornament from "../components/ui/Ornament";
import { api } from "../lib/api";
import { useSettings } from "../lib/site";
import { cn } from "../lib/utils";

const tk = (n) => `৳${Math.round(n ?? 0).toLocaleString("en-US")}`;
const STEPS = [
  ["placed", "Placed"],
  ["confirmed", "Confirmed"],
  ["booked", "With courier"],
  ["delivered", "Delivered"],
];

function stepIndex(o) {
  if (o.fulfillment_status === "delivered") return 3;
  if (["booked", "in_transit"].includes(o.fulfillment_status)) return 2;
  if (o.status === "confirmed" || o.status === "completed") return 1;
  return 0;
}

function STATUS_TEXT(o) {
  if (o.fulfillment_status === "delivered") return "Delivered. Enjoy the fit!";
  if (o.fulfillment_status === "returned") return "The parcel is being returned to us. We'll be in touch.";
  if (o.fulfillment_status === "in_transit") return `On the way with Steadfast${o.courier_status ? ` · ${o.courier_status.replaceAll("_", " ")}` : ""}.`;
  if (o.fulfillment_status === "booked") return "Packed and handed to Steadfast. It will be picked up soon.";
  if (o.status === "confirmed") return "Confirmed. We're packing your order.";
  if (o.payment_status === "pending_verification") return "Order received. We're checking your payment.";
  return "Order received. We'll confirm it shortly.";
}

function OrderView({ o, payment }) {
  const { checkout } = useSettings();
  const cancelled = o.status === "cancelled";
  const i = stepIndex(o);
  return (
    <div className="relative isolate mx-auto max-w-[820px] px-6 md:px-10">
      <RaysShader className="-z-10 !-inset-x-[30vw] !bottom-auto h-[520px] [mask-image:linear-gradient(#000,transparent)]" opacity={0.35} />
      {payment === "success" && <div className="mb-8 border border-emerald-400/40 bg-emerald-400/10 p-4 text-sm text-bone">Payment received. Thank you!</div>}
      {(payment === "failed" || payment === "cancelled") && (
        <div className="mb-8 border border-red-400/40 bg-red-400/10 p-4 text-sm text-bone">
          The bKash payment was {payment === "cancelled" ? "cancelled" : "not completed"}, so this order was cancelled. <Link to="/shop" className="underline">Try again</Link>.
        </div>
      )}
      <div className="text-center">
        {cancelled ? (
          <div className="w-16 h-16 rounded-full grid place-items-center mx-auto mb-8 border border-red-400/50"><X className="w-7 h-7" /></div>
        ) : <><SuccessCheck size={72} className="mx-auto mb-8" /></>}
        <p className="eyebrow">Order #{o.number}</p>
        <h1 className="gothic chrome text-[18vw] md:text-[110px] leading-none mt-2">
          {cancelled ? "Order cancelled" : "Order placed"}
        </h1>
        {!cancelled && <Ornament name="star-eye" className="mx-auto h-14 md:h-20 w-auto mt-2 opacity-80" />}
        {!cancelled && <p className="mt-6 text-fog leading-relaxed max-w-xl mx-auto">{checkout.thank_you_message}</p>}
      </div>

      {!cancelled && (
        <div className="mt-12 grid grid-cols-4 gap-2">
          {STEPS.map(([k, label], n) => (
            <div key={k} className="text-center">
              <div className={cn("h-1 mb-3", n <= i ? "chrome-fill" : "bg-white/10")} />
              <p className={cn("eyebrow text-xs", n <= i ? "text-bone" : "text-fog/50")}>{label}</p>
            </div>
          ))}
        </div>
      )}
      {!cancelled && (
        <p className="mt-6 text-center text-sm text-fog">{STATUS_TEXT(o)}</p>
      )}
      {!cancelled && (o.updates?.sms || o.updates?.email) && (
        <p className="mt-2 text-center text-xs text-fog/70">
          We'll send updates {o.updates.sms ? `by SMS to ${o.phone_hint}` : ""}{o.updates.sms && o.updates.email ? " and " : ""}{o.updates.email ? "by email" : ""}. This page refreshes on its own.
        </p>
      )}
      {o.tracking_code && (
        <p className="mt-6 text-center text-sm text-fog">
          Steadfast tracking code: <span className="font-mono text-bone select-all">{o.tracking_code}</span> <CopyButton text={o.tracking_code} />
        </p>
      )}

      <div className="mt-12 glass p-6 md:p-8">
        <div className="space-y-4">
          {o.items.map((it, n) => (
            <div key={n} className="flex gap-3 items-center">
              <div className="w-14 h-16 bg-ink-2 overflow-hidden shrink-0">{it.image && <img src={it.image} alt="" className="w-full h-full object-cover" />}</div>
              <div className="flex-1 min-w-0">
                <p className="font-display text-sm truncate">{it.title}</p>
                <p className="eyebrow text-fog/70 mt-1">{it.color} · {it.size} · x{it.qty}</p>
              </div>
              <span className="font-mono text-sm">{tk(it.line_total)}</span>
            </div>
          ))}
        </div>
        <div className="hairline my-6" />
        <div className="space-y-2 text-sm font-mono">
          <div className="flex justify-between"><span className="eyebrow text-fog">Subtotal</span><span>{tk(o.subtotal)}</span></div>
          {o.discount_total > 0 && <div className="flex justify-between text-chrome"><span className="eyebrow text-chrome">Discount</span><span>-{tk(o.discount_total)}</span></div>}
          <div className="flex justify-between"><span className="eyebrow text-fog">Delivery · {o.zone_name}</span><span>{o.shipping_total ? tk(o.shipping_total) : "Free"}</span></div>
          <div className="flex justify-between text-base"><span className="eyebrow text-bone">Total</span><span>{tk(o.total)}</span></div>
          <div className="flex justify-between"><span className="eyebrow text-fog">Paid</span><span>{tk(o.paid_amount)}{o.payment_status === "pending_verification" ? " (verifying)" : ""}</span></div>
          {!cancelled && o.total - Math.max(o.paid_amount, o.payment_status === "pending_verification" ? o.upfront_amount : 0) > 0 && (
            <div className="flex justify-between"><span className="eyebrow text-fog">Due on delivery</span><span>{tk(o.total - Math.max(o.paid_amount, o.payment_status === "pending_verification" ? o.upfront_amount : 0))}</span></div>
          )}
        </div>
        <p className="mt-6 text-xs text-fog/60">Delivering to {o.name}, {o.address}</p>
      </div>

      <div className="text-center mt-10">
        <Link to="/shop" className="btn-chrome px-8 py-4 text-xs inline-flex items-center gap-2">Keep shopping <ArrowRight className="w-4 h-4" /></Link>
      </div>
    </div>
  );
}

/** /order/:number?key=… (after checkout) */
export function OrderPage() {
  const { number } = useParams();
  const [params] = useSearchParams();
  const [o, setO] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    const load = () => api.post("/api/track-order", { number, key: params.get("key") }).then(setO).catch((e) => setErr(e.message));
    load();
    const t = setInterval(load, 60_000); // live updates while the page is open
    return () => clearInterval(t);
  }, [number]); // eslint-disable-line
  return (
    <div className="pt-32 md:pt-40 pb-24 min-h-screen">
      {o ? <OrderView o={o} payment={params.get("payment")} /> : err ? <TrackForm initialNumber={number} error={err} /> : <p className="text-center eyebrow text-fog">Loading…</p>}
    </div>
  );
}

function TrackForm({ initialNumber = "", error: initialError = null, onFound }) {
  const [number, setNumber] = useState(initialNumber);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [o, setO] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { const r = await api.post("/api/track-order", { number: String(number).replace(/\D/g, ""), phone }); setO(r); onFound?.(r); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  if (o) return <OrderView o={o} />;
  return (
    <div className="mx-auto max-w-2xl px-6">
      <Ornament name="crown" className="mx-auto h-14 md:h-16 w-auto mb-3" />
      <h1 className="gothic chrome text-[16vw] md:text-[96px] leading-none text-center">Track your order</h1>
      <p className="mt-3 text-center text-fog">Enter the order number and the phone number you checked out with.</p>
      <form onSubmit={submit} className="mt-10 glass p-6 space-y-4">
        <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Order number (e.g. 1001)" aria-label="Order number" inputMode="numeric" className="w-full bg-transparent border border-white/20 rounded-full px-4 min-h-12 text-base tabular-nums outline-none focus:border-bone" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number used at checkout" aria-label="Phone number" type="tel" inputMode="tel" autoComplete="tel-national" className="w-full bg-transparent border border-white/20 rounded-full px-4 min-h-12 text-base tabular-nums outline-none focus:border-bone" />
        {error && <p className="text-sm text-[oklch(0.72_0.14_40)]">{error}</p>}
        <button disabled={busy || !number || !phone} className="btn-chrome w-full py-4 text-xs inline-flex items-center justify-center gap-2 disabled:opacity-50">
          <Search className="w-4 h-4" /> {busy ? "Looking…" : "Track order"}
        </button>
      </form>
    </div>
  );
}

export function TrackPage() {
  return <div className="pt-32 md:pt-40 pb-24 min-h-screen"><TrackForm /></div>;
}
