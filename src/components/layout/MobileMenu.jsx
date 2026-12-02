"use client";
import { useEffect } from "react";
import { NavLink } from "@/lib/router";
import { X } from "lucide-react";
import Ornament from "../ui/Ornament";
import { igUrl, useSettings } from "../../lib/site";
import { cn } from "../../lib/utils";
import { MENU } from "./nav";

/** Full-screen phone menu: every link in big gothic chrome, a cross marks where you are. */
export default function MobileMenu({ open, onClose }) {
  const { general } = useSettings();

  // lock page scroll while open
  useEffect(() => {
    if (!open) return;
    const y = window.scrollY;
    const { body } = document;
    const prev = body.style.cssText;
    Object.assign(body.style, { position: "fixed", top: `-${y}px`, left: "0", right: "0", width: "100%" });
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => { body.style.cssText = prev; window.scrollTo({ top: y, behavior: "auto" }); window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Menu" aria-hidden={!open}
      className={cn("lg:hidden fixed inset-0 z-[100] bg-[#050506] transition-opacity duration-300 overflow-hidden",
        open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none")}>
      <div className="flex items-center justify-between px-5 h-16 pt-[env(safe-area-inset-top)]">
        <img src="/brand/logo-chrome.webp" alt="Streetify" className="h-8 w-auto" />
        <button onClick={onClose} className="w-11 h-11 grid place-items-center rounded-full border line" aria-label="Close menu">
          <X className="w-5 h-5" strokeWidth={1.6} />
        </button>
      </div>
      <nav className="px-5 mt-8" aria-label="Menu">
        {MENU.map((n) => (
          <NavLink key={n.label} to={n.to} end={n.end} onClick={onClose}
            className="flex items-center gap-4 min-h-16 border-b line">
            {({ isActive }) => (
              <>
                <Ornament name="cross-thin" className={cn("h-7 w-auto", isActive ? "opacity-100" : "opacity-30")} />
                <span className="gothic chrome text-[44px]">{n.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <Ornament name="butterfly" className="absolute right-4 bottom-32 h-28 w-auto opacity-30 rotate-6" />
      <div className="absolute inset-x-5 bottom-[max(1.75rem,env(safe-area-inset-bottom))]">
        <p className="eyebrow mb-3">Message us</p>
        <a href={igUrl(general.instagram)} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full min-h-12">@{general.instagram}</a>
      </div>
    </div>
  );
}
