"use client";
import { useCallback, useEffect, useState } from "react";
import { Link, NavLink } from "@/lib/router";
import { Menu, Search, ShoppingBag } from "lucide-react";
import Ornament from "../ui/Ornament";
import MobileMenu from "./MobileMenu";
import SearchPalette from "./SearchPalette";
import Tip from "../ui/Tip";
import { useCart } from "../../lib/cart";
import { useSettings } from "../../lib/site";
import { cn } from "../../lib/utils";
import { NAV } from "./nav";

/** Thin strip above the header: the store's announcement, or the delivery promise. */
function TopStrip() {
  const { storefront } = useSettings();
  const ann = storefront.announcement;
  const text = ann?.enabled && ann.text ? ann.text : "Cash on delivery · bKash · All 64 districts";
  const body = (
    <span className="inline-flex max-w-full items-center gap-3">
      <Ornament name="stars" className="hidden min-[400px]:block h-3.5 w-auto" /><span className="truncate">{text}</span><Ornament name="stars" className="hidden min-[400px]:block h-3.5 w-auto" />
    </span>
  );
  return (
    <div className="h-8 grid place-items-center bg-[#050506] border-b line text-[11px] md:text-xs uppercase tracking-[.06em] min-[400px]:tracking-[.1em] md:tracking-[.16em] text-[#c9ccd0] whitespace-nowrap overflow-hidden px-3 text-center">
      {ann?.enabled && ann.link ? <a href={ann.link} className="hover:text-bone">{body}</a> : body}
    </div>
  );
}

function BagButton({ compact }) {
  const cart = useCart();
  const label = `Bag, ${cart.count} ${cart.count === 1 ? "item" : "items"}`;
  if (compact) {
    return (
      <button onClick={cart.open} className="relative w-11 h-11 grid place-items-center" aria-label={label}>
        <ShoppingBag className="w-5 h-5" strokeWidth={1.6} />
        {cart.count > 0 && <span key={cart.count} className="badge-pop absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[image:var(--silver)] text-ink text-[11px] font-bold grid place-items-center tabular-nums">{cart.count}</span>}
      </button>
    );
  }
  return (
    <button onClick={cart.open} aria-label={label}
      className="inline-flex items-center gap-2.5 h-11 px-4 rounded-full border border-white/20 hover:border-white/50 transition text-xs uppercase tracking-[.18em]">
      <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} /> Bag
      <span key={cart.count} className="badge-pop w-5 h-5 rounded-full bg-[image:var(--silver)] text-ink text-[11px] font-bold grid place-items-center tabular-nums tracking-normal">{cart.count}</span>
    </button>
  );
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);

  useEffect(() => {
    let id = 0;
    const on = () => { cancelAnimationFrame(id); id = requestAnimationFrame(() => setScrolled(window.scrollY > 24)); };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => { cancelAnimationFrame(id); window.removeEventListener("scroll", on); };
  }, []);

  const logo = (
    <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Streetify home" className="flex items-center gap-2.5 md:gap-3.5 justify-self-center">
      <Ornament name="cross-thin" className="h-5 md:h-7 w-auto opacity-85" />
      <img src="/brand/logo-chrome.webp" alt="Streetify" width={120} height={64} className="h-8 md:h-11 w-auto" />
      <Ornament name="cross-thin" className="h-5 md:h-7 w-auto opacity-85" />
    </Link>
  );

  const content = (
    <>
      <div className="fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] bg-[#050506]/90">
        <div className={cn("transition-[margin] duration-300", scrolled && "-mt-8")}><TopStrip /></div>
        <header className={cn("border-b transition-colors duration-300 ", scrolled ? "border-white/15" : "line")}>
          <div className="mx-auto max-w-[1440px] h-16 md:h-[84px] px-2 md:px-10 grid grid-cols-[1fr_auto_1fr] items-center">
            <nav className="hidden lg:flex items-center gap-6 xl:gap-8" aria-label="Main">
              {NAV.map((n) => (
                <NavLink key={n.label} to={n.to} end={n.end}
                  className={({ isActive }) => cn("text-xs uppercase tracking-[.2em] py-1.5 border-b transition-colors",
                    isActive && !n.to.includes("#") ? "text-bone border-bone" : "text-fog border-transparent hover:text-bone")}>
                  {n.label}
                </NavLink>
              ))}
            </nav>
            <button className="lg:hidden w-11 h-11 grid place-items-center justify-self-start" onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu}>
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            </button>
            {logo}
            <div className="flex items-center justify-end gap-1">
              <Tip label="Search">
                <button onClick={() => setSearch(true)} className="grid w-11 h-11 place-items-center rounded-full hover:bg-white/5" aria-label="Search">
                  <Search className="w-5 h-5" strokeWidth={1.6} />
                </button>
              </Tip>
              <span className="hidden lg:inline-flex"><Tip label="Open your bag"><span className="inline-flex"><BagButton /></span></Tip></span>
              <span className="lg:hidden"><BagButton compact /></span>
            </div>
          </div>
        </header>
      </div>
      <MobileMenu open={menu} onClose={closeMenu} />
      <SearchPalette open={search} setOpen={setSearch} />
    </>
  );
  return content;
}

/** Space the fixed header takes at the top of every page. */
export const HEADER_OFFSET = "pt-[104px] md:pt-[124px]";
