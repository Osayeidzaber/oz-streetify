import json, os, runpy
here = os.path.dirname(os.path.abspath(__file__))
G = runpy.run_path(os.path.join(here, "gen3.py"))
os.chdir(os.path.join(here, "design", "project"))
HEAD, FOOT, ROOT, P, O, O2, S, TEE, HOOD, LOGO, LINE = (G[k] for k in ("HEAD", "FOOT", "ROOT", "P", "O", "O2", "S", "TEE", "HOOD", "LOGO", "LINE"))
ic, img, o2, st, mhead, mh2 = G["ic"], G["img"], G["o2"], G["st"], G["mhead"], G["mh2"]
header = runpy.run_path(os.path.join(here, "gen.py"))["header"]
MROOT = G["MROOT"]
BIG = "/_blob/687171c5be26ff04763184df46c3396a"
SIL = "background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c"
def h(a, b, size): return f'<h1 class="cz" style="margin:0;font-size:{size}px;line-height:1.05">{a} <span class="it chrome" style="font-size:{int(size*1.12)}px">{b}</span></h1>'
def field(label, val="", tall=False, ph=""):
    v = f'<span style="color:#ecedef">{val}</span>' if val else f'<span style="color:#5f646a">{ph}</span>'
    return f'<label style="display:block"><span class="mono" style="display:block;font-size:9px;margin-bottom:8px">{label}</span><span style="display:flex;align-items:{"flex-start" if tall else "center"};min-height:{96 if tall else 50}px;padding:{14 if tall else 0}px 16px;border:{LINE};font-size:15px">{v}</span></label>'
def opt(title, sub, on=False):
    dot = f'<span style="width:18px;height:18px;border-radius:50%;border:1.5px solid #d9dde1;display:inline-flex;align-items:center;justify-content:center">{"<span style=&quot;width:8px;height:8px;border-radius:50%;background:#ecedef&quot;></span>" if on else ""}</span>'
    dot = dot.replace("&quot;", '"')
    return f'<div style="display:grid;grid-template-columns:24px minmax(0,1fr);gap:14px;align-items:start;padding:18px;border:1px solid {"#d9dde1" if on else "rgba(220,225,230,.14)"};{"background:rgba(255,255,255,.03)" if on else ""}">{dot}<div><p class="cz" style="margin:0;font-size:16px">{title}</p><p style="margin:6px 0 0;font-size:13px;color:#9aa0a6;line-height:1.5">{sub}</p></div></div>'
def step(n, t, on):
    return f'<span class="mono" style="display:inline-flex;align-items:center;gap:10px;font-size:10px;color:{"#ecedef" if on else "#5f646a"}"><span style="width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;{SIL if on else "border:1px solid #3a3d41"};letter-spacing:0">{n}</span>{t}</span>'
k, n, pr, g, src = P[1]
line_item = lambda p, q="1": f'<div style="display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:14px;align-items:center;padding:14px 0;border-bottom:{LINE}"><img src="{p[4]}" alt="" style="width:72px;height:90px;object-fit:cover;border:{LINE}"><div><p class="cz" style="margin:0;font-size:14px;line-height:1.3">{p[1]}</p><p class="mono" style="margin:6px 0 0;font-size:9px">Gray · M · Qty {q}</p></div><span style="font-size:14px">{p[2]}</span></div>'
summary = f'''<aside style="border:{LINE};padding:28px;position:relative;background:rgba(10,11,12,.6)">
<img class="orn" src="{O2['drape']}" alt="" style="position:absolute;left:50%;top:-22px;transform:translateX(-50%);height:44px">
<p class="mono" style="margin:0 0 6px;color:#ecedef">Your order · 2 pieces</p>{line_item(P[1])}{line_item(P[2])}
<div style="display:flex;gap:8px;margin-top:18px"><span style="flex:1;display:flex;align-items:center;min-height:48px;padding:0 14px;border:{LINE};font-size:13px;color:#5f646a" class="mono">Enter code</span><button class="mono" style="min-height:48px;padding:0 18px;border-radius:999px;border:1px solid #d9dde1;background:none;color:#ecedef;font-size:10px">Apply</button></div>
<div style="margin-top:20px;font-size:14px;display:grid;gap:10px"><div style="display:flex;justify-content:space-between"><span style="color:#9aa0a6">Subtotal</span><span>৳4,780</span></div><div style="display:flex;justify-content:space-between"><span style="color:#9aa0a6">Delivery · your district</span><span>[rate]</span></div></div>
<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:16px;padding-top:16px;border-top:{LINE}"><span class="cz" style="font-size:18px">Total</span><span class="cz chrome" style="font-size:30px">৳4,780+</span></div>
<div style="display:grid;gap:6px;margin-top:12px;font-size:13px"><div style="display:flex;justify-content:space-between"><span class="mono" style="font-size:9px">Pay now</span><span>[delivery charge]</span></div><div style="display:flex;justify-content:space-between"><span class="mono" style="font-size:9px">On delivery</span><span>৳4,780</span></div></div>
<button class="mono" style="width:100%;margin-top:22px;min-height:56px;border-radius:999px;border:0;{SIL};font-size:11px">Place order</button>
<p style="margin:12px 0 0;text-align:center;font-size:12px;color:#9aa0a6">Prices and stock are checked again when you place the order.</p></aside>'''

checkout = HEAD % "Streetify — checkout" + ROOT % (1440, 1800) + header("Shop") + f'''
<section style="position:relative;padding:160px 40px 0;text-align:center">
{img('crossT', 120, 'position:absolute;left:150px;top:150px;opacity:.35')}{img('crossT', 120, 'position:absolute;right:150px;top:150px;opacity:.35')}
<p class="goth chrome" style="margin:0;font-size:120px;line-height:1">Checkout</p>
<div style="display:flex;justify-content:center;gap:34px;margin-top:22px">{step(1,'Details',True)}{step(2,'Delivery',True)}{step(3,'Payment',False)}</div></section>
<section style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:60px;padding:60px 40px 0;align-items:start">
<div>
<div style="display:flex;align-items:center;gap:14px">{img('cross',34)}<h2 class="cz" style="margin:0;font-size:28px">Who's it <span class="it chrome" style="font-size:32px">for</span></h2></div>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:22px">{field('Full name','Tanvir Ahmed')}{field('Phone number','',ph='01XXXXXXXXX')}{field('Instagram username (optional)','',ph='@yourhandle')}{field('Email (optional, for order updates)','',ph='you@email.com')}</div>
<div style="display:flex;align-items:center;gap:14px;margin-top:46px">{img('cross',34)}<h2 class="cz" style="margin:0;font-size:28px">Where it <span class="it chrome" style="font-size:32px">goes</span></h2></div>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:22px">{field('District or city','Dhaka')}<div></div></div>
<div style="margin-top:18px">{field('Full delivery address','',True,'House, road, area, landmark')}</div>
<div style="display:flex;align-items:center;gap:14px;margin-top:46px">{img('cross',34)}<h2 class="cz" style="margin:0;font-size:28px">How you <span class="it chrome" style="font-size:32px">pay</span></h2></div>
<div style="display:grid;gap:12px;margin-top:22px">{opt('Pay delivery charge now','Pay the delivery charge by bKash, the rest in cash on delivery.',True)}{opt('Pay everything now','bKash for the full amount. Nothing to pay on delivery.')}{opt('Pay everything on delivery','Cash on delivery, where your district allows it.')}</div>
<div style="margin-top:22px;border:{LINE};padding:22px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px">
<div><p class="cz" style="margin:0;font-size:16px">Pay securely online</p><p style="margin:6px 0 0;font-size:13px;color:#9aa0a6">bKash checkout, marked paid automatically.</p></div>
<div style="border-left:{LINE};padding-left:18px"><p class="cz" style="margin:0;font-size:16px">Send money</p><p style="margin:6px 0 0;font-size:13px;color:#9aa0a6">Send to our bKash number, then enter the Transaction ID.</p></div></div>
<div style="margin-top:18px">{field('Transaction ID','',ph='e.g. 8N7K3AB2Q1')}</div>
<div style="margin-top:18px">{field('Notes (optional)','',True,'Anything we should know')}</div>
</div>{summary}</section></div>''' + FOOT % (1440, 1800)
open('Checkout.dc.html', 'w', encoding='utf8').write(checkout)

# order tracking (private order page)
stages = [("Placed", True), ("Confirmed", True), ("Packed", True), ("With courier", True), ("Out for delivery", False), ("Delivered", False)]
track = ''.join(f'<div style="position:relative;text-align:center"><span style="display:inline-flex;width:34px;height:34px;border-radius:50%;align-items:center;justify-content:center;{SIL if on else "border:1px solid #3a3d41;background:#0a0b0c"}">{"" if not on else ic("rr",14)}</span><p class="mono" style="margin:12px 0 0;font-size:9px;color:{"#ecedef" if on else "#5f646a"}">{t}</p></div>' for t, on in stages)
order = HEAD % "Streetify — order tracking" + ROOT % (1440, 1500) + header("Track order") + f'''
<section style="position:relative;padding:160px 40px 0;text-align:center">
<img class="orn" src="{O2['stareye']}" alt="" style="position:absolute;left:50%;top:130px;transform:translateX(-50%);height:220px;opacity:.12">
<p class="mono" style="margin:0">Order SFY-[number]</p>
<p class="goth chrome" style="margin:10px 0 0;font-size:110px;line-height:1">On its way</p>
<p style="margin:14px 0 0;font-size:15px;color:#9aa0a6">This page updates itself as the courier scans your parcel.</p></section>
<section style="margin:50px 120px 0;position:relative"><div style="position:absolute;left:8%;right:8%;top:17px;height:1px;background:linear-gradient(90deg,#d9dde1 60%,#3a3d41 60%)"></div>
<div style="position:relative;display:grid;grid-template-columns:repeat(6,minmax(0,1fr))">{track}</div></section>
<section style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:60px;padding:70px 40px 0">
<div style="border:{LINE};padding:28px"><div style="display:flex;align-items:center;gap:12px">{img('cross',30)}<h2 class="cz" style="margin:0;font-size:24px">Delivery</h2></div>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;margin-top:20px;font-size:14px">
<div><p class="mono" style="margin:0 0 6px;font-size:9px">Courier</p><p style="margin:0">Steadfast · [tracking code]</p></div><div><p class="mono" style="margin:0 0 6px;font-size:9px">Deliver to</p><p style="margin:0">[name], [district]</p></div>
<div><p class="mono" style="margin:0 0 6px;font-size:9px">Payment</p><p style="margin:0">Delivery charge paid · rest on delivery</p></div><div><p class="mono" style="margin:0 0 6px;font-size:9px">Last update</p><p style="margin:0">[time]</p></div></div>
<a href="#" class="mono" style="display:inline-flex;align-items:center;gap:10px;margin-top:26px;min-height:48px;padding:0 24px;border-radius:999px;border:1px solid #d9dde1;color:#ecedef;font-size:10px;text-decoration:none">Message us about this order</a></div>
<aside style="border:{LINE};padding:28px">{line_item(P[1])}{line_item(P[2])}
<div style="margin-top:18px;display:grid;gap:10px;font-size:14px"><div style="display:flex;justify-content:space-between"><span style="color:#9aa0a6">Subtotal</span><span>৳4,780</span></div><div style="display:flex;justify-content:space-between"><span style="color:#9aa0a6">Paid</span><span>[amount]</span></div>
<div style="display:flex;justify-content:space-between;padding-top:12px;border-top:{LINE}"><span class="cz" style="font-size:17px">Due on delivery</span><span class="cz chrome" style="font-size:24px">[amount]</span></div></div>
<a href="#" class="mono" style="display:flex;justify-content:center;align-items:center;margin-top:22px;min-height:50px;border-radius:999px;{SIL};font-size:10px;text-decoration:none">Keep shopping</a></aside></section></div>''' + FOOT % (1440, 1500)
open('Order.dc.html', 'w', encoding='utf8').write(order)

# track lookup
lookup = HEAD % "Streetify — track your order" + ROOT % (1440, 900) + header("Track order") + f'''
<section style="position:relative;padding:190px 40px 0;text-align:center">
{st('kuromi', 170, 220, 260, -10, .9)}{st('melody', 170, 1060, 270, 8, .9)}
{img('crown', 60, 'display:block;margin:0 auto 10px')}
<p class="goth chrome" style="margin:0;font-size:110px;line-height:1">Track your order</p>
<p style="margin:16px auto 0;max-width:46ch;font-size:15px;color:#9aa0a6;line-height:1.6">Enter your order number and the phone number you ordered with.</p>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr)) auto;gap:12px;max-width:760px;margin:34px auto 0;text-align:left">{field('Order number','',ph='SFY-0000')}{field('Phone number','',ph='01XXXXXXXXX')}<button class="mono" style="align-self:end;min-height:50px;padding:0 30px;border-radius:999px;border:0;{SIL};font-size:10px">Track</button></div>
</section></div>''' + FOOT % (1440, 900)
open('Track.dc.html', 'w', encoding='utf8').write(lookup)

# about
about = HEAD % "Streetify — about" + ROOT % (1440, 1800) + header("Home") + f'''
<section style="position:relative;height:760px">
<img class="orn" src="{O2['sword']}" alt="" style="position:absolute;left:50%;top:130px;transform:translateX(-50%);height:620px;opacity:.5">
<p class="mono" style="position:absolute;left:0;right:0;top:170px;text-align:center;margin:0">About</p>
<p class="goth chrome" style="position:absolute;left:0;right:0;top:300px;text-align:center;margin:0;font-size:170px;line-height:1">Streetify</p>
<p class="cz" style="position:absolute;left:0;right:0;top:520px;text-align:center;margin:0;font-size:30px;font-weight:500">Made in Dhaka. <span class="it chrome" style="font-size:34px">Worn everywhere.</span></p>
</section>
<section style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:80px;padding:40px 120px 0;align-items:center">
<div style="border:1px solid #d9dde1;padding:12px"><img src="{P[1][4]}" alt="Ruby Red Cross Set" style="display:block;width:100%;aspect-ratio:4/5;object-fit:cover"></div>
<div>{h('Heavyweight', 'on purpose.', 52)}
<p style="margin:24px 0 0;font-size:17px;line-height:1.75;color:#9aa0a6">[Your story, in your own words: who started Streetify, why heavyweight, why small runs.]</p>
<p style="margin:16px 0 0;font-size:17px;line-height:1.75;color:#9aa0a6">250+ GSM tees and 600+ GSM pants, pre-shrunk and DTF printed, shipped to all 64 districts.</p>
<div style="display:flex;gap:18px;margin-top:34px;align-items:center">{o2('barb',80)}{o2('chain',90)}{o2('bat',80)}</div></div></section>
<section style="padding:120px 40px 0;text-align:center">{img('div',70,'display:block;margin:0 auto')}
<p class="goth chrome" style="margin:30px 0 0;font-size:80px">Stay strange</p>
<a href="#" class="mono" style="display:inline-flex;align-items:center;gap:10px;margin-top:26px;min-height:52px;padding:0 32px;border-radius:999px;{SIL};font-size:11px;text-decoration:none">Shop the collection {ic('r',16)}</a></section></div>''' + FOOT % (1440, 1800)
open('About.dc.html', 'w', encoding='utf8').write(about)

# contact
def ch(o, t, sub, act):
    return f'<a href="#" style="display:block;text-decoration:none;border:{LINE};padding:30px;position:relative"><div style="height:90px;display:flex;align-items:center">{o}</div><p class="cz" style="margin:20px 0 0;font-size:24px">{t}</p><p style="margin:8px 0 0;font-size:14px;color:#9aa0a6;line-height:1.6">{sub}</p><span class="mono" style="display:inline-flex;align-items:center;gap:8px;margin-top:22px;font-size:10px;color:#ecedef">{act} {ic("r",14)}</span></a>'
contact = HEAD % "Streetify — contact" + ROOT % (1440, 1300) + header("Home") + f'''
<section style="position:relative;padding:170px 40px 0;text-align:center">
{img('crossT', 150, 'position:absolute;left:160px;top:150px;opacity:.35')}{img('crossT', 150, 'position:absolute;right:160px;top:150px;opacity:.35')}
<p class="mono" style="margin:0">Contact</p><p class="goth chrome" style="margin:10px 0 0;font-size:120px;line-height:1">Talk to us</p>
<p style="margin:14px 0 0;font-size:15px;color:#9aa0a6">Orders, sizing, payments, custom prints. Replies [support hours].</p></section>
<section style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;padding:60px 40px 0">
{ch(o2('star',80),'Instagram','@streetify.shop.bd','Send a DM')}{ch(o2('chain2',90),'WhatsApp','Fastest for order questions.','Open chat')}{ch(o2('crossb',90),'Phone','[phone number]','Call')}{ch(o2('stareye',60),'Email','[email]','Write')}</section>
<section style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;padding:20px 40px 0">
<div style="border:{LINE};padding:26px"><p class="mono" style="margin:0 0 8px;font-size:9px">Delivery</p><p class="cz" style="margin:0;font-size:18px">All 64 districts in Bangladesh</p></div>
<div style="border:{LINE};padding:26px"><p class="mono" style="margin:0 0 8px;font-size:9px">Payment</p><p class="cz" style="margin:0;font-size:18px">bKash · Cash on delivery</p></div>
<a href="#" style="border:{LINE};padding:26px;text-decoration:none"><p class="mono" style="margin:0 0 8px;font-size:9px">Already ordered?</p><p class="cz" style="margin:0;font-size:18px">Track your order →</p></a></section></div>''' + FOOT % (1440, 1300)
open('Contact.dc.html', 'w', encoding='utf8').write(contact)

# 404
nf = HEAD % "Streetify — page not found" + ROOT % (1440, 900) + header("Home") + f'''
<section style="position:relative;padding:180px 40px 0;text-align:center">
<img class="orn" src="{O2['eye']}" alt="" style="display:block;margin:0 auto;height:230px;opacity:.75">
<p class="goth chrome" style="margin:10px 0 0;font-size:110px;line-height:1">Lost soul</p>
<p class="cz" style="margin:14px 0 0;font-size:22px">This page doesn't exist</p>
<p style="margin:8px 0 0;font-size:15px;color:#9aa0a6">The link may be old, or the product may have been removed.</p>
<div style="display:flex;justify-content:center;gap:12px;margin-top:28px"><a href="#" class="mono" style="display:inline-flex;align-items:center;min-height:50px;padding:0 28px;border-radius:999px;{SIL};font-size:10px;text-decoration:none">Browse the shop</a><a href="#" class="mono" style="display:inline-flex;align-items:center;min-height:50px;padding:0 28px;border-radius:999px;border:1px solid #d9dde1;color:#ecedef;font-size:10px;text-decoration:none">Track an order</a></div>
{st('kuromi3',130,240,560,-10,.85)}{st('badtz',130,1080,560,10,.85)}</section></div>''' + FOOT % (1440, 900)
open('NotFound.dc.html', 'w', encoding='utf8').write(nf)

# bag drawer (desktop, over the homepage) + phone menu
bag = HEAD % "Streetify — bag drawer" + ROOT % (1440, 900) + f'''
<div style="position:absolute;inset:0;background:rgba(3,3,4,.72)"></div>
<aside aria-label="Your bag" style="position:absolute;right:0;top:0;bottom:0;width:460px;background:#0a0b0c;border-left:{LINE};display:flex;flex-direction:column">
<div style="padding:26px 28px;border-bottom:{LINE};display:flex;justify-content:space-between;align-items:center"><div><p class="mono" style="margin:0;font-size:9px">Your bag</p><p class="goth chrome" style="margin:4px 0 0;font-size:46px;line-height:1">2 pieces</p></div><button aria-label="Close bag" style="width:44px;height:44px;border-radius:50%;border:{LINE};background:none;color:#ecedef">✕</button></div>
<div style="flex:1;padding:6px 28px">{line_item(P[1])}{line_item(P[2])}
<div style="text-align:center;margin-top:40px">{o2('barb',110)}</div></div>
<div style="padding:24px 28px;border-top:{LINE}"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="mono">Subtotal</span><span class="cz chrome" style="font-size:28px">৳4,780</span></div>
<p style="margin:8px 0 0;font-size:12px;color:#9aa0a6">Delivery and discounts are worked out at checkout.</p>
<button class="mono" style="width:100%;margin-top:18px;min-height:56px;border-radius:999px;border:0;{SIL};font-size:11px">Checkout</button></div></aside></div>''' + FOOT % (1440, 900)
open('BagDrawer.dc.html', 'w', encoding='utf8').write(bag)

menu = HEAD % "Streetify — phone menu" + MROOT % 844 + f'''
<div style="position:relative;min-height:844px;padding:0 22px">
<div style="height:64px;display:flex;justify-content:space-between;align-items:center"><img src="{LOGO}" alt="Streetify" style="height:30px"><button aria-label="Close menu" style="width:44px;height:44px;border-radius:50%;border:{LINE};background:none;color:#ecedef">✕</button></div>
<nav style="margin-top:40px;display:grid;gap:6px">
{''.join(f'<a href="#" style="display:flex;align-items:center;gap:14px;min-height:64px;border-bottom:{LINE};text-decoration:none"><img src="{O["cross"]}" alt="" style="height:26px;opacity:{1 if i==0 else .35}"><span class="goth chrome" style="font-size:44px;line-height:1">{t}</span></a>' for i, t in enumerate(["Home", "Shop", "Collections", "Track order", "About", "Contact"]))}
</nav>
<div style="position:absolute;left:22px;right:22px;bottom:30px"><p class="mono" style="margin:0 0 12px;font-size:9px">Message us</p><a href="#" class="mono" style="display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:999px;border:1px solid #d9dde1;color:#ecedef;font-size:10px;text-decoration:none">@streetify.shop.bd</a></div>
{st('kuromi2',110,250,520,8,.5)}
</div></div>''' + FOOT % (390, 844)
open('MobileMenu.dc.html', 'w', encoding='utf8').write(menu)

mco = HEAD % "Streetify — checkout on phone" + MROOT % 2150 + mhead() + f'''
<section style="padding:30px 18px 0;text-align:center"><p class="goth chrome" style="margin:0;font-size:64px;line-height:1">Checkout</p>
<div style="display:flex;justify-content:center;gap:14px;margin-top:16px">{step(1,'Details',True)}{step(2,'Delivery',True)}{step(3,'Pay',False)}</div></section>
<details open style="margin:24px 18px 0;border:{LINE};padding:16px"><summary class="mono" style="font-size:10px;color:#ecedef;display:flex;justify-content:space-between">Order · 2 pieces <span>৳4,780</span></summary>{line_item(P[1])}{line_item(P[2])}</details>
<section style="padding:30px 18px 0;display:grid;gap:16px">{mh2("Who's it", 'for', 24)}{field('Full name','Tanvir Ahmed')}{field('Phone number','',ph='01XXXXXXXXX')}{field('Instagram (optional)','',ph='@yourhandle')}
<div style="margin-top:14px">{mh2('Where it', 'goes', 24)}</div>{field('District or city','Dhaka')}{field('Full delivery address','',True,'House, road, area, landmark')}
<div style="margin-top:14px">{mh2('How you', 'pay', 24)}</div>{opt('Pay delivery charge now','bKash now, the rest on delivery.',True)}{opt('Pay everything now','Nothing to pay on delivery.')}{opt('Pay everything on delivery','Where your district allows it.')}{field('Transaction ID','',ph='e.g. 8N7K3AB2Q1')}</section>
<section style="margin:26px 18px 0;padding-top:16px;border-top:{LINE};display:grid;gap:8px;font-size:14px"><div style="display:flex;justify-content:space-between"><span style="color:#9aa0a6">Subtotal</span><span>৳4,780</span></div><div style="display:flex;justify-content:space-between"><span style="color:#9aa0a6">Delivery</span><span>[rate]</span></div><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="cz" style="font-size:17px">Total</span><span class="cz chrome" style="font-size:26px">৳4,780+</span></div></section>
<div style="height:110px"></div>
<div style="position:sticky;bottom:0;padding:12px 18px 18px;background:linear-gradient(#03030300,#030303 30%)"><button class="mono" style="width:100%;min-height:56px;border-radius:999px;border:0;{SIL};font-size:11px">Place order</button></div>
</div>''' + FOOT % (390, 2150)
open('MobileCheckout.dc.html', 'w', encoding='utf8').write(mco)

c = json.load(open('canvas.json', encoding='utf8'))
B = c['boards']; y = 5500
row = [("Checkout.dc.html", 1440, 1800, "Checkout"), ("Order.dc.html", 1440, 1500, "Order tracking"), ("Track.dc.html", 1440, 900, "Track lookup"),
       ("About.dc.html", 1440, 1800, "About"), ("Contact.dc.html", 1440, 1300, "Contact"), ("NotFound.dc.html", 1440, 900, "404"),
       ("BagDrawer.dc.html", 1440, 900, "Bag drawer"), ("MobileMenu.dc.html", 390, 844, "Phone menu"), ("MobileCheckout.dc.html", 390, 2150, "Checkout — phone")]
x = 0
for f, w, hh, t in row:
    B[f] = {"x": x, "y": y, "w": w, "h": hh, "title": t}; x += w + 80
    if f not in c['order']: c['order'].append(f)
c['notes']['t2'] = {"x": 0, "y": y - 260, "text": "Every other page", "kind": "title1", "maxW": x}
c['notes']['t1']['text'] = "Streetify — homepage, collection, product"
json.dump(c, open('canvas.json', 'w', encoding='utf8'), ensure_ascii=False)
print("done4")
