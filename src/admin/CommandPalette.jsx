"use client";
// ⌘K / Ctrl+K command palette for the admin (cmdk + framer-motion).
import { useEffect, useState } from "react";
import { Command } from "cmdk";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Home, Package, Search, Settings, ShieldCheck, ShoppingBag, Tag, Users } from "lucide-react";
import { Kbd } from "../components/fx/ui";

const ACTIONS = [
  ["Quick add a product", "/products/quick", Camera, "q"],
  ["Check bKash payments", "/orders?tab=verify", ShieldCheck, "v"],
  ["Orders to pack & ship", "/orders?tab=ship", ShoppingBag, "s"],
  ["All orders", "/orders", ShoppingBag],
  ["Products", "/products", Package],
  ["Collections", "/collections", Tag],
  ["Customers", "/customers", Users],
  ["Discounts", "/discounts", Tag],
  ["Settings", "/settings", Settings],
  ["Dashboard", "", Home],
];

export default function CommandPalette({ base, navigate }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  const go = (to) => { setOpen(false); navigate(`${base}${to}`); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open command menu"
        className="hidden md:inline-flex items-center gap-2 h-9 px-3 rounded-[10px] border border-[#2A2D33] text-[13px] text-[#9AA0AA] hover:text-white hover:border-[#3A3E45]">
        <Search className="w-4 h-4" /> Jump to… <Kbd>⌘K</Kbd>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[150] grid place-items-start pt-[12vh] px-4 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div onClick={(e) => e.stopPropagation()} initial={{ y: -12, scale: 0.97, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -8, scale: 0.98, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }} className="mx-auto w-full max-w-[560px] rounded-2xl border border-[#2A2D33] bg-[#0f1013] shadow-[0_40px_120px_-30px_#000] overflow-hidden">
              <Command label="Admin command menu" className="text-[#ECEEF1]">
                <div className="flex items-center gap-2 px-4 border-b border-[#24272D]">
                  <Search className="w-4 h-4 text-[#6E747E]" />
                  <Command.Input autoFocus placeholder="Where to?" className="flex-1 h-12 bg-transparent outline-none text-[15px] placeholder:text-[#6E747E]" />
                  <Kbd>Esc</Kbd>
                </div>
                <Command.List className="max-h-[50vh] overflow-y-auto p-2">
                  <Command.Empty className="py-8 text-center text-sm text-[#6E747E]">Nothing found.</Command.Empty>
                  {ACTIONS.map(([label, to, Icon]) => (
                    <Command.Item key={label} value={label} onSelect={() => go(to)}
                      className="flex items-center gap-3 px-3 h-11 rounded-[10px] text-sm cursor-pointer data-[selected=true]:bg-white/[0.07]">
                      <Icon className="w-4 h-4 text-[#9AA0AA]" /> {label}
                    </Command.Item>
                  ))}
                </Command.List>
              </Command>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
