// Pure helpers for the admin quick-add screen (tested with node --test).

const slug = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** URL handle from a title, unique against `taken`. Titles with no latin letters get product-xxxxxx. */
export function uniqueHandle(title, taken) {
  let base = slug(title);
  if (!base) base = `product-${Math.random().toString(36).slice(2, 8).padEnd(6, "0")}`;
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

const HEX = {
  black: "#111111", white: "#f4f4f2", grey: "#8a8d91", gray: "#8a8d91", charcoal: "#36393d", navy: "#1f2a44",
  olive: "#5b5e3a", brown: "#5a4032", cream: "#efe6d2", red: "#b3262b", maroon: "#5b1a1e", blue: "#2f5fa8",
  green: "#2f6b45", pink: "#e7a6b8", purple: "#5c3d7a", beige: "#d8c8ad",
};

/** Swatch colour for a colour name; first known word wins, unknown names get neutral grey. */
export function colorHex(name) {
  for (const w of String(name).toLowerCase().split(/[^a-z]+/)) if (HEX[w]) return HEX[w];
  return HEX.grey;
}

/** Scale (w,h) to fit a max long side, keeping aspect; never upscales. */
export function fitWithin(w, h, max = 1600) {
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.round(w * k), h: Math.round(h * k) };
}
