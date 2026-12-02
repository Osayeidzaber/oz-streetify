"use client";
import { NerveShader } from "../fx/shaders";
import { Link } from "@/lib/router";
import ProductCard from "../ProductCard";
import Heading from "../ui/Heading";
import Ornament from "../ui/Ornament";

/** "Wear it with." — other pieces, sideways on phones. */
export default function Related({ products }) {
  if (products.length === 0) return null;
  return (
    <section className="relative isolate overflow-hidden pt-16 md:pt-28">
      <NerveShader className="-z-10 [mask-image:linear-gradient(#000,transparent_60%)]" opacity={0.16} />
      <Ornament name="drape" className="mx-auto h-12 md:h-20 w-auto" />
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 mt-8 flex items-end justify-between gap-4">
        <Heading accent="with." crosses size="text-3xl md:text-5xl">Wear it</Heading>
        <Link to="/shop" className="eyebrow !text-bone hover:underline underline-offset-4 min-h-11 inline-flex items-center">View all</Link>
      </div>
      <div className="no-scrollbar mt-8 flex md:grid md:grid-cols-4 gap-4 md:gap-7 overflow-x-auto snap-x snap-mandatory px-5 md:px-10 mx-auto max-w-[1440px]">
        {products.map((x, i) => <ProductCard key={x.slug} product={x} index={i} className="shrink-0 snap-start w-[46vw] md:w-auto" />)}
      </div>
    </section>
  );
}
