"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Toaster } from "sonner";
import { MotionConfig } from "framer-motion";
import { CartProvider } from "../../lib/cart";
import { CartDrawer, Footer, Header, SmoothScroll, SupportButton } from "../Layout";
import Loader from "./Loader";
import PageTransition from "./PageTransition";
import { BackToTop, ScrollProgress } from "../fx/motion";

const ADMIN = "/adminsawab";

// Admin pages jump to the top on navigation; storefront pages do it in PageTransition after the old page leaves.
function ScrollToTop({ pathname }) {
  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); }, [pathname]);
  return null;
}

export default function Shell({ children }) {
  const pathname = usePathname() ?? "/";
  const isAdmin = pathname.startsWith(ADMIN);
  // The storefront world is scoped to html.store so the admin keeps its own look.
  useEffect(() => { document.documentElement.classList.toggle("store", !isAdmin); }, [isAdmin]);
  return (
    <CartProvider>
      {/* reducedMotion="user": framer drops transform/layout motion but keeps opacity for people who ask for less motion */}
      <MotionConfig reducedMotion="user">
        {!isAdmin && <Loader />}
        {!isAdmin && <SmoothScroll />}
        {isAdmin && <ScrollToTop pathname={pathname} />}
        {!isAdmin && <Header />}
        <main className="relative">
          {isAdmin ? children : <PageTransition>{children}</PageTransition>}
        </main>
        {!isAdmin && <Footer />}
        {!isAdmin && <CartDrawer />}
        {!isAdmin && <SupportButton />}
        {!isAdmin && <><ScrollProgress /><BackToTop /></>}
      </MotionConfig>
      <Toaster theme="dark" position="top-center" toastOptions={{
        style: {
          background: "var(--color-ink-2)", border: "1px solid var(--line)", color: "var(--color-bone)",
          fontFamily: "var(--font-sans)", letterSpacing: "0.06em", fontSize: "13px", borderRadius: 0,
        },
      }} />
    </CartProvider>
  );
}
