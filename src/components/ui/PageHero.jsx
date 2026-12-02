"use client";
import { motion } from "framer-motion";
import Ornament from "./Ornament";
import { EASE } from "../../lib/utils";

/**
 * Top of an inner page: small label, big chrome gothic title, optional lead,
 * and a pair of ornaments either side on wide screens.
 *   side: ["cross-tall", "cross-tall"] | ["window", "window2"] | null
 *   above: ornament name shown over the title (crown, eye-horn, …)
 */
export default function PageHero({ label, title, lead, side = ["cross-tall", "cross-tall"], above, children, size = "text-[17vw] md:text-[120px]" }) {
  return (
    <section className="relative overflow-hidden text-center px-5 pt-[124px] md:pt-[170px]">
      {side && (
        <>
          <Ornament name={side[0]} className="hidden md:block absolute left-[10%] top-[150px] h-[150px] w-auto opacity-40 -rotate-0" />
          <Ornament name={side[1]} className="hidden md:block absolute right-[10%] top-[150px] h-[150px] w-auto opacity-40" />
        </>
      )}
      {above && <Ornament name={above} className="mx-auto h-14 md:h-20 w-auto mb-2" />}
      {label && <p className="eyebrow">{label}</p>}
      <motion.h1 initial={{ y: 14 }} animate={{ y: 0 }} transition={{ duration: 0.6, ease: EASE }}
        className={`gothic chrome leading-[1] mt-2 text-balance ${size}`}>
        {title}
      </motion.h1>
      {lead && <p className="mt-4 mx-auto max-w-[52ch] text-[15px] md:text-base leading-relaxed text-fog text-pretty">{lead}</p>}
      {children}
    </section>
  );
}
