"use client";
import { Link } from "@/lib/router";
import { Instagram } from "lucide-react";
import Ornament from "../ui/Ornament";
import MicroSlats from "../reactbits/MicroSlats";
import { igUrl, useSettings } from "../../lib/site";
import { useCatalog } from "../../lib/products";

export default function Footer() {
  const { general } = useSettings();
  const { collections } = useCatalog();
  const shop = [["/shop", "All products"], ...collections.slice(0, 5).map((c) => [`/shop?c=${c.handle}`, c.title])];
  const help = [["/track", "Track your order"], ["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]];

  return (
    <footer className="relative mt-24 md:mt-32 border-t line bg-[#030303]">
      <div aria-hidden className="absolute inset-0 overflow-hidden"><div className="absolute inset-0 opacity-25 [mask-image:linear-gradient(#000,transparent_75%)]"><MicroSlats preset="swell" color="#7d838a" glintColor="#ffffff" backgroundColor="#030303" slatWidth={8} slatHeight={22} gap={3} cursorStrength={0.6} /></div></div>
      <Ornament name="drape" className="absolute left-1/2 -translate-x-1/2 -top-6 h-12 md:h-16 w-auto" />
      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10 pt-20 pb-10">
        <div className="text-center">
          <p className="gothic chrome text-5xl md:text-8xl">Streetify your closet today</p>
        </div>
        <div className="mt-16 grid grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr] gap-10">
          <div className="col-span-2 md:col-span-1">
            <img src="/brand/logo-chrome.webp" alt="Streetify" className="h-12 w-auto" />
            <p className="mt-4 text-fog max-w-sm leading-relaxed text-[15px]">Heavyweight streetwear from Bangladesh. Oversized cuts, printed loud, shipped to all 64 districts.</p>
            <a href={igUrl(general.instagram)} target="_blank" rel="noopener noreferrer" className="mt-6 btn-ghost px-5 min-h-11 gap-2">
              <Instagram className="w-4 h-4" aria-hidden /> @{general.instagram}
            </a>
          </div>
          {[["Shop", shop], ["Help", help]].map(([title, links]) => (
            <div key={title}>
              <h2 className="eyebrow text-bone mb-5">{title}</h2>
              <ul className="space-y-3 text-fog text-[15px]">
                {links.map(([to, label]) => <li key={label}><Link to={to} className="hover:text-bone transition-colors">{label}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="hairline mt-14" />
        <p className="mt-6 text-xs text-fog/80">© {new Date().getFullYear()} {general.store_name}. All rights reserved.</p>
      </div>
    </footer>
  );
}
