"use client";
import { Lens } from "../fx/product";
import { ChromeShader } from "../fx/shaders";
import { useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import useEmblaCarousel from "embla-carousel-react";
import Ornament from "../ui/Ornament";
import { cn } from "../../lib/utils";

/** Phones: swipe through the photos (Embla); dots follow and can be tapped. */
function SwipeGallery({ images, idx, setIdx, name }) {
  const [ref, api] = useEmblaCarousel({ loop: images.length > 1, align: "center" });
  const onSelect = useCallback(() => api && setIdx(api.selectedScrollSnap()), [api, setIdx]);
  useEffect(() => { if (!api) return; api.on("select", onSelect); return () => { api.off("select", onSelect); }; }, [api, onSelect]);
  useEffect(() => { if (api && api.selectedScrollSnap() !== idx) api.scrollTo(idx); }, [api, idx]);
  useEffect(() => { api?.reInit(); }, [api, images]);

  return (
    <div className="md:hidden">
      <div ref={ref} className="overflow-hidden border border-white/20" style={{ viewTransitionName: "product-photo" }}>
        <div className="flex touch-pan-y">
          {images.map((src, i) => (
            <div key={src + i} className="relative shrink-0 grow-0 basis-full aspect-[4/5] bg-ink-2">
              <img src={src} alt={`${name}, photo ${i + 1} of ${images.length}`} loading={i === 0 ? "eager" : "lazy"} className="absolute inset-0 w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </div>
      {images.length > 1 && (
        <div className="flex justify-center gap-1.5 mt-3">
          {images.map((src, i) => (
            <button key={src + i} onClick={() => api?.scrollTo(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={i === idx} className="h-6 grid place-items-center px-0.5">
              <span className={cn("block h-1.5 rounded-full transition-all duration-300", i === idx ? "w-5 bg-bone" : "w-1.5 bg-white/30")} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Desktop: main photo framed by the oval and sword ornaments, with a thumbnail strip. */
export default function Gallery({ images, idx, setIdx, name, colorName }) {
  return (
    <div className="relative">
      <Ornament name="oval" className="absolute left-1/2 -translate-x-1/2 -top-[6%] h-[112%] w-auto opacity-20" />
      <Ornament name="sword" className="hidden lg:block absolute -left-[14%] top-[2%] h-[96%] w-auto opacity-25" />
      <ChromeShader className="!-inset-16 hidden md:block" opacity={0.28} />
      <div className="relative">
        <SwipeGallery images={images} idx={idx} setIdx={setIdx} name={name} />
        <div className="hidden md:block"><Lens src={images[idx]}>
        <div className="relative aspect-[4/5] overflow-hidden border border-white/20 bg-ink-2" style={{ viewTransitionName: "product-photo" }}>
          {/* initial={false}: the first photo shows at once so the card→page transition lands on it */}
          <AnimatePresence mode="wait" initial={false}>
            {images[idx] && (
              <motion.img key={images[idx]} src={images[idx]} alt={`${name} in ${colorName ?? "default"}, photo ${idx + 1} of ${images.length}`}
                fetchPriority="high" initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
                className="absolute inset-0 w-full h-full object-cover" />
            )}
          </AnimatePresence>
        </div>
        </Lens></div>
        {images.length > 1 && (
          <div className="hidden md:flex justify-center gap-2.5 mt-4 relative">
            {images.map((src, i) => (
              <button key={src + i} onClick={() => setIdx(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={i === idx}
                className={cn("w-[72px] h-[90px] overflow-hidden border transition", i === idx ? "border-bone" : "border-white/15 opacity-55 hover:opacity-100")}>
                <img src={src} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
