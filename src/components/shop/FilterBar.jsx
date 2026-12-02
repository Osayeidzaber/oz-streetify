"use client";
import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

/** Text tab with a chrome underline that slides to the selected one. */
function Tab({ on, children, ...rest }) {
  return (
    <button type="button" aria-pressed={on} {...rest}
      className={cn("relative shrink-0 min-h-11 px-1 text-xs uppercase tracking-[.18em] whitespace-nowrap transition-colors",
        on ? "text-bone" : "text-fog hover:text-bone")}>
      {children}
      {on && <motion.span layoutId="shop-tab" aria-hidden className="absolute left-0 right-0 bottom-1.5 h-px"
        style={{ background: "linear-gradient(90deg,#7d838a,#fff,#9fa5ab)" }} transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
    </button>
  );
}

/** Collection tabs, search and sort, between two hairlines. Chips scroll sideways on phones. */
export default function FilterBar({ collections, cat, setCat, sort, setSort, q, setQ, autoFocusSearch }) {
  const input = useRef(null);
  useEffect(() => { if (autoFocusSearch) input.current?.focus(); }, [autoFocusSearch]);

  return (
    <section className="sticky top-16 md:top-[84px] z-30 mt-8 md:mt-12 bg-[#050506]/85 backdrop-blur-md">
      <div className="mx-auto max-w-[1440px] md:px-10">
      <div className="border-y line md:py-2 flex flex-col lg:flex-row lg:items-center gap-0 lg:gap-8">
        <div className="no-scrollbar flex items-center gap-6 md:gap-8 overflow-x-auto px-5 md:px-0 lg:flex-1 min-w-0
          [mask-image:linear-gradient(90deg,#000_calc(100%-48px),transparent)]">
          <Tab on={cat === "All"} onClick={() => setCat("All")}>All</Tab>
          {collections.map((c) => <Tab key={c.id} on={cat === c.handle} onClick={() => setCat(c.handle)}>{c.title}</Tab>)}
          <span aria-hidden className="shrink-0 w-6" />
        </div>
        <div className="flex items-center gap-2 px-5 md:px-0 border-t lg:border-0 line py-3 lg:py-0 shrink-0">
          <label className="relative flex-1 lg:w-56 lg:flex-none">
            <span className="sr-only">Search products</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-fog" strokeWidth={1.6} />
            <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search"
              className="w-full min-h-10 rounded-full bg-transparent border border-white/15 pl-10 pr-9 text-base md:text-sm text-bone placeholder:text-fog outline-none focus:border-bone" />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center text-fog hover:text-bone">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </label>
          <label className="relative">
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}
              className="appearance-none min-h-10 rounded-full bg-transparent border border-white/15 pl-4 pr-8 text-xs uppercase tracking-[.16em] text-bone outline-none focus:border-bone">
              <option value="featured" className="bg-ink">Sort: Featured</option>
              <option value="az" className="bg-ink">Name A–Z</option>
              <option value="za" className="bg-ink">Name Z–A</option>
            </select>
            <span aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-fog text-[10px]">▾</span>
          </label>
        </div>
      </div>
      </div>
    </section>
  );
}
