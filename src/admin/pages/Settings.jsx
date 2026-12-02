"use client";
import { useCallback, useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes } from "@/lib/router";
import { Banknote, Bell, ChevronRight, CreditCard, FileText, Palette, Plus, Store, Truck, UserCog, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { refreshSettings } from "../../lib/site";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";
import { BASE, useStaff } from "../AdminApp";
import { IntegrationCard, useIntegrations } from "../Integration";
import { AccountSecurity } from "../Auth";
import { EmailPreview, ResendSetup } from "../EmailSetup";
import { DEFAULT_PRODUCT_NOTES } from "../../lib/site";
import { Badge, Button, Card, Field, Input, Modal, NumberInput, PageHeader, RowsEditor, SaveBar, Select, Spinner, Textarea, Toggle, useDirty } from "../ui";

const SECTIONS = [
  ["general", "General", Store, "Store name, contact details, order IDs"],
  ["payments", "Payments", CreditCard, "Payment plans, bKash, manual numbers, COD"],
  ["shipping", "Shipping and delivery", Truck, "Delivery areas, rates, free shipping"],
  ["checkout", "Checkout", Banknote, "Required fields, policy, thank-you message"],
  ["courier", "Courier", Truck, "Steadfast auto-booking"],
  ["notifications", "Notifications", Bell, "Email & SMS updates to customers"],
  ["storefront", "Storefront", Palette, "Announcement, countdown, size guides"],
  ["policies", "Policies", FileText, "Shipping, returns, order policy"],
  ["staff", "Staff", Users, "Who can log in and what they can do", true],
];

/** Load one settings section, edit locally, save with a Shopify-style save bar. */
function useSection(key) {
  const [value, setValue] = useState(null);
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    supabase.from("store_settings").select(key).eq("id", 1).single().then(({ data, error }) => {
      if (error) return toast.error(error.message);
      setValue(data[key]); setSaved(data[key]);
    });
  }, [key]);
  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("store_settings").update({ [key]: value, updated_at: new Date().toISOString() }).eq("id", 1);
    setSaving(false);
    if (error) return toast.error(error.message);
    setSaved(value); refreshSettings(); toast.success("Settings saved.");
  };
  const set = (k, v) => setValue((o) => ({ ...o, [k]: v }));
  return { value, set, setValue, save, saving, dirty: useDirty(value, saved), discard: () => setValue(saved) };
}

function SectionPage({ title, sectionKey, children }) {
  const s = useSection(sectionKey);
  return (
    <>
      <SaveBar dirty={s.dirty} saving={s.saving} onSave={s.save} onDiscard={s.discard} />
      <PageHeader title={title} back={<NavLink to={`${BASE}/settings`} className="text-xs text-[#9AA0AA] hover:text-[#ECEEF1] mb-2 inline-block md:hidden">← Settings</NavLink>} />
      {!s.value ? <div className="py-16 grid place-items-center"><Spinner /></div> : <div className="space-y-5">{children(s.value, s.set, s.setValue)}</div>}
    </>
  );
}

// ---------------------------------------------------------------- sections
const General = () => (
  <SectionPage title="General" sectionKey="general">{(v, set) => (
    <>
      <Card title="Store details">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Store name"><Input value={v.store_name ?? ""} onChange={(e) => set("store_name", e.target.value)} /></Field>
          <Field label="Tagline"><Input value={v.tagline ?? ""} onChange={(e) => set("tagline", e.target.value)} /></Field>
          <Field label="Store email"><Input type="email" value={v.email ?? ""} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Support hours"><Input value={v.support_hours ?? ""} onChange={(e) => set("support_hours", e.target.value)} /></Field>
        </div>
      </Card>
      <Card title="Contact & social" >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Phone"><Input value={v.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="WhatsApp number" hint="With country code, no +. e.g. 8801XXXXXXXXX"><Input value={v.whatsapp ?? ""} onChange={(e) => set("whatsapp", e.target.value.replace(/\D/g, ""))} /></Field>
          <Field label="Instagram handle"><Input value={v.instagram ?? ""} onChange={(e) => set("instagram", e.target.value.replace(/^@/, ""))} /></Field>
          <Field label="Second Instagram (optional)"><Input value={v.instagram_alt ?? ""} onChange={(e) => set("instagram_alt", e.target.value.replace(/^@/, ""))} /></Field>
        </div>
      </Card>
      <Card title="Order ID">
        <Field label="Prefix" hint={`Courier invoices look like ${v.order_prefix || "SF"}1001. Customers see #1001.`}><Input value={v.order_prefix ?? ""} onChange={(e) => set("order_prefix", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))} className="max-w-[120px]" /></Field>
      </Card>
    </>
  )}</SectionPage>
);

const PAY_TYPES = ["bKash", "Nagad", "Rocket", "Upay", "Bank"];
const ACC_TYPES = ["Personal", "Agent", "Merchant"];

function ManualAccounts({ rows, onChange }) {
  const upd = (i, patch) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={i} className="rounded-lg border border-[#24272D] p-3 grid sm:grid-cols-[1fr_1fr_1.3fr_auto] gap-3 items-end">
          <Field label="Wallet"><Select value={r.provider ?? "bKash"} onChange={(e) => upd(i, { provider: e.target.value, label: `${e.target.value} ${r.type ?? "Personal"}` })}>{PAY_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Account type"><Select value={r.type ?? "Personal"} onChange={(e) => upd(i, { type: e.target.value, label: `${r.provider ?? "bKash"} ${e.target.value}` })}>{ACC_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Number"><Input value={r.number ?? ""} onChange={(e) => upd(i, { number: e.target.value.replace(/[^\d]/g, "") })} placeholder="01XXXXXXXXX" className="font-mono" /></Field>
          <div className="flex gap-2 pb-0.5">
            <Toggle checked={r.enabled !== false} onChange={(x) => upd(i, { enabled: x })} label="" />
            <Button size="sm" variant="danger" onClick={() => onChange(rows.filter((_, j) => j !== i))}>✕</Button>
          </div>
          <Field label="Instruction for this number (optional)" className="sm:col-span-4"><Input value={r.note ?? ""} onChange={(e) => upd(i, { note: e.target.value })} placeholder="Use Send Money, not Cash Out" /></Field>
        </div>
      ))}
      <Button size="sm" onClick={() => onChange([...rows, { provider: "bKash", type: "Personal", label: "bKash Personal", number: "", enabled: true, note: "" }])}>+ Add number</Button>
    </div>
  );
}

function BkashMerchant() {
  const { data, reload } = useIntegrations();
  return (
    <IntegrationCard title="bKash merchant · online payment" logo={{ text: "bK", bg: "#E2136E" }} provider="bkash" status={data?.bkash} onSaved={reload}
      fields={[
        { key: "mode", label: "Environment", options: [["sandbox", "Sandbox (testing)"], ["live", "Live (real money)"]], hint: "Use Sandbox until a test payment works end to end." },
        { key: "username", label: "Username", secret: true },
        { key: "password", label: "Password", secret: true },
        { key: "app_key", label: "App key", secret: true },
        { key: "app_secret", label: "App secret", secret: true },
      ]}>
      <p className="text-[11px] text-[#9AA0AA] mt-3">From your bKash Merchant (PGW Tokenized Checkout) onboarding email. After saving, click Test, then turn on “bKash online” above.</p>
    </IntegrationCard>
  );
}

const Payments = () => (
  <SectionPage title="Payments" sectionKey="payments">{(v, set) => {
    const plans = v.plans ?? {};
    const methods = v.methods ?? {};
    const setPlan = (k, on) => set("plans", { ...plans, [k]: on });
    const setMethod = (k, on) => set("methods", { ...methods, [k]: on });
    return (
      <>
        <Card title="Payment plans" actions={<span className="text-xs text-[#9AA0AA]">What customers can choose at checkout</span>}>
          <div className="space-y-4">
            <Toggle checked={!!plans.full} onChange={(on) => setPlan("full", on)} label="Pay in full" hint="Customer pays the whole total before you ship." />
            <Toggle checked={!!plans.advance} onChange={(on) => setPlan("advance", on)} label="Advance payment, rest on delivery" hint="Customer pays a percentage now; the courier collects the rest." />
            {plans.advance && (
              <div className="ml-12 grid sm:grid-cols-2 gap-4">
                <Field label="Advance percentage"><NumberInput value={v.advance_percent} onChange={(x) => set("advance_percent", Math.min(100, Math.max(1, x ?? 30)))} /></Field>
                <div className="pt-6"><Toggle checked={!!v.advance_includes_shipping} onChange={(x) => set("advance_includes_shipping", x)} label="Include delivery charge in advance" /></div>
              </div>
            )}
            <Toggle checked={!!plans.cod} onChange={(on) => setPlan("cod", on)} label="Cash on delivery" hint="The courier collects payment on delivery." />
            {plans.cod && (
              <Field label="Upfront for COD orders" className="ml-12 max-w-sm">
                <Select value={v.cod_upfront ?? "none"} onChange={(e) => set("cod_upfront", e.target.value)}>
                  <option value="none">Nothing upfront</option><option value="shipping">Delivery charge upfront</option><option value="advance">Advance percentage upfront</option>
                </Select>
              </Field>
            )}
            {!plans.full && !plans.advance && !plans.cod && <p className="text-xs text-red-300">Turn on at least one plan or customers can't check out.</p>}
          </div>
        </Card>

        <Card title="How customers pay the upfront amount">
          <div className="space-y-4">
            <Toggle checked={!!methods.bkash_online} onChange={(on) => setMethod("bkash_online", on)} label="bKash online (merchant)"
              hint="Customer is sent to bKash, pays, and the order is marked paid automatically. Set up the bKash merchant credentials below first." />
            <Toggle checked={!!methods.manual} onChange={(on) => setMethod("manual", on)} label="Manual Send Money" hint="Customer sends money to your number and types the Transaction ID. You verify it in the order." />
          </div>
        </Card>

        <BkashMerchant />

        {methods.manual && (
          <Card title="Manual payment numbers" actions={<span className="text-xs text-[#9AA0AA]">Shown at checkout for Send Money</span>}>
            <ManualAccounts rows={v.manual_accounts ?? []} onChange={(r) => set("manual_accounts", r)} />
            <Field label="Instructions shown at checkout" className="mt-4"><Textarea value={v.manual_instructions ?? ""} onChange={(e) => set("manual_instructions", e.target.value)} className="min-h-[70px]" /></Field>
          </Card>
        )}
      </>
    );
  }}</SectionPage>
);

function ZonesEditor({ zones, onChange }) {
  const upd = (i, patch) => onChange(zones.map((z, j) => (j === i ? { ...z, ...patch } : z)));
  const move = (i, d) => { const n = [...zones]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  if (!zones.length) return <p className="text-sm text-red-300">Add at least one delivery area or customers can't check out.</p>;
  return (
    <div className="space-y-3">
      {zones.map((z, i) => (
        <div key={z.id} className="rounded-lg border border-[#24272D] p-4 space-y-3">
          <div className="grid sm:grid-cols-[1.4fr_0.8fr_1fr] gap-3">
            <Field label="Area name"><Input value={z.name ?? ""} onChange={(e) => upd(i, { name: e.target.value })} placeholder="Inside Dhaka" /></Field>
            <Field label="Delivery charge"><NumberInput prefix="৳" value={z.rate} onChange={(x) => upd(i, { rate: x ?? 0 })} /></Field>
            <Field label="Delivery time"><Input value={z.eta ?? ""} onChange={(e) => upd(i, { eta: e.target.value })} placeholder="1–2 days" /></Field>
          </div>
          <Field label="Info shown on the card"><Input value={z.description ?? ""} onChange={(e) => upd(i, { description: e.target.value })} placeholder="Dhaka city corporation areas · Steadfast home delivery" /></Field>
          <Field label="Districts / areas covered (optional)" hint="Comma separated. Shown on the card so customers pick the right one."><Input value={z.districts ?? ""} onChange={(e) => upd(i, { districts: e.target.value })} placeholder="Dhaka, Gazipur, Narayanganj" /></Field>
          <div className="flex flex-wrap items-center gap-6">
            <Toggle checked={z.cod !== false} onChange={(x) => upd(i, { cod: x })} label="Cash on delivery allowed" />
            <Toggle checked={z.enabled !== false} onChange={(x) => upd(i, { enabled: x })} label="Available at checkout" />
            <div className="ml-auto flex gap-1">
              <Button size="sm" onClick={() => move(i, -1)}>↑</Button>
              <Button size="sm" onClick={() => move(i, 1)}>↓</Button>
              <Button size="sm" variant="danger" onClick={() => onChange(zones.filter((_, j) => j !== i))}>Remove</Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

const Shipping = () => (
  <SectionPage title="Shipping and delivery" sectionKey="shipping">{(v, set) => (
    <>
      <Card title="Delivery areas & rates" actions={<Button size="sm" onClick={() => set("zones", [...(v.zones ?? []), { id: `z${Math.random().toString(36).slice(2, 8)}`, name: "", rate: 0, eta: "", description: "", districts: "", cod: true, enabled: true }])}>+ Add area</Button>}>
        <ZonesEditor zones={v.zones ?? []} onChange={(z) => set("zones", z)} />
        <p className="text-[11px] text-[#6E747E] mt-3">Each area is a card at checkout. Renaming is safe; past orders keep the name they were placed with.</p>
      </Card>
      <Card title="Free delivery">
        <Field label="Free delivery on orders over" hint="Leave empty to turn off. Applied after discounts."><NumberInput prefix="৳" value={v.free_shipping_over} onChange={(x) => set("free_shipping_over", x)} className="max-w-[200px]" /></Field>
      </Card>
    </>
  )}</SectionPage>
);

const Checkout = () => (
  <SectionPage title="Checkout" sectionKey="checkout">{(v, set) => (
    <>
      <Card title="Customer information">
        <div className="space-y-4">
          <Toggle checked={!!v.require_instagram} onChange={(x) => set("require_instagram", x)} label="Require Instagram username" />
          <Toggle checked={v.order_notes !== false} onChange={(x) => set("order_notes", x)} label="Let customers add order notes" />
        </div>
      </Card>
      <Card title="Order policy">
        <Toggle checked={!!v.require_policy_ack} onChange={(x) => set("require_policy_ack", x)} label="Customer must tick “I accept the order policy”" />
        <div className="mt-4">
          <RowsEditor rows={(v.policy_points ?? []).map((t) => ({ t }))} onChange={(r) => set("policy_points", r.map((x) => x.t).filter((x) => x !== undefined))} addLabel="Add point" columns={[{ key: "t", label: "Points shown above the order button" }]} />
        </div>
      </Card>
      <Card title="Order confirmation page">
        <Field label="Thank-you message"><Textarea value={v.thank_you_message ?? ""} onChange={(e) => set("thank_you_message", e.target.value)} /></Field>
      </Card>
    </>
  )}</SectionPage>
);

function SteadfastKeys() {
  const { data, reload } = useIntegrations();
  const [token, setToken] = useState(null);
  const rotate = async () => {
    if (data?.steadfast?.webhook_token?.set && !confirm("Make a new webhook token? You'll need to paste it into the Steadfast panel again.")) return;
    try { const r = await api.admin("/api/admin/integrations", { action: "rotate_webhook" }); setToken(r.token); reload(); }
    catch (e) { toast.error(e.message); }
  };
  return (
    <IntegrationCard title="Steadfast API" logo={{ text: "SF", bg: "#0E9F6E" }} provider="steadfast" status={data?.steadfast} onSaved={reload}
      fields={[{ key: "api_key", label: "API key", secret: true }, { key: "secret_key", label: "Secret key", secret: true }]}>
      <div className="mt-5 rounded-lg border border-[#24272D] p-4 space-y-2">
        <p className="text-sm text-[#ECEEF1]">Instant status updates (webhook)</p>
        <p className="text-xs text-[#9AA0AA]">In the Steadfast panel → API → Webhook, set:</p>
        <p className="font-mono text-xs text-[#ECEEF1] bg-[#16181C] rounded-md px-3 py-2 select-all">{window.location.origin}/api/steadfast-webhook</p>
        {token ? (
          <><p className="text-xs text-[#9AA0AA]">Auth token (shown once, copy it now):</p><p className="font-mono text-xs text-emerald-200 bg-[#16181C] rounded-md px-3 py-2 select-all break-all">{token}</p></>
        ) : (
          <p className="text-xs text-[#9AA0AA]">Auth token: {data?.steadfast?.webhook_token?.set ? <span className="font-mono">{data.steadfast.webhook_token.hint}</span> : "not created yet"}</p>
        )}
        <Button size="sm" onClick={rotate}>{data?.steadfast?.webhook_token?.set ? "Generate new token" : "Create token"}</Button>
        <p className="text-[11px] text-[#6E747E]">Without the webhook, statuses still sync every 30 minutes.</p>
      </div>
    </IntegrationCard>
  );
}

function CourierPage() {
  return (
    <SectionPage title="Courier" sectionKey="courier">{(v, set) => (
      <>
        <Card title="Steadfast Courier">
          <div className="space-y-4">
            <Toggle checked={!!v.auto_book_on_confirm} onChange={(x) => set("auto_book_on_confirm", x)} label="Book with Steadfast automatically when I confirm an order"
              hint="Creates the parcel with the customer's address and the amount still due as COD. Tracking code is saved to the order." />
            <Field label="Default parcel note"><Input value={v.default_note ?? ""} onChange={(e) => set("default_note", e.target.value)} placeholder="Handle with care" /></Field>
          </div>
        </Card>
        <SteadfastKeys />
        <Card title="Parcel labels">
          <div className="space-y-4">
            <Toggle checked={v.label_qr !== false} onChange={(x) => set("label_qr", x)} label="Print QR code on labels" hint="Encodes the tracking code so riders and your team can scan it." />
            <Toggle checked={!!v.label_show_items} onChange={(x) => set("label_show_items", x)} label="List items on the label" />
            <Field label="Return address / sender line"><Input value={v.sender ?? ""} onChange={(e) => set("sender", e.target.value)} placeholder="Streetify · Dhaka · 01723427226" /></Field>
            <Field label="Label size"><Select value={v.label_size ?? "a6"} onChange={(e) => set("label_size", e.target.value)} className="max-w-xs"><option value="a6">A6 (4×6 in, thermal)</option><option value="a4">A4 (4 per page)</option></Select></Field>
          </div>
        </Card>
      </>
    )}</SectionPage>
  );
}

const Storefront = () => (
  <SectionPage title="Storefront" sectionKey="storefront">{(v, set) => {
    const ann = v.announcement ?? {};
    const cd = v.countdown ?? {};
    const guides = v.size_guides ?? {};
    const toLocal = (iso) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
    return (
      <>
        <Card title="Announcement bar">
          <Toggle checked={!!ann.enabled} onChange={(x) => set("announcement", { ...ann, enabled: x })} label="Show announcement bar" />
          <div className="grid sm:grid-cols-2 gap-4 mt-4">
            <Field label="Text"><Input value={ann.text ?? ""} onChange={(e) => set("announcement", { ...ann, text: e.target.value })} placeholder="Free delivery over ৳3000" /></Field>
            <Field label="Link (optional)"><Input value={ann.link ?? ""} onChange={(e) => set("announcement", { ...ann, link: e.target.value })} placeholder="/shop" /></Field>
          </div>
        </Card>
        <Card title="Drop countdown">
          <Toggle checked={!!cd.enabled} onChange={(x) => set("countdown", { ...cd, enabled: x })} label="Show countdown on the home page" hint="Hides itself automatically when it reaches zero." />
          <div className="grid sm:grid-cols-2 gap-4 mt-4">
            <Field label="Title"><Input value={cd.title ?? ""} onChange={(e) => set("countdown", { ...cd, title: e.target.value })} /></Field>
            <Field label="Ends at (your time)"><Input type="datetime-local" value={toLocal(cd.ends_at)} onChange={(e) => set("countdown", { ...cd, ends_at: e.target.value ? new Date(e.target.value).toISOString() : null })} className="[color-scheme:dark]" /></Field>
          </div>
        </Card>
        <Card title="Product page notes">
          <p className="text-[11px] text-[#6E747E] mb-4">The three notes under every product (delivery, payment, tracking). Leave a title empty to hide that note.</p>
          {[0, 1, 2].map((i) => {
            const notes = v.product_notes ?? DEFAULT_PRODUCT_NOTES;
            const n = notes[i] ?? { title: "", body: "" };
            const put = (patch) => { const next = [...notes]; next[i] = { ...n, ...patch }; set("product_notes", next); };
            return (
              <div key={i} className="grid sm:grid-cols-[1fr_2fr] gap-4 mb-4">
                <Field label={`Note ${i + 1} title`}><Input value={n.title} onChange={(e) => put({ title: e.target.value })} /></Field>
                <Field label="Text"><Input value={n.body} onChange={(e) => put({ body: e.target.value })} /></Field>
              </div>
            );
          })}
        </Card>
        <Card title="Home page">
          <Field label="Featured products count" hint="How many in-stock products show under “In stock. Now.”"><NumberInput value={v.featured_count} onChange={(x) => set("featured_count", Math.max(0, Math.min(24, x ?? 12)))} className="max-w-[120px]" /></Field>
          <p className="text-[11px] text-[#6E747E] mt-3">Category tiles come from Collections (cover image, order and “Show on home page”).</p>
        </Card>
        <Card title="T-shirt size guide (inches)">
          <RowsEditor rows={guides.tshirt ?? []} onChange={(r) => set("size_guides", { ...guides, tshirt: r })} addLabel="Add size"
            columns={[{ key: "size", label: "Size" }, { key: "chest", label: "Chest" }, { key: "length", label: "Length" }]} />
        </Card>
        <Card title="Pants size guide (inches)">
          <RowsEditor rows={guides.pants ?? []} onChange={(r) => set("size_guides", { ...guides, pants: r })} addLabel="Add size"
            columns={[{ key: "size", label: "Size" }, { key: "waist", label: "Waist" }, { key: "length", label: "Length" }, { key: "legOpening", label: "Leg opening" }]} />
        </Card>
      </>
    );
  }}</SectionPage>
);

const Policies = () => (
  <SectionPage title="Policies" sectionKey="policies">{(v, set) => (
    <Card title="Shown on the Contact page">
      <div className="space-y-4">
        <Field label="Orders policy"><Textarea value={v.orders ?? ""} onChange={(e) => set("orders", e.target.value)} className="min-h-[70px]" /></Field>
        <Field label="Shipping policy"><Textarea value={v.shipping ?? ""} onChange={(e) => set("shipping", e.target.value)} className="min-h-[70px]" /></Field>
        <Field label="Returns policy"><Textarea value={v.returns ?? ""} onChange={(e) => set("returns", e.target.value)} className="min-h-[70px]" /></Field>
      </div>
    </Card>
  )}</SectionPage>
);

const EVENT_INFO = {
  placed: ["Order placed", "Right after checkout (after payment for bKash online)."],
  confirmed: ["Order confirmed", "When you confirm without booking the courier yet."],
  shipped: ["Shipped", "When the parcel is booked with Steadfast. Includes the tracking code."],
  delivered: ["Delivered", "When Steadfast reports delivery, or you mark it delivered."],
  cancelled: ["Cancelled", "When you cancel the order."],
};
const VARS = ["{name}", "{number}", "{total}", "{due}", "{tracking}", "{link}", "{store}", "{store_phone}"];

function smsParts(text) {
  // rough length after variables are filled; Bangla text uses Unicode SMS (70 chars)
  const sample = text.replace("{link}", "https://streetifybd.com/order/1042?key=0123456789abcdef01234567").replace(/\{\w+\}/g, "xxxxxxxx");
  const unicode = /[^\x00-\x7F৳]/.test(text);
  const per = unicode ? 70 : 160;
  return { len: sample.length, parts: Math.max(1, Math.ceil(sample.length / per)), unicode };
}

function NotificationProviders() {
  const { data, reload } = useIntegrations();
  return (
    <>
      <ResendSetup status={data?.email} reload={reload} />
      <IntegrationCard title="SMS gateway" logo={{ text: "SMS", bg: "#0E9F6E" }} provider="sms" status={data?.sms} onSaved={reload} testTo="01XXXXXXXXX"
        fields={[
          { key: "provider", label: "Provider", options: [["bulksmsbd", "BulkSMSBD"], ["smsnetbd", "SMS.net.bd (Alpha SMS)"], ["custom", "Other gateway (HTTP)"]] },
          { key: "api_key", label: "API key", secret: true },
          { key: "sender_id", label: "Sender ID (optional)", placeholder: "Approved masking name or number" },
          { key: "url", label: "Gateway URL (only for Other)", placeholder: "https://…", hint: "We POST {to, message, sender_id} with your key as a Bearer token." },
        ]} />
    </>
  );
}

const Notifications = () => (
  <SectionPage title="Notifications" sectionKey="notifications">{(v, set) => {
    const events = v.events ?? {};
    const setEv = (k, patch) => set("events", { ...events, [k]: { ...events[k], ...patch } });
    return (
      <>
        <Card title="Channels">
          <div className="space-y-4">
            <Toggle checked={!!v.email_enabled} onChange={(x) => set("email_enabled", x)} label="Send email updates" hint="Only to customers who enter an email at checkout." />
            <Toggle checked={!!v.sms_enabled} onChange={(x) => set("sms_enabled", x)} label="Send SMS updates" hint="Every order has a phone number. Each SMS costs credit with your gateway." />
          </div>
        </Card>
        <NotificationProviders />
        <EmailPreview events={events} />
        <Card title="Messages" actions={<span className="text-xs text-[#9AA0AA]">Same text for SMS and the email body</span>}>
          <p className="text-xs text-[#9AA0AA] mb-4">Variables: {VARS.map((x) => <code key={x} className="mx-0.5 px-1.5 py-0.5 rounded bg-[#1E2126] text-[#C9CED6]">{x}</code>)} · {"{link}"} opens the customer's live tracking page.</p>
          <div className="space-y-4">
            {Object.entries(EVENT_INFO).map(([k, [label, when]]) => {
              const ev = events[k] ?? { text: "", sms: false, email: false };
              const p = smsParts(ev.text ?? "");
              return (
                <div key={k} className="rounded-xl border border-[#24272D] bg-[#101215] p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><p className="text-sm font-semibold text-white">{label}</p><p className="text-xs text-[#9AA0AA] mt-0.5">{when}</p></div>
                    <div className="flex gap-5">
                      <Toggle checked={!!ev.email} onChange={(x) => setEv(k, { email: x })} label="Email" />
                      <Toggle checked={!!ev.sms} onChange={(x) => setEv(k, { sms: x })} label="SMS" />
                    </div>
                  </div>
                  <Textarea value={ev.text ?? ""} onChange={(e) => setEv(k, { text: e.target.value })} className="min-h-[70px]" />
                  {ev.sms && <p className={cn("text-[11px]", p.parts > 1 ? "text-[#F5B83D]" : "text-[#6E747E]")}>≈ {p.len} characters · {p.parts} SMS{p.parts > 1 ? " per message (costs more)" : ""}{p.unicode ? " · Unicode (Bangla) SMS" : ""}</p>}
                </div>
              );
            })}
          </div>
        </Card>
      </>
    );
  }}</SectionPage>
);

const ROLE_INFO = {
  owner: "Everything, including staff",
  admin: "Everything except staff",
  staff: "Orders, products, collections, customers",
};

function Staff() {
  const me = useStaff();
  const [rows, setRows] = useState(null);
  const [add, setAdd] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => supabase.from("staff").select("*").order("created_at").then(({ data }) => setRows(data ?? [])), []);
  useEffect(() => { load(); }, [load]);

  const call = async (body) => {
    setBusy(true);
    try { await api.admin("/api/admin/staff", body); toast.success("Done."); setAdd(null); load(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Staff" back={<NavLink to={`${BASE}/settings`} className="text-xs text-[#9AA0AA] hover:text-[#ECEEF1] mb-2 inline-block md:hidden">← Settings</NavLink>}
        actions={me.isOwner && <Button variant="primary" onClick={() => setAdd({ email: "", name: "", role: "staff", password: "", method: "invite" })}><Plus className="w-4 h-4" /> Add staff</Button>} />
      <Card pad={false}>
        {!rows ? <div className="py-12 grid place-items-center"><Spinner /></div> : (
          <div className="divide-y divide-[#1C1F24]">
            {rows.map((s) => (
              <div key={s.user_id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <UserCog className="w-4 h-4 text-[#9AA0AA]" />
                <div className="flex-1 min-w-[180px]"><p className="text-sm text-[#ECEEF1]">{s.name || s.email} {s.user_id === me.user_id && <Badge>You</Badge>}</p><p className="text-xs text-[#9AA0AA]">{s.email}</p></div>
                {me.isOwner && s.user_id !== me.user_id ? (
                  <>
                    <Select value={s.role} onChange={(e) => call({ action: "role", user_id: s.user_id, role: e.target.value })} className="w-32 py-1.5 text-xs">
                      <option value="owner">Owner</option><option value="admin">Admin</option><option value="staff">Staff</option>
                    </Select>
                    <Button size="sm" onClick={async () => { const { error } = await supabase.auth.resetPasswordForEmail(s.email, { redirectTo: `${window.location.origin}/adminsawab/reset` }); error ? toast.error(error.message) : toast.success(`Reset link sent to ${s.email}.`); }}>Send reset link</Button>
                    <Button size="sm" variant="danger" onClick={() => confirm(`Remove ${s.email}? They lose access immediately.`) && call({ action: "remove", user_id: s.user_id })}>Remove</Button>
                  </>
                ) : <Badge tone="blue">{s.role}</Badge>}
              </div>
            ))}
          </div>
        )}
      </Card>
      <Card title="Roles" className="mt-5">
        <div className="text-sm space-y-1.5">{Object.entries(ROLE_INFO).map(([k, v]) => <p key={k}><b className="text-[#ECEEF1] capitalize">{k}</b> <span className="text-[#9AA0AA]">— {v}</span></p>)}</div>
        {!me.isOwner && <p className="text-xs text-[#9AA0AA] mt-3">Only owners can add or remove staff.</p>}
      </Card>
      {add && (
        <Modal title="Add staff member" onClose={() => setAdd(null)} footer={<><Button onClick={() => setAdd(null)}>Cancel</Button><Button variant="primary" loading={busy} onClick={() => call({ action: "add", ...add })}>Add</Button></>}>
          <Field label="Name"><Input value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={add.email} onChange={(e) => setAdd({ ...add, email: e.target.value })} /></Field>
          <Field label="How should they get access?">
            <Select value={add.method} onChange={(e) => setAdd({ ...add, method: e.target.value })}>
              <option value="invite">Email them an invite link (they set their own password)</option>
              <option value="password">I'll set a temporary password</option>
            </Select>
          </Field>
          {add.method === "password" && <Field label="Temporary password" hint="Share it privately. They can change it in Settings → Your account."><Input value={add.password} onChange={(e) => setAdd({ ...add, password: e.target.value })} /></Field>}
          <Field label="Role"><Select value={add.role} onChange={(e) => setAdd({ ...add, role: e.target.value })}><option value="staff">Staff</option><option value="admin">Admin</option><option value="owner">Owner</option></Select></Field>
        </Modal>
      )}
    </>
  );
}


function Index() {
  return (
    <>
      <PageHeader title="Settings" />
      <Card pad={false}>
        <div className="divide-y divide-[#1C1F24]">
          {SECTIONS.map(([k, label, Icon, desc]) => (
            <NavLink key={k} to={`${BASE}/settings/${k}`} className="flex items-center gap-4 px-5 py-4 hover:bg-white/[0.03]">
              <Icon className="w-5 h-5 text-[#9AA0AA]" />
              <div className="flex-1"><p className="text-sm text-[#ECEEF1]">{label}</p><p className="text-xs text-[#9AA0AA]">{desc}</p></div>
              <ChevronRight className="w-4 h-4 text-[#9AA0AA]/40" />
            </NavLink>
          ))}
        </div>
      </Card>
      <div className="mt-5"><Card title="Your account & security"><AccountSecurity /></Card></div>
    </>
  );
}

export default function SettingsPage() {
  return (
    <div className="grid md:grid-cols-[220px_minmax(0,880px)] gap-7">
      <nav className="hidden md:flex flex-col gap-0.5 sticky top-20 self-start">
        <p className="font-['Space_Grotesk',sans-serif] text-[22px] font-semibold text-white px-2.5 mb-2.5">Settings</p>
        {SECTIONS.map(([k, label]) => (
          <NavLink key={k} to={`${BASE}/settings/${k}`} className={({ isActive }) => cn("rounded-[9px] px-2.5 py-[9px] text-sm", isActive ? "bg-[#1E2126] text-white font-semibold" : "text-[#B4BAC3] hover:text-white hover:bg-white/[0.03]")}>{label}</NavLink>
        ))}
      </nav>
      <div className="min-w-0">
        <Routes>
          <Route index element={<Index />} />
          <Route path="general" element={<General />} />
          <Route path="payments" element={<Payments />} />
          <Route path="shipping" element={<Shipping />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="courier" element={<CourierPage />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="storefront" element={<Storefront />} />
          <Route path="policies" element={<Policies />} />
          <Route path="staff" element={<Staff />} />
          <Route path="*" element={<Navigate to={`${BASE}/settings`} replace />} />
        </Routes>
      </div>
    </div>
  );
}
