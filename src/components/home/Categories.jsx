"use client";
import { Link } from "@/lib/router";
import Heading from "../ui/Heading";
import Ornament from "../ui/Ornament";
import { StainedGlassShader } from "../fx/shaders";
import { InGroup, InItem } from "../layout/Motion";

/** "Pick your poison." — collection tiles with the real category photos; they rise in one by one on scroll. */
export default function Categories({ collections, products }) {
  const tiles = collections
    .filter((c) => c.show_on_home !== false && products.some((p) => p.collectionIds.includes(c.id)))
    .map((c) => ({ ...c, count: products.filter((p) => p.collectionIds.includes(c.id)).length, img: c.image_url || products.find((p) => p.collectionIds.includes(c.id))?.images?.[0] }));
  if (tiles.length === 0) return null;

  return (
    <section id="collections" className="relative overflow-hidden pt-14 md:pt-24" aria-labelledby="cats-h">
      <StainedGlassShader className="[mask-image:linear-gradient(#000,transparent_60%)]" opacity={0.14} />
      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
      <InGroup>
        <InItem y={20}><Ornament name="drape" className="mx-auto h-14 md:h-[88px] w-auto" /></InItem>
        <InItem y={30}>
          <Heading label="Shop by category" accent="poison." crosses className="mt-8 md:mt-10">
            <span id="cats-h">Pick your</span>
          </Heading>
        </InItem>
      </InGroup>
      <InGroup className="mt-8 md:mt-10 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5" stagger={0.09} amount={0.1}>
        {tiles.map((c) => (
          <InItem key={c.id} y={60} scale={0.96}>
            <Link to={`/shop?c=${c.handle}`} className="group relative block aspect-[3/4] overflow-hidden border line">
              {c.img && <img src={c.img} alt="" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.05]" />}
              <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#050506] to-transparent" />
              <span className="absolute left-3 right-3 bottom-3 md:left-5 md:bottom-5">
                <span className="eyebrow !text-bone !text-xs block">{c.count} pieces</span>
                <span className="font-display text-[17px] md:text-[26px] block mt-1">{c.title}</span>
              </span>
            </Link>
          </InItem>
        ))}
      </InGroup>
      </div>
    </section>
  );
}
