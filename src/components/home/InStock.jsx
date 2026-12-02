"use client";
import { Link } from "@/lib/router";
import { ArrowRight } from "lucide-react";
import ProductCard from "../ProductCard";
import Heading from "../ui/Heading";
import Ornament from "../ui/Ornament";
import { InGroup, InItem } from "../layout/Motion";
import { ProductCardSkeleton } from "../ui/Skeleton";

/** "In stock. Now." — a full grid of available pieces, aligned with its heading; cards rise in on scroll. */
export default function InStock({ products, loading }) {
  if (!loading && products.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1440px] px-5 md:px-10 pt-20 md:pt-32" aria-labelledby="instock-h">
      <InGroup className="flex items-end justify-between gap-4">
        <InItem y={30}>
          <Heading label="Featured" accent="Now." crosses>
            <span id="instock-h">In stock.</span>
          </Heading>
        </InItem>
        <InItem y={30}>
          <Link to="/shop" className="eyebrow !text-bone hover:underline underline-offset-4 min-h-11 inline-flex items-center gap-2">View all <ArrowRight className="w-3.5 h-3.5" /></Link>
        </InItem>
      </InGroup>
      <InGroup className="mt-8 md:mt-12 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-10 md:gap-x-7 md:gap-y-14" stagger={0.06} amount={0.05}>
        {loading && products.length === 0
          ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : products.map((p, i) => (
            <InItem key={p.slug} y={50}>
              <ProductCard product={p} index={i} framed />
            </InItem>
          ))}
      </InGroup>
      <div className="mt-14 flex flex-col items-center">
        <Ornament name="drape" className="h-12 md:h-16 w-auto" />
        <Link to="/shop" className="btn-ghost mt-5 px-8 min-h-12 gap-2">Shop all pieces <ArrowRight className="w-4 h-4" /></Link>
      </div>
    </section>
  );
}
