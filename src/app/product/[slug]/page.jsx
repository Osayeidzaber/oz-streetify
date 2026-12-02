import Product from "@/views/Product";
import { ldJson, productSeo } from "@/lib/server/seo";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return (await productSeo(decodeURIComponent(slug)))?.meta ?? {};
}

export default async function Page({ params }) {
  const { slug } = await params;
  const seo = await productSeo(decodeURIComponent(slug)); // fetch is deduped with generateMetadata
  return (
    <>
      {seo?.og.map(([k, v]) => <meta key={k} property={k} content={v} />)}
      {seo?.ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(seo.ld) }} />}
      <Product />
    </>
  );
}
