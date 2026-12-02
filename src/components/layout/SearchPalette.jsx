"use client";
import { useEffect, useState } from "react";
import { useNavigate } from "@/lib/router";
import { Command } from "cmdk";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Search } from "lucide-react";
import Ornament from "../ui/Ornament";
import { formatTaka, isSoldOut, lowestPrice, useCatalog } from "../../lib/products";

/**
 * Search over the whole catalogue (cmdk). Products and collections,
 * keyboard navigable, with photos and prices. Opened from the header search button too.
 */
export default function SearchPalette({ open, setOpen }) {
  const { products, collections } = useCatalog();
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const on = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [setOpen]);
  useEffect(() => { if (!open) setQ(""); }, [open]);

  const go = (to) => { setOpen(false); navigate(to); };
  const list = q.trim() ? products : products.filter((p) => !isSoldOut(p)).slice(0, 6);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[120] bg-[#030304]/75 backdrop-blur-sm flex items-start justify-center px-4 pt-[calc(12vh/var(--z,1))]"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <motion.div initial={{ y: 16, scale: 0.98, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 8, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="w-full max-w-[640px]">
            <Command label="Search Streetify" className="bg-ink border line shadow-[0_40px_80px_-30px_#000] overflow-hidden" loop>
              <div className="flex items-center gap-3 px-5 border-b line">
                <Search className="w-4 h-4 text-fog shrink-0" strokeWidth={1.6} />
                <Command.Input autoFocus value={q} onValueChange={setQ} placeholder="Search pieces, collections…"
                  className="flex-1 h-14 bg-transparent outline-none text-base text-bone placeholder:text-fog" />
                <button onClick={() => setOpen(false)} className="text-xs uppercase tracking-[.16em] text-fog hover:text-bone min-h-11 px-2">Close</button>
              </div>
              <Command.List className="max-h-[calc(60vh/var(--z,1))] overflow-y-auto p-2" data-lenis-prevent>
                <Command.Empty className="py-12 text-center">
                  <Ornament name="eye-horn" className="mx-auto h-20 w-auto opacity-60" />
                  <p className="mt-4 text-fog text-sm">Nothing matches “{q}”.</p>
                </Command.Empty>
                {collections.length > 0 && (
                  <Command.Group heading="Collections" className="search-group">
                    {collections.map((c) => (
                      <Command.Item key={c.id} value={`collection ${c.title}`} onSelect={() => go(`/shop?c=${c.handle}`)} className="search-item">
                        <Ornament name="cross-thin" className="h-5 w-auto opacity-70" />
                        <span className="font-display text-[15px]">{c.title}</span>
                        <ArrowUpRight className="ml-auto w-3.5 h-3.5 text-fog" />
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}
                <Command.Group heading={q.trim() ? "Pieces" : "In stock now"} className="search-group">
                  {list.map((p) => {
                    const price = lowestPrice(p);
                    return (
                      <Command.Item key={p.slug} value={`${p.name} ${p.category} ${p.slug}`} onSelect={() => go(`/product/${p.slug}`)} className="search-item">
                        <img src={p.images[0]} alt="" loading="lazy" className="w-11 h-14 object-cover border line shrink-0" />
                        <span className="min-w-0">
                          <span className="block font-display text-[15px] truncate">{p.name}</span>
                          <span className="block eyebrow !text-xs mt-1">{p.category}{isSoldOut(p) ? " · Sold out" : ""}</span>
                        </span>
                        <span className="ml-auto text-sm tabular-nums text-fog">{price ? formatTaka(price) : ""}</span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
