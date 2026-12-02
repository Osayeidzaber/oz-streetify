"use client";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "@/lib/router";
import { AlertCircle, ArrowLeft, Download, Printer, RefreshCw, Search, ShoppingCart, Truck } from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";
import { BASE } from "../AdminApp";
import VerifyList from "./VerifyList";
import {
  Badge, Button, Card, Empty, FULFILL_BADGE, Field, Input, Modal, NumberInput, PAYMENT_BADGE, PageHeader, STATUS_BADGE,
  Select, Spinner, StatusBadge, Textarea, fmtDate, tk,
} from "../ui";

const TABS = [
  ["all", "All", (q) => q],
  ["action", "Needs action", (q) => q.eq("status", "open")],
  ["verify", "Verify payment", (q) => q.eq("payment_status", "pending_verification").neq("status", "cancelled")],
  ["ship", "To pack & ship", (q) => q.in("status", ["open", "confirmed"]).eq("fulfillment_status", "unfulfilled")],
  ["transit", "In transit", (q) => q.in("fulfillment_status", ["booked", "in_transit"])],
  ["done", "Completed", (q) => q.eq("status", "completed")],
  ["cancelled", "Cancelled", (q) => q.eq("status", "cancelled")],
];
const PAGE = 50;

function toCsv(rows) {
  const cols = ["number", "created_at", "name", "phone", "district", "zone_name", "status", "payment_status", "fulfillment_status", "payment_plan", "subtotal", "discount_total", "shipping_total", "total", "paid_amount", "tracking_code"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export function Orders() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "all";
  const [q, setQ] = useState(params.get("q") ?? "");
  const [tabCounts, setTabCounts] = useState({});
  const [countsTick, setCountsTick] = useState(0);
  useEffect(() => { const pq = params.get("q"); if (pq != null) setQ(pq); }, [params]);
  useEffect(() => {
    Promise.all(TABS.filter(([k]) => k !== "all").map(([k, , f]) =>
      f(supabase.from("orders").select("id", { count: "exact", head: true })).then((r) => [k, r.count ?? 0])))
      .then((pairs) => setTabCounts(Object.fromEntries(pairs)));
  }, [tab, countsTick]);
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const navigate = useNavigate();
  const toggle = (id) => setSel((x) => { const n = new Set(x); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const runBulk = async (opts, printAfter = false) => {
    setBulkBusy(true);
    try {
      let r = await api.admin("/api/admin/order-action", { action: "bulk", order_ids: [...sel], ...opts });
      const unpaid = r.results.filter((x) => !x.ok && x.error === "payment not verified");
      if (unpaid.length && confirm(`${unpaid.length} order(s) have unverified payments. Confirm them anyway?`)) {
        const again = await api.admin("/api/admin/order-action", { action: "bulk", order_ids: rows.filter((o) => unpaid.some((u) => u.number === o.number)).map((o) => o.id), ...opts, force: true });
        r = { results: [...r.results.filter((x) => x.ok || x.error !== "payment not verified"), ...again.results] };
      }
      const ok = r.results.filter((x) => x.ok).length;
      const bad = r.results.filter((x) => !x.ok);
      if (ok) toast.success(`${ok} order${ok === 1 ? "" : "s"} done.`);
      if (bad.length) toast.error(bad.map((x) => `#${x.number}: ${x.error}`).join(" · "));
      setSel(new Set());
      const okIds = r.results.filter((x) => x.ok).map((x) => x.id);
      if (printAfter && okIds.length) navigate(`${BASE}/labels?ids=${okIds.join(",")}&print=1`); else load();
    } catch (e) { toast.error(e.message); } finally { setBulkBusy(false); }
  };

  const load = useCallback(async (quiet) => {
    if (quiet !== true) setLoading(true);
    let query = supabase.from("orders").select("*, order_items(qty)", { count: "exact" }).order("created_at", { ascending: false });
    query = TABS.find((t) => t[0] === tab)[2](query);
    const term = q.trim();
    if (term) {
      const n = parseInt(term.replace(/\D/g, ""), 10);
      query = /^\D*\d{3,6}$/.test(term) && n ? query.or(`number.eq.${n},phone.ilike.%${n}%`) : query.or(`name.ilike.%${term}%,phone.ilike.%${term}%,tracking_code.ilike.%${term}%`);
    }
    const { data, count: c, error } = await query.range(page * PAGE, page * PAGE + PAGE - 1);
    setLoading(false);
    if (error) return toast.error(error.message);
    setRows(data); setCount(c ?? 0); setCountsTick((n) => n + 1);
  }, [tab, q, page]);

  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);
  useEffect(() => setPage(0), [tab, q]);

  const exportCsv = () => {
    const blob = new Blob([toCsv(rows)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const selRows = rows.filter((o) => sel.has(o.id));
  const selCod = selRows.reduce((n, o) => n + Math.max(0, o.total - o.paid_amount), 0);
  const ago = (iso) => {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : fmtDate(iso);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Orders" subtitle={`${count} ${tab === "all" ? "orders" : "in this view"}`} actions={<Button onClick={exportCsv} disabled={!rows.length}><Download className="w-4 h-4" /> Export CSV</Button>} />

      <div className="flex gap-1 overflow-x-auto border-b border-[#1E2126] -mt-2">
        {TABS.map(([k, label]) => (
          <button key={k} onClick={() => { setSel(new Set()); setParams(k === "all" ? {} : { tab: k }); }}
            className={cn("inline-flex items-center gap-2 h-[42px] px-3.5 -mb-px whitespace-nowrap text-sm border-b-2 transition",
              tab === k ? "border-[#F2F4F7] text-white font-semibold" : "border-transparent text-[#9AA0AA] font-medium hover:text-white")}>
            {label}
            {tabCounts[k] != null && (
              <span className={cn("text-[11px] font-semibold px-[7px] py-0.5 rounded-full", tab === k ? "bg-[#F2F4F7] text-[#0A0B0D]" : "bg-[#1E2126] text-[#9AA0AA]")}>{tabCounts[k]}</span>
            )}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2.5 h-[42px] px-3.5 rounded-[10px] bg-[#131518] border border-[#24272D] text-[#9AA0AA]">
        <Search className="w-4 h-4" />
        <input value={q} onChange={(e) => setQ(e.target.value)} type="search" aria-label="Search orders" placeholder="Search by order #, name, phone or tracking code"
          className="flex-1 min-w-0 bg-transparent outline-none text-sm text-[#ECEEF1] placeholder:text-[#6E747E]" />
      </label>

      {sel.size > 0 && (
        <div className="sticky top-2 z-30 flex flex-wrap items-center gap-2.5 px-3.5 py-3 rounded-[14px] bg-[#F2F4F7] text-[#0A0B0D] shadow-[0_12px_40px_-12px_rgba(0,0,0,0.8)]">
          <span className="font-bold text-sm px-1.5">{sel.size} selected</span>
          <span className="text-[13px] text-[#3C4048]">COD to collect {tk(selCod)}</span>
          <span className="flex-1" />
          <button disabled={bulkBusy} onClick={() => runBulk({ confirm: true, book: true }, true)}
            className="h-[38px] px-4 rounded-[10px] bg-[#0A0B0D] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60">
            {bulkBusy ? <Spinner className="w-4 h-4 text-white" /> : <Truck className="w-4 h-4" />} Send to Steadfast &amp; print labels
          </button>
          <button disabled={bulkBusy} onClick={() => runBulk({ confirm: true })} className="h-[38px] px-3.5 rounded-[10px] border border-[#C3C8D0] text-sm font-medium disabled:opacity-60">Confirm only</button>
          <button onClick={() => navigate(`${BASE}/labels?ids=${[...sel].join(",")}`)} className="h-[38px] px-3.5 rounded-[10px] border border-[#C3C8D0] text-sm font-medium inline-flex items-center gap-1.5"><Printer className="w-4 h-4" /> Labels</button>
          <button onClick={() => setSel(new Set())} className="h-[38px] px-2.5 text-sm text-[#3C4048]">Clear</button>
        </div>
      )}

      {tab === "verify" ? (loading ? <div className="py-16 grid place-items-center"><Spinner /></div> : <VerifyList rows={rows} onChanged={() => load(true)} />) : (
      <section className="rounded-2xl border border-[#24272D] bg-[#131518] overflow-hidden">
        {loading ? <div className="py-16 grid place-items-center"><Spinner /></div>
          : rows.length === 0 ? <Empty icon={ShoppingCart} title={q ? "No matching orders" : "No orders here"} body={tab === "all" && !q ? "Orders from your store will show up here." : "Try another tab or search."} />
          : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[860px]">
                <thead>
                  <tr className="text-left text-xs text-[#9AA0AA] bg-[#101215]">
                    <th className="pl-[18px] pr-2 py-3 w-5"><input type="checkbox" aria-label="Select all" className="w-4 h-4 accent-[#F2F4F7] cursor-pointer" checked={rows.length > 0 && sel.size === rows.length} onChange={() => setSel(sel.size === rows.length ? new Set() : new Set(rows.map((o) => o.id)))} /></th>
                    {["Order", "Customer", "Items", "Payment", "Fulfillment", "Total"].map((h, i) => <th key={h} className={cn("py-3 font-medium", i === 5 ? "text-right pr-[18px]" : "px-3")}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => {
                    const items = o.order_items.reduce((n, i) => n + i.qty, 0);
                    return (
                      <tr key={o.id} onClick={() => navigate(`${BASE}/orders/${o.number}`)} className={cn("cursor-pointer transition", sel.has(o.id) ? "bg-[#1A1D22]" : "hover:bg-white/[0.02]")}>
                        <td className="pl-[18px] pr-2 py-3.5 border-t border-[#1C1F24]" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select order ${o.number}`} className="w-4 h-4 accent-[#F2F4F7] cursor-pointer" checked={sel.has(o.id)} onChange={() => toggle(o.id)} /></td>
                        <td className="px-3 py-3.5 border-t border-[#1C1F24] whitespace-nowrap"><span className="font-semibold text-white">#{o.number}</span><span className="block text-xs text-[#9AA0AA]">{ago(o.created_at)}</span></td>
                        <td className="px-3 py-3.5 border-t border-[#1C1F24]">{o.name}<span className="block text-xs text-[#9AA0AA]">{o.phone} · {o.zone_name}</span></td>
                        <td className="px-3 py-3.5 border-t border-[#1C1F24] text-[#C9CED6]">{items} item{items === 1 ? "" : "s"}</td>
                        <td className="px-3 py-3.5 border-t border-[#1C1F24]">{o.status === "cancelled" ? <Badge tone="red">Cancelled</Badge> : <StatusBadge map={PAYMENT_BADGE} value={o.payment_status} />}</td>
                        <td className="px-3 py-3.5 border-t border-[#1C1F24]"><StatusBadge map={FULFILL_BADGE} value={o.fulfillment_status} /></td>
                        <td className="pr-[18px] py-3.5 border-t border-[#1C1F24] text-right font-['Space_Grotesk',sans-serif] font-semibold whitespace-nowrap">{tk(o.total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        <div className="flex items-center justify-between px-[18px] py-3 border-t border-[#1C1F24] text-[13px] text-[#9AA0AA]">
          <span>{count ? `Showing ${page * PAGE + 1}–${Math.min(count, (page + 1) * PAGE)} of ${count}` : ""}</span>
          {count > PAGE && (
            <div className="flex gap-1.5">
              <Button size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button size="sm" disabled={(page + 1) * PAGE >= count} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </div>
      </section>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ detail
export function OrderDetail() {
  const { number } = useParams();
  const navigate = useNavigate();
  const [o, setO] = useState(null);
  const [events, setEvents] = useState([]);
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState("");
  const [modal, setModal] = useState(null);
  const [amount, setAmount] = useState(null);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase.from("orders").select("*, order_items(*)").eq("number", number).maybeSingle();
    setO(data ?? false);
    if (data) {
      const { data: ev } = await supabase.from("order_events").select("*").eq("order_id", data.id).order("created_at", { ascending: false });
      setEvents(ev ?? []);
    }
  }, [number]);
  useEffect(() => { load(); }, [load]);

  const act = async (action, extra = {}) => {
    setBusy(action);
    try {
      const r = await api.admin("/api/admin/order-action", { order_id: o.id, action, ...extra });
      if (r.warning) toast.warning(r.warning); else toast.success("Done.");
      setModal(null);
      await load();
    } catch (e) {
      if (e.data?.needs_force) {
        if (confirm(e.message)) return act(action, { ...extra, force: true });
      } else toast.error(e.message);
    } finally { setBusy(null); }
  };

  const togglePacked = async (item) => {
    setO((x) => ({ ...x, order_items: x.order_items.map((i) => (i.id === item.id ? { ...i, packed: !i.packed } : i)) }));
    const { error } = await supabase.from("order_items").update({ packed: !item.packed }).eq("id", item.id);
    if (error) { toast.error(error.message); load(); }
  };
  const packAll = async () => {
    const { error } = await supabase.from("order_items").update({ packed: true }).eq("order_id", o.id);
    if (error) return toast.error(error.message);
    load();
  };
  const ship = async (extra = {}) => {
    setBusy("ship");
    try {
      const r = await api.admin("/api/admin/order-action", { order_id: o.id, action: "ship", item_ids: o.order_items.filter((i) => i.packed).map((i) => i.id), ...extra });
      toast.success(r.tracking_code ? `Booked with Steadfast · ${r.tracking_code}` : "Sent to shipping.");
      navigate(`${BASE}/labels?ids=${o.id}&print=1`);
    } catch (e) {
      if (e.data?.needs_force && confirm(e.message)) return ship({ ...extra, force: true, partial: true, item_ids: o.order_items.map((i) => i.id) });
      if (!e.data?.needs_force) toast.error(e.message);
      load();
    } finally { setBusy(null); }
  };

  const addNote = async () => {
    if (!note.trim()) return;
    const { data: s } = await supabase.auth.getUser();
    const { error } = await supabase.from("order_events").insert({ order_id: o.id, kind: "note", message: note.trim(), actor: s.user?.email });
    if (error) return toast.error(error.message);
    setNote(""); load();
  };

  if (o === null) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  if (o === false) return <Empty title="Order not found" action={<Link to={`${BASE}/orders`}><Button>Back to orders</Button></Link>} />;

  const due = o.total - o.paid_amount;
  const isOpen = o.status === "open";
  const live = o.status !== "cancelled";
  const packed = o.order_items.filter((i) => i.packed).length;
  const allPacked = packed === o.order_items.length;
  const canShip = live && !o.consignment_id;
  const row = (k, v, cls = "") => (
    <div key={k} className={cn("flex justify-between gap-4", cls)}><span className="text-[#9AA0AA]">{k}</span><span className="text-right">{v}</span></div>
  );
  const dotColor = (k) => ({ note: "#8FB2FF", cancelled: "#FF8A8A", payment: "#F5B83D", courier: "#8FB2FF", confirmed: "#4ADE80" }[k] ?? "#6E747E");

  return (
    <div className="flex flex-col gap-5">
      <Link to={`${BASE}/orders`} className="inline-flex items-center gap-1.5 text-[13px] text-[#9AA0AA] hover:text-white w-fit"><ArrowLeft className="w-3.5 h-3.5" /> Orders</Link>
      <header className="flex flex-wrap items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-['Space_Grotesk',sans-serif] text-[30px] font-semibold tracking-[-0.02em] text-white">#{o.number}</h1>
          {o.status === "cancelled" ? <Badge tone="red">Cancelled</Badge> : <StatusBadge map={PAYMENT_BADGE} value={o.payment_status} />}
          <StatusBadge map={FULFILL_BADGE} value={o.fulfillment_status} />
          <span className="text-[13px] text-[#9AA0AA]">{fmtDate(o.created_at)} · Online store</span>
        </div>
        {live && (
          <div className="flex flex-wrap gap-2">
            {isOpen && <Button loading={busy === "confirm"} onClick={() => act("confirm")}>Confirm only</Button>}
            {o.status === "completed" && <Button onClick={() => act("reopen")}>Reopen</Button>}
            <Button variant="danger" onClick={() => setModal("cancel")}>Cancel order</Button>
          </div>
        )}
      </header>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        <div className="flex flex-col gap-5 min-w-0">
          <section className="rounded-2xl border border-[#24272D] bg-[#131518] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-[22px] py-[18px]">
              <div>
                <h2 className="text-[15px] font-semibold">{canShip ? "Pick & pack" : `Items · ${o.order_items.reduce((n, i) => n + i.qty, 0)}`}</h2>
                {canShip && <p className="text-[13px] text-[#9AA0AA] mt-1">Tick items as they go in the bag</p>}
              </div>
              {canShip && (
                <div className="flex items-center gap-2.5 min-w-[160px]">
                  <div className="flex-1 h-1.5 rounded-full bg-[#1E2126] overflow-hidden"><div className="h-full rounded-full bg-[#4ADE80] transition-all" style={{ width: `${(packed / o.order_items.length) * 100}%` }} /></div>
                  <span className="text-[13px] font-semibold">{packed}/{o.order_items.length}</span>
                </div>
              )}
            </div>
            {o.order_items.map((i) => (
              <label key={i.id} className={cn("flex items-center gap-4 px-[22px] py-3.5 border-t border-[#1C1F24]", canShip && "cursor-pointer", i.packed && canShip && "bg-[#0F1A13]")}>
                {canShip && <input type="checkbox" aria-label={`Packed: ${i.title}`} className="w-5 h-5 accent-[#4ADE80] cursor-pointer shrink-0" checked={i.packed} onChange={() => togglePacked(i)} />}
                <div className="w-[52px] h-16 rounded-[10px] bg-gradient-to-br from-[#2E3238] to-[#15171B] border border-[#2A2D33] overflow-hidden shrink-0">{i.image && <img src={i.image} alt="" className="w-full h-full object-cover" />}</div>
                <div className="flex-1 min-w-0">
                  <p className={cn("text-[15px] font-semibold truncate", i.packed && canShip ? "text-[#9AA0AA] line-through" : "text-white")}>{i.title}</p>
                  <p className="text-[13px] text-[#9AA0AA] mt-0.5">{i.color} / {i.size}{i.sku ? ` · SKU ${i.sku}` : ""}</p>
                </div>
                <span className="text-[13px] text-[#9AA0AA] whitespace-nowrap">{tk(i.unit_price)} × {i.qty}</span>
                <span className="w-[84px] text-right font-['Space_Grotesk',sans-serif] font-semibold">{tk(i.line_total)}</span>
              </label>
            ))}
            {canShip && (
              <div className="flex flex-wrap items-center gap-2.5 px-[22px] py-4 border-t border-[#1C1F24] bg-[#101215]">
                <button type="button" disabled={busy === "ship"} onClick={() => ship()}
                  className={cn("h-11 px-[18px] rounded-[11px] text-sm font-bold inline-flex items-center gap-2.5 transition disabled:opacity-60",
                    allPacked ? "bg-[#F2F4F7] text-[#0A0B0D] hover:bg-white" : "bg-[#2A2D33] text-[#C9CED6] hover:bg-[#33373E]")}>
                  {busy === "ship" ? <Spinner className="w-4 h-4" /> : <Truck className="w-[17px] h-[17px]" />}
                  {allPacked ? "Send to Steadfast & print label" : `Send to Steadfast (${packed}/${o.order_items.length} packed)`}
                </button>
                {!allPacked && <Button onClick={() => packAll()}>Mark all packed</Button>}
                <span className="text-xs text-[#9AA0AA] ml-auto">Books the parcel · COD {tk(Math.max(0, due))} · opens the label</span>
              </div>
            )}
          </section>

          <Card title="Payment" actions={o.status === "cancelled" ? null : <StatusBadge map={PAYMENT_BADGE} value={o.payment_status} />}>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2 text-sm">
                {row("Subtotal", tk(o.subtotal))}
                {o.discount_total > 0 && row(`Discount${o.discount_code ? ` · ${o.discount_code}` : ""}`, <span className="text-[#4ADE80]">−{tk(o.discount_total)}</span>)}
                {row(`Delivery · ${o.zone_name}`, o.shipping_total ? tk(o.shipping_total) : "Free")}
                {row("Total", <span className="font-['Space_Grotesk',sans-serif]">{tk(o.total)}</span>, "pt-2.5 border-t border-[#24272D] font-semibold text-white")}
              </div>
              <div className="rounded-xl bg-[#101215] border border-[#24272D] px-4 py-3.5 flex flex-col gap-2 text-[13px]">
                {row("Plan", o.payment_plan === "full" ? "Pay in full" : o.payment_plan === "advance" ? "Advance + COD" : "Cash on delivery")}
                {o.payment_method === "manual" && row("Sent to", o.manual_account)}
                {o.manual_txn && row("TXN ID", <span className="font-mono select-all">{o.manual_txn}</span>)}
                {o.bkash_trx_id && row("bKash TrxID", <span className="font-mono select-all">{o.bkash_trx_id}</span>)}
                {row("Paid", <b className="text-[#4ADE80]">{tk(o.paid_amount)}</b>)}
                {row("Collect on delivery", <b>{tk(Math.max(0, due))}</b>)}
              </div>
            </div>
            {live && o.payment_status === "pending_verification" && (
              <div className="flex flex-wrap items-center gap-3 mt-4 px-3.5 py-3 rounded-xl bg-[#231C0B] border border-[#3A2E12]">
                <AlertCircle className="w-[18px] h-[18px] text-[#F5B83D] shrink-0" />
                <span className="flex-1 text-[13px] text-[#E9DDC0]">Check your {o.manual_account?.split(" ")[0] ?? "wallet"} app for {tk(o.upfront_amount)} from {o.phone}{o.manual_txn ? ` with TXN ${o.manual_txn}` : ""}.</span>
                <Button variant="warn" size="sm" loading={busy === "verify_payment"} onClick={() => act("verify_payment")}>Verify {tk(o.upfront_amount)} received</Button>
              </div>
            )}
            {live && due > 0 && o.payment_status !== "pending_verification" && (
              <div className="flex flex-wrap gap-2 mt-4">
                <Button size="sm" onClick={() => { setAmount(null); setModal("payment"); }}>Record payment</Button>
                <Button size="sm" loading={busy === "mark_paid"} onClick={() => act("mark_paid")}>Mark fully paid</Button>
              </div>
            )}
          </Card>

          <Card title="Timeline">
            <div className="flex gap-2.5 mb-[18px]">
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Leave a note for the team…" onKeyDown={(e) => e.key === "Enter" && addNote()} />
              <Button onClick={addNote} disabled={!note.trim()}>Post</Button>
            </div>
            <ol className="flex flex-col gap-4 pl-[18px] border-l border-[#24272D]">
              {events.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-6 top-[5px] w-[11px] h-[11px] rounded-full shadow-[0_0_0_3px_#131518]" style={{ background: dotColor(e.kind) }} aria-hidden />
                  <p className="text-sm text-[#ECEEF1]">{e.message}</p>
                  <p className="text-xs text-[#6E747E] mt-0.5">{fmtDate(e.created_at)}{e.actor ? ` · ${e.actor}` : ""}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <aside className="grid md:grid-cols-2 xl:grid-cols-1 gap-5 min-w-0 items-start">
          <Card title="Customer">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#2A2D33] grid place-items-center font-semibold">{o.name.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase()}</div>
              <div>
                {o.customer_id ? <Link to={`${BASE}/customers/${o.customer_id}`} className="font-semibold text-white hover:underline">{o.name}</Link> : <p className="font-semibold">{o.name}</p>}
                <CustomerStat id={o.customer_id} />
              </div>
            </div>
            <div className="mt-3.5 flex flex-col gap-1.5 text-sm">
              <a href={`tel:${o.phone}`} className="text-[#ECEEF1] hover:underline">{o.phone}</a>
              {o.instagram && <a href={`https://instagram.com/${o.instagram}`} target="_blank" rel="noreferrer" className="text-[#9AA0AA] hover:underline">@{o.instagram}</a>}
              {o.email && <span className="text-[#9AA0AA]">{o.email}</span>}
            </div>
            <p className="mt-3.5 mb-1 text-xs text-[#9AA0AA]">Ship to</p>
            <p className="text-sm leading-relaxed">{o.address}<br />{o.district} · {o.zone_name}</p>
            {o.notes && <p className="mt-3.5 text-[13px] text-[#C9CED6] bg-[#101215] border border-[#24272D] rounded-[10px] px-3 py-2 whitespace-pre-line">“{o.notes}”</p>}
          </Card>

          <Card title="Steadfast" actions={<StatusBadge map={FULFILL_BADGE} value={o.fulfillment_status} />}>
            {o.consignment_id ? (
              <>
                <div className="flex gap-3.5 items-center">
                  <QrBox text={o.tracking_code} />
                  <div className="text-[13px] flex flex-col gap-1">
                    <span className="text-[#9AA0AA]">Tracking</span>
                    <span className="font-mono text-[15px] font-semibold select-all">{o.tracking_code}</span>
                    <span className="text-[#9AA0AA]">COD {tk(Math.max(0, due))} · {(o.courier_status || "booked").replaceAll("_", " ")}</span>
                  </div>
                </div>
                <div className="flex gap-2 mt-3.5">
                  <Link to={`${BASE}/labels?ids=${o.id}&print=1`} className="flex-1"><Button variant="primary" size="sm" className="w-full"><Printer className="w-3.5 h-3.5" /> Print label</Button></Link>
                  <Button size="sm" className="flex-1" loading={busy === "refresh_courier"} onClick={() => act("refresh_courier")}><RefreshCw className="w-3.5 h-3.5" /> Refresh</Button>
                </div>
              </>
            ) : (
              <p className="text-[13px] text-[#9AA0AA] leading-relaxed">{live ? "Not booked yet. Pack the items, then send to Steadfast. The parcel is created with the amount still due as COD." : "This order was cancelled."}</p>
            )}
            {live && (
              <div className="mt-4 pt-4 border-t border-[#1E2126] flex items-center gap-2">
                <span className="text-xs text-[#6E747E]">Set status</span>
                <Select value={o.fulfillment_status} onChange={(e) => act("set_fulfillment", { fulfillment_status: e.target.value })} className="flex-1 py-1.5 text-xs">
                  {["unfulfilled", "booked", "in_transit", "delivered", "returned"].map((x) => <option key={x} value={x}>{FULFILL_BADGE[x][1]}</option>)}
                </Select>
              </div>
            )}
          </Card>

          <StaffNotes order={o} />
        </aside>
      </div>

      {modal === "payment" && (
        <Modal title="Record a payment" onClose={() => setModal(null)}
          footer={<><Button onClick={() => setModal(null)}>Cancel</Button><Button variant="primary" loading={busy === "verify_payment"} onClick={() => act("verify_payment", { amount })}>Record</Button></>}>
          <Field label="Amount received" hint={`Still due: ${tk(due)}`}><NumberInput prefix="৳" value={amount} onChange={setAmount} autoFocus /></Field>
        </Modal>
      )}
      {modal === "cancel" && (
        <Modal title={`Cancel order #${o.number}?`} onClose={() => setModal(null)}
          footer={<><Button onClick={() => setModal(null)}>Keep order</Button><Button variant="danger" loading={busy === "cancel"} onClick={() => act("cancel", { reason })}>Cancel order</Button></>}>
          <p className="text-sm text-[#9AA0AA]">Items go back into stock and the discount use is released.{o.paid_amount > 0 && ` The customer paid ${tk(o.paid_amount)}. Refund them separately.`}{o.consignment_id && " Also cancel the parcel in your Steadfast panel."}</p>
          <Field label="Reason (optional)"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-[70px]" /></Field>
        </Modal>
      )}
    </div>
  );
}

function QrBox({ text }) {
  const [src, setSrc] = useState(null);
  useEffect(() => { if (text) QRCode.toDataURL(text, { margin: 0, width: 160 }).then(setSrc); }, [text]);
  return <div className="w-[76px] h-[76px] rounded-[10px] bg-white p-2 shrink-0">{src && <img src={src} alt={`QR code for ${text}`} className="w-full h-full" />}</div>;
}

function CustomerStat({ id }) {
  const [c, setC] = useState(null);
  useEffect(() => { if (id) supabase.from("customer_stats").select("orders_count, total_spent").eq("id", id).maybeSingle().then(({ data }) => setC(data)); }, [id]);
  if (!c) return null;
  const n = c.orders_count;
  return <p className="text-xs text-[#9AA0AA] mt-0.5">{n === 1 ? "First order" : `${n} orders`} · {tk(c.total_spent)} spent</p>;
}

function StaffNotes({ order }) {
  const [v, setV] = useState(order.staff_notes ?? "");
  const [tags, setTags] = useState((order.tags ?? []).join(", "));
  const [saving, setSaving] = useState(false);
  const dirty = v !== (order.staff_notes ?? "") || tags !== (order.tags ?? []).join(", ");
  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("orders").update({ staff_notes: v, tags: tags.split(",").map((t) => t.trim()).filter(Boolean) }).eq("id", order.id);
    setSaving(false);
    if (error) toast.error(error.message); else toast.success("Saved.");
  };
  return (
    <Card title="Internal notes">
      <Textarea value={v} onChange={(e) => setV(e.target.value)} placeholder="Only staff can see this" className="min-h-[84px]" />
      <Field label="Tags" className="mt-3"><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="vip, gift, exchange" /></Field>
      {dirty && <Button size="sm" variant="primary" className="mt-3" loading={saving} onClick={save}>Save</Button>}
    </Card>
  );
}

export function useOrderCounts() {
  const [c, setC] = useState({});
  useEffect(() => {
    Promise.all([
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "open"),
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("payment_status", "pending_verification").neq("status", "cancelled"),
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "confirmed").eq("fulfillment_status", "unfulfilled"),
    ]).then(([a, b, d]) => setC({ open: a.count ?? 0, verify: b.count ?? 0, ship: d.count ?? 0 }));
  }, []);
  return c;
}
