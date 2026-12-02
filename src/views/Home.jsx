"use client";
import { usePageTitle } from "./Info";
import { isSoldOut, useCatalog } from "../lib/products";
import { useSettings } from "../lib/site";
import Hero from "../components/home/Hero";
import Marquee from "../components/home/Marquee";
import Countdown from "../components/home/Countdown";
import Categories from "../components/home/Categories";
import InStock from "../components/home/InStock";
import CustomDrops from "../components/home/CustomDrops";
import WhyStreetify from "../components/home/WhyStreetify";

export default function Home() {
  usePageTitle("Streetify | Heavyweight streetwear from Dhaka, delivered nationwide");
  const { products, collections, loading } = useCatalog();
  const { storefront } = useSettings();
  const cd = storefront.countdown;
  const featured = products.filter((p) => p.images?.[0] && !isSoldOut(p)).slice(0, Math.max(storefront.featured_count || 0, 12));

  return (
    <>
      <Hero />
      <Marquee />
      {cd?.enabled && cd.ends_at && <Countdown endsAt={cd.ends_at} title={cd.title || "Next drop"} />}
      <Categories collections={collections} products={products} />
      <WhyStreetify />
      <InStock products={featured} loading={loading} />
      <CustomDrops />
    </>
  );
}
