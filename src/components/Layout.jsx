import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink } from "react-router-dom";
import { AnimatePresence, motion, useInView } from "framer-motion";
import Lenis from "lenis";
import { ArrowRight, Instagram, Menu, MessageCircle, Minus, Phone, Plus, ShoppingBag, X } from "lucide-react";
import { useCart } from "../lib/cart";
import { cn, EASE } from "../lib/utils";
import { igUrl, useSettings } from "../lib/site";
import { useCatalog } from "../lib/products";

const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

/** Fade/slide-in when scrolled into view. */
export function Reveal({ children, delay = 0, y = 24, className, once = true }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: 0.9, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window) return;
    const lenis = new Lenis({ duration: 1.2, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    let id = 0;
    const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
    id = requestAnimationFrame(raf);
    return () => { cancelAnimationFrame(id); lenis.destroy(); };
  }, []);
  return null;
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const cart = useCart();
  const { storefront } = useSettings();
  const ann = storefront.announcement;

  useEffect(() => {
    let id = 0;
    const on = () => { cancelAnimationFrame(id); id = requestAnimationFrame(() => setScrolled(window.scrollY > 24)); };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => { cancelAnimationFrame(id); window.removeEventListener("scroll", on); };
  }, []);

  // lock page scroll while the mobile menu is open
  useEffect(() => {
    if (!menu) return;
    const y = window.scrollY;
    const { body } = document;
    const prev = body.style.cssText;
    Object.assign(body.style, { position: "fixed", top: `-${y}px`, left: "0", right: "0", width: "100%" });
    return () => { body.style.cssText = prev; window.scrollTo({ top: y, behavior: "auto" }); };
  }, [menu]);

  const mobileMenu = (
    <div className={cn("md:hidden fixed inset-0 z-[100] bg-ink/95 backdrop-blur-xl transition-opacity duration-400",
      menu ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none")}>
      <div className="flex items-center justify-between px-5 py-5">
        <img src="/brand/logo.png" alt="Streetify" className="h-8" />
        <button onClick={() => setMenu(false)} className="p-2.5" aria-label="Close menu"><X className="w-5 h-5" /></button>
      </div>
      <nav className="px-6 py-8 flex flex-col gap-8">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setMenu(false)} className="font-display text-4xl tracking-wide chrome-text">
            {n.label}
          </NavLink>
        ))}
      </nav>
      <div className="px-6 absolute bottom-8"><p className="eyebrow">Streetify · Est. 2025 · Bangladesh</p></div>
    </div>
  );

  const content = (
    <>
      <header style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 50 }}
        className={cn("pointer-events-none", scrolled ? "py-3" : "py-5", "transition-[padding] duration-500")}>
        {ann?.enabled && ann.text && !scrolled && (
          <div className="pointer-events-auto -mt-5 mb-4 py-2 text-center eyebrow text-[10px] bg-ink-2/80 border-b border-white/10 text-bone">
            {ann.link ? <a href={ann.link} className="hover:underline">{ann.text}</a> : ann.text}
          </div>
        )}
        <div className={cn("pointer-events-auto mx-auto grid grid-cols-[1fr_auto_1fr] items-center max-w-[1400px] px-5 md:px-10",
          "transition-[background-color,border-color,margin,padding,border-radius] duration-500",
          scrolled && "glass rounded-full border-white/10 mx-3 md:mx-6 px-4 md:px-6 py-2")}>
          <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex items-center gap-3 group justify-self-start" aria-label="Streetify home">
            <img src="/brand/logo.png" alt="Streetify" width={160} height={48}
              className="h-10 w-auto md:h-12 drop-shadow-[0_1px_0_rgba(0,0,0,0.6)] transition-transform duration-500 group-hover:scale-105" />
            <span className="hidden lg:inline eyebrow text-fog/70">Est. 2025</span>
          </Link>
          <nav className="hidden md:flex items-center gap-10 justify-self-center">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) => cn("eyebrow text-[12px] tracking-[0.28em] transition-colors", isActive ? "text-bone" : "text-fog hover:text-bone")}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2 justify-self-end">
            <button onClick={cart.open} className="relative p-2.5 rounded-full border border-white/10 hover:border-white/30 transition" aria-label="Cart">
              <ShoppingBag className="w-4 h-4" />
              {cart.count > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full chrome-fill text-[10px] font-bold grid place-items-center">{cart.count}</span>
              )}
            </button>
            <button className="md:hidden p-2.5 rounded-full border border-white/10" onClick={() => setMenu(true)} aria-label="Menu">
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>
      {mobileMenu}
    </>
  );
  return createPortal(content, document.body);
}

export function Footer() {
  const { general } = useSettings();
  const { collections } = useCatalog();
  const shop = [["/shop", "All Products"], ...collections.slice(0, 5).map((c) => [`/shop?c=${c.handle}`, c.title])];
  return (
    <footer className="relative mt-32 border-t border-white/10">
      <div className="concrete grain absolute inset-0 opacity-40 pointer-events-none" />
      <div className="relative z-10 mx-auto max-w-[1400px] px-6 md:px-10 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="md:col-span-2">
            <img src="/brand/logo.png" alt="Streetify" className="h-10 mb-6" />
            <p className="text-fog max-w-sm leading-relaxed">Heavyweight streetwear brand from Bangladesh. Oversized cuts, printed loud, shipped nationwide.</p>
            <p className="eyebrow mt-6">Est. 2025 · Bangladesh</p>
          </div>
          <div>
            <p className="eyebrow mb-5">Shop</p>
            <ul className="space-y-3 text-fog">
              {shop.map(([to, label]) => <li key={label}><Link to={to} className="hover:text-bone transition">{label}</Link></li>)}
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-5">Reach</p>
            <ul className="space-y-3 text-fog">
              <li><Link to="/about" className="hover:text-bone transition">About</Link></li>
              <li><Link to="/contact" className="hover:text-bone transition">Contact</Link></li>
              <li><Link to="/track" className="hover:text-bone transition">Track your order</Link></li>
              <li>
                <a href={igUrl(general.instagram)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-bone transition">
                  <Instagram className="w-4 h-4" /> @{general.instagram}
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="hairline mt-16" />
        <div className="mt-8 text-xs text-fog/70"><p>© {new Date().getFullYear()} {general.store_name}. All rights reserved.</p></div>
      </div>
    </footer>
  );
}

export function CartDrawer() {
  const { isOpen, close, lines, setQty, remove, count } = useCart();
  const priced = lines.filter((l) => l.price);
  const subtotal = priced.length === 0 || priced.length !== lines.length
    ? "PRICE UPDATING SOON"
    : `৳${lines.reduce((n, l) => n + (l.price ?? 0) * l.qty, 0).toLocaleString()}`;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[70] bg-ink/70 backdrop-blur-sm" onClick={close} />
          <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.5, ease: EASE }}
            className="fixed right-0 top-0 bottom-0 z-[80] w-full sm:w-[440px] glass flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
              <div>
                <p className="eyebrow text-fog/70">Your Bag</p>
                <p className="font-display text-xl mt-0.5">{count} {count === 1 ? "item" : "items"}</p>
              </div>
              <button onClick={close} className="p-2 rounded-full border border-white/10 hover:border-white/30 transition" aria-label="Close cart"><X className="w-4 h-4" /></button>
            </div>
            {lines.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-8 text-center gap-5">
                <div className="w-16 h-16 rounded-full border border-white/10 grid place-items-center"><ShoppingBag className="w-6 h-6 text-fog" /></div>
                <div>
                  <p className="font-display text-xl">Your bag is empty.</p>
                  <p className="text-fog mt-2 text-sm">Something out there wants to be worn.</p>
                </div>
                <Link to="/shop" onClick={close} className="btn-chrome px-6 py-3 text-xs inline-flex items-center gap-2">
                  Shop the collection <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5" data-lenis-prevent>
                  {lines.map((l) => (
                    <div key={l.variantId} className="flex gap-4">
                      <div className="w-20 h-24 bg-ink-2 overflow-hidden shrink-0">
                        {l.image && <img src={l.image} alt={l.name} className="w-full h-full object-cover" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="font-display text-sm leading-snug truncate">{l.name}</h4>
                            <p className="eyebrow text-fog/70 mt-1 inline-flex items-center gap-1.5">
                              <span className="inline-block w-2.5 h-2.5 rounded-full border border-white/30" style={{ backgroundColor: l.hex }} />
                              {l.colorName} · Size {l.size}
                            </p>
                          </div>
                          <button onClick={() => remove(l.variantId)} className="text-[#ff5b5b] hover:text-[#ff8080] text-xs uppercase tracking-widest font-semibold">Remove</button>
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-white/10">
                            <button className="p-2 hover:bg-white/5" onClick={() => setQty(l.variantId, l.qty - 1)} aria-label="Decrease"><Minus className="w-3 h-3" /></button>
                            <span className="w-8 text-center text-sm font-mono">{l.qty}</span>
                            <button className="p-2 hover:bg-white/5" onClick={() => setQty(l.variantId, l.qty + 1)} aria-label="Increase"><Plus className="w-3 h-3" /></button>
                          </div>
                          <span className="eyebrow chrome-text">{l.price ? `৳${(l.price * l.qty).toLocaleString()}` : "Price soon"}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-white/10 px-6 py-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="eyebrow text-fog/80">Subtotal</span>
                    <span className="chrome-text font-mono text-sm tracking-widest">{subtotal}</span>
                  </div>
                  <p className="text-xs text-fog/60 leading-relaxed">Shipping and discounts are calculated at checkout.</p>
                  <Link to="/checkout" onClick={close} className="btn-chrome w-full text-center py-4 text-xs inline-flex items-center justify-center gap-2">
                    Checkout <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function SupportButton() {
  const [open, setOpen] = useState(false);
  const { general } = useSettings();
  useEffect(() => {
    const on = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  return (
    <>
      <motion.button initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.5 }}
        onClick={() => setOpen(true)} aria-label="Support" className="fixed bottom-5 right-5 z-[55] group">
        <span className="absolute inset-0 rounded-full bg-chrome/30 blur-xl scale-125 opacity-60 group-hover:opacity-100 transition" />
        <span className="relative grid place-items-center w-14 h-14 rounded-full chrome-fill border border-white/20 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.7)] transition-transform group-hover:scale-105 group-active:scale-95">
          <MessageCircle className="w-5 h-5" strokeWidth={2.2} />
        </span>
      </motion.button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[90] bg-ink/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <motion.div initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.96 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="fixed z-[95] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-[440px] glass border border-white/10 p-8 md:p-10">
              <button onClick={() => setOpen(false)} className="absolute top-4 right-4 p-2 text-fog hover:text-bone" aria-label="Close"><X className="w-4 h-4" /></button>
              <p className="eyebrow text-fog">Need a hand?</p>
              <h3 className="mt-3 font-display text-3xl md:text-4xl leading-[0.95]">DM us on <span className="chrome-text italic">Instagram.</span></h3>
              <p className="mt-4 text-sm text-fog leading-relaxed">For order help, sizing, payment issues or anything else, kindly DM our page and the team will get back to you quickly.</p>
              <div className="hairline my-6" />
              <div className="space-y-3">
                <a href={igUrl(general.instagram)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 border border-white/10 hover:border-white/30 px-4 py-3 transition">
                  <Instagram className="w-4 h-4 text-fog" /><span className="eyebrow text-bone">@{general.instagram}</span>
                </a>
                <a href={`tel:${general.phone}`} className="flex items-center gap-3 border border-white/10 hover:border-white/30 px-4 py-3 transition">
                  <Phone className="w-4 h-4 text-fog" /><span className="font-mono text-sm tracking-widest text-bone">{general.phone}</span>
                </a>
              </div>
              <p className="mt-6 text-[11px] text-fog/60 leading-relaxed">Reply hours: {general.support_hours}</p>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
