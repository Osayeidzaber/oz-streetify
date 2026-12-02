"use client";
import Heading from "../ui/Heading";
import Ornament from "../ui/Ornament";
import { InGroup, InItem } from "../layout/Motion";

const WHY = [
  ["cross-b", "Heavyweight Fabric", "250+ GSM tees. 600+ GSM pants. Built to survive the wash cycle and the year."],
  ["barb-heart", "No Shrinkage", "Every piece pre-treated. What you wear on day one, you wear on day one hundred."],
  ["chrome-star", "DTF Print", "Deep-bonded prints that don't peel, crack, or apologise for existing."],
  ["star-eye", "Nationwide Delivery", "Bangladesh-wide shipping. Delivery charge paid in advance, confirmed on order."],
];

/** "Made to be worn hard." — four promise cards that rise in on scroll and light up on hover. */
export default function WhyStreetify() {
  return (
    <section className="relative mx-auto max-w-[1440px] px-5 md:px-10 pt-20 md:pt-32" aria-labelledby="why-h">
      <Ornament name="eye-horn" className="hidden md:block absolute right-10 top-16 h-[280px] w-auto opacity-10" />
      <InGroup>
        <InItem y={30}>
          <Heading label="Why Streetify" accent="worn hard." crosses className="relative">
            <span id="why-h">Made to be</span>
          </Heading>
        </InItem>
      </InGroup>
      <InGroup className="relative mt-10 md:mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5" stagger={0.1}>
        {WHY.map(([o, t, b]) => (
          <InItem key={t} y={50}>
            <article className="why-card group relative h-full overflow-hidden border line p-6 md:p-8 bg-[#0a0b0c] transition-[border-color,transform,box-shadow] duration-500 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1.5 hover:border-white/35 hover:shadow-[0_30px_60px_-30px_#000,0_0_0_1px_#ffffff10]">
              <span aria-hidden className="why-sheen absolute inset-0 pointer-events-none" />
              <Ornament name={o} className="relative h-14 md:h-16 w-auto transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:-translate-y-1 group-hover:scale-110" />
              <h3 className="relative font-display text-xl md:text-[22px] mt-8">{t}</h3>
              <p className="relative mt-3 text-[15px] leading-relaxed text-fog">{b}</p>
            </article>
          </InItem>
        ))}
      </InGroup>
    </section>
  );
}
