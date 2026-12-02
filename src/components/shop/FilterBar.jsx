"use client";
import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { cn } from "../../lib/utils";

function Chip({ on, children, ...rest }) {
  return (
    <button type="button" aria-pressed={on} {...rest}
      className={cn("shrink-0 min-h-10 px-4 md:px-5 rounded-full text-[9px] md:text-[10px] uppercase tracking-[.2em] border transition-colors",
        on ? "chrome-fill border-transparent" : "border-white/15 text-bone hover:border-white/45")}>
      {children}
    </button>
  );
}

/** Collection chips, search and sort, between two hairlines. Chips scroll sideways on phones. */
export default function FilterBar({ collections, cat, setCat, sort, setSort, q, setQ, autoFocusSearch }) {
  const input = useRef(null);
  useEffect(() => { if (autoFocusSearch) input.current?.focus(); }, [autoFocusSearch]);

  return (
    <section className="sticky top-16 md:top-[84px] z-30 mt-8 md:mt-12 bg-[#050506]/85 backdrop-blur-md">
      <div className="mx-auto max-w-[1440px] md:px-10">
      <div className="md:border-y line md:py-4 flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 md:px-0 md:flex-wrap md:flex-1">
          <Chip on={cat === "All"} onClick={() => setCat("All")}>All</Chip>
          {collections.map((c) => <Chip key={c.id} on={cat === c.handle} onClick={() => setCat(c.handle)}>{c.title}</Chip>)}
        </div>
        <div className="flex items-center gap-2 px-5 md:px-0 border-y md:border-0 line py-3 md:py-0">
          <label className="relative flex-1 md:w-60">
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
              className="appearance-none min-h-10 rounded-full bg-transparent border border-white/15 pl-4 pr-8 text-[10px] uppercase tracking-[.2em] text-bone outline-none focus:border-bone">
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
