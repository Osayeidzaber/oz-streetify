"use client";
import { useEffect, useState } from "react";
import Ornament from "../ui/Ornament";

function remaining(end) {
  const ms = Math.max(0, end - Date.now());
  return { d: Math.floor(ms / 864e5), h: Math.floor((ms % 864e5) / 36e5), m: Math.floor((ms % 36e5) / 6e4), s: Math.floor((ms % 6e4) / 1e3), done: ms === 0 };
}

/** Next-drop timer, shown when the admin turns it on. */
export default function Countdown({ endsAt, title }) {
  const end = new Date(endsAt).getTime();
  const [t, setT] = useState(() => remaining(end));
  useEffect(() => {
    if (Number.isNaN(end)) return;
    const id = setInterval(() => { const r = remaining(end); setT(r); if (r.done) clearInterval(id); }, 1000);
    return () => clearInterval(id);
  }, [end]);
  if (Number.isNaN(end) || t.done) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-5 md:px-10 mt-10" aria-label="Next drop countdown">
      <div className="border-y line py-6 md:py-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-center">
        <Ornament name="moons" className="h-8 md:h-10 w-auto" />
        <h2 className="gothic chrome text-4xl md:text-6xl">{title}</h2>
        <p className="font-display text-3xl md:text-5xl tabular-nums" role="timer">
          {[t.d, t.h, t.m, t.s].map((v) => String(v).padStart(2, "0")).join(" : ")}
        </p>
        <Ornament name="moons" className="h-8 md:h-10 w-auto" />
      </div>
    </section>
  );
}
