# Streetify

Storefront + Shopify-style admin, hosted on **Netlify**, data in **Supabase**.

- `src/` – React storefront and the admin at `/adminsawab`
- `netlify/functions/` – server logic: checkout, bKash, Steadfast, staff, order actions
- `netlify/edge-functions/db-proxy.js` – hides Supabase behind your own domain
- `shared/pricing.js` – the pricing rules (tested: `npm test`)
- `supabase/schema.sql` – the whole database (tables, security rules, order logic)

## One-time setup

1. **Supabase project** → *SQL Editor* → paste and run `supabase/schema.sql`.
2. **Lock down sign-ups** → *Authentication → Sign In / Providers* → turn **off** “Allow new users to sign up”.
   Only the store owner can create staff accounts (Admin → Settings → Staff).
3. **Your owner account** → *Authentication → Users → Add user* (your email + a strong password).
   Put that email into `supabase/make-owner.sql` and run it.
4. **Auth URLs** → *Authentication → URL Configuration*: Site URL = `https://streetifybd.com`,
   add `https://streetifybd.com/adminsawab/reset` to Redirect URLs.
5. **Hide Supabase in emails** (recommended) → *Authentication → Emails*:
   - set up **Custom SMTP** (e.g. your Gmail/Zoho/Resend) so mails come from your own address;
   - in the **Reset password** template use the link
     `{{ .SiteURL }}/adminsawab/reset?token_hash={{ .TokenHash }}&type=recovery`
   - in the **Invite user** template use
     `{{ .SiteURL }}/adminsawab/reset?token_hash={{ .TokenHash }}&type=invite`
6. **Netlify** → import the repo, add the variables from `.env.example` (new `sb_publishable_` / `sb_secret_` keys), deploy.
7. Log in at `/adminsawab`, then in **Settings**:
   - *Payments* → bKash merchant credentials (Sandbox first → Test), manual numbers, payment plans
   - *Shipping* → delivery areas (rate, time, info, districts, COD allowed)
   - *Courier* → Steadfast API key + secret → Test, create the webhook token, label options
   - *Your account* → turn on two-factor login (strongly recommended for owners)

## Privacy: Supabase is hidden

The browser only talks to your domain: `/_d/*` for data and `/media/*` for images. The
edge function adds the real Supabase address and key on Netlify's side, so neither appears in
the site's code, network requests or image links.

## How orders flow

1. Checkout → `/api/checkout` re-prices everything from the database (never trusts the browser),
   checks stock and discount rules, and reserves stock in one atomic database call.
2. Payment: **bKash online** (auto-marked paid), **manual Send Money** (staff verifies the TXN ID), or
   **cash on delivery**. Plans: pay in full / advance + COD / COD, all configurable.
3. Staff clicks **Confirm** → Steadfast parcel is booked automatically with the amount still due as COD.
4. Courier status syncs every 30 min (plus the webhook). Delivered → order completed and paid.
5. Cancelling returns stock and frees the discount use.

## Local development

```bash
npm install
cp .env.example .env    # fill in values
npx netlify dev          # http://localhost:8888 (site + functions + proxy)
npm test                 # pricing rules
```

## Customer updates & tracking

- Every order gets a private tracking page (`/order/<number>?key=…`) that refreshes itself;
  customers can also look up any order at `/track` with the order number + phone.
- **Branded HTML emails** (`shared/email.js`) in the storefront's look: logo, Cinzel headings,
  progress steps, item photos, totals and a "Track your order" button. Live preview + "send test"
  in Settings → Notifications.
- **Resend setup in the admin**: paste the API key, see your Resend domains with their status and
  DNS records, add/verify a domain, pick it and set the From name/address.
- **Settings → Notifications**: turn on email (Resend) and/or SMS (BulkSMSBD, SMS.net.bd or any
  HTTP gateway), enter the keys (stored in Supabase), pick which events send a message, and edit
  the text. Events: placed, confirmed, shipped (with Steadfast tracking code), delivered, cancelled.
- Each message is sent once per order/event; failures are logged in the order timeline and never
  block the order. `node --env-file=.env.local scripts/notify-test.mjs` checks the whole flow.

## Design

The admin's design source (Claude Design canvas) is in `design/`.

## Staff accounts

- Real Supabase Auth accounts, one per person. Owner adds people in *Settings → Staff* by
  email invite (they set their own password) or a temporary password.
- Roles: **owner** (everything + staff), **admin** (everything except staff), **staff**
  (orders, products, collections, customers).
- Forgot-password emails, “log out all devices”, and optional two-factor codes.
  When 2FA is on, the database itself refuses staff access until the code is entered.

## Steadfast

- Confirm an order → parcel is booked automatically (COD = amount still due).
- Orders list → select several → **Confirm & book Steadfast** or **Print labels**.
- Labels (4×6 thermal or A4) show recipient, COD amount, tracking code and a **QR code**.
- Status sync every 30 minutes + instant webhook; delivered → order paid & completed.
```
