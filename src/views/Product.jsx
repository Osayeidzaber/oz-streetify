"use client";
import { RecentlyViewed, useRememberViewed } from "../components/fx/product";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "@/lib/router";
import { toast } from "sonner";
import Gallery from "../components/product/Gallery";
import BuyBox from "../components/product/BuyBox";
import Assurances from "../components/product/Assurances";
import Details from "../components/product/Details";
import Related from "../components/product/Related";
import Ornament from "../components/ui/Ornament";
import { formatTaka, lowestPrice, sizeAvailable, useProduct, variantsOf } from "../lib/products";
import { useCart } from "../lib/cart";
import { usePageTitle } from "./Info";

/** Name with its last word in chrome italic: "Ruby Red Cross *Set*". */
function Title({ name }) {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words.pop() : null;
  return (
    <h1 className="font-display text-[34px] md:text-5xl xl:text-[56px] leading-[1.04] text-balance">
      {words.join(" ")}{last && <> <span className="accent chrome text-[1.12em]">{last}</span></>}
    </h1>
  );
}

function Facts({ p }) {
  const facts = [["Weight", p.gsm], ["Print", p.print], ["Fit", p.fit]].filter(([, val]) => val);
  if (facts.length === 0) return null;
  return (
    <dl className="flex flex-wrap gap-x-7 gap-y-4 mt-6">
      {facts.map(([k, val]) => (
        <div key={k}><dt className="eyebrow !text-xs">{k}</dt><dd className="font-display text-lg md:text-[22px] mt-1">{val}</dd></div>
      ))}
    </dl>
  );
}

export default function Product() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const { product: p, loading, all } = useProduct(slug);
  useRememberViewed(p?.slug);
  const [imgIdx, setImgIdx] = useState(0);
  const [colorId, setColorId] = useState(params.get("color"));
  const [size, setSize] = useState(null);
  const [qty, setQty] = useState(1);
  const cart = useCart();
  const navigate = useNavigate();
  const variants = useMemo(() => (p ? variantsOf(p) : []), [p]);
  const v = useMemo(() => variants.find((x) => x.id === colorId) ?? variants[0] ?? null, [variants, colorId]);

  useEffect(() => { setImgIdx(0); setSize(null); setQty(1); }, [v?.id]);
  useEffect(() => {
    if (!v) return;
    const next = new URLSearchParams(params);
    v.id === "default" ? next.delete("color") : next.set("color", v.id);
    setParams(next, { replace: true });
  }, [v?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  usePageTitle(p ? `${p.name} | Streetify` : null);

  if (!p) {
    return loading ? (
      <div className="pt-[140px] md:pt-[170px] pb-24 mx-auto max-w-[1440px] px-5 md:px-10 grid md:grid-cols-[1fr_1.2fr_1fr] gap-10" aria-busy="true" aria-label="Loading product">
        <div className="space-y-4 pt-10"><div className="img-skeleton h-12 w-3/4" /><div className="img-skeleton h-24 w-full" /></div>
        <div className="img-skeleton aspect-[4/5]" />
        <div className="space-y-4 pt-10"><div className="img-skeleton h-10 w-1/2" /><div className="img-skeleton h-32 w-full" /></div>
      </div>
    ) : <Navigate to="/not-found" replace />;
  }

  const images = v?.images.length ? v.images : p.images;
  const related = all.filter((x) => x.slug !== p.slug).slice(0, 4);
  const price = (size && v?.prices?.[size]) || (typeof v?.price === "number" && v.price > 0 ? v.price : null) || lowestPrice(p);
  const sizeLeft = size && v && Object.prototype.hasOwnProperty.call(v.stock, size) ? v.stock[size] : null;

  const validate = () => {
    if (!v) return false;
    if (!size) { toast.error("Pick a size first."); document.getElementById("size-label")?.scrollIntoView({ behavior: "smooth", block: "center" }); return false; }
    if (!sizeAvailable(p, v, size)) { toast.error("That size is sold out in this colour."); return false; }
    if (sizeLeft !== null && qty > sizeLeft) { toast.error(`Only ${sizeLeft} left in this size.`); return false; }
    return true;
  };
  const addToBag = () => { if (!validate()) return; cart.add(p, v, size, qty); toast.success(`Added · ${v.name} / ${size}`); };
  const buyNow = () => { if (!validate()) return; cart.add(p, v, size, qty); cart.close(); navigate("/checkout"); };

  const crumbs = (
    <p className="eyebrow !text-xs">
      <Link to="/shop" className="hover:text-bone">Shop</Link>
      {p.category && <> / <Link to={`/shop?c=${p.collectionHandles[0]}`} className="hover:text-bone">{p.category}</Link></>}
    </p>
  );

  return (
    <div className="pb-6">
      <section className="relative mx-auto max-w-[1440px] px-5 md:px-10 pt-[112px] md:pt-[160px]">
        <Ornament name="bat-heart" className="hidden lg:block absolute right-[29%] top-[640px] h-[150px] w-auto -rotate-6 opacity-90" />
        <Ornament name="butterfly" className="hidden lg:block absolute left-[23%] top-[660px] h-[140px] w-auto rotate-[8deg] opacity-90" />
        <div className="md:hidden mb-4">{crumbs}</div>
        <div className="grid md:grid-cols-[1fr_1.15fr] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)] gap-8 md:gap-10 xl:gap-14 items-start">
          {/* left: name and facts (under the photo on phones) */}
          <div className="order-2 lg:order-1 md:col-span-2 lg:col-span-1 lg:sticky lg:top-[150px]">
            <div className="hidden md:block mb-6">{crumbs}</div>
            <Title name={p.name} />
            {p.description && <p className="mt-5 text-[15px] leading-relaxed text-fog line-clamp-4">{p.description}</p>}
            <Facts p={p} />
          </div>
          {/* centre: photo */}
          <div className="order-1 lg:order-2 md:col-span-1">
            <Gallery images={images} idx={imgIdx} setIdx={setImgIdx} name={p.name} colorName={v?.name} />
          </div>
          {/* right: buy */}
          <div className="order-3 md:order-1 lg:order-3 md:sticky md:top-[150px]">
            <BuyBox p={p} v={v} variants={variants} setColorId={setColorId} size={size} setSize={setSize} qty={qty} setQty={setQty}
              price={price} sizeLeft={sizeLeft} onAdd={addToBag} onBuy={buyNow} />
          </div>
        </div>
      </section>

      <Assurances />
      <Details p={p} />
      <Related products={related} />
      <RecentlyViewed all={all} exclude={p.slug} />

      {/* phone: buttons stay at the bottom, clear of the home indicator */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#030303] via-[#030303] to-transparent grid grid-cols-2 gap-2.5">
        <button onClick={addToBag} className="btn-ghost min-h-[52px] bg-ink">Add to bag</button>
        <button onClick={buyNow} className="btn-chrome min-h-[52px]">Buy now{price ? ` · ${formatTaka(price * qty)}` : ""}</button>
      </div>
      <div className="md:hidden h-24" aria-hidden />
    </div>
  );
}
