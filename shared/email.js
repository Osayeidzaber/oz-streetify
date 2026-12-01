// Branded HTML order emails, shared by the server (real sends) and the admin
// (live preview). Email clients only support inline styles and tables, so the
// storefront's look (dark chrome, Cinzel display, mono eyebrows) is rebuilt
// here with safe markup. No external CSS, no scripts.

export const EMAIL_EVENTS = ["placed", "confirmed", "shipped", "delivered", "cancelled"];

const HEADINGS = {
  placed: ["Order received", "You're", "in."],
  confirmed: ["Order confirmed", "Locked", "in."],
  shipped: ["On the way", "It's", "moving."],
  delivered: ["Delivered", "Enjoy the", "fit."],
  cancelled: ["Order cancelled", "Order", "cancelled."],
};
const SUBJECTS = {
  placed: "We got your order #{number}",
  confirmed: "Order #{number} is confirmed",
  shipped: "Order #{number} is on the way",
  delivered: "Order #{number} was delivered",
  cancelled: "Order #{number} was cancelled",
};
const STEPS = ["Placed", "Confirmed", "With courier", "Delivered"];
const STEP_FOR = { placed: 0, confirmed: 1, shipped: 2, delivered: 3, cancelled: -1 };

const tk = (n) => `৳${Math.round(n ?? 0).toLocaleString("en-US")}`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fillTemplate = (text, vars) => String(text ?? "").replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));

/** Variables available in message templates. */
export function emailVars(order, settings, base) {
  return {
    name: order.name?.split(" ")[0] ?? "",
    number: order.number,
    total: tk(order.total),
    due: tk(Math.max(0, order.total - (order.paid_amount ?? 0))),
    tracking: order.tracking_code ?? "",
    link: `${base}/order/${order.number}?key=${order.access_key ?? ""}`,
    store: settings?.general?.store_name ?? "Streetify",
    store_phone: settings?.general?.phone ?? "",
  };
}

/** Sample order for previews and test sends. */
export function sampleOrder() {
  return {
    number: 1042, name: "Rahim Uddin", phone: "01811111111", access_key: "preview",
    address: "House 12, Road 5, Dhanmondi", district: "Dhaka", zone_name: "Inside Dhaka",
    subtotal: 2580, discount_total: 258, shipping_total: 80, total: 2402, paid_amount: 697,
    tracking_code: "SFR8K2M91", discount_code: "DROP10",
    order_items: [
      { title: "Chrome Logo Tee", color: "Vintage Black", size: "L", qty: 1, line_total: 1290, image: "/brand/social-preview.png" },
      { title: "Chrome Logo Tee", color: "Bone", size: "XL", qty: 1, line_total: 1290, image: "/brand/social-preview.png" },
    ],
  };
}

/**
 * Build {subject, html, text} for an event.
 *   body: the editable message (already filled with variables)
 *   base: absolute site URL, used for the logo, product photos and links
 */
export function renderEmail({ event, order, settings, base, body }) {
  const vars = emailVars(order, settings, base);
  const [eyebrow, h1, h1b] = HEADINGS[event] ?? HEADINGS.placed;
  const subject = fillTemplate(SUBJECTS[event] ?? SUBJECTS.placed, vars);
  const g = settings?.general ?? {};
  // inboxes can't load localhost images: fall back to the live site for assets
  const assetBase = /localhost|127\.0\.0\.1/.test(base) ? "https://streetifybd.com" : base;
  const abs = (u) => (!u ? "" : /^https?:\/\//.test(u) ? u : `${assetBase}${u.startsWith("/") ? "" : "/"}${u}`);
  const due = Math.max(0, order.total - (order.paid_amount ?? 0));
  const step = STEP_FOR[event] ?? 0;
  const cancelled = event === "cancelled";
  const F_DISPLAY = "'Cinzel', Georgia, 'Times New Roman', serif";
  const F_BODY = "'Inter', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  const F_MONO = "'Space Grotesk', 'Courier New', monospace";

  // turn the raw tracking URL into a tidy link
  const bodyHtml = esc(body).split(esc(vars.link)).join(`<a href="${esc(vars.link)}" style="color:#F2F4F7;text-decoration:underline">your tracking page</a>`);

  const steps = cancelled ? "" : `
    <tr><td style="padding:0 32px 28px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
        ${STEPS.map((s, i) => `
          <td width="25%" style="padding:0 3px;vertical-align:top">
            <div style="height:3px;border-radius:2px;background:${i <= step ? "#E6E9ED" : "#24272D"}"></div>
            <p style="margin:8px 0 0;font:600 9px/1.3 ${F_MONO};letter-spacing:.18em;text-transform:uppercase;color:${i <= step ? "#E6E9ED" : "#5C616B"};text-align:center">${s}</p>
          </td>`).join("")}
      </tr></table>
    </td></tr>`;

  const items = (order.order_items ?? []).map((i) => `
    <tr>
      <td width="64" style="padding:12px 0;border-top:1px solid #1E2126;vertical-align:middle">
        ${i.image ? `<img src="${esc(abs(i.image))}" width="52" height="64" alt="" style="display:block;width:52px;height:64px;object-fit:cover;border-radius:8px;background:#16181C;border:1px solid #24272D">` : `<div style="width:52px;height:64px;border-radius:8px;background:#16181C;border:1px solid #24272D"></div>`}
      </td>
      <td style="padding:12px 12px;border-top:1px solid #1E2126;vertical-align:middle">
        <p style="margin:0;font:600 14px/1.35 ${F_BODY};color:#F2F4F7">${esc(i.title)}</p>
        <p style="margin:3px 0 0;font:500 10px/1.4 ${F_MONO};letter-spacing:.16em;text-transform:uppercase;color:#8B919B">${esc(i.color)} · ${esc(i.size)} · ×${i.qty}</p>
      </td>
      <td align="right" style="padding:12px 0;border-top:1px solid #1E2126;vertical-align:middle;font:600 14px ${F_MONO};color:#E6E9ED;white-space:nowrap">${tk(i.line_total)}</td>
    </tr>`).join("");

  const row = (k, v, strong) => `
    <tr>
      <td style="padding:4px 0;font:500 10px/1.6 ${F_MONO};letter-spacing:.18em;text-transform:uppercase;color:${strong ? "#F2F4F7" : "#8B919B"}">${k}</td>
      <td align="right" style="padding:4px 0;font:${strong ? 700 : 500} ${strong ? 16 : 13}px ${F_MONO};color:${strong ? "#FFFFFF" : "#C9CED6"}">${v}</td>
    </tr>`;

  const totals = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:6px;border-top:1px solid #1E2126;padding-top:10px">
      ${row("Subtotal", tk(order.subtotal))}
      ${order.discount_total ? row(`Discount${order.discount_code ? ` · ${esc(order.discount_code)}` : ""}`, `−${tk(order.discount_total)}`) : ""}
      ${row(`Delivery${order.zone_name ? ` · ${esc(order.zone_name)}` : ""}`, order.shipping_total ? tk(order.shipping_total) : "Free")}
      ${row("Total", tk(order.total), true)}
      ${!cancelled && order.paid_amount ? row("Paid", tk(order.paid_amount)) : ""}
      ${!cancelled && due > 0 ? row("Pay on delivery", tk(due)) : ""}
    </table>`;

  const tracking = order.tracking_code && (event === "shipped" || event === "delivered") ? `
    <tr><td style="padding:0 32px 24px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #2E3238;border-radius:12px;background:#121418">
        <tr><td style="padding:14px 16px">
          <p style="margin:0;font:500 10px/1.4 ${F_MONO};letter-spacing:.24em;text-transform:uppercase;color:#8B919B">Steadfast tracking</p>
          <p style="margin:6px 0 0;font:700 18px ${F_MONO};letter-spacing:.12em;color:#FFFFFF">${esc(order.tracking_code)}</p>
        </td></tr>
      </table>
    </td></tr>` : "";

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<title>${esc(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:#050607">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(body).slice(0, 140)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#050607;background-image:radial-gradient(900px 500px at 20% -10%,#26292d,#050607 60%)">
<tr><td align="center" style="padding:36px 14px">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px">
    <tr><td align="center" style="padding:0 0 26px">
      <a href="${esc(base)}" style="text-decoration:none"><img src="${esc(abs("/brand/logo.png"))}" width="64" height="64" alt="${esc(vars.store)}" style="display:block;width:64px;height:64px"></a>
      <p style="margin:10px 0 0;font:500 10px/1 ${F_MONO};letter-spacing:.32em;text-transform:uppercase;color:#8B919B">Est. 2025 · Bangladesh</p>
    </td></tr>

    <tr><td style="background:#0E0F12;border:1px solid #23262B;border-radius:18px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr><td style="padding:34px 32px 10px">
          <p style="margin:0;font:500 11px/1 ${F_MONO};letter-spacing:.3em;text-transform:uppercase;color:#9AA0AA">${eyebrow} · #${order.number}</p>
          <h1 style="margin:16px 0 0;font:700 40px/1 ${F_DISPLAY};letter-spacing:.02em;text-transform:uppercase;color:#F2F4F7">${h1} <span style="font-style:italic;color:#AEB4BD">${h1b}</span></h1>
        </td></tr>
        <tr><td style="padding:14px 32px 26px">
          <p style="margin:0;font:400 15px/1.65 ${F_BODY};color:#C9CED6;white-space:pre-line">${bodyHtml}</p>
        </td></tr>
        ${steps}
        ${tracking}
        <tr><td style="padding:0 32px 8px">
          <p style="margin:0 0 4px;font:500 10px/1 ${F_MONO};letter-spacing:.3em;text-transform:uppercase;color:#8B919B">Order summary</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${items}</table>
          ${totals}
        </td></tr>
        <tr><td style="padding:22px 32px 34px">
          <a href="${esc(vars.link)}" style="display:block;text-align:center;text-decoration:none;background:#E6E9ED;background-image:linear-gradient(180deg,#F4F6F8,#A9AEB4 55%,#5D6267);color:#0A0B0D;font:700 12px/1 ${F_BODY};letter-spacing:.14em;text-transform:uppercase;padding:17px 20px;border-radius:2px">${cancelled ? "View order" : "Track your order"} →</a>
          ${order.address ? `<p style="margin:16px 0 0;font:400 12px/1.6 ${F_BODY};color:#8B919B;text-align:center">Delivering to ${esc(order.name)} · ${esc(order.address)}, ${esc(order.district)}</p>` : ""}
        </td></tr>
      </table>
    </td></tr>

    <tr><td align="center" style="padding:26px 10px 0">
      <p style="margin:0;font:700 14px/1 ${F_DISPLAY};letter-spacing:.2em;text-transform:uppercase;color:#C9CED6">${esc(vars.store)}</p>
      <p style="margin:8px 0 0;font:400 12px/1.7 ${F_BODY};color:#7A808A">${esc(g.tagline || "Streetify your closet today.")}</p>
      <p style="margin:12px 0 0;font:500 11px/1.8 ${F_MONO};letter-spacing:.12em;color:#8B919B">
        ${g.instagram ? `<a href="https://instagram.com/${esc(g.instagram)}" style="color:#C9CED6;text-decoration:none">@${esc(g.instagram)}</a>` : ""}${g.instagram && g.phone ? " &nbsp;·&nbsp; " : ""}${g.phone ? `<a href="tel:${esc(g.phone)}" style="color:#C9CED6;text-decoration:none">${esc(g.phone)}</a>` : ""}
      </p>
      <p style="margin:14px 0 0;font:400 11px/1.6 ${F_BODY};color:#5C616B">You're getting this because you ordered from ${esc(vars.store)}.</p>
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;

  const text = `${subject}\n\n${body}\n\n${(order.order_items ?? []).map((i) => `${i.qty} × ${i.title} (${i.color} / ${i.size}) — ${tk(i.line_total)}`).join("\n")}\nTotal: ${tk(order.total)}${order.tracking_code ? `\nTracking: ${order.tracking_code}` : ""}\n\nTrack your order: ${vars.link}`;
  return { subject, html, text };
}
