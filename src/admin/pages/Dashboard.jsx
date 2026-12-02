"use client";
import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ChevronRight, Clock, Package, Plus, Truck } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { BASE, useStaff } from "../AdminApp";
import { ChromeShader } from "../../components/fx/shaders";
import MagicBento from "../../components/reactbits/MagicBento";
import { Badge, Card, FULFILL_BADGE, PAYMENT_BADGE, Segmented, Spinner, StatCard, StatusBadge, tk } from "../ui";

const dhakaDay = (d) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
const ago = (iso) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)} h ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
const pct = (a, b) => (b > 0 ? `${a >= b ? "+" : "−"}${Math.abs(Math.round(((a - b) / b) * 100))}%` : a > 0 ? "new" : "0%");

function Task({ to, icon: Icon, count, label, tone }) {
  const warm = tone === "warn" && count > 0;
  const iconTone = { warn: ["#2A2210", "#F5B83D"], info: ["#1C2230", "#7FA7FF"], good: ["#13261C", "#4ADE80"] }[tone];
  return (
    <Link to={to} className={`flex items-center gap-3.5 px-5 py-[18px] rounded-[14px] border transition hover:brightness-110 ${warm ? "bg-gradient-to-b from-[#1A1408] to-[#131518] border-[#3A2E12]" : "bg-[#131518] border-[#24272D]"}`}>
      <span className="w-10 h-10 rounded-[10px] grid place-items-center" style={{ background: iconTone[0], color: iconTone[1] }}><Icon className="w-5 h-5" /></span>
      <span className="flex-1">
        <b className="block text-[22px] leading-tight text-white">{count ?? "…"}</b>
        <span className={`text-[13px] ${warm ? "text-[#D7C9A8]" : "text-[#9AA0AA]"}`}>{label}</span>
      </span>
      <ChevronRight className="w-[18px] h-[18px] text-[#9AA0AA]" />
    </Link>
  );
}

function SalesChart({ series }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...series.map((s) => s.revenue));
  const shown = hover ?? series.length - 1;
  return (
    <div>
      <div className="h-[220px] flex items-end gap-1.5 border-b border-[#24272D] pb-2">
        {series.map((s, i) => (
          <button key={s.day} type="button" aria-label={`${s.day}: ${tk(s.revenue)}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)}
            className="flex-1 h-full flex flex-col justify-end">
            <span className="block rounded-t-md rounded-b-sm transition-all" style={{
              height: `${Math.max(s.revenue ? 3 : 1, (s.revenue / max) * 100)}%`,
              background: i === shown ? "linear-gradient(180deg,#FFFFFF,#AEB4BD)" : "linear-gradient(180deg,#5A606B,#2A2D33)",
            }} />
          </button>
        ))}
      </div>
      <div className="flex justify-between mt-2 text-[11px] text-[#9AA0AA]">
        <span>{series[0]?.label}</span>
        <span className="text-[#C9CED6]">{series[shown] ? `${series[shown].label} · ${tk(series[shown].revenue)} · ${series[shown].orders} orders` : ""}</span>
        <span>{series.at(-1)?.label}</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const staff = useStaff();
  const [range, setRange] = useState("14");
  const [sales, setSales] = useState(null);
  const [prev, setPrev] = useState(null);
  const [counts, setCounts] = useState({});
  const [cod, setCod] = useState(null);
  const [recent, setRecent] = useState(null);
  const [low, setLow] = useState([]);
  const days = range === "1" ? 1 : Number(range);

  useEffect(() => {
    if (!staff.isAdmin) return;
    const to = new Date(); to.setDate(to.getDate() + 1);
    const from = new Date(); from.setDate(from.getDate() - (days - 1));
    const pfrom = new Date(from); pfrom.setDate(pfrom.getDate() - days);
    setSales(null);
    supabase.rpc("report_sales", { p_from: dhakaDay(from), p_to: dhakaDay(to) }).then(({ data }) => setSales(data ?? []));
    supabase.rpc("report_sales", { p_from: dhakaDay(pfrom), p_to: dhakaDay(from) }).then(({ data }) => setPrev(data ?? []));
  }, [days, staff.isAdmin]);

  useEffect(() => {
    const c = (q) => q.then((r) => r.count ?? 0);
    Promise.all([
      c(supabase.from("orders").select("id", { count: "exact", head: true }).eq("payment_status", "pending_verification").neq("status", "cancelled")),
      c(supabase.from("orders").select("id", { count: "exact", head: true }).in("status", ["open", "confirmed"]).eq("fulfillment_status", "unfulfilled")),
      c(supabase.from("orders").select("id", { count: "exact", head: true }).in("fulfillment_status", ["booked", "in_transit"])),
    ]).then(([verify, ship, transit]) => setCounts({ verify, ship, transit }));
    supabase.from("orders").select("total, paid_amount").in("fulfillment_status", ["booked", "in_transit"]).neq("status", "cancelled")
      .then(({ data }) => setCod((data ?? []).reduce((n, o) => n + Math.max(0, o.total - o.paid_amount), 0)));
    supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(6).then(({ data }) => setRecent(data ?? []));
    supabase.from("product_variants").select("id, size, stock, color_id, product:products(id, title, status, colors)")
      .not("stock", "is", null).lte("stock", 3).order("stock").limit(6)
      .then(({ data }) => setLow((data ?? []).filter((v) => v.product?.status === "active")));
  }, []);

  const sum = (rows, k) => (rows ?? []).reduce((n, d) => n + Number(d[k]), 0);
  const revenue = sum(sales, "revenue"), orders = sum(sales, "orders");
  const pRevenue = sum(prev, "revenue"), pOrders = sum(prev, "orders");
  const aov = orders ? revenue / orders : 0, pAov = pOrders ? pRevenue / pOrders : 0;

  const series = useMemo(() => {
    const map = new Map((sales ?? []).map((d) => [d.day, d]));
    const n = Math.max(days, 7);
    return Array.from({ length: n }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (n - 1 - i));
      const k = dhakaDay(d);
      return { day: k, label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), revenue: Number(map.get(k)?.revenue ?? 0), orders: Number(map.get(k)?.orders ?? 0) };
    });
  }, [sales, days]);

  const hour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Dhaka" }));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const first = staff.name && staff.name !== "Owner" ? `, ${staff.name.split(" ")[0]}` : "";
  const trend = (a, b) => (a > b ? "up" : a < b ? "down" : "flat");

  return (
    <div className="flex flex-col gap-6">
      <header className="relative isolate overflow-hidden rounded-2xl border border-[#24272D] p-6 md:p-8 flex flex-wrap items-end justify-between gap-4">
        <ChromeShader className="-z-10 [mask-image:linear-gradient(90deg,transparent,#000)]" opacity={0.35} />
        <div>
          <p className="text-xs tracking-[0.14em] uppercase text-[#9AA0AA]">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1.5 font-['Space_Grotesk',sans-serif] text-[32px] font-semibold tracking-[-0.02em] text-white">{greet}{first}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {staff.isAdmin && <Segmented value={range} onChange={setRange} options={[["1", "Today"], ["14", "14 days"], ["30", "30 days"]]} />}
          <Link to={`${BASE}/products/quick`} className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[linear-gradient(#f4f5f7,#aeb3b8)] text-[#0A0B0D] text-sm font-semibold uppercase tracking-[.12em] hover:brightness-110">
            <Plus className="w-4 h-4" strokeWidth={2.4} /> Quick add
          </Link>
        </div>
      </header>

      {/* shortcuts (React Bits Magic Bento, silver glow) */}
      <MagicBento className="mt-6" columns={4} rowHeight={150} gap={12} radius={16} theme="dark" glowColor="#d9dde1"
        enableStars={false} enableTilt={false} enableMagnetism={false} clickEffect={false}
        onItemClick={(item) => staff.navigate(`${BASE}${item.to}`)}
        style={{ "--mb-surface": "linear-gradient(180deg,#16181c,#111316)", "--mb-tile": "linear-gradient(180deg,#26292d,#17191c)", "--mb-edge": "rgba(255,255,255,.08)" }}
        items={[
          { title: "Quick add", description: "Snap photos, name, price, publish.", label: "Products", to: "/products/quick", colSpan: 2 },
          { title: `${counts.verify ?? 0} to check`, description: "bKash payments waiting for a TXN check.", label: "Payments", to: "/orders?tab=verify" },
          { title: `${counts.ship ?? 0} to ship`, description: "Confirmed orders to pack and book.", label: "Steadfast", to: "/orders?tab=ship" },
          { title: "Products", description: "Edit, bulk edit, stock.", label: "Catalogue", to: "/products" },
          { title: "Collections", description: "Group pieces for the store.", label: "Catalogue", to: "/collections" },
          { title: `${counts.transit ?? 0} in transit`, description: "Parcels on the way with Steadfast.", label: "Delivery", to: "/orders?tab=transit", colSpan: 2 },
        ]} />

      {staff.isAdmin && (
        <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Revenue" value={sales ? tk(revenue) : "—"} delta={prev ? pct(revenue, pRevenue) : null} trend={trend(revenue, pRevenue)} />
          <StatCard label="Orders" value={sales ? orders : "—"} delta={prev ? `${orders - pOrders >= 0 ? "+" : "−"}${Math.abs(orders - pOrders)}` : null} trend={trend(orders, pOrders)} />
          <StatCard label="Avg. order value" value={sales ? tk(aov) : "—"} delta={prev ? pct(aov, pAov) : null} trend={trend(aov, pAov)} />
          <StatCard label="Cash to collect" value={cod == null ? "—" : tk(cod)} delta={`${counts.transit ?? 0} parcel${counts.transit === 1 ? "" : "s"}`} trend="flat" hint="with Steadfast" />
        </section>
      )}

      <section className="grid md:grid-cols-3 gap-4">
        <Task to={`${BASE}/orders?tab=verify`} icon={Clock} count={counts.verify} label="payments to verify" tone="warn" />
        <Task to={`${BASE}/orders?tab=ship`} icon={Package} count={counts.ship} label="orders to pack & ship" tone="info" />
        <Task to={`${BASE}/orders?tab=transit`} icon={Truck} count={counts.transit} label="parcels with Steadfast" tone="good" />
      </section>

      <section className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-4">
        {staff.isAdmin ? (
          <Card>
            <div className="flex justify-between items-baseline gap-3 mb-5">
              <div><h2 className="text-[15px] font-semibold">Sales</h2><p className="text-[13px] text-[#9AA0AA] mt-1">Revenue per day · BDT</p></div>
              <p className="font-['Space_Grotesk',sans-serif] text-2xl font-semibold text-white">{sales ? tk(revenue) : ""}</p>
            </div>
            {sales ? <SalesChart series={series} /> : <div className="h-[240px] grid place-items-center"><Spinner /></div>}
          </Card>
        ) : <div />}
        <Card title="Low stock" actions={<Link to={`${BASE}/products`} className="text-[13px] text-[#C9CED6] hover:text-white">Restock</Link>}>
          {low.length === 0 ? <p className="text-sm text-[#9AA0AA]">Nothing running low.</p> : (
            <div className="flex flex-col gap-3.5">
              {low.map((v) => {
                const color = (v.product.colors ?? []).find((c) => c.id === v.color_id);
                const img = color?.images?.[0];
                return (
                  <Link key={v.id} to={`${BASE}/products/${v.product.id}`} className="flex items-center gap-3 group">
                    <div className="w-10 h-12 rounded-lg bg-gradient-to-br from-[#2A2D33] to-[#16181C] border border-[#24272D] overflow-hidden shrink-0">{img && <img src={img} alt="" className="w-full h-full object-cover" />}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate group-hover:underline">{v.product.title}</p>
                      <p className="text-xs text-[#9AA0AA]">{color?.name} / {v.size}</p>
                    </div>
                    <Badge tone={v.stock === 0 ? "red" : "yellow"}>{v.stock} left</Badge>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
      </section>

      <Card title="Recent orders" pad={false} actions={<Link to={`${BASE}/orders`} className="text-[13px] text-[#C9CED6] hover:text-white">View all</Link>}>
        {!recent ? <div className="py-10 grid place-items-center"><Spinner /></div> : recent.length === 0 ? <p className="px-[22px] pb-5 text-sm text-[#9AA0AA]">No orders yet. They'll appear here as they come in.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[680px]">
              <thead><tr className="text-left text-xs text-[#9AA0AA]">
                {["Order", "Customer", "Payment", "Fulfillment", "Total"].map((h, i) => <th key={h} className={`font-medium py-2.5 border-t border-[#24272D] ${i === 0 ? "pl-[22px]" : "px-3"} ${i === 4 ? "text-right pr-[22px]" : ""}`}>{h}</th>)}
              </tr></thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="hover:bg-white/[0.02]">
                    <td className="pl-[22px] py-3.5 border-t border-[#1C1F24]"><Link to={`${BASE}/orders/${o.number}`} className="font-semibold text-white hover:underline">#{o.number}</Link><span className="block text-xs text-[#9AA0AA]">{ago(o.created_at)}</span></td>
                    <td className="px-3 py-3.5 border-t border-[#1C1F24]">{o.name}<span className="block text-xs text-[#9AA0AA]">{o.zone_name}</span></td>
                    <td className="px-3 py-3.5 border-t border-[#1C1F24]">{o.status === "cancelled" ? <Badge tone="red">Cancelled</Badge> : <StatusBadge map={PAYMENT_BADGE} value={o.payment_status} />}</td>
                    <td className="px-3 py-3.5 border-t border-[#1C1F24]"><StatusBadge map={FULFILL_BADGE} value={o.fulfillment_status} /></td>
                    <td className="pr-[22px] py-3.5 border-t border-[#1C1F24] text-right font-['Space_Grotesk',sans-serif] font-semibold">{tk(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
