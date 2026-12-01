import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ArrowRight, Copy, Tag, X } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "../lib/cart";
import { api } from "../lib/api";
import { useSettings } from "../lib/site";
import { PLAN_LABEL, enabledPlans } from "../../shared/pricing.js";
import { cn } from "../lib/utils";

const Star = () => <span className="text-[oklch(0.72_0.14_40)]">*</span>;

function Field({ label, value, onChange, placeholder, multiline, required, mono }) {
  const [focus, setFocus] = useState(false);
  const cls = cn("peer w-full bg-transparent px-0 pt-6 pb-2 text-sm outline-none border-b border-white/15 focus:border-white/60 transition placeholder:text-transparent",
    mono && "font-mono tracking-widest uppercase");
  const common = { value, onChange: (e) => onChange(e.target.value), placeholder: placeholder ?? " ", onFocus: () => setFocus(true), onBlur: () => setFocus(false) };
  return (
    <label className="relative block">
      <span className={cn("absolute left-0 pointer-events-none transition-all eyebrow", value.length > 0 || focus ? "top-0 text-fog text-[10px]" : "top-6 text-fog/60")}>
        {label} {required && <Star />}
      </span>
      {multiline ? <textarea className={cn(cls, "min-h-[90px] resize-none")} {...common} /> : <input className={cls} {...common} />}
    </label>
  );
}

function Row({ label, value, muted, accent, bold }) {
  return (
    <div className="flex justify-between items-center gap-4">
      <span className={cn("eyebrow", accent ? "text-chrome" : muted ? "text-fog/70" : "text-fog")}>{label}</span>
      <span className={cn("font-mono tabular-nums", accent ? "text-chrome text-xs" : bold ? "text-bone text-base" : "text-sm text-bone")}>{value}</span>
    </div>
  );
}

function Choice({ active, onClick, title, sub }) {
  return (
    <button type="button" onClick={onClick}
      className={cn("border py-4 px-4 text-left transition flex flex-col gap-1", active ? "chrome-fill border-transparent" : "border-white/15 text-fog hover:border-white/40")}>
      <span className="text-sm font-medium uppercase tracking-widest">{title}</span>
      {sub && <span className={cn("text-[10px] tracking-[0.16em] uppercase", active ? "opacity-80" : "text-fog/70")}>{sub}</span>}
    </button>
  );
}

const tk = (n) => `৳${Math.round(n ?? 0).toLocaleString("en-US")}`;

export default function Checkout() {
  const cart = useCart();
  const navigate = useNavigate();
  const { payments, shipping, checkout } = useSettings();
  const [zoneIdForPlans, setZoneIdForPlans] = useState("");
  const zoneNoCod = (shipping.zones ?? []).find((z) => z.id === zoneIdForPlans)?.cod === false;
  const plans = enabledPlans(payments).filter((p) => !(p === "cod" && zoneNoCod));
  const zones = (shipping.zones ?? []).filter((z) => z.enabled !== false);
  const methods = payments.methods ?? {};
  const accounts = (payments.manual_accounts ?? []).filter((a) => a.enabled !== false && a.number);

  const [f, setF] = useState({ name: "", phone: "", email: "", instagram: "", address: "", district: "", notes: "", ack: false });
  const [zoneId, setZoneId] = useState("");
  const [plan, setPlan] = useState("");
  const [method, setMethod] = useState("");
  const [account, setAccount] = useState("");
  const [txn, setTxn] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState(null);
  const [quoteErr, setQuoteErr] = useState(null);
  const [placing, setPlacing] = useState(false);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));

  // sensible defaults once settings arrive
  useEffect(() => setZoneIdForPlans(zoneId), [zoneId]);
  useEffect(() => { if ((!plan || !plans.includes(plan)) && plans.length) setPlan(plans[0]); }, [plans.join()]); // eslint-disable-line
  useEffect(() => {
    if (method) return;
    if (methods.bkash_online) setMethod("bkash_online"); else if (methods.manual) setMethod("manual");
  }, [methods.bkash_online, methods.manual]); // eslint-disable-line
  useEffect(() => { if (!account && accounts[0]) setAccount(accounts[0].label); }, [accounts.length]); // eslint-disable-line

  // live server-side quote (prices, stock, discount, shipping)
  const items = useMemo(() => cart.lines.map((l) => ({ variant_id: l.variantId, qty: l.qty })), [cart.lines]);
  useEffect(() => {
    if (items.length === 0) return;
    let alive = true;
    const t = setTimeout(() => {
      api.post("/api/cart-quote", { items, discount_code: code, zone_id: zoneId, plan, phone: f.phone })
        .then((q) => {
          if (!alive) return;
          setQuote(q); setQuoteErr(null);
          if (code && q.discount_error) { toast.error(q.discount_error); setCode(""); }
        })
        .catch((e) => alive && setQuoteErr(e.message));
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [items, code, zoneId, plan]); // eslint-disable-line

  const t = quote?.totals;
  const upfront = t?.upfront ?? 0;
  const needsPayment = upfront > 0;

  const copy = (v) => { navigator.clipboard?.writeText(v); toast.success("Copied."); };

  const submit = async (e) => {
    e.preventDefault();
    if (quoteErr) return toast.error(quoteErr);
    if (!zoneId) return toast.error("Choose your delivery area.");
    if (!plan) return toast.error("Choose a payment option.");
    if (needsPayment && !method) return toast.error("Choose how you'll pay.");
    if (needsPayment && method === "manual" && !txn.trim()) return toast.error("Enter the Transaction ID from your payment.");
    if (checkout.require_policy_ack && !f.ack) return toast.error("Please accept the order policy.");
    setPlacing(true);
    try {
      const r = await api.post("/api/checkout", {
        items, customer: f, zone_id: zoneId, plan, method: needsPayment ? method : null,
        manual_account: account, manual_txn: txn, discount_code: code, notes: f.notes, ack: f.ack,
      });
      cart.clear();
      if (r.redirect) { window.location.href = r.redirect; return; }
      navigate(r.url, { replace: true });
    } catch (err) {
      toast.error(err.message || "Something went wrong.");
      setPlacing(false);
    }
  };

  if (cart.lines.length === 0) {
    return (
      <div className="pt-32 md:pt-40 pb-24 min-h-screen">
        <div className="mx-auto max-w-[720px] px-6 md:px-10 text-center">
          <p className="eyebrow text-fog">Checkout</p>
          <h1 className="mt-4 font-display text-5xl md:text-6xl">Nothing to check out.</h1>
          <p className="mt-6 text-fog">Your bag is empty. Grab something first.</p>
          <Link to="/shop" className="mt-8 inline-flex btn-chrome px-8 py-4 text-xs items-center gap-2">Shop the collection <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </div>
    );
  }

  const planSub = (p) => {
    if (p === "full") return "Nothing to pay on delivery";
    if (p === "advance") return `${payments.advance_percent ?? 30}% now${payments.advance_includes_shipping ? " + delivery" : ""}`;
    const r = payments.cod_upfront;
    return r === "shipping" ? "Pay delivery charge now" : r === "advance" ? `${payments.advance_percent ?? 30}% now` : "Pay everything on delivery";
  };

  return (
    <div className="pt-32 md:pt-40 pb-24">
      <div className="mx-auto max-w-[1200px] px-6 md:px-10">
        <button onClick={() => navigate(-1)} className="eyebrow text-fog hover:text-bone inline-flex items-center gap-2 mb-8"><ArrowLeft className="w-3.5 h-3.5" /> Back</button>
        <p className="eyebrow text-fog">Checkout</p>
        <h1 className="mt-3 font-display text-5xl md:text-6xl leading-[0.9]">Confirm your <span className="chrome-text italic">order.</span></h1>

        <form onSubmit={submit} className="mt-14 grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8 lg:gap-12">
          <div className="glass p-6 md:p-10 space-y-10">
            <section className="space-y-5">
              <p className="eyebrow text-chrome">1 · Contact & delivery</p>
              <div className="grid md:grid-cols-2 gap-5">
                <Field label="Full name" value={f.name} onChange={(v) => set("name", v)} required />
                <Field label="Phone number" value={f.phone} onChange={(v) => set("phone", v)} placeholder="01XXXXXXXXX" required />
              </div>
              <div className="grid md:grid-cols-2 gap-5">
                <Field label={`Instagram username${checkout.require_instagram ? "" : " (optional)"}`} value={f.instagram} onChange={(v) => set("instagram", v.replace(/^@/, ""))} required={checkout.require_instagram} />
                <Field label="District / City" value={f.district} onChange={(v) => set("district", v)} required />
              </div>
              <Field label="Email (optional · for order updates)" value={f.email} onChange={(v) => set("email", v.trim())} placeholder="you@example.com" />
              <Field label="Full delivery address" value={f.address} onChange={(v) => set("address", v)} multiline required />
              <div>
                <p className="eyebrow text-fog mb-3">Delivery area <Star /></p>
                <div className="grid sm:grid-cols-2 gap-3">
                  {zones.map((z) => (
                    <button key={z.id} type="button" onClick={() => setZoneId(z.id)}
                      className={cn("border p-4 text-left transition", zoneId === z.id ? "border-chrome bg-white/[0.06] ring-1 ring-chrome/40" : "border-white/15 hover:border-white/40")}>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-sm font-medium uppercase tracking-widest text-bone">{z.name}</span>
                        <span className="font-mono text-sm chrome-text">৳{z.rate}</span>
                      </div>
                      {z.eta && <p className="mt-1 eyebrow text-[10px] text-fog">Arrives in {z.eta}</p>}
                      {z.description && <p className="mt-2 text-xs text-fog/80 leading-relaxed">{z.description}</p>}
                      {z.districts && <p className="mt-1 text-[11px] text-fog/60">Covers: {z.districts}</p>}
                      {z.cod === false && <p className="mt-2 text-[10px] uppercase tracking-widest text-[oklch(0.72_0.14_40)]">No cash on delivery</p>}
                    </button>
                  ))}
                </div>
                {shipping.free_shipping_over > 0 && <p className="mt-2 text-[11px] text-fog/60">Free delivery on orders over ৳{shipping.free_shipping_over}.</p>}
              </div>
            </section>

            <section className="space-y-5">
              <p className="eyebrow text-chrome">2 · Payment</p>
              <div className={cn("grid gap-3", plans.length > 2 ? "md:grid-cols-3" : "grid-cols-2")}>
                {plans.map((p) => <Choice key={p} active={plan === p} onClick={() => setPlan(p)} title={PLAN_LABEL[p]} sub={planSub(p)} />)}
              </div>

              {t && (
                <div className="border border-chrome/40 bg-chrome/[0.08] p-4">
                  <p className="eyebrow text-chrome text-[10px]">{needsPayment ? "Pay now" : "Nothing to pay now"}</p>
                  <p className="mt-2 font-display text-3xl chrome-text tabular-nums">{tk(upfront)}</p>
                  {t.dueOnDelivery > 0 && <p className="mt-2 text-[11px] text-fog/80">Remaining {tk(t.dueOnDelivery)} is paid to the courier on delivery.</p>}
                </div>
              )}

              {needsPayment && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {methods.bkash_online && <Choice active={method === "bkash_online"} onClick={() => setMethod("bkash_online")} title="bKash" sub="Pay securely online" />}
                    {methods.manual && <Choice active={method === "manual"} onClick={() => setMethod("manual")} title="Send money" sub="bKash / Nagad · enter TXN ID" />}
                  </div>
                  {method === "manual" && (
                    <div className="border border-chrome/25 bg-gradient-to-br from-white/[0.04] to-transparent p-6 space-y-4">
                      <p className="eyebrow text-chrome tracking-[0.32em]">Send {tk(upfront)} to</p>
                      <div className="space-y-2.5">
                        {accounts.map((a) => (
                          <label key={a.label} className="flex items-center justify-between gap-4 border-b border-white/5 last:border-0 pb-2.5 last:pb-0 cursor-pointer">
                            <span className="flex items-center gap-3">
                              <input type="radio" name="acct" checked={account === a.label} onChange={() => setAccount(a.label)} className="accent-white" />
                              <span>
                                <span className="eyebrow text-bone block">{a.label}</span>
                                {a.note && <span className="text-[10px] text-fog/70">{a.note}</span>}
                              </span>
                            </span>
                            <span className="flex items-center gap-3">
                              <span className="font-mono text-base tracking-widest text-bone select-all">{a.number}</span>
                              <button type="button" onClick={() => copy(a.number)} className="p-1.5 border border-white/10 hover:border-white/40 transition" aria-label="Copy"><Copy className="w-3.5 h-3.5 text-fog" /></button>
                            </span>
                          </label>
                        ))}
                      </div>
                      {payments.manual_instructions && <p className="text-[11px] text-fog/80 leading-relaxed">{payments.manual_instructions}</p>}
                      <Field label="Transaction ID" value={txn} onChange={setTxn} placeholder="e.g. 8N7K3AB2Q1" mono required />
                    </div>
                  )}
                  {method === "bkash_online" && <p className="text-[11px] text-fog/70">You'll be taken to bKash to pay {tk(upfront)}, then brought back here.</p>}
                </>
              )}
            </section>

            <section className="space-y-5">
              <p className="eyebrow text-chrome">3 · Extras</p>
              <div>
                <p className="eyebrow text-fog mb-3">Discount code</p>
                {code && quote?.discount ? (
                  <div className="flex items-center justify-between border border-chrome/40 bg-chrome/[0.06] p-4">
                    <div className="flex items-center gap-3">
                      <Tag className="w-4 h-4 text-chrome" />
                      <div>
                        <p className="font-mono text-sm tracking-widest">{quote.discount.code}</p>
                        <p className="text-[11px] text-fog/80 mt-0.5">
                          {quote.discount.type === "percent" ? `${quote.discount.value}% off` : quote.discount.type === "fixed" ? `৳${quote.discount.value} off` : "Free delivery"}
                        </p>
                      </div>
                    </div>
                    <button type="button" onClick={() => { setCode(""); setCodeInput(""); }} className="p-2 border border-white/10 hover:border-red-400/50 transition" aria-label="Remove code"><X className="w-3.5 h-3.5" /></button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input value={codeInput} onChange={(e) => setCodeInput(e.target.value.toUpperCase())} placeholder="ENTER CODE"
                      className="flex-1 bg-transparent px-0 py-3 text-sm outline-none border-b border-white/15 focus:border-white/60 font-mono tracking-widest uppercase" />
                    <button type="button" onClick={() => setCode(codeInput.trim())} disabled={!codeInput.trim()} className="btn-ghost px-5 py-2.5 text-xs disabled:opacity-50">Apply</button>
                  </div>
                )}
              </div>
              {checkout.order_notes !== false && <Field label="Notes (optional)" value={f.notes} onChange={(v) => set("notes", v)} multiline />}

              {(checkout.policy_points?.length > 0 || checkout.require_policy_ack) && (
                <div className="border border-[oklch(0.48_0.14_40/0.5)] bg-[oklch(0.42_0.16_25/0.08)] p-5">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-[oklch(0.72_0.14_40)] shrink-0 mt-0.5" />
                    <div className="text-sm text-fog leading-relaxed">
                      {checkout.policy_points?.length > 0 && (
                        <>
                          <p className="text-bone font-medium mb-2">Before you order, please note:</p>
                          <ul className="space-y-1.5 list-disc pl-5">{checkout.policy_points.map((x) => <li key={x}>{x}</li>)}</ul>
                        </>
                      )}
                      {checkout.require_policy_ack && (
                        <label className="mt-4 flex items-start gap-3 cursor-pointer">
                          <input type="checkbox" checked={f.ack} onChange={(e) => set("ack", e.target.checked)} className="mt-1 w-4 h-4 accent-white" />
                          <span className="text-bone text-sm">I have read and accept the order policy.</span>
                        </label>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>

            <button type="submit" disabled={placing || !!quoteErr} className="btn-chrome w-full py-5 text-xs inline-flex items-center justify-center gap-3 disabled:opacity-60">
              {placing ? "Placing order…" : method === "bkash_online" && needsPayment ? <>Pay {tk(upfront)} with bKash <ArrowRight className="w-4 h-4" /></> : <>Place order <ArrowRight className="w-4 h-4" /></>}
            </button>
          </div>

          <aside className="lg:sticky lg:top-32 self-start">
            <div className="glass p-6 md:p-8">
              <p className="eyebrow text-fog mb-5">Order summary</p>
              <div className="space-y-4 max-h-[400px] overflow-y-auto" data-lenis-prevent>
                {cart.lines.map((l) => {
                  const q = quote?.lines?.find((x) => x.variant_id === l.variantId);
                  return (
                    <div key={l.variantId} className="flex gap-3">
                      <div className="w-16 h-20 bg-ink-2 overflow-hidden shrink-0">
                        {l.image && <img src={l.image} alt="" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-display text-sm leading-snug truncate">{l.name}</p>
                        <p className="eyebrow text-fog/70 mt-1 inline-flex items-center gap-1.5">
                          <span className="inline-block w-2 h-2 rounded-full border border-white/30" style={{ backgroundColor: l.hex }} />
                          {l.colorName} · {l.size} · x{l.qty}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-fog">{q ? tk(q.line_total) : ""}</span>
                    </div>
                  );
                })}
              </div>
              <div className="hairline my-6" />
              {quoteErr ? (
                <p className="text-sm text-[oklch(0.72_0.14_40)]">{quoteErr}</p>
              ) : t ? (
                <div className="space-y-2 text-sm">
                  <Row label="Subtotal" value={tk(t.subtotal)} />
                  {t.discountTotal > 0 && <Row label={`Discount · ${quote.discount?.code ?? ""}`} value={`-${tk(t.discountTotal)}`} accent />}
                  <Row label={zoneId ? `Delivery · ${zones.find((z) => z.id === zoneId)?.name ?? ""}` : "Delivery (choose area)"} value={zoneId ? (t.shippingTotal === 0 ? "Free" : tk(t.shippingTotal)) : "—"} muted />
                  <div className="hairline my-3" />
                  <Row label="Total" value={tk(t.total)} bold />
                  <Row label="Pay now" value={tk(t.upfront)} accent />
                  {t.dueOnDelivery > 0 && <Row label="On delivery" value={tk(t.dueOnDelivery)} muted />}
                </div>
              ) : (
                <p className="text-xs text-fog/60">Calculating…</p>
              )}
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
