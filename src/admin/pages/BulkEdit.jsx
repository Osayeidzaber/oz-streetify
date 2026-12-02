"use client";
import { useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import * as Accordion from "@radix-ui/react-accordion";
import { Drawer } from "vaul";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { loadCatalog } from "../../lib/products";
import { applyPrice, applyStock, parsePriceOp, snapshot } from "../../../shared/admin/bulk.js";
import { Chip, EASE, Label, Pill, fieldCls } from "../chrome";

const UNDO_MS = 10_000;
const STATUSES = [["active", "Active"], ["draft", "Draft"], ["archived", "Archived"]];
const BADGES = [["", "None"], ["new", "New"], ["limited", "Limited"], ["pre-order", "Pre-order"]];

async function writeProduct(id, patch, variants) {
  if (Object.keys(patch).length) {
    const { error } = await supabase.from("products").update(patch).eq("id", id);
    if (error) throw error;
  }
  for (const v of variants ?? []) {
    const { error } = await supabase.from("product_variants").update({ price: v.price, stock: v.stock }).eq("id", v.id);
    if (error) throw error;
  }
}

async function setCollections(id, before, after) {
  const add = after.filter((c) => !before.includes(c));
  const rem = before.filter((c) => !after.includes(c));
  if (add.length) {
    const { error } = await supabase.from("product_collections").insert(add.map((c) => ({ product_id: id, collection_id: c, position: 9999 })));
    if (error) throw error;
  }
  if (rem.length) {
    const { error } = await supabase.from("product_collections").delete().eq("product_id", id).in("collection_id", rem);
    if (error) throw error;
  }
}

function Section({ k, title, on, setOn, children }) {
  const arm = () => !on[k] && setOn((o) => ({ ...o, [k]: true }));
  return (
    <Accordion.Item value={k} className="border-b border-white/10">
      <div className="flex items-center gap-3">
        <input type="checkbox" checked={!!on[k]} onChange={() => setOn((o) => ({ ...o, [k]: !o[k] }))} aria-label={`Apply ${title}`} className="w-5 h-5 accent-white shrink-0" />
        <Accordion.Trigger className="group flex-1 flex items-center justify-between min-h-14 text-left text-lg" style={{ fontFamily: "Cinzel, serif", fontWeight: 700 }}>
          {title}<ChevronDown className="w-4 h-4 transition-transform group-data-[state=open]:rotate-180" />
        </Accordion.Trigger>
      </div>
      <Accordion.Content className="accordion-content overflow-hidden">
        {/* touching a control in a section ticks it */}
        <div className="pb-5 pl-8 grid gap-3" onChange={arm} onClick={(e) => e.target.closest("button") && arm()}>{children}</div>
      </Accordion.Content>
    </Accordion.Item>
  );
}

/**
 * Bottom sheet for editing many products at once. Each section only applies when ticked.
 * products: full rows with colors, product_variants(id, price, stock), product_collections(collection_id).
 */
export default function BulkEdit({ open, onOpenChange, products, collections, onDone }) {
  const [on, setOn] = useState({});
  const [priceMode, setPriceMode] = useState("set");
  const [priceVal, setPriceVal] = useState("");
  const [stock, setStock] = useState("");
  const [colMode, setColMode] = useState("add");
  const [colId, setColId] = useState("");
  const [badge, setBadge] = useState("");
  const [status, setStatus] = useState("active");
  const [saving, setSaving] = useState(false);
  const n = products.length;

  const priceOp = parsePriceOp(priceMode, priceVal);
  const valid = (!on.price || priceOp) && (!on.collection || colId);
  const any = Object.values(on).some(Boolean);
  const parts = [on.price && "the price shoppers see", on.stock && "stock", on.collection && "collection", on.badge && "badge", on.status && "status"].filter(Boolean);
  const summary = parts.length ? `This changes ${parts.join(", ")} on ${n} product${n === 1 ? "" : "s"}.` : "Tick what you want to change.";

  const apply = async () => {
    const snap = snapshot(products);
    const written = new Set();
    setSaving(true);
    try {
      for (const p of products) {
        written.add(p.id);
        const patch = {};
        let variants = null;
        if (on.price) {
          const r = applyPrice(p, priceOp);
          patch.price = r.price; patch.colors = r.colors; variants = r.variants;
        }
        if (on.stock) {
          const st = stock === "" ? null : Math.max(0, Math.round(Number(stock)));
          const base = variants ?? p.product_variants;
          variants = applyStock({ product_variants: base }, st);
        }
        if (on.badge) patch.badge = badge;
        if (on.status) patch.status = status;
        await writeProduct(p.id, patch, variants);
        if (on.collection) {
          const before = (p.product_collections ?? []).map((c) => c.collection_id);
          const after = colMode === "add" ? [...new Set([...before, colId])] : before.filter((c) => c !== colId);
          await setCollections(p.id, before, after);
        }
      }
      onOpenChange(false);
      onDone();
      loadCatalog(true).catch(() => {});
      toast.success(`Updated ${n} product${n === 1 ? "" : "s"}`, {
        duration: UNDO_MS,
        action: { label: "Undo", onClick: () => restore(snap) },
      });
      setOn({});
    } catch (e) {
      // some products may already be changed: offer Undo for those
      const partial = snap.filter((x) => written.has(x.id));
      toast.error(`${e.message ?? "Update failed"} — ${partial.length - 1} of ${n} were changed before it stopped.`, {
        duration: UNDO_MS, action: partial.length ? { label: "Undo", onClick: () => restore(partial) } : undefined,
      });
      onDone();
    } finally { setSaving(false); }
  };

  const restore = async (snap) => {
    try {
      for (const s of snap) {
        await writeProduct(s.id, { price: s.price, colors: s.colors, badge: s.badge, status: s.status }, s.variants);
        const { data } = await supabase.from("product_collections").select("collection_id").eq("product_id", s.id);
        await setCollections(s.id, (data ?? []).map((c) => c.collection_id), s.collectionIds);
      }
      toast.success("Changes undone.");
    } catch (e) {
      toast.error(e.message ?? "Couldn't undo everything.");
    }
    onDone();
    loadCatalog(true).catch(() => {});
  };


  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[120] bg-black/60" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-[121] max-h-[92svh] flex flex-col bg-[#0a0b0c] border-t border-white/15 text-[#ecedef] outline-none" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
          <MotionConfig reducedMotion="user">
            <div className="mx-auto mt-3 mb-4 h-1 w-10 rounded-full bg-white/25 shrink-0" />
            <div className="overflow-y-auto px-5 w-full max-w-[640px] mx-auto">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
                <Drawer.Title asChild><h2 className="text-[28px] leading-tight" style={{ fontFamily: "Cinzel, serif", fontWeight: 700 }}>Edit {n} product{n === 1 ? "" : "s"}</h2></Drawer.Title>
                <Drawer.Description className="mt-1 text-sm text-[#9aa0a6]">Only ticked sections change. You can undo for 10 seconds after.</Drawer.Description>
              </motion.div>
              <Accordion.Root type="multiple" defaultValue={["price"]} className="mt-4">
                <Section on={on} setOn={setOn} k="price" title="Price">
                  <div className="flex flex-wrap gap-2">
                    {[["set", "Set to ৳"], ["add", "Raise / lower ৳"], ["pct", "Raise / lower %"]].map(([m, l]) => <Chip key={m} on={priceMode === m} onClick={() => setPriceMode(m)}>{l}</Chip>)}
                  </div>
                  <input className={fieldCls} inputMode="decimal" value={priceVal} onChange={(e) => setPriceVal(e.target.value.replace(/[^\d.-]/g, ""))}
                    placeholder={priceMode === "set" ? "1290" : priceMode === "pct" ? "-10 for 10% off" : "-100 for ৳100 off"} />
                  <p className="text-xs text-[#9aa0a6]">{priceMode === "set" ? "Also clears any per-colour or per-size prices so everything shows this price." : "Applies to the product price and any per-colour or per-size prices."}</p>
                </Section>
                <Section on={on} setOn={setOn} k="stock" title="Stock">
                  <input className={fieldCls} inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))} placeholder="Blank = not tracked" />
                  <p className="text-xs text-[#9aa0a6]">Sets every existing size. Doesn't add new sizes.</p>
                </Section>
                <Section on={on} setOn={setOn} k="collection" title="Collection">
                  <div className="flex gap-2">{[["add", "Add to"], ["remove", "Remove from"]].map(([m, l]) => <Chip key={m} on={colMode === m} onClick={() => setColMode(m)}>{l}</Chip>)}</div>
                  <div className="flex flex-wrap gap-2">{collections.map((c) => <Chip key={c.id} on={colId === c.id} onClick={() => setColId(c.id)}>{c.title}</Chip>)}</div>
                </Section>
                <Section on={on} setOn={setOn} k="badge" title="Badge">
                  <div className="flex flex-wrap gap-2">{BADGES.map(([v, l]) => <Chip key={v || "none"} on={badge === v} onClick={() => setBadge(v)}>{l}</Chip>)}</div>
                </Section>
                <Section on={on} setOn={setOn} k="status" title="Status">
                  <div className="flex flex-wrap gap-2">{STATUSES.map(([v, l]) => <Chip key={v} on={status === v} onClick={() => setStatus(v)}>{l}</Chip>)}</div>
                </Section>
              </Accordion.Root>
            </div>
            <div className="shrink-0 border-t border-white/10 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] w-full max-w-[640px] mx-auto">
              <Label className="!normal-case !tracking-normal text-sm !text-[#ecedef] !mb-3" >{summary}</Label>
              <Pill className="w-full" loading={saving} disabled={!any || !valid} onClick={apply}>Apply</Pill>
            </div>
          </MotionConfig>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
