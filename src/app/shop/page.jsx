import Shop from "@/views/Shop";
import { collectionSeo, pageMeta } from "@/lib/server/seo";

const BASE = { title: "Shop all | Streetify", description: "Shop heavyweight oversized tees, wide-leg pants, retro jerseys and limited drops. Nationwide delivery across Bangladesh.", path: "/shop" };

export async function generateMetadata({ searchParams }) {
  const c = (await searchParams)?.c;
  return (c && (await collectionSeo(c))) || pageMeta(BASE);
}

export default function Page() { return <Shop />; }
