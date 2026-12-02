"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

const CartContext = createContext(null);
const KEY = "streetify-cart-v3";

// A cart line is one product variant (color × size), identified by variantId.
export function CartProvider({ children }) {
  // Empty on the server and first paint, then restored from localStorage (keeps hydration in sync).
  const [lines, setLines] = useState([]);
  const [isOpen, setOpen] = useState(false);
  const restored = useRef(false);

  useEffect(() => {
    try { setLines(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {}
    restored.current = true;
  }, []);

  useEffect(() => {
    if (!restored.current) return;
    try { localStorage.setItem(KEY, JSON.stringify(lines)); localStorage.removeItem("streetify-cart-v2"); } catch {}
  }, [lines]);

  const value = useMemo(() => ({
    lines,
    count: lines.reduce((n, l) => n + l.qty, 0),
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    add: (product, color, size, qty = 1) => {
      const variantId = color.ids[size];
      if (!variantId) return;
      setLines((prev) => {
        const i = prev.findIndex((l) => l.variantId === variantId);
        if (i >= 0) {
          const next = [...prev];
          next[i] = { ...next[i], qty: Math.min(20, next[i].qty + qty) };
          return next;
        }
        return [...prev, {
          variantId, slug: product.slug, name: product.name, image: color.images[0] ?? "",
          colorName: color.name, hex: color.hex, size, qty, price: color.prices?.[size] ?? color.price ?? null,
        }];
      });
      setOpen(true);
    },
    remove: (variantId) => setLines((p) => p.filter((l) => l.variantId !== variantId)),
    setQty: (variantId, qty) => setLines((p) => p.map((l) => (l.variantId === variantId ? { ...l, qty: Math.max(1, Math.min(20, qty)) } : l))),
    clear: () => setLines([]),
  }), [lines, isOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
