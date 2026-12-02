"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Check, Copy, ExternalLink, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/lib/router";
import { api } from "../../lib/api";
import { BASE } from "../AdminApp";
import { EASE, Label, Pill } from "../chrome";
import { tk } from "../ui";

const UNDO_MS = 10_000;
const ago = (d) => {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

/** Every manual bKash payment waiting for a check, as big cards: copy the TXN, tap Verified, 10 s to undo. */
export default function VerifyList({ rows, onChanged }) {
  const [done, setDone] = useState({});     // order id → {amount, until}
  const [busy, setBusy] = useState("");
  const inflight = useRef(false);   // blocks a second tap before React re-renders
  const timers = useRef({});
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

  const copy = async (txn) => {
    try { await navigator.clipboard.writeText(txn); toast.success("Copied"); } catch { toast.error("Couldn't copy. Long-press to select it."); }
  };

  const verify = async (o) => {
    if (inflight.current) return;
    inflight.current = true;
    setBusy(o.id);
    try {
      await api.admin("/api/admin/order-action", { order_id: o.id, action: "verify_payment", amount: o.upfront_amount, expect_pending: true });
      setDone((d) => ({ ...d, [o.id]: { amount: o.upfront_amount } }));
      timers.current[o.id] = setTimeout(() => { delete timers.current[o.id]; onChanged?.(); }, UNDO_MS);
    } catch (e) {
      toast.error(e.message ?? "Couldn't verify.");
    } finally { inflight.current = false; setBusy(""); }
  };

  const undo = async (o) => {
    if (inflight.current) return;
    inflight.current = true;
    clearTimeout(timers.current[o.id]); delete timers.current[o.id];
    setBusy(o.id);
    try {
      await api.admin("/api/admin/order-action", { order_id: o.id, action: "unverify_payment", amount: done[o.id].amount });
      setDone((d) => { const n = { ...d }; delete n[o.id]; return n; });
      toast("Back in the list.");
    } catch (e) {
      toast.error(e.message ?? "Couldn't undo.");
      onChanged?.();
    } finally { inflight.current = false; setBusy(""); }
  };

  if (!rows.length) return (
    <div className="py-16 text-center text-[#9aa0a6]" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
      <p className="text-2xl text-[#ecedef]" style={{ fontFamily: "Cinzel, serif", fontWeight: 700 }}>All checked.</p>
      <p className="mt-2 text-[15px]">No bKash payments are waiting.</p>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 text-[#ecedef]" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
        <AnimatePresence initial={false}>
          {rows.map((o, i) => {
            const ok = done[o.id];
            return (
              <motion.li key={o.id} layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.5, ease: EASE, delay: Math.min(i, 8) * 0.04 }}
                className="relative border border-white/15 bg-[#0a0b0c] overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  {ok ? (
                    <motion.div key="ok" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4, ease: EASE }}
                      className="flex items-center gap-3 px-4 py-3">
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 18 }}
                        className="w-9 h-9 rounded-full grid place-items-center text-[#0a0b0c] shrink-0" style={{ background: "linear-gradient(#f4f5f7,#aeb3b8)" }}><Check className="w-5 h-5" /></motion.span>
                      <span className="flex-1 text-sm">#{o.number} · verified {tk(ok.amount)}</span>
                      <button type="button" disabled={busy === o.id} onClick={() => undo(o)} className="inline-flex items-center gap-1.5 min-h-11 px-3 text-xs uppercase tracking-[.16em] underline underline-offset-4 disabled:opacity-50">
                        <Undo2 className="w-4 h-4" /> Undo
                      </button>
                      <motion.span aria-hidden className="absolute left-0 bottom-0 h-0.5 bg-white/50 origin-left w-full" initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: UNDO_MS / 1000, ease: "linear" }} />
                    </motion.div>
                  ) : (
                    <motion.div key="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }} className="p-4 md:p-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-lg" style={{ fontFamily: "Cinzel, serif", fontWeight: 700 }}>#{o.number}</span>
                        <span className="text-xs text-[#9aa0a6]">{ago(o.created_at)}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-[#9aa0a6]">
                        <a href={`tel:${o.phone}`} className="underline underline-offset-4 decoration-white/20">{o.phone}</a>
                        {o.manual_account && <span>to {o.manual_account}</span>}
                      </div>
                      <Label className="mt-4 !mb-1">Expected</Label>
                      <p className="text-2xl tabular-nums">{tk(o.upfront_amount)}</p>
                      <Label className="mt-4 !mb-1">Transaction ID</Label>
                      {o.manual_txn ? (
                        <button type="button" onClick={() => copy(o.manual_txn)} className="group w-full flex items-center justify-between gap-3 border border-white/15 px-3 min-h-12 hover:border-white/40 text-left">
                          <span className="font-mono text-xl md:text-2xl tracking-wider break-all select-all">{o.manual_txn}</span>
                          <Copy className="w-4 h-4 shrink-0 text-[#9aa0a6] group-hover:text-white" />
                        </button>
                      ) : <p className="border border-white/15 px-3 py-3 text-sm text-[#9aa0a6]">No transaction ID given. Check the order before verifying.</p>}
                      <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                        <Pill loading={busy === o.id} disabled={!!busy} onClick={() => verify(o)}>Verified</Pill>
                        <Link to={`${BASE}/orders/${o.number}`} className="inline-flex items-center justify-center gap-1.5 rounded-full min-h-12 px-5 border border-white/25 text-xs uppercase tracking-[.16em] hover:bg-white/[0.06]">
                          Doesn't match <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </MotionConfig>
  );
}
