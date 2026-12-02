"use client";
import { cn } from "../../lib/utils";

/** A gothic ornament or sticker from /public/ornaments. Decorative only. */
export default function Ornament({ name, className, style }) {
  return (
    <img
      src={`/ornaments/${name}.webp`}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      draggable={false}
      className={cn("orn select-none", className)}
      style={style}
    />
  );
}
