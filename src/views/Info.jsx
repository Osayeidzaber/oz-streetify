"use client";
import Stepper, { Step } from "../components/reactbits/Stepper";
import { ChromeShader, MeshShader, SmokeShader, SpiralShader } from "../components/fx/shaders";
import { Float } from "../components/fx/motion";
import { GlitchText } from "../components/fx/text";
import { useEffect } from "react";
import { Link } from "@/lib/router";
import { ArrowRight } from "lucide-react";
import PageHero from "../components/ui/PageHero";
import Ornament from "../components/ui/Ornament";
import { useSettings } from "../lib/site";


/** Keeps the tab title in step with client-side changes (filters, colour picks).
 *  The server sets the initial title per route through Next.js metadata. */
export function usePageTitle(title) {
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);
}

/** Body column for text pages. */
function Body({ children, width = "max-w-[760px]" }) {
  return <div className={`mx-auto ${width} px-5 md:px-10 pt-12 md:pt-16 pb-10`}>{children}</div>;
}

export function About() {
  usePageTitle("About | Streetify");
  return (
    <>
      <section className="relative overflow-hidden text-center px-5 pt-[124px] md:pt-[160px] h-[620px] md:h-[760px]">
        <ChromeShader opacity={0.18} />
        <Ornament name="sword" className="absolute left-1/2 -translate-x-1/2 top-[110px] md:top-[130px] h-[480px] md:h-[620px] w-auto opacity-45" />
        <p className="relative eyebrow">About</p>
        <h1 className="relative gothic chrome text-[24vw] md:text-[170px] leading-none mt-[90px] md:mt-[110px]">Streetify</h1>
        <p className="relative font-display font-medium text-xl md:text-3xl mt-5 text-balance">Heavyweight streetwear, <span className="accent chrome text-[1.12em]">made for Bangladesh.</span></p>
      </section>
      <section className="mx-auto max-w-[1200px] px-5 md:px-10 grid md:grid-cols-2 gap-10 md:gap-20 items-center">
        <div className="frame order-2 md:order-1 relative overflow-hidden"><img src="/brand/social-preview.png" alt="Streetify chrome logo" className="block w-full aspect-[4/5] object-cover" /><MeshShader className="mix-blend-screen" opacity={0.25} /></div>
        <div className="order-1 md:order-2">
          <h2 className="font-display text-4xl md:text-[52px] leading-[1.05]">Heavyweight <span className="accent chrome text-[1.12em]">on purpose.</span></h2>
          <p className="mt-6 text-[17px] leading-relaxed text-fog">Streetify started in Dhaka in 2025. We make oversized tees, wide-leg pants and jerseys in small runs, and ship them to all 64 districts.</p>
          <p className="mt-4 text-[17px] leading-relaxed text-fog">Every piece is cut on heavier fabric than you'd usually find at this price, with dark, graphic designs. Drops are limited, so when a size sells out it usually stays sold out.</p>
          <p className="mt-4 text-[17px] leading-relaxed text-fog">Orders are packed by us and shipped through Steadfast. You can pay in full, pay an advance, or pay on delivery where it's available, and follow your parcel from the order page.</p>
          <div className="flex items-center gap-5 mt-8">
            <Ornament name="barb-heart" className="h-16 md:h-20 w-auto" />
            <Ornament name="chain-cross" className="h-20 md:h-24 w-auto" />
            <Ornament name="bat-heart" className="h-16 md:h-20 w-auto" />
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[1440px] px-5 md:px-10 pt-24 md:pt-32 grid md:grid-cols-[1fr_auto] gap-10 items-center">
        <div>
          <h2 className="font-display text-3xl md:text-5xl">How to <span className="accent chrome text-[1.12em]">order.</span></h2>
          <p className="mt-4 text-fog max-w-[44ch] leading-relaxed">Four steps from the feed to your door. Tap through them.</p>
        </div>
        <Stepper width={420} radius={0} theme="dark" accentColor="#d9dde1" completeButtonText="Shop now" nextButtonText="Next"
          onFinalStepCompleted={() => { window.location.href = "/shop"; }} className="max-w-full"
          style={{ "--stepper-frame": "#0a0b0c", "--stepper-frame-edge": "rgba(220,225,230,.14)", "--stepper-tile": "linear-gradient(180deg,#26292d,#17191c)",
            "--stepper-well": "rgba(255,255,255,.04)", "--stepper-solid": "linear-gradient(#f4f5f7,#aeb3b8)", "--stepper-solid-hover": "linear-gradient(#ffffff,#c9ced4)", "--stepper-solid-ink": "#0a0b0c",
            "--stepper-ink": "#ecedef", "--stepper-muted": "#9aa0a6", fontFamily: "var(--font-sans)" }}>
          <Step><h3 className="font-display text-xl">Pick a piece</h3><p className="mt-2 text-sm text-fog">Browse the shop or a collection and open the one you like.</p></Step>
          <Step><h3 className="font-display text-xl">Choose size and colour</h3><p className="mt-2 text-sm text-fog">Check the size chart on the product page if you're between sizes.</p></Step>
          <Step><h3 className="font-display text-xl">Pay your way</h3><p className="mt-2 text-sm text-fog">Cash on delivery or bKash. The options for your district show at checkout.</p></Step>
          <Step><h3 className="font-display text-xl">Track it</h3><p className="mt-2 text-sm text-fog">Every order gets a private tracking page. Delivery to all 64 districts.</p></Step>
        </Stepper>
      </section>
      <section className="text-center pt-24 md:pt-32 px-5">
        <Ornament name="divider" className="mx-auto h-12 md:h-16 w-auto" />
        <p className="gothic chrome text-6xl md:text-8xl mt-6">Stay strange</p>
        <Link to="/shop" className="btn-chrome mt-8 px-8 min-h-[52px] gap-2.5">Shop the collection <ArrowRight className="w-4 h-4" aria-hidden /></Link>
      </section>
    </>
  );
}

function Channel({ href, ornament, title, sub, action, external = true }) {
  return (
    <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="group block border line p-6 md:p-8 hover:border-white/40 transition-colors">
      <div className="h-16 md:h-20 flex items-center"><Ornament name={ornament} className="h-full w-auto" /></div>
      <h2 className="font-display text-2xl mt-5">{title}</h2>
      <p className="mt-2 text-sm text-fog break-words">{sub}</p>
      <span className="eyebrow !text-bone !text-xs inline-flex items-center gap-2 mt-6">{action}<ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" aria-hidden /></span>
    </a>
  );
}

export function Contact() {
  const { general, policies } = useSettings();
  const { instagram, phone, whatsapp, support_hours, email } = general;
  usePageTitle("Contact | Streetify");
  const hours = support_hours ? support_hours.replace(/\.$/, "").toLowerCase() : "every day";
  return (
    <>
      <PageHero label="Contact" title="Talk to us" lead={`Orders, sizing, payments, custom prints. WhatsApp is the fastest way to reach us. We reply ${hours}.`} />
      <section className="relative isolate mx-auto max-w-[1440px] px-5 md:px-10 pt-12 md:pt-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        <SmokeShader className="-z-10 [mask-image:radial-gradient(ellipse_at_center,#000,transparent_70%)]" opacity={0.3} />
        {whatsapp && <Channel href={`https://wa.me/${whatsapp}`} ornament="chain-cross" title="WhatsApp" sub="Fastest for order questions." action="Open chat" />}
        {instagram && <Channel href={`https://instagram.com/${instagram}`} ornament="chrome-star" title="Instagram" sub={`@${instagram}`} action="Send a DM" />}
        {phone && <Channel href={`tel:+88${phone}`} ornament="cross-b" title="Phone" sub={phone} action="Call" external={false} />}
        {email && <Channel href={`mailto:${email}`} ornament="star-eye" title="Email" sub={email} action="Write" external={false} />}
      </section>
      <section className="mx-auto max-w-[1440px] px-5 md:px-10 pt-4 md:pt-5 grid md:grid-cols-3 gap-4 md:gap-5">
        <div className="border line p-6"><p className="eyebrow !text-xs">Delivery</p><p className="font-display text-lg mt-2">All 64 districts in Bangladesh</p></div>
        <div className="border line p-6"><p className="eyebrow !text-xs">Payment</p><p className="font-display text-lg mt-2">bKash · Cash on delivery</p></div>
        <Link to="/track" className="border line p-6 hover:border-white/40 transition-colors">
          <p className="eyebrow !text-xs">Already ordered?</p>
          <p className="font-display text-lg mt-2 inline-flex items-center gap-2">Track your order <ArrowRight className="w-4 h-4" aria-hidden /></p>
        </Link>
      </section>
      {[policies.orders, policies.shipping, policies.returns].some(Boolean) && (
        <Body>
          <h2 className="font-display text-3xl">Orders, delivery <span className="accent chrome text-[1.12em]">and returns</span></h2>
          <dl className="mt-6 border-b line">
            {[["Orders", policies.orders], ["Delivery", policies.shipping], ["Returns", policies.returns]].filter(([, t]) => t).map(([k, t]) => (
              <div key={k} className="border-t line py-5"><dt className="font-display text-lg">{k}</dt><dd className="mt-2 text-fog leading-relaxed max-w-[60ch]">{t}</dd></div>
            ))}
          </dl>
        </Body>
      )}
    </>
  );
}

function Legal({ title, updated, sections }) {
  usePageTitle(`${title} | Streetify`);
  return (
    <>
      <PageHero title={title} lead={`Last updated ${updated}.`} size="text-[14vw] md:text-[96px]" />
      <Body>
        <div className="space-y-10">
          {sections.map(([h, ...ps]) => (
            <section key={h} className="border-t line pt-8">
              <h2 className="font-display text-2xl">{h}</h2>
              {ps.map((p, i) => <p key={i} className="mt-4 text-fog leading-relaxed max-w-[65ch]">{p}</p>)}
            </section>
          ))}
        </div>
      </Body>
    </>
  );
}

export function Privacy() {
  const { general } = useSettings();
  return (
    <Legal title="Privacy policy" updated="1 December 2026" sections={[
      ["What we collect", "When you order, we collect your name, phone number, delivery address and district, and optionally your email and Instagram username. If you pay manually we store the transaction ID you enter. If you pay through bKash, bKash processes the payment and sends us the transaction ID and amount; we never see your bKash PIN or account details."],
      ["Why we use it", "To confirm, pack and deliver your order, to send you order updates by SMS or email, and to answer your questions. We share your name, phone, address and cash-on-delivery amount with our courier, Steadfast, so they can deliver the parcel."],
      ["Cookies and storage", "The store keeps your bag in your browser's local storage so it's still there when you come back. We don't use advertising or analytics cookies, and we don't sell or rent your information to anyone."],
      ["How long we keep it", "Order records are kept for as long as we need them for accounting, returns and disputes, and then deleted."],
      ["Your choices", `You can ask us to show, correct or delete the information we hold about you. Message us on WhatsApp at ${general.phone} or through the contact page.`],
    ]} />
  );
}

export function Terms() {
  const { general, policies } = useSettings();
  return (
    <Legal title="Terms and conditions" updated="1 December 2026" sections={[
      ["Orders", `Placing an order is an offer to buy. We confirm it by phone, SMS or email. ${policies.orders || "Orders cannot be cancelled once confirmed."}`],
      ["Prices and payment", "Prices are in Bangladeshi taka (৳) and include VAT where applicable. Depending on the payment option you choose, you pay in full, pay an advance, or pay on delivery. Advance payments are verified before an order is confirmed."],
      ["Delivery", `${policies.shipping || "Delivery charges are shown at checkout."} Delivery times are estimates from our courier and can change during holidays or bad weather.`],
      ["Returns", policies.returns || "Returns are accepted only if the item is damaged and reported to the delivery agent on arrival."],
      ["Contact", `Questions about these terms: WhatsApp ${general.phone}.`],
    ]} />
  );
}

export function NotFound() {
  usePageTitle("Page not found | Streetify");
  return (
    <section className="relative overflow-hidden min-h-[calc(86vh/var(--z,1))] text-center px-5 pt-[130px] md:pt-[170px]">
      <SpiralShader />
      <Float className="relative"><Ornament name="eye-horn" className="mx-auto h-40 md:h-56 w-auto opacity-80" /></Float>
      <h1 className="relative gothic text-[20vw] md:text-[110px] leading-none mt-2"><GlitchText className="chrome">Lost soul</GlitchText></h1>
      <p className="relative font-display text-xl md:text-2xl mt-4">This page doesn't exist</p>
      <p className="mt-2 text-fog">The link may be old, or the product may have been removed.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/shop" className="btn-chrome px-8 min-h-12">Browse the shop</Link>
        <Link to="/track" className="btn-ghost px-8 min-h-12">Track an order</Link>
      </div>
      <Ornament name="chain-cross" className="hidden md:block absolute left-[16%] bottom-[8%] h-32 w-auto -rotate-[10deg] opacity-85" />
      <Ornament name="bat-heart" className="hidden md:block absolute right-[16%] bottom-[8%] h-32 w-auto rotate-[10deg] opacity-85" />
    </section>
  );
}
