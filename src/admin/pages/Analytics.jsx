"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import { Card, PageHeader, Select, Spinner, tk } from "../ui";

const dhakaDay = (d) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

/** Simple SVG bar chart of revenue per day (fills missing days with 0). */
export function BarChart({ data, days }) {
  const series = useMemo(() => {
    const map = new Map(data.map((d) => [d.day, d]));
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = dhakaDay(d);
      out.push({ day: k, revenue: Number(map.get(k)?.revenue ?? 0), orders: Number(map.get(k)?.orders ?? 0) });
    }
    return out;
  }, [data, days]);
  const max = Math.max(1, ...series.map((s) => s.revenue));
  const [hover, setHover] = useState(null);
  const h = 160;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${series.length * 10} ${h}`} preserveAspectRatio="none" className="w-full h-40">
        {series.map((s, i) => {
          const bh = Math.max(s.revenue ? 2 : 0, (s.revenue / max) * (h - 8));
          return (
            <rect key={s.day} x={i * 10 + 1.5} y={h - bh} width={7} height={bh} rx={1.2}
              className={hover === i ? "fill-white" : "fill-[#9aa3ad]"} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
          );
        })}
      </svg>
      <div className="flex justify-between text-[10px] text-[#6E747E] mt-1"><span>{series[0]?.day.slice(5)}</span><span>{series.at(-1)?.day.slice(5)}</span></div>
      <p className="text-xs text-[#9AA0AA] mt-2 h-4">{hover != null ? `${series[hover].day}: ${tk(series[hover].revenue)} · ${series[hover].orders} orders` : "Hover a bar for details"}</p>
    </div>
  );
}

export default function Analytics() {
  const [days, setDays] = useState(30);
  const [sales, setSales] = useState(null);
  const [top, setTop] = useState([]);
  const [br, setBr] = useState({});

  useEffect(() => {
    const to = new Date(); to.setDate(to.getDate() + 1);
    const from = new Date(); from.setDate(from.getDate() - (days - 1));
    const args = { p_from: dhakaDay(from), p_to: dhakaDay(to) };
    setSales(null);
    supabase.rpc("report_sales", args).then(({ data }) => setSales(data ?? []));
    supabase.rpc("report_top_products", { ...args, p_limit: 10 }).then(({ data }) => setTop(data ?? []));
    supabase.rpc("report_breakdown", args).then(({ data }) => setBr(data ?? {}));
  }, [days]);

  const revenue = sales?.reduce((n, d) => n + Number(d.revenue), 0) ?? 0;
  const orders = sales?.reduce((n, d) => n + Number(d.orders), 0) ?? 0;
  const items = sales?.reduce((n, d) => n + Number(d.items), 0) ?? 0;
  const planLabel = { full: "Paid in full", advance: "Advance + COD", cod: "Cash on delivery" };

  return (
    <>
      <PageHeader title="Analytics" actions={
        <Select value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-40">
          <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={365}>Last 12 months</option>
        </Select>} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
        {[["Revenue", tk(revenue)], ["Orders", orders], ["Avg. order value", tk(orders ? revenue / orders : 0)], ["Items sold", items], ["Cancelled", br.cancelled ?? 0]].map(([k, v]) => (
          <Card key={k}><p className="text-xs text-[#9AA0AA]">{k}</p><p className="text-xl font-semibold text-[#ECEEF1] mt-1">{sales ? v : "—"}</p></Card>
        ))}
      </div>
      <Card title="Revenue by day" className="mb-5">{sales ? <BarChart data={sales} days={Math.min(days, 90)} /> : <div className="h-40 grid place-items-center"><Spinner /></div>}</Card>
      <div className="grid lg:grid-cols-3 gap-5">
        <Card title="Best sellers" className="lg:col-span-2">
          {top.length === 0 ? <p className="text-sm text-[#9AA0AA]">No sales in this period.</p> : (
            <table className="w-full text-sm">
              <thead className="text-xs text-[#9AA0AA] text-left"><tr><th className="py-1 font-medium">Product</th><th className="py-1 font-medium text-right">Units</th><th className="py-1 font-medium text-right">Revenue</th></tr></thead>
              <tbody>{top.map((t) => <tr key={t.product_id ?? t.title} className="border-t border-[#1C1F24]"><td className="py-2 text-[#ECEEF1]">{t.title}</td><td className="py-2 text-right text-[#9AA0AA]">{t.qty}</td><td className="py-2 text-right font-mono">{tk(t.revenue)}</td></tr>)}</tbody>
            </table>
          )}
        </Card>
        <div className="space-y-5">
          <Card title="Customers">
            <div className="text-sm space-y-1.5">
              <div className="flex justify-between"><span className="text-[#9AA0AA]">New customers</span><span className="text-[#ECEEF1]">{br.customers_new ?? 0}</span></div>
              <div className="flex justify-between"><span className="text-[#9AA0AA]">Returning (all time)</span><span className="text-[#ECEEF1]">{br.returning ?? 0}</span></div>
            </div>
          </Card>
          <Card title="Payment plans">
            <div className="text-sm space-y-1.5">{Object.entries(br.by_plan ?? {}).map(([k, v]) => <div key={k} className="flex justify-between"><span className="text-[#9AA0AA]">{planLabel[k] ?? k}</span><span className="text-[#ECEEF1]">{v}</span></div>)}</div>
          </Card>
          <Card title="Delivery areas">
            <div className="text-sm space-y-1.5">{Object.entries(br.by_zone ?? {}).map(([k, v]) => <div key={k} className="flex justify-between"><span className="text-[#9AA0AA]">{k}</span><span className="text-[#ECEEF1]">{v}</span></div>)}</div>
          </Card>
        </div>
      </div>
    </>
  );
}
