"use client";
import { ArrowRight } from "lucide-react";
import Ornament from "../ui/Ornament";
import { InGroup, InItem } from "../layout/Motion";
import { igUrl, useSettings } from "../../lib/site";

function Panel({ label, title, accent, body, cta, href, ornament, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className="group relative block overflow-hidden border line p-7 md:p-12 min-h-[380px] md:min-h-[460px] hover:border-white/35 transition-colors bg-[radial-gradient(600px_400px_at_80%_0%,#ffffff0d,#0000_70%)]">
      <Ornament name={ornament} className="absolute -right-6 md:right-6 top-6 h-48 md:h-72 w-auto opacity-25 transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:-translate-y-2 group-hover:rotate-3" />
      {children}
      <div className="relative">
        <p className="eyebrow">{label}</p>
        <h3 className="font-display text-4xl md:text-6xl leading-[1.04] mt-4 max-w-[12ch]">{title} <span className="accent chrome text-[1.12em]">{accent}</span></h3>
        <p className="mt-5 text-[15px] md:text-base leading-relaxed text-fog max-w-[40ch]">{body}</p>
        <span className="btn-ghost mt-8 px-6 min-h-12 gap-2 group-hover:bg-white/10">{cta} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
      </div>
    </a>
  );
}

/** Custom prints + limited meme drops: the two things only Streetify does. */
export default function CustomDrops() {
  const { general } = useSettings();
  const wa = (msg) => general.whatsapp ? `https://wa.me/${general.whatsapp}?text=${encodeURIComponent(msg)}` : igUrl(general.instagram);
  return (
    <section className="mx-auto max-w-[1440px] px-5 md:px-10 pt-20 md:pt-32">
      <InGroup className="grid md:grid-cols-2 gap-4 md:gap-6" stagger={0.15}>
        <InItem y={50}>
          <Panel label="Custom prints" title="Your idea." accent="Our press." ornament="sword" href={wa("Hi Streetify, I want a custom print.")} cta="Request a custom"
            body="Send your artwork or an idea and we'll print it on our heavyweight blanks. Message us on WhatsApp for a quote." />
        </InItem>
        <InItem y={50}>
          <Panel label="Limited meme drops" title="Blink and" accent="it's gone." ornament="eye-horn" href={wa("Hi Streetify, let me know about the next meme drop.")} cta="Ask on WhatsApp"
            body="Small runs announced on Instagram first. When a size sells out, it usually stays sold out." />
        </InItem>
      </InGroup>
    </section>
  );
}
