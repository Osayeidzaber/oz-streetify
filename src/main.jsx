import { StrictMode, Suspense, lazy, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import "./index.css";
import { CartProvider } from "./lib/cart";
import { CartDrawer, Footer, Header, SmoothScroll, SupportButton } from "./components/Layout";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Product from "./pages/Product";
import Checkout from "./pages/Checkout";
import { About, Contact, NotFound } from "./pages/Info";
import { OrderPage, TrackPage } from "./pages/Order";

const AdminApp = lazy(() => import("./admin/AdminApp"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); }, [pathname]);
  return null;
}

function Shell() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/adminsawab");
  return (
    <>
      {!isAdmin && <SmoothScroll />}
      <ScrollToTop />
      {!isAdmin && <Header />}
      <main className="relative">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order/:number" element={<OrderPage />} />
          <Route path="/track" element={<TrackPage />} />
          <Route path="/adminsawab/*" element={<Suspense fallback={null}><AdminApp /></Suspense>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!isAdmin && <Footer />}
      {!isAdmin && <CartDrawer />}
      {!isAdmin && <SupportButton />}
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <CartProvider>
        <Shell />
        <Toaster theme="dark" position="bottom-right" toastOptions={{
          style: {
            background: "oklch(0.14 0.005 260)", border: "1px solid oklch(0.7 0.01 250 / 0.2)", color: "oklch(0.94 0.005 90)",
            fontFamily: "Space Grotesk, monospace", letterSpacing: "0.06em", fontSize: "12px", textTransform: "uppercase",
          },
        }} />
      </CartProvider>
    </BrowserRouter>
  </StrictMode>,
);
