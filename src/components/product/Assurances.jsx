"use client";
import Ornament from "../ui/Ornament";
import { DEFAULT_PRODUCT_NOTES, useSettings } from "../../lib/site";

const ORNAMENTS = ["chrome-star", "cross-b", "star-eye"];

/** Delivery, payment and tracking notes under the product. Text comes from Admin → Settings → Storefront. */
export default function Assurances() {
  const { storefront } = useSettings();
  const notes = (storefront.product_notes ?? DEFAULT_PRODUCT_NOTES).map((n, i) => ({ ...n, o: ORNAMENTS[i] })).filter((n) => n.title?.trim());
  if (notes.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1440px] px-5 md:px-10 mt-12 md:mt-16">
      <div className="grid lg:grid-flow-col lg:auto-cols-fr border-y line">
        {notes.map(({ o, title, body }, i) => (
          <div key={i} className={"grid grid-cols-[48px_minmax(0,1fr)] lg:grid-cols-[64px_minmax(0,1fr)] gap-4 items-center py-5 md:py-7 lg:px-7 " + (i > 0 ? "border-t lg:border-t-0 lg:border-l line" : "md:pl-0")}>
            <Ornament name={o} className="h-10 md:h-14 w-auto" />
            <div>
              <h3 className="font-display text-[15px] md:text-lg">{title}</h3>
              {body && <p className="mt-1 text-sm leading-relaxed text-fog">{body}</p>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
