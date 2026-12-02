"use client";
import { cn } from "../../lib/utils";
import Ornament from "./Ornament";

/**
 * Section heading in the storefront voice: Cinzel words, the last phrase in
 * chrome italic, optionally flanked by thin gothic crosses.
 *   <Heading label="Featured" accent="Now.">In stock.</Heading>
 */
export default function Heading({ as: Tag = "h2", label, children, accent, crosses = false, className, size = "text-4xl md:text-6xl" }) {
  return (
    <div className={className}>
      {label && <p className="eyebrow mb-3">{label}</p>}
      <Tag className={cn("font-display flex items-center gap-3 md:gap-4", size)}>
        {crosses && <Ornament name="cross-thin" className="h-[1.1em] w-auto shrink-0" />}
        <span>
          {children}
          {accent && <> <span className="accent chrome text-[1.12em]">{accent}</span></>}
        </span>
        {crosses && <Ornament name="cross-thin" className="h-[1.1em] w-auto shrink-0" />}
      </Tag>
    </div>
  );
}
