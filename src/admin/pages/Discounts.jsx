"use client";
import { useCallback, useEffect, useState } from "react";
import { Percent, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { Badge, Button, Card, Empty, Field, Input, Modal, NumberInput, PageHeader, Select, Spinner, Toggle, fmtDate, tk } from "../ui";

const NEW = { code: "", type: "percent", value: 10, scope: "all", product_ids: [], collection_ids: [], min_subtotal: 0, starts_at: null, ends_at: null, usage_limit: null, once_per_customer: false, active: true };

const summary = (d) => {
  const v = d.type === "percent" ? `${d.value}% off` : d.type === "fixed" ? `${tk(d.value)} off` : "Free delivery";
  const on = d.scope === "all" ? "entire order" : d.scope === "products" ? `${d.product_ids.length} product(s)` : `${d.collection_ids.length} collection(s)`;
  return `${v} · ${on}${d.min_subtotal ? ` · min ${tk(d.min_subtotal)}` : ""}`;
};

function status(d) {
  const now = new Date();
  if (!d.active) return ["gray", "Disabled"];
  if (d.ends_at && new Date(d.ends_at) < now) return ["red", "Expired"];
  if (d.starts_at && new Date(d.starts_at) > now) return ["blue", "Scheduled"];
  if (d.usage_limit != null && d.used_count >= d.usage_limit) return ["red", "Used up"];
  return ["green", "Active"];
}

const toLocal = (iso) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
const fromLocal = (v) => (v ? new Date(v).toISOString() : null);

export default function Discounts() {
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("discounts").select("*").order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setRows(data ?? []);
  }, []);
  useEffect(() => {
    load();
    supabase.from("products").select("id, title").neq("status", "archived").order("title").then(({ data }) => setProducts(data ?? []));
    supabase.from("collections").select("id, title").order("sort_order").then(({ data }) => setCollections(data ?? []));
  }, [load]);

  const save = async () => {
    const d = { ...edit, code: edit.code.trim().toUpperCase().replace(/\s+/g, "") };
    if (!/^[A-Z0-9_-]{3,30}$/.test(d.code)) return toast.error("Code must be 3–30 letters, numbers, - or _.");
    if (d.type === "percent" && !(d.value > 0 && d.value <= 100)) return toast.error("Percent must be 1–100.");
    if (d.type === "fixed" && !(d.value > 0)) return toast.error("Enter an amount.");
    if (d.scope === "products" && !d.product_ids.length) return toast.error("Pick at least one product.");
    if (d.scope === "collections" && !d.collection_ids.length) return toast.error("Pick at least one collection.");
    if (d.starts_at && d.ends_at && d.ends_at <= d.starts_at) return toast.error("End date must be after the start date.");
    if (d.type === "free_shipping") d.value = 0;
    setSaving(true);
    const { id, created_at, used_count, ...row } = d;
    const res = id ? await supabase.from("discounts").update(row).eq("id", id) : await supabase.from("discounts").insert(row);
    setSaving(false);
    if (res.error) return toast.error(/duplicate/.test(res.error.message) ? "That code already exists." : res.error.message);
    toast.success("Discount saved."); setEdit(null); load();
  };
  const remove = async () => {
    if (!confirm(`Delete ${edit.code}?`)) return;
    await supabase.from("discounts").delete().eq("id", edit.id);
    setEdit(null); load();
  };
  const toggleId = (k, id) => setEdit((e) => ({ ...e, [k]: e[k].includes(id) ? e[k].filter((x) => x !== id) : [...e[k], id] }));

  return (
    <>
      <PageHeader title="Discounts" actions={<Button variant="primary" onClick={() => setEdit({ ...NEW })}><Plus className="w-4 h-4" /> Create discount</Button>} />
      <Card pad={false}>
        {!rows ? <div className="py-16 grid place-items-center"><Spinner /></div> : rows.length === 0 ? <Empty icon={Percent} title="No discounts yet" body="Create codes for percentage off, a fixed amount off, or free delivery." /> : (
          <div className="divide-y divide-[#1C1F24]">
            {rows.map((d) => {
              const [tone, label] = status(d);
              return (
                <button key={d.id} onClick={() => setEdit({ ...d })} className="w-full flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-left hover:bg-white/[0.03]">
                  <span className="font-mono text-sm text-[#ECEEF1] w-36">{d.code}</span>
                  <span className="text-sm text-[#9AA0AA] flex-1 min-w-[200px]">{summary(d)}</span>
                  <span className="text-xs text-[#9AA0AA]">{d.used_count}{d.usage_limit != null ? ` / ${d.usage_limit}` : ""} used</span>
                  {d.ends_at && <span className="text-xs text-[#9AA0AA]">until {fmtDate(d.ends_at)}</span>}
                  <Badge tone={tone}>{label}</Badge>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {edit && (
        <Modal wide title={edit.id ? `Edit ${edit.code}` : "Create discount"} onClose={() => setEdit(null)}
          footer={<>{edit.id && <Button variant="danger" className="mr-auto" onClick={remove}><Trash2 className="w-4 h-4" /></Button>}<Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" loading={saving} onClick={save}>Save</Button></>}>
          <div className="flex gap-2 items-end">
            <Field label="Code" className="flex-1"><Input value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} placeholder="DROP20" className="font-mono" /></Field>
            <Button onClick={() => setEdit({ ...edit, code: `SF${Math.random().toString(36).slice(2, 8).toUpperCase()}` })}>Generate</Button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Type"><Select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })}><option value="percent">Percentage off</option><option value="fixed">Fixed amount off</option><option value="free_shipping">Free delivery</option></Select></Field>
            {edit.type !== "free_shipping" && <Field label={edit.type === "percent" ? "Percent" : "Amount"}><NumberInput prefix={edit.type === "fixed" ? "৳" : undefined} value={edit.value} onChange={(v) => setEdit({ ...edit, value: v ?? 0 })} /></Field>}
          </div>
          <Field label="Applies to">
            <Select value={edit.scope} onChange={(e) => setEdit({ ...edit, scope: e.target.value })}><option value="all">Entire order</option><option value="collections">Specific collections</option><option value="products">Specific products</option></Select>
          </Field>
          {edit.scope !== "all" && (
            <div className="rounded-lg border border-[#24272D] p-3 max-h-48 overflow-y-auto space-y-1.5">
              {(edit.scope === "products" ? products : collections).map((x) => {
                const key = edit.scope === "products" ? "product_ids" : "collection_ids";
                return <label key={x.id} className="flex items-center gap-2 text-sm text-[#ECEEF1] cursor-pointer"><input type="checkbox" className="accent-white" checked={edit[key].includes(x.id)} onChange={() => toggleId(key, x.id)} /> {x.title}</label>;
              })}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Minimum order subtotal"><NumberInput prefix="৳" value={edit.min_subtotal} onChange={(v) => setEdit({ ...edit, min_subtotal: v ?? 0 })} /></Field>
            <Field label="Total usage limit" hint="Empty = unlimited"><NumberInput value={edit.usage_limit} onChange={(v) => setEdit({ ...edit, usage_limit: v })} /></Field>
            <Field label="Starts"><Input type="datetime-local" value={toLocal(edit.starts_at)} onChange={(e) => setEdit({ ...edit, starts_at: fromLocal(e.target.value) })} className="[color-scheme:dark]" /></Field>
            <Field label="Ends" hint="Empty = never"><Input type="datetime-local" value={toLocal(edit.ends_at)} onChange={(e) => setEdit({ ...edit, ends_at: fromLocal(e.target.value) })} className="[color-scheme:dark]" /></Field>
          </div>
          <Toggle checked={edit.once_per_customer} onChange={(v) => setEdit({ ...edit, once_per_customer: v })} label="One use per customer" hint="Checked by phone number." />
          <Toggle checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} label="Active" />
        </Modal>
      )}
    </>
  );
}
