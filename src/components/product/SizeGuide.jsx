"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useSettings } from "../../lib/site";

/** Rows + header for this product's size chart (custom, pants or tee), or none. */
export function useSizeChart(p) {
  const { storefront } = useSettings();
  const guides = storefront.size_guides ?? {};
  const custom = p.sizeGuide === "custom" && (p.customSizes?.length ?? 0) > 0;
  const pants = custom || p.sizeGuide === "pants";
  const rows = custom
    ? p.customSizes.map((r) => [r.size, r.waist, r.length, r.legOpening])
    : pants
      ? (guides.pants ?? []).map((r) => [r.size, r.waist, r.length, r.legOpening])
      : (guides.tshirt ?? []).map((r) => [r.size, r.chest, r.length]);
  const head = pants ? ["Size", "Waist", "Length", "Leg opening"] : ["Size", "Chest", "Length"];
  return { rows, head, custom };
}

export function SizeTable({ head, rows }) {
  if (rows.length === 0) return <p className="text-sm text-fog">Size chart coming soon.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="text-left">{head.map((h) => <th key={h} className="pb-3 pr-4 eyebrow !text-xs whitespace-nowrap font-medium">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r[0] + i} className="border-t line">
              {r.map((c, j) => <td key={j} className={j === 0 ? "py-3 pr-4 text-bone whitespace-nowrap" : "py-3 pr-4 text-fog tabular-nums"}>{c || "—"}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "Size chart" link that opens the chart in a dialog. */
export default function SizeGuide({ product }) {
  const [open, setOpen] = useState(false);
  const { rows, head, custom } = useSizeChart(product);
  useEffect(() => {
    if (!open) return;
    const on = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open]);

  return (
    <>
      <button onClick={() => setOpen(true)} className="eyebrow !text-bone !text-xs underline underline-offset-4 decoration-white/30 min-h-11">Size chart</button>
      {open && (
        <>
          <div className="fixed inset-0 bg-[#030304]/75 z-[90]" onClick={() => setOpen(false)} />
          <div role="dialog" aria-modal="true" aria-label="Size chart" data-lenis-prevent
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] w-[min(94vw,620px)] max-h-[calc(85vh/var(--z,1))] overflow-y-auto bg-ink border line p-7 md:p-9">
            <button onClick={() => setOpen(false)} className="absolute top-3 right-3 w-11 h-11 grid place-items-center text-fog hover:text-bone" aria-label="Close"><X className="w-4 h-4" /></button>
            <p className="gothic chrome text-5xl">Size chart</p>
            <p className="eyebrow !text-xs mt-2 mb-6">{custom ? "Custom sizing for this piece · inches" : "All measurements in inches"}</p>
            <SizeTable head={head} rows={rows} />
          </div>
        </>
      )}
    </>
  );
}
