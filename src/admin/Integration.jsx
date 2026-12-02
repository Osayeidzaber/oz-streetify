"use client";
// Card for editing provider credentials stored in Supabase (via the
// integrations function). Saved secrets are never sent back to the browser —
// only "set ••••1234" hints.
import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Lock, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "../lib/api";
import { Badge, Button, Card, Field, Input, Select, fmtDate } from "./ui";

export function useIntegrations() {
  const [data, setData] = useState(null);
  const load = () => api.admin("/api/admin/integrations", { action: "get" }).then(setData).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);
  return { data, reload: load };
}

/** fields: [{key, label, secret, options?, hint?}] */
export function IntegrationCard({ title, logo, provider, fields, status, onSaved, children, testTo }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState(null);
  const [to, setTo] = useState("");
  const dirty = Object.values(form).some((v) => v !== undefined && v !== "");
  const allSet = fields.filter((f) => f.secret).every((f) => status?.[f.key]?.set);

  const save = async () => {
    setSaving(true);
    try {
      await api.admin("/api/admin/integrations", { action: "save", provider, data: form });
      setForm({}); setResult(null); toast.success(`${title} saved.`); onSaved?.();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };
  const test = async () => {
    setTesting(true);
    try { setResult(await api.admin("/api/admin/integrations", { action: "test", provider, to })); }
    catch (e) { setResult({ ok: false, message: e.message }); } finally { setTesting(false); }
  };

  return (
    <Card title={<span className="inline-flex items-center gap-3">{logo ? <span className="w-10 h-10 rounded-xl grid place-items-center text-white font-extrabold text-[13px] font-['Space_Grotesk',sans-serif]" style={{ background: logo.bg }}>{logo.text}</span> : <KeyRound className="w-4 h-4 text-[#9AA0AA]" />} {title}</span>}
      actions={status ? <Badge tone={result?.ok ? "green" : allSet ? "gray" : "yellow"}>{result?.ok ? "Connected" : allSet ? "Saved · not tested" : "Not set up"}</Badge> : null}>
      <div className="grid sm:grid-cols-2 gap-4">
        {fields.map((f) => f.options ? (
          <Field key={f.key} label={f.label} hint={f.hint}>
            <Select value={form[f.key] ?? status?.[f.key] ?? f.options[0][0]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
              {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
        ) : (
          <Field key={f.key} label={f.label} hint={f.hint ?? (f.secret && status?.[f.key]?.set ? `Saved (${status[f.key].hint}). Leave empty to keep it.` : undefined)}>
            <Input type={f.secret ? "password" : "text"} autoComplete="new-password" value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              placeholder={f.secret && status?.[f.key]?.set ? status[f.key].hint : f.placeholder ?? ""} />
          </Field>
        ))}
      </div>
      {children}
      <div className="flex flex-wrap items-center gap-2 mt-4">
        <Button variant="primary" loading={saving} disabled={!dirty} onClick={save}>Save credentials</Button>
        {testTo && <Input value={to} onChange={(e) => setTo(e.target.value)} placeholder={testTo} className="max-w-[220px]" />}
        <Button loading={testing} onClick={test}>{testTo ? "Send test" : "Test connection"}</Button>
        {result && (
          <span className={`inline-flex items-center gap-1.5 text-xs ${result.ok ? "text-emerald-300" : "text-red-300"}`}>
            {result.ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />} {result.message}
          </span>
        )}
      </div>
      <p className="text-xs text-[#6E747E] mt-3 flex items-center gap-1.5">
        <Lock className="w-3 h-3" /> Stored in a locked table in your database; only the server can read them.{status?.meta?.updated_at && ` Last changed ${fmtDate(status.meta.updated_at)} by ${status.meta.updated_by}.`}
      </p>
    </Card>
  );
}
