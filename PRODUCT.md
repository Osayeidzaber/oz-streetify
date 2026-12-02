# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Shoppers (primary):** students and young adults in Bangladesh, roughly 16–28, arriving mostly on phones from Instagram and Facebook posts and ads. They want to see the piece, check the fit and price, and order fast (often cash on delivery or bKash).
- **Store team (admin at `/adminsawab`):** the owner plus 1–3 staff. Daily jobs: confirm orders, verify manual bKash payments (TXN IDs), book Steadfast parcels, print labels, restock, manage products, collections and discounts. Often done on a phone.

## Product Purpose

Streetify is a Bangladesh-based streetwear label selling direct to customers: heavyweight oversized tees, wide-leg pants, retro jerseys and limited drops, delivered nationwide. Tagline: "Streetify your closet today." Success means a shopper goes from a social post to a placed order with no friction, and the team gets every order paid, booked and delivered without errors.

## Positioning

Heavyweight quality, own original designs and prints, limited drops (small runs, gone when gone), all at a premium-feeling but reachable price for the local market.

## Operating Context

- Traffic is mobile-first and social-referred; link previews on Facebook/WhatsApp/Instagram matter.
- Payments: bKash online (auto-marked paid), manual bKash Send Money (staff verify TXN ID), cash on delivery; plans include full payment, advance + COD, and COD.
- Delivery: Steadfast courier, booked on order confirmation; status syncs by webhook and every 30 minutes. Delivery areas, rates and COD availability are set by district.
- Each order has a private, self-refreshing tracking page (`/order/<number>?key=…`).

## Capabilities and Constraints

- Stack: Vite + React 18 + React Router SPA, Tailwind v4, framer-motion; Netlify (functions + edge functions); Supabase (Postgres, auth, storage) hidden behind the site's own domain (`/_d/*`, `/media/*`).
- Server re-prices every checkout from the database and reserves stock atomically; pricing rules live in `shared/pricing.js` and are tested.
- Currency BDT (৳). Domain: streetifybd.com.
- Admin roles: owner, admin, staff (staff cannot see settings, discounts or analytics). Two-factor login supported.
- SEO is handled by edge functions that inject per-page meta and structured data, plus a live sitemap.

## Brand Commitments

- Name: Streetify. Tagline: "Streetify your closet today."
- Existing assets: `public/brand/logo.png` (chrome logo), `public/brand/social-preview.png`, favicons.

## Evidence on Hand

- Real product catalogue, images and collections live in Supabase.
- No testimonials, reviews, press or sales figures are recorded in the repo; do not invent them.

## Product Principles

1. Social post to placed order in as few taps as possible, on a phone.
2. Make the quality legible: fabric weight, fit and print details are selling points, not footnotes.
3. Scarcity is real; show stock and drop status honestly.
4. The admin must keep orders correct and fast for a tiny team working on phones.
5. Never trust the browser for price, stock or payment state.
