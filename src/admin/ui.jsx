// Small UI kit for the admin (Shopify-style cards, fields, badges, modals).
import { useEffect, useRef, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { uploadMedia } from "../lib/supabase";
import { cn } from "../lib/utils";

export const tk = (n) => `৳${Math.round(n ?? 0).toLocaleString("en-US")}`;
export const fmtDate = (d) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const inputCls =
  "w-full bg-[#0F1013] border border-[#2A2D33] rounded-[10px] px-3 py-[10px] text-sm text-[#ECEEF1] placeholder:text-[#6E747E] outline-none focus:border-[#5A606B] focus:ring-2 focus:ring-white/5 transition";

export function Spinner({ className }) {
  return <Loader2 className={cn("w-5 h-5 animate-spin text-[#C9CED6]", className)} />;
}

export function PageHeader({ title, subtitle, back, actions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div className="min-w-0">
        {back}
        <h1 className="font-['Space_Grotesk',sans-serif] text-[28px] leading-tight font-semibold text-white tracking-[-0.02em] truncate">{title}</h1>
        {subtitle && <p className="text-[13px] text-[#9AA0AA] mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className, pad = true }) {
  return (
    <section className={cn("rounded-2xl border border-[#24272D] bg-[#131518]", className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 px-[22px] pt-[18px] pb-3">
          {title && <h2 className="text-[15px] font-semibold text-[#ECEEF1]">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={cn(pad && "px-[22px] pb-5", !title && !actions && pad && "pt-5")}>{children}</div>
    </section>
  );
}

export function Button({ variant = "secondary", size = "md", className, loading, children, ...rest }) {
  const v = {
    primary: "bg-[#F2F4F7] text-[#0A0B0D] hover:bg-white font-bold",
    secondary: "bg-[#16181C] text-[#ECEEF1] border border-[#2A2D33] hover:bg-[#1E2126]",
    ghost: "text-[#9AA0AA] hover:text-white hover:bg-white/[0.05]",
    danger: "bg-[#241214] text-[#FF8A8A] border border-[#3D1D20] hover:bg-[#2E1619]",
    warn: "bg-[#F5B83D] text-[#1A1406] font-bold hover:brightness-105",
  }[variant];
  const s = size === "sm" ? "h-8 px-3 text-[13px]" : size === "lg" ? "h-11 px-[18px] text-sm" : "h-10 px-3.5 text-sm";
  return (
    <button {...rest} disabled={rest.disabled || loading}
      className={cn("inline-flex items-center justify-center gap-2 rounded-[10px] whitespace-nowrap transition disabled:opacity-50 disabled:cursor-not-allowed", v, s, className)}>
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function Field({ label, hint, children, className }) {
  return (
    <label className={cn("block", className)}>
      {label && <span className="block text-[13px] font-medium text-[#9AA0AA] mb-1.5">{label}</span>}
      {children}
      {hint && <span className="block text-xs text-[#6E747E] mt-1.5 leading-relaxed">{hint}</span>}
    </label>
  );
}

export const Input = (props) => <input {...props} className={cn(inputCls, props.className)} />;
export const Textarea = (props) => <textarea {...props} className={cn(inputCls, "min-h-[96px]", props.className)} />;
export const Select = ({ children, ...props }) => <select {...props} className={cn(inputCls, "pr-8", props.className)}>{children}</select>;

export function NumberInput({ value, onChange, prefix, ...rest }) {
  return (
    <div className="relative">
      {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-fog/60">{prefix}</span>}
      <input type="number" inputMode="numeric" value={value ?? ""} {...rest}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        className={cn(inputCls, prefix && "pl-7", rest.className)} />
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer select-none">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cn("mt-0.5 relative w-[38px] h-[22px] rounded-full transition shrink-0", checked ? "bg-[#4ADE80]" : "bg-[#2E3238]")}>
        <span className={cn("absolute top-[3px] w-4 h-4 rounded-full bg-white transition-all", checked ? "left-[19px]" : "left-[3px]")} />
      </button>
      <span>
        <span className="block text-sm text-bone">{label}</span>
        {hint && <span className="block text-[11px] text-fog/60 mt-0.5">{hint}</span>}
      </span>
    </label>
  );
}

const BADGE = {
  green: ["#4ADE80", "#102318", "#1D3A27"],
  yellow: ["#F5B83D", "#231C0B", "#3A2E12"],
  red: ["#FF8A8A", "#241214", "#3D1D20"],
  blue: ["#8FB2FF", "#111A2C", "#1F2C47"],
  gray: ["#C9CED6", "#1A1C20", "#2A2D33"],
};
export function Badge({ tone = "gray", children, className }) {
  const [fg, bg, bd] = BADGE[tone] ?? BADGE.gray;
  return (
    <span className={cn("inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border text-xs font-semibold whitespace-nowrap", className)} style={{ color: fg, background: bg, borderColor: bd }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: fg }} aria-hidden />
      {children}
    </span>
  );
}

/** Stat card from the design: label, big number, delta pill and sparkline. */
export function StatCard({ label, value, delta, trend = "flat", hint = "vs previous" }) {
  const t = trend === "up" ? ["#4ADE80", "#13261C", "↑"] : trend === "down" ? ["#FF8A8A", "#2A1416", "↓"] : ["#C9CED6", "#1E2126", "•"];
  return (
    <div className="min-h-[132px] rounded-2xl border border-[#24272D] bg-gradient-to-b from-[#16181C] to-[#121418] px-5 py-[18px] flex flex-col justify-between gap-3">
      <p className="text-[13px] font-medium text-[#9AA0AA]">{label}</p>
      <p className="font-['Space_Grotesk',sans-serif] text-[30px] leading-none font-semibold tracking-[-0.02em] text-white">{value}</p>
      <div className="flex items-center gap-2">
        {delta != null && <span className="text-xs font-semibold px-2 py-[3px] rounded-full" style={{ color: t[0], background: t[1] }}>{t[2]} {delta}</span>}
        <span className="text-xs text-[#6E747E]">{hint}</span>
        <svg width="72" height="22" viewBox="0 0 72 22" fill="none" aria-hidden className="ml-auto">
          <path d="M1 17 L11 14 L21 16 L31 9 L41 12 L51 6 L61 8 L71 2" stroke={t[0]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

/** Segmented control (Today / 14 days / 30 days, Active / Draft …). */
export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cn("inline-flex bg-[#0F1013] border border-[#24272D] rounded-[10px] p-[3px]", className)}>
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)}
          className={cn("h-8 px-3.5 rounded-lg text-[13px] transition flex-1 whitespace-nowrap", value === v ? "bg-[#2A2D33] text-white font-semibold" : "text-[#9AA0AA] hover:text-white")}>
          {label}
        </button>
      ))}
    </div>
  );
}

export const PAYMENT_BADGE = {
  unpaid: ["gray", "Unpaid"], awaiting_payment: ["yellow", "Awaiting payment"], pending_verification: ["yellow", "Verify payment"],
  partially_paid: ["blue", "Partially paid"], paid: ["green", "Paid"], failed: ["red", "Payment failed"], refunded: ["gray", "Refunded"],
};
export const FULFILL_BADGE = {
  unfulfilled: ["yellow", "Unfulfilled"], booked: ["blue", "Booked"], in_transit: ["blue", "In transit"],
  delivered: ["green", "Delivered"], returned: ["red", "Returned"], cancelled: ["gray", "Cancelled"],
};
export const STATUS_BADGE = { open: ["yellow", "Open"], confirmed: ["blue", "Confirmed"], completed: ["green", "Completed"], cancelled: ["red", "Cancelled"] };
export const StatusBadge = ({ map, value }) => { const [t, l] = map[value] ?? ["gray", value]; return <Badge tone={t}>{l}</Badge>; };

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const on = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className={cn("relative w-full max-h-[90vh] flex flex-col rounded-2xl border border-[#24272D] bg-[#131518] shadow-2xl", wide ? "max-w-2xl" : "max-w-md")} data-lenis-prevent>
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h3 className="text-sm font-semibold text-bone">{title}</h3>
          <button onClick={onClose} className="p-1 text-fog hover:text-bone"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 overflow-y-auto space-y-4">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-white/10 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function Empty({ icon: Icon, title, body, action }) {
  return (
    <div className="py-16 text-center">
      {Icon && <Icon className="w-8 h-8 text-fog/40 mx-auto mb-4" strokeWidth={1.4} />}
      <p className="text-bone font-medium">{title}</p>
      {body && <p className="text-sm text-fog/60 mt-1 max-w-sm mx-auto">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Drag & drop / click image uploader → Supabase storage. */
export function ImageDrop({ onUploaded, multiple = true, label = "Add images", folder = "products", className, compact }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const handle = async (files) => {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    const tooBig = list.find((f) => f.size > 8 * 1024 * 1024);
    if (tooBig) return toast.error(`${tooBig.name} is over 8 MB.`);
    setBusy(true);
    try {
      const urls = await uploadMedia(multiple ? list : list.slice(0, 1), folder);
      onUploaded(urls);
    } catch (e) {
      toast.error(e.message ?? "Upload failed.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  return (
    <div onClick={() => !busy && input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files); }}
      className={cn("cursor-pointer rounded-lg border border-dashed grid place-items-center text-center transition",
        over ? "border-chrome bg-white/[0.04]" : "border-white/15 hover:border-white/35 hover:bg-white/[0.02]",
        compact ? "px-3 py-2" : "px-4 py-6", className)}>
      <input ref={input} type="file" accept="image/*" multiple={multiple} hidden onChange={(e) => handle(e.target.files)} />
      <span className="inline-flex items-center gap-2 text-xs text-fog">
        {busy ? <Spinner className="w-4 h-4" /> : <Upload className="w-3.5 h-3.5" />} {busy ? "Uploading…" : label}
      </span>
    </div>
  );
}

/** Sticky "unsaved changes" bar like Shopify's contextual save bar. */
export function SaveBar({ dirty, saving, onSave, onDiscard }) {
  if (!dirty) return null;
  return (
    <div className="fixed top-0 inset-x-0 z-[90] bg-[#15171B] border-b border-[#24272D]">
      <div className="px-4 md:px-9 h-14 flex items-center justify-between gap-4">
        <p className="text-sm text-[#ECEEF1] flex items-center gap-2.5"><span className="w-2 h-2 rounded-full bg-[#F5B83D]" aria-hidden />Unsaved changes</p>
        <div className="flex gap-2">
          <Button onClick={onDiscard} disabled={saving}>Discard</Button>
          <Button variant="primary" onClick={onSave} loading={saving}>Save</Button>
        </div>
      </div>
    </div>
  );
}

/** Generic editable list of rows (used for size guides, zones, accounts…). */
export function RowsEditor({ columns, rows, onChange, addLabel = "Add row", newRow }) {
  const setCell = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const tpl = `repeat(${columns.length}, minmax(0,1fr)) 36px`;
  return (
    <div className="space-y-2">
      <div className="grid gap-2 text-[11px] text-fog/60" style={{ gridTemplateColumns: tpl }}>
        {columns.map((c) => <span key={c.key}>{c.label}</span>)}<span />
      </div>
      {rows.map((r, i) => (
        <div key={i} className="grid gap-2" style={{ gridTemplateColumns: tpl }}>
          {columns.map((c) =>
            c.type === "number"
              ? <NumberInput key={c.key} value={r[c.key]} onChange={(v) => setCell(i, c.key, v)} placeholder={c.placeholder} />
              : <Input key={c.key} value={r[c.key] ?? ""} onChange={(e) => setCell(i, c.key, e.target.value)} placeholder={c.placeholder} />,
          )}
          <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="rounded-lg border border-white/10 hover:border-red-400/50 grid place-items-center text-fog"><X className="w-3.5 h-3.5" /></button>
        </div>
      ))}
      <Button size="sm" onClick={() => onChange([...rows, newRow ? newRow() : Object.fromEntries(columns.map((c) => [c.key, c.type === "number" ? null : ""]))])}>+ {addLabel}</Button>
    </div>
  );
}

/** Track whether a form differs from its saved snapshot. */
export function useDirty(value, saved) {
  return JSON.stringify(value) !== JSON.stringify(saved);
}
