import { Suspense } from "react";
import "../index.css";
import Shell from "@/components/layout/Shell";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, ORIGIN, ldJson } from "@/lib/server/seo";

export const metadata = {
  metadataBase: new URL(ORIGIN),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  keywords: ["streetwear Bangladesh", "oversized t-shirt BD", "heavyweight tee", "wide-leg pants", "retro jersey", "Streetify"],
  robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  alternates: { canonical: ORIGIN + "/" },
  manifest: "/site.webmanifest",
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/favicon.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    siteName: "Streetify", locale: "en_BD", type: "website", url: ORIGIN + "/",
    title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION,
    images: [{ url: "/brand/social-preview.png", width: 1200, height: 630, alt: "Streetify chrome logo" }],
  },
  twitter: { card: "summary_large_image", title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, images: ["/brand/social-preview.png"] },
  other: { "geo.region": "BD" },
};

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0a0a0a" };

const ORG_LD = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${ORIGIN}/#org`, name: "Streetify", url: `${ORIGIN}/`, logo: `${ORIGIN}/brand/logo.png`, areaServed: "BD", slogan: "Streetify your closet today." },
    { "@type": "OnlineStore", "@id": `${ORIGIN}/#store`, name: "Streetify", url: `${ORIGIN}/`, parentOrganization: { "@id": `${ORIGIN}/#org` }, currenciesAccepted: "BDT", paymentAccepted: "Cash on delivery, bKash", areaServed: { "@type": "Country", name: "Bangladesh" } },
    { "@type": "WebSite", "@id": `${ORIGIN}/#site`, name: "Streetify", url: `${ORIGIN}/`, publisher: { "@id": `${ORIGIN}/#org` }, inLanguage: "en-BD" },
  ],
};

// Runs before paint: returning visitors skip the intro loader, and storefront styling
// applies immediately (the admin removes it on mount) so there is no unstyled flash.
const BOOT = `try{var d=document.documentElement;if(sessionStorage.getItem("sfy-intro"))d.classList.add("sfy-seen");if(!location.pathname.startsWith("/adminsawab"))d.classList.add("store")}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800;900&family=Cormorant+Garamond:ital,wght@1,500;1,600&family=Inter:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&family=UnifrakturMaguntia&display=swap" rel="stylesheet" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ORG_LD) }} />
      </head>
      <body>
        <Suspense fallback={null}>
          <Shell>{children}</Shell>
        </Suspense>
      </body>
    </html>
  );
}
