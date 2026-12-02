"use client";
/** Loading placeholders with a slow silver shimmer, shaped like what they stand in for. */
export function ProductCardSkeleton() {
  return (
    <div aria-hidden>
      <div className="frame"><div className="skeleton aspect-[4/5] w-full" /></div>
      <div className="skeleton h-2.5 w-1/3 mt-5" />
      <div className="skeleton h-4 w-3/4 mt-3" />
      <div className="skeleton h-3.5 w-1/4 mt-3" />
    </div>
  );
}

export function LineSkeleton({ className = "h-4 w-full" }) {
  return <div aria-hidden className={`skeleton ${className}`} />;
}
