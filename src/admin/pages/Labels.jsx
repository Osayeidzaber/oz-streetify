"use client";
// Printable parcel labels with QR codes: /adminsawab/labels?ids=uuid,uuid
import { useEffect, useState } from "react";
import { useSearchParams } from "@/lib/router";
import QRCode from "qrcode";
import { ArrowLeft, Printer } from "lucide-react";
import { Link } from "@/lib/router";
import { BASE } from "../AdminApp";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/site";
import { Button, Spinner, tk } from "../ui";

function Label({ o, courier, general, qr }) {
  const due = Math.max(0, o.total - o.paid_amount);
  const prefix = general.order_prefix || "SF";
  return (
    <div className="label bg-white text-black p-4 flex flex-col gap-2 border border-black/80" style={{ fontFamily: "Inter, sans-serif" }}>
      <div className="flex items-start justify-between gap-3 border-b border-black pb-2">
        <div>
          <p className="text-[11px] uppercase tracking-widest font-bold">{general.store_name || "Streetify"}</p>
          {courier.sender && <p className="text-[10px] leading-tight">{courier.sender}</p>}
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase">Invoice</p>
          <p className="font-mono font-bold text-sm">{prefix}{o.number}</p>
        </div>
      </div>
      <div className="flex gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase text-black/60">Deliver to</p>
          <p className="font-bold text-base leading-tight">{o.name}</p>
          <p className="font-mono text-sm">{o.phone}</p>
          <p className="text-xs leading-snug mt-1">{o.address}, {o.district}</p>
          <p className="text-[10px] mt-1 uppercase">{o.zone_name}</p>
        </div>
        {qr && <img src={qr} alt="QR" className="w-24 h-24 shrink-0" />}
      </div>
      {courier.label_show_items && (
        <div className="text-[10px] border-t border-black/30 pt-1">
          {o.order_items.map((i) => <p key={i.id}>{i.qty}× {i.title} — {i.color} / {i.size}</p>)}
        </div>
      )}
      <div className="mt-auto flex items-end justify-between border-t border-black pt-2">
        <div>
          <p className="text-[10px] uppercase">Steadfast tracking</p>
          <p className="font-mono font-bold">{o.tracking_code || "— not booked —"}</p>
          {o.consignment_id && <p className="text-[10px] font-mono">CID {o.consignment_id}</p>}
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase">{due > 0 ? "Collect (COD)" : "Paid"}</p>
          <p className="font-bold text-xl">{due > 0 ? tk(due) : "৳0"}</p>
        </div>
      </div>
    </div>
  );
}

export default function Labels() {
  const [params] = useSearchParams();
  const ids = (params.get("ids") || "").split(",").filter(Boolean);
  const { courier, general } = useSettings();
  const [orders, setOrders] = useState(null);
  const [qrs, setQrs] = useState({});

  useEffect(() => {
    supabase.from("orders").select("*, order_items(*)").in("id", ids).order("number").then(async ({ data }) => {
      setOrders(data ?? []);
      const out = {};
      for (const o of data ?? []) {
        const text = o.tracking_code || `${general.order_prefix || "SF"}${o.number}`;
        out[o.id] = await QRCode.toDataURL(text, { margin: 0, width: 240, errorCorrectionLevel: "M" });
      }
      setQrs(out);
      if (params.get("print") === "1") {
        setTimeout(() => window.print(), 400);
        supabase.from("orders").update({ label_printed_at: new Date().toISOString() }).in("id", ids).then(() => {});
      }
    });
  }, [params.get("ids")]); // eslint-disable-line

  const a4 = courier?.label_size === "a4";
  if (!orders) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  return (
    <div>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #labels, #labels * { visibility: visible; }
          #labels { position: absolute; inset: 0; }
          @page { size: ${a4 ? "A4" : "4in 6in"}; margin: ${a4 ? "8mm" : "0"}; }
          .label { break-inside: avoid; page-break-inside: avoid; ${a4 ? "" : "width: 4in; height: 6in; page-break-after: always;"} }
        }
      `}</style>
      <div className="flex items-center justify-between mb-5 print:hidden">
        <p className="text-sm text-[#9AA0AA]">{orders.length} label{orders.length === 1 ? "" : "s"} · {a4 ? "A4, 4 per page" : "4×6 in thermal"} (change in Settings → Courier)</p>
        <div className="flex gap-2">
          <Link to={ids.length === 1 && orders[0] ? `${BASE}/orders/${orders[0].number}` : `${BASE}/orders?tab=transit`}><Button><ArrowLeft className="w-4 h-4" /> Back</Button></Link>
          <Button variant="primary" onClick={() => window.print()}><Printer className="w-4 h-4" /> Print</Button>
        </div>
      </div>
      <div id="labels" className={a4 ? "grid grid-cols-2 gap-4" : "flex flex-wrap gap-4"}>
        {orders.map((o) => (
          <div key={o.id} style={a4 ? { height: "135mm" } : { width: "4in", height: "6in" }} className="flex">
            <Label o={o} courier={{ label_qr: true, ...courier }} general={general} qr={courier?.label_qr === false ? null : qrs[o.id]} />
          </div>
        ))}
      </div>
    </div>
  );
}
