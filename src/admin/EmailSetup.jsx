"use client";
// Settings → Notifications: Resend setup (key, domains, sender) and the
// live branded email preview with "send test".
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Globe, Lock, Mail, Plus, RefreshCw, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "../lib/api";
import { useSettings } from "../lib/site";
import { cn } from "../lib/utils";
import { EMAIL_EVENTS, emailVars, fillTemplate, renderEmail, sampleOrder } from "../../shared/email.js";
import { Badge, Button, Card, Field, Input, Spinner } from "./ui";

const call = (body) => api.admin("/api/admin/integrations", body);
const STATUS_TONE = { verified: "green", pending: "yellow", not_started: "gray", failed: "red", temporary_failure: "yellow" };

function DnsRecords({ id }) {
  const [d, setD] = useState(null);
  useEffect(() => { call({ action: "resend_domain", id }).then((r) => setD(r.domain ?? { error: r.message })); }, [id]);
  if (!d) return <div className="py-4 grid place-items-center"><Spinner className="w-4 h-4" /></div>;
  if (d.error) return <p className="text-xs text-red-300 py-2">{d.error}</p>;
  return (
    <div className="mt-3 overflow-x-auto rounded-lg border border-[#24272D]">
      <table className="w-full text-xs min-w-[560px]">
        <thead className="bg-[#101215] text-[#9AA0AA] text-left"><tr>{["Type", "Name", "Value", "Status"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>
          {d.records.map((r, i) => (
            <tr key={i} className="border-t border-[#1C1F24]">
              <td className="px-3 py-2 font-mono">{r.type}{r.priority != null ? ` ${r.priority}` : ""}</td>
              <td className="px-3 py-2 font-mono select-all break-all">{r.name}</td>
              <td className="px-3 py-2 font-mono select-all break-all max-w-[320px]">{r.value}</td>
              <td className="px-3 py-2"><Badge tone={STATUS_TONE[r.status] ?? "gray"}>{r.status}</Badge></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-3 py-2 text-[11px] text-[#6E747E] border-t border-[#1C1F24]">Add these at your domain's DNS provider (e.g. Cloudflare, Namecheap), then press Verify.</p>
    </div>
  );
}

export function ResendSetup({ status, reload }) {
  const [key, setKey] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [domains, setDomains] = useState(null);
  const [domErr, setDomErr] = useState(null);
  const [open, setOpen] = useState(null);
  const [newDomain, setNewDomain] = useState("");
  const [busy, setBusy] = useState(null);
  const hasKey = !!status?.api_key?.set;

  const from = status?.from ?? "";
  const m = from.match(/^\s*(.*?)\s*<([^@>]+)@([^>]+)>\s*$/) || [];
  const [fromName, setFromName] = useState(m[1] || "Streetify");
  const [local, setLocal] = useState(m[2] || "orders");
  const [domain, setDomain] = useState(status?.domain || m[3] || "");
  const [replyTo, setReplyTo] = useState(status?.reply_to ?? "");
  useEffect(() => {
    const mm = (status?.from ?? "").match(/^\s*(.*?)\s*<([^@>]+)@([^>]+)>\s*$/) || [];
    if (mm[1]) setFromName(mm[1]);
    if (mm[2]) setLocal(mm[2]);
    if (status?.domain || mm[3]) setDomain(status?.domain || mm[3]);
    setReplyTo(status?.reply_to ?? "");
  }, [status?.from, status?.domain, status?.reply_to]);

  const loadDomains = async () => {
    setDomErr(null);
    const r = await call({ action: "resend_domains" });
    if (r.ok) setDomains(r.domains); else { setDomains([]); setDomErr(r.message); }
  };
  useEffect(() => { if (hasKey) loadDomains(); }, [hasKey]); // eslint-disable-line

  const saveKey = async () => {
    setSavingKey(true);
    try { await call({ action: "save", provider: "email", data: { api_key: key } }); setKey(""); toast.success("Resend key saved."); reload(); }
    catch (e) { toast.error(e.message); } finally { setSavingKey(false); }
  };
  const addDomain = async () => {
    setBusy("add");
    const r = await call({ action: "resend_add_domain", name: newDomain });
    setBusy(null);
    if (!r.ok) return toast.error(r.message);
    toast.success("Domain added. Add the DNS records shown below.");
    setNewDomain(""); await loadDomains(); setOpen(r.id);
  };
  const verify = async (id) => {
    setBusy(`v${id}`);
    const r = await call({ action: "resend_verify", id });
    setBusy(null);
    r.ok ? toast.success(r.message) : toast.error(r.message);
    loadDomains();
  };
  const fromValue = `${fromName.trim() || "Streetify"} <${local.trim() || "orders"}@${domain}>`;
  const sel = domains?.find((d) => d.name === domain);
  const senderDirty = domain && (fromValue !== from || replyTo !== (status?.reply_to ?? "") || domain !== status?.domain);
  const saveSender = async () => {
    if (!/^[a-z0-9._+-]+$/i.test(local.trim())) return toast.error("The part before @ can only use letters, numbers, dots and dashes.");
    setBusy("sender");
    try { await call({ action: "save", provider: "email", data: { from: fromValue, domain, reply_to: replyTo } }); toast.success("Sender saved."); reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(null); }
  };

  return (
    <Card title={<span className="inline-flex items-center gap-3"><span className="w-10 h-10 rounded-xl grid place-items-center bg-[#F2F4F7] text-[#0A0B0D]"><Mail className="w-5 h-5" /></span> Email · Resend</span>}
      actions={<Badge tone={hasKey && sel?.status === "verified" && status?.from ? "green" : hasKey ? "yellow" : "gray"}>{hasKey && sel?.status === "verified" && status?.from ? "Ready to send" : hasKey ? "Finish setup" : "Not set up"}</Badge>}>
      {/* 1. API key */}
      <div className="flex flex-wrap items-end gap-2">
        <Field label="1 · Resend API key" className="flex-1 min-w-[240px]" hint={hasKey ? `Saved (${status.api_key.hint}). Paste a new one to replace it.` : "resend.com → API Keys → Create (Full access, so domains can be listed and added)."}>
          <Input type="password" autoComplete="new-password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={hasKey ? status.api_key.hint : "re_…"} />
        </Field>
        <Button variant={hasKey ? "secondary" : "primary"} loading={savingKey} disabled={!key.trim()} onClick={saveKey}>Save key</Button>
      </div>

      {/* 2. Domains */}
      {hasKey && (
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[13px] font-medium text-[#9AA0AA]">2 · Choose your sending domain</p>
            <Button size="sm" variant="ghost" onClick={loadDomains}><RefreshCw className="w-3.5 h-3.5" /> Refresh</Button>
          </div>
          {domains === null ? <div className="py-6 grid place-items-center"><Spinner /></div> : (
            <div className="flex flex-col gap-2">
              {domErr && <p className="text-xs text-red-300">{domErr}</p>}
              {domains.length === 0 && !domErr && <p className="text-sm text-[#9AA0AA]">No domains on this Resend account yet. Add one below.</p>}
              {domains.map((d) => (
                <div key={d.id} className={cn("rounded-xl border p-3.5", domain === d.name ? "border-[#5A606B] bg-[#16181C]" : "border-[#24272D] bg-[#101215]")}>
                  <div className="flex flex-wrap items-center gap-3">
                    <input type="radio" name="resend-domain" aria-label={`Send from ${d.name}`} checked={domain === d.name} onChange={() => setDomain(d.name)} className="w-4 h-4 accent-[#F2F4F7] cursor-pointer" />
                    <Globe className="w-4 h-4 text-[#9AA0AA]" />
                    <span className="flex-1 font-medium text-white">{d.name}</span>
                    <Badge tone={STATUS_TONE[d.status] ?? "gray"}>{d.status.replace("_", " ")}</Badge>
                    {d.status !== "verified" && <Button size="sm" loading={busy === `v${d.id}`} onClick={() => verify(d.id)}>Verify</Button>}
                    <Button size="sm" variant="ghost" onClick={() => setOpen(open === d.id ? null : d.id)}>DNS {open === d.id ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}</Button>
                  </div>
                  {open === d.id && <DnsRecords id={d.id} />}
                </div>
              ))}
              <div className="flex flex-wrap gap-2 mt-1">
                <Input value={newDomain} onChange={(e) => setNewDomain(e.target.value)} placeholder="streetifybd.com" className="max-w-[260px]" />
                <Button loading={busy === "add"} disabled={!newDomain.trim()} onClick={addDomain}><Plus className="w-4 h-4" /> Add domain</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Sender */}
      {hasKey && domain && (
        <div className="mt-6">
          <p className="text-[13px] font-medium text-[#9AA0AA] mb-2">3 · Sender</p>
          <div className="grid sm:grid-cols-[1fr_1.3fr] gap-3">
            <Field label="From name"><Input value={fromName} onChange={(e) => setFromName(e.target.value)} placeholder="Streetify" /></Field>
            <Field label="From address">
              <div className="flex items-center rounded-[10px] border border-[#2A2D33] bg-[#0F1013] overflow-hidden">
                <input value={local} onChange={(e) => setLocal(e.target.value)} aria-label="Address before @" className="flex-1 min-w-0 bg-transparent px-3 py-[10px] text-sm outline-none" />
                <span className="px-3 py-[10px] text-sm text-[#9AA0AA] bg-[#16181C] border-l border-[#2A2D33]">@{domain}</span>
              </div>
            </Field>
            <Field label="Reply-to (optional)" className="sm:col-span-2" hint="Where customer replies go, e.g. your Gmail."><Input value={replyTo} onChange={(e) => setReplyTo(e.target.value)} placeholder="support@streetifybd.com" /></Field>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <p className="text-sm text-[#C9CED6]">Customers see: <b className="text-white">{fromValue}</b></p>
            {sel && sel.status !== "verified" && <span className="text-xs text-[#F5B83D]">This domain isn't verified yet, so emails will be rejected until it is.</span>}
            <span className="flex-1" />
            <Button variant="primary" disabled={!senderDirty} loading={busy === "sender"} onClick={saveSender}>Save sender</Button>
          </div>
        </div>
      )}
      <p className="text-xs text-[#6E747E] mt-4 flex items-center gap-1.5"><Lock className="w-3 h-3" /> Your key is stored in a locked table in your database; only the server can read it.</p>
    </Card>
  );
}

const LABEL = { placed: "Order placed", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };

/** Live preview of the branded email + send a real test to your inbox. */
export function EmailPreview({ events }) {
  const { general } = useSettings();
  const [event, setEvent] = useState("placed");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [mobile, setMobile] = useState(false);
  const base = typeof window !== "undefined" ? window.location.origin : "";
  const template = events?.[event]?.text ?? "";
  const mail = useMemo(() => {
    const order = sampleOrder();
    const settings = { general };
    const body = fillTemplate(template, emailVars(order, settings, base));
    return renderEmail({ event, order, settings, base, body });
  }, [event, template, general, base]);

  const send = async () => {
    setBusy(true); setResult(null);
    try { setResult(await call({ action: "test_email", to, event, text: template })); }
    catch (e) { setResult({ ok: false, message: e.message }); } finally { setBusy(false); }
  };

  return (
    <Card title="Email preview" actions={
      <div className="inline-flex bg-[#0F1013] border border-[#24272D] rounded-[10px] p-[3px]">
        {[["Desktop", false], ["Phone", true]].map(([l, v]) => (
          <button key={l} type="button" onClick={() => setMobile(v)} className={cn("h-7 px-3 rounded-lg text-xs", mobile === v ? "bg-[#2A2D33] text-white font-semibold" : "text-[#9AA0AA]")}>{l}</button>
        ))}
      </div>}>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {EMAIL_EVENTS.map((e) => (
          <button key={e} type="button" onClick={() => setEvent(e)}
            className={cn("h-8 px-3 rounded-full text-[13px] border transition", event === e ? "bg-[#F2F4F7] text-[#0A0B0D] border-[#F2F4F7] font-semibold" : "bg-[#16181C] text-[#C9CED6] border-[#2A2D33] hover:text-white")}>
            {LABEL[e]}{events?.[e] && !events[e].email ? " · off" : ""}
          </button>
        ))}
      </div>
      <div className="rounded-xl border border-[#24272D] bg-[#101215] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#1C1F24] text-[13px]">
          <span className="text-[#9AA0AA]">Subject: </span><span className="text-white font-medium">{mail.subject}</span>
        </div>
        <div className="bg-[#050607] flex justify-center">
          <iframe title="Email preview" srcDoc={mail.html} sandbox="" className="block border-0 transition-all" style={{ width: mobile ? 390 : "100%", height: 980 }} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-4">
        <Input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="your@email.com" className="max-w-[260px]" />
        <Button variant="primary" loading={busy} disabled={!to.trim()} onClick={send}><Send className="w-4 h-4" /> Send test "{LABEL[event]}"</Button>
        {result && (
          <span className={cn("inline-flex items-center gap-1.5 text-xs", result.ok ? "text-emerald-300" : "text-red-300")}>
            {result.ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />} {result.message}
          </span>
        )}
      </div>
      <p className="text-xs text-[#6E747E] mt-2">Uses sample order data and the message text below (unsaved edits included).</p>
    </Card>
  );
}
