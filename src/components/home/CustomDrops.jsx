"use client";
import { ArrowRight } from "lucide-react";
import Ornament from "../ui/Ornament";
import { GrainBand } from "../fx/shaders";
import { InGroup, InItem } from "../layout/Motion";
import { igUrl, useSettings } from "../../lib/site";

function Panel({ label, title, accent, body, cta, href, ornament, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className="group relative isolate flex flex-col justify-between overflow-hidden border line p-7 md:p-12 min-h-[360px] md:min-h-[440px] hover:border-white/35 transition-colors duration-500">
      <GrainBand className="-z-10" opacity={0.55} />
      <Ornament name={ornament} className="pointer-events-none absolute -z-10 right-4 bottom-4 md:right-8 md:bottom-8 h-32 md:h-44 w-auto opacity-[.14] transition-[opacity,transform] duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:opacity-25 group-hover:-translate-y-1" />
      {children}
      <div>
        <p className="eyebrow">{label}</p>
        <h3 className="font-display text-[34px] md:text-5xl leading-[1.05] mt-4">
          <span className="block">{title}</span>
          <span className="block accent chrome text-[1.12em] mt-1">{accent}</span>
        </h3>
        <p className="mt-5 text-[15px] md:text-base leading-relaxed text-fog max-w-[38ch]">{body}</p>
      </div>
      <span className="btn-ghost self-start mt-8 px-6 min-h-12 gap-2 group-hover:bg-white/10">{cta} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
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
        <InItem y={50} className="h-full">
          <Panel label="Custom prints" title="Your idea." accent="Our press." ornament="sword" href={wa("Hi Streetify, I want a custom print.")} cta="Request a custom"
            body="Send your artwork or an idea and we'll print it on our heavyweight blanks. Message us on WhatsApp for a quote." />
        </InItem>
        <InItem y={50} className="h-full">
          <Panel label="Limited meme drops" title="Blink and" accent="it's gone." ornament="eye-horn" href={wa("Hi Streetify, let me know about the next meme drop.")} cta="Ask on WhatsApp"
            body="Small runs announced on Instagram first. When a size sells out, it usually stays sold out." />
        </InItem>
      </InGroup>
    </section>
  );
}
