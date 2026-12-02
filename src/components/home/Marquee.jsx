"use client";
import Ornament from "../ui/Ornament";
import { VelocityMarquee } from "../fx/ui";
import { GrainBand } from "../fx/shaders";

const WORDS = ["Streetify", "Est. 2025", "Dhaka", "Heavyweight", "Gothic", "Limited drops", "64 districts", "Stay strange"];

/** Endless strip of words between thin crosses; pauses on hover. Two copies so the loop is seamless. */
export default function Marquee() {
  const row = (hidden) => (
    <div className="flex items-center shrink-0" aria-hidden={hidden || undefined}>
      {WORDS.map((w) => (
        <span key={w} className="flex items-center">
          <span className="gothic chrome text-xl md:text-[28px] px-5 md:px-8 whitespace-nowrap">{w}</span>
          <Ornament name="cross-thin" className="h-4 md:h-5 w-auto opacity-60" />
        </span>
      ))}
    </div>
  );
  return (
    <section aria-label="Streetify" className="marquee-band relative mt-6 md:mt-10 border-y line py-3 md:py-4 overflow-hidden bg-[#050506]">
      <GrainBand opacity={0.6} />
      <VelocityMarquee base={60} className="relative">{row(false)}</VelocityMarquee>
    </section>
  );
}
