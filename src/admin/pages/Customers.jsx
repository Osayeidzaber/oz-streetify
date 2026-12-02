"use client";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "@/lib/router";
import { ArrowLeft, Download, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { BASE } from "../AdminApp";
import { Badge, Button, Card, Empty, FULFILL_BADGE, Field, Input, PAYMENT_BADGE, PageHeader, Select, Spinner, StatusBadge, Textarea, fmtDate, tk } from "../ui";

const PAGE = 50;

export function Customers() {
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("last_order_at");
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);

  const load = useCallback(async () => {
    let query = supabase.from("customer_stats").select("*", { count: "exact" }).order(sort, { ascending: false, nullsFirst: false });
    if (q.trim()) query = query.or(`name.ilike.%${q.trim()}%,phone.ilike.%${q.trim()}%,instagram.ilike.%${q.trim()}%`);
    const { data, count: c, error } = await query.range(page * PAGE, page * PAGE + PAGE - 1);
    if (error) toast.error(error.message);
    setRows(data ?? []); setCount(c ?? 0);
  }, [q, sort, page]);
  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);

  const exportCsv = async () => {
    const { data } = await supabase.from("customer_stats").select("*").order("total_spent", { ascending: false });
    const cols = ["name", "phone", "email", "instagram", "district", "orders_count", "total_spent", "last_order_at", "tags"];
    const esc = (v) => `"${String(Array.isArray(v) ? v.join(" ") : v ?? "").replace(/"/g, '""')}"`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([[cols.join(","), ...(data ?? []).map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n")], { type: "text/csv" }));
    a.download = "customers.csv"; a.click();
  };

  return (
    <>
      <PageHeader title="Customers" subtitle={`${count} customers`} actions={<Button onClick={exportCsv}><Download className="w-4 h-4" /> Export</Button>} />
      <Card pad={false}>
        <div className="flex flex-wrap gap-2 p-3 border-b border-[#24272D]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6E747E]" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Search name, phone, Instagram" className="pl-9" />
          </div>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} className="w-48">
            <option value="last_order_at">Last order</option><option value="total_spent">Amount spent</option><option value="orders_count">Number of orders</option><option value="created_at">Newest</option>
          </Select>
        </div>
        {!rows ? <div className="py-16 grid place-items-center"><Spinner /></div> : rows.length === 0 ? <Empty icon={Users} title="No customers yet" body="Customers are created automatically when they place an order." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-[#9AA0AA]"><tr className="border-b border-[#24272D]">{["Customer", "Location", "Orders", "Spent", "Last order"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} onClick={() => navigate(`${BASE}/customers/${c.id}`)} className="border-b border-[#1C1F24] hover:bg-white/[0.03] cursor-pointer">
                    <td className="px-4 py-3"><p className="text-[#ECEEF1]">{c.name} {c.tags?.map((t) => <Badge key={t} className="ml-1">{t}</Badge>)}</p><p className="text-xs text-[#9AA0AA]">{c.phone}</p></td>
                    <td className="px-4 py-3 text-[#9AA0AA]">{c.district || "—"}</td>
                    <td className="px-4 py-3 text-[#9AA0AA]">{c.orders_count}</td>
                    <td className="px-4 py-3 font-mono">{tk(c.total_spent)}</td>
                    <td className="px-4 py-3 text-[#9AA0AA] text-xs">{c.last_order_at ? fmtDate(c.last_order_at) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {count > PAGE && (
          <div className="flex justify-end gap-2 px-4 py-3">
            <Button size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button size="sm" disabled={(page + 1) * PAGE >= count} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        )}
      </Card>
    </>
  );
}

export function CustomerDetail() {
  const { id } = useParams();
  const [c, setC] = useState(null);
  const [orders, setOrders] = useState([]);
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("customer_stats").select("*").eq("id", id).maybeSingle().then(({ data }) => {
      setC(data ?? false);
      if (data) { setNotes(data.notes ?? ""); setTags((data.tags ?? []).join(", ")); }
    });
    supabase.from("orders").select("*").eq("customer_id", id).order("created_at", { ascending: false }).then(({ data }) => setOrders(data ?? []));
  }, [id]);

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("customers").update({ notes, tags: tags.split(",").map((t) => t.trim()).filter(Boolean) }).eq("id", id);
    setSaving(false);
    error ? toast.error(error.message) : toast.success("Saved.");
  };

  if (c === null) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  if (c === false) return <Empty title="Customer not found" />;
  const aov = c.orders_count ? Math.round(c.total_spent / c.orders_count) : 0;

  return (
    <>
      <PageHeader back={<Link to={`${BASE}/customers`} className="inline-flex items-center gap-1 text-xs text-[#9AA0AA] hover:text-[#ECEEF1] mb-2"><ArrowLeft className="w-3.5 h-3.5" /> Customers</Link>}
        title={c.name} subtitle={`Customer since ${new Date(c.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`} />
      <div className="grid sm:grid-cols-3 gap-4 mb-5">
        {[["Amount spent", tk(c.total_spent)], ["Orders", c.orders_count], ["Average order", tk(aov)]].map(([k, v]) => <Card key={k}><p className="text-xs text-[#9AA0AA]">{k}</p><p className="text-xl font-semibold text-[#ECEEF1] mt-1">{v}</p></Card>)}
      </div>
      <div className="grid lg:grid-cols-[1fr_320px] gap-5">
        <Card title="Orders" pad={false}>
          <div className="divide-y divide-[#1C1F24]">
            {orders.map((o) => (
              <Link key={o.id} to={`${BASE}/orders/${o.number}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-white/[0.03]">
                <span className="text-sm text-[#ECEEF1] w-14">#{o.number}</span>
                <span className="text-xs text-[#9AA0AA] flex-1">{fmtDate(o.created_at)}</span>
                {o.status === "cancelled" && <Badge tone="red">Cancelled</Badge>}
                <StatusBadge map={PAYMENT_BADGE} value={o.payment_status} />
                <StatusBadge map={FULFILL_BADGE} value={o.fulfillment_status} />
                <span className="font-mono text-sm w-20 text-right">{tk(o.total)}</span>
              </Link>
            ))}
            {orders.length === 0 && <p className="px-5 py-4 text-sm text-[#9AA0AA]">No orders.</p>}
          </div>
        </Card>
        <div className="space-y-5">
          <Card title="Contact">
            <p className="text-sm"><a href={`tel:${c.phone}`} className="text-[#ECEEF1] hover:underline">{c.phone}</a></p>
            {c.email && <p className="text-sm text-[#9AA0AA]">{c.email}</p>}
            {c.instagram && <p className="text-sm"><a href={`https://instagram.com/${c.instagram}`} target="_blank" rel="noreferrer" className="text-[#9AA0AA] hover:underline">@{c.instagram}</a></p>}
            {c.address && <p className="text-sm text-[#9AA0AA] mt-3">{c.address}<br />{c.district}</p>}
          </Card>
          <Card title="Notes & tags">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Sizes they like, preferences, issues…" className="min-h-[80px]" />
            <Field label="Tags" className="mt-3"><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="vip, wholesale" /></Field>
            <Button size="sm" variant="primary" className="mt-3" loading={saving} onClick={save}>Save</Button>
          </Card>
        </div>
      </div>
    </>
  );
}
