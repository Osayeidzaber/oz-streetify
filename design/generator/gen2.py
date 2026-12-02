import json, os, runpy
here = os.path.dirname(os.path.abspath(__file__))
G = runpy.run_path(os.path.join(here, "gen.py"))  # rewrites D + phone, and gives shared helpers
os.chdir(os.path.join(here, "design", "project"))
HEAD, FOOT, ROOT, P, O, TEE, HOOD, LOGO = (G[k] for k in ("HEAD", "FOOT", "ROOT", "P", "O", "TEE", "HOOD", "LOGO"))
header, card, ic, heading, img = G["header"], G["card"], G["ic"], G["heading"], G["img"]
O2 = dict(barb="/_blob/c546299d98b9525792c3fa810d2eeda8", bat="/_blob/d736a28147b4dbfb5e0e5a44638c3ebc", chain="/_blob/cbb8fc93ea01e521c365ba0a8cb48456",
          chain2="/_blob/aac8fe06212edf122b2efb6fcf8e5929", star="/_blob/653479f9202d745f53b9209ccb4b13e8", crossb="/_blob/ffa14f51297c37d707c4992c59e806ab",
          drape="/_blob/4ceeba3bf2d277cbc1a52806c156d636", eye="/_blob/95c3d6e2db2bb59ccf85ea4368449ec9", spine="/_blob/dbc595a3eca3cdbe89fe35cf7626e3cf",
          stareye="/_blob/728fb88d916817f16a6ff8524194fcda", swirl="/_blob/13abaffc27096195cc569cea57727089", sword="/_blob/e7d0fc6ef2608a304ef3f576d8843753",
          window="/_blob/8a77e67f54d8c7e1846644aaf7a506f2", window2="/_blob/384c560149272885009aba08248121be")
def o2(k, h, extra=""): return f'<img class="orn" src="{O2[k]}" alt="" style="height:{h}px;{extra}">'
LINE = "1px solid rgba(220,225,230,.14)"
def chip(t, on=False):
    st = "background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c;border:1px solid #d9dde1" if on else f"color:#ecedef;border:{LINE}"
    return f'<button class="mono" style="min-height:40px;padding:0 18px;border-radius:999px;font-size:10px;{st};background-color:transparent">{t}</button>' if not on else f'<button class="mono" aria-pressed="true" style="min-height:40px;padding:0 18px;border-radius:999px;font-size:10px;{st}">{t}</button>'

# ---------- E: collection page ----------
def frame(p, sold=False):
    k, n, pr, g, src = p
    so = '<span class="mono" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(5,5,6,.6);color:#ecedef;font-size:12px">Sold out</span>' if sold else ''
    return f'''<a href="#" style="text-decoration:none;display:block"><div style="border:1px solid #d9dde1;padding:10px"><div style="position:relative;aspect-ratio:3/4;overflow:hidden"><img src="{src}" alt="{n}" style="width:100%;height:100%;object-fit:cover">{so}</div></div>
<p class="mono" style="margin:14px 0 0;font-size:10px">{k}</p><p class="cz" style="margin:8px 0 0;font-size:16px;line-height:1.25">{n}</p><p style="margin:6px 0 0;display:flex;justify-content:space-between;font-size:13px"><span>{pr}</span><span class="mono" style="font-size:10px">{g}</span></p></a>'''
grid = [frame(P[0]), frame(P[1]), frame(P[2]), frame(("Meme tees", "Meme Tee", "৳—", "", TEE)),
        frame(("Hoodies", "Hoodie", "৳—", "", HOOD), True), frame(P[1]), frame(P[0]), frame(P[2])]
e = HEAD % "Streetify — collection page" + ROOT % (1440, 2350) + header("Shop") + f'''
<section style="position:relative;text-align:center;padding:140px 40px 0">
<img class="orn" src="{O2['window']}" alt="" style="position:absolute;left:70px;top:110px;height:330px;opacity:.35">
<img class="orn" src="{O2['window2']}" alt="" style="position:absolute;right:70px;top:110px;height:330px;opacity:.35">
<p class="mono" style="margin:0">Collection</p>
<p class="goth chrome" style="margin:10px 0 0;font-size:200px;line-height:.95">Sets</p>
<div style="display:flex;justify-content:center;align-items:center;gap:18px;margin-top:6px">{img('moons',40)}<span class="mono" style="color:#ecedef">8 pieces · Hoodie + pants</span>{img('moons',40)}</div>
</section>
<section style="margin:56px 40px 0;padding:16px 0;border-top:{LINE};border-bottom:{LINE};display:flex;justify-content:space-between;align-items:center;gap:20px">
<div style="display:flex;gap:10px;flex-wrap:wrap">{chip('All',True)}{chip('Sets')}{chip('Hoodies')}{chip('Meme tees')}{chip('Long sleeves')}{chip('Baggy jeans')}</div>
<div style="display:flex;gap:10px">{chip('Size')}{chip('In stock')}{chip('Sort: Newest')}</div>
</section>
<section style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:48px 30px;padding:40px 40px 0">{''.join(grid)}</section>
<section style="text-align:center;padding:60px 0 0">{o2('drape',90,'display:block;margin:0 auto')}
<a href="#" class="mono" style="display:inline-flex;align-items:center;min-height:50px;padding:0 30px;margin-top:20px;border-radius:999px;border:1px solid #d9dde1;color:#ecedef;text-decoration:none;font-size:11px">Load more</a></section></div>''' + FOOT % (1440, 2350)
open('VariantB.dc.html', 'w', encoding='utf8').write(e)

# ---------- F: product page ----------
k, n, pr, g, src = P[1]
thumbs = ''.join(f'<button aria-label="Photo {i+1}" style="width:72px;height:90px;padding:0;border:1px solid {"#d9dde1" if i==0 else "rgba(220,225,230,.18)"};background:none;overflow:hidden"><img src="{s}" alt="" style="width:100%;height:100%;object-fit:cover;opacity:{1 if i==0 else .55}"></button>' for i, s in enumerate([src, P[2][4], HOOD, TEE]))
sizes = ''.join(f'<button class="mono" style="width:64px;height:48px;border-radius:999px;font-size:11px;{st}">{s}</button>' for s, st in [
    ("S", f"border:{LINE};color:#ecedef;background:none"), ("M", "border:1px solid #d9dde1;background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c"),
    ("L", f"border:{LINE};color:#ecedef;background:none"), ("XL", f"border:{LINE};color:#5f646a;background:none;text-decoration:line-through")])
def acc(t, body, open_=False):
    return f'''<div style="border-top:{LINE};padding:20px 0"><div style="display:flex;justify-content:space-between;align-items:center"><span class="cz" style="font-size:18px">{t}</span><span class="mono" style="color:#ecedef">{'—' if open_ else '+'}</span></div>{f'<p style="margin:12px 0 0;font-size:15px;line-height:1.7;color:#9aa0a6;max-width:56ch">{body}</p>' if open_ else ''}</div>'''
f = HEAD % "Streetify — product page" + ROOT % (1440, 3050) + header("Shop") + f'''
<section style="position:relative;height:900px">
<img class="orn" src="{O['oval']}" alt="" style="position:absolute;left:50%;top:110px;transform:translateX(-50%);height:760px;opacity:.22">
<img class="orn" src="{O2['sword']}" alt="" style="position:absolute;left:470px;top:120px;height:720px;opacity:.28">
<div style="position:absolute;left:50%;top:150px;transform:translateX(-50%);width:520px;height:650px;overflow:hidden;border:1px solid rgba(220,225,230,.2)"><img src="{src}" alt="{n}" style="width:100%;height:100%;object-fit:cover"></div>
<div style="position:absolute;left:50%;top:820px;transform:translateX(-50%);display:flex;gap:10px">{thumbs}</div>
<div style="position:absolute;left:40px;top:150px;width:340px"><p class="mono" style="margin:0"><a href="#" style="color:#9aa0a6;text-decoration:none">Shop</a> / <a href="#" style="color:#9aa0a6;text-decoration:none">Sets</a></p>
<h1 class="cz" style="margin:26px 0 0;font-size:56px;line-height:1.02">Ruby Red <span class="it chrome" style="font-size:64px">Cross</span> Set</h1>
<p style="margin:22px 0 0;font-size:15px;line-height:1.7;color:#9aa0a6">Gray heavyweight zip hoodie with the red cross print, paired with black wide pants. Pre-shrunk, DTF printed.</p>
<div style="display:flex;gap:26px;margin-top:28px">
<div><p class="mono" style="margin:0;font-size:10px">Weight</p><p class="cz" style="margin:6px 0 0;font-size:22px">400 GSM</p></div>
<div><p class="mono" style="margin:0;font-size:10px">Print</p><p class="cz" style="margin:6px 0 0;font-size:22px">DTF</p></div>
<div><p class="mono" style="margin:0;font-size:10px">Fit</p><p class="cz" style="margin:6px 0 0;font-size:22px">Oversized</p></div></div></div>
<div style="position:absolute;right:40px;top:150px;width:340px">
<p class="cz chrome" style="margin:0;font-size:44px">{pr}</p>
<p class="mono" style="margin:6px 0 0;font-size:10px">Cash on delivery · bKash</p>
<p class="mono" style="margin:30px 0 12px;font-size:10px;color:#ecedef">Colour — Gray</p>
<div style="display:flex;gap:10px"><button aria-label="Gray" aria-pressed="true" style="width:36px;height:36px;border-radius:50%;background:#8d9196;border:2px solid #ecedef;outline:1px solid #0a0b0c;outline-offset:-4px"></button><button aria-label="Black" style="width:36px;height:36px;border-radius:50%;background:#1a1b1d;border:{LINE}"></button></div>
<div style="display:flex;justify-content:space-between;margin:26px 0 12px"><span class="mono" style="font-size:10px;color:#ecedef">Size — M</span><a href="#" class="mono" style="font-size:10px;color:#ecedef">Size chart</a></div>
<div style="display:flex;gap:8px">{sizes}</div>
<p class="mono" style="margin:12px 0 0;font-size:10px">Only 3 left in M</p>
<div style="display:flex;gap:10px;margin-top:26px"><div style="display:flex;align-items:center;border:{LINE};border-radius:999px"><button aria-label="Less" style="width:44px;height:50px;background:none;border:0;color:#ecedef;font-size:18px">−</button><span style="width:20px;text-align:center">1</span><button aria-label="More" style="width:44px;height:50px;background:none;border:0;color:#ecedef;font-size:18px">+</button></div>
<button class="mono" style="flex:1;min-height:52px;border-radius:999px;border:1px solid #d9dde1;background:none;color:#ecedef;font-size:11px">Add to bag</button></div>
<button class="mono" style="width:100%;margin-top:10px;min-height:52px;border-radius:999px;border:0;background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c;font-size:11px">Buy now</button>
</div>
</section>
<section style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:60px 40px 0;border-top:{LINE};border-bottom:{LINE}">
<div style="padding:28px 28px 28px 0;display:flex;gap:18px;align-items:center">{o2('star',54)}<div><p class="cz" style="margin:0;font-size:18px">Delivery to your district</p><p style="margin:6px 0 0;font-size:14px;color:#9aa0a6">Pick your district at checkout for the exact rate. Steadfast, all 64 districts.</p></div></div>
<div style="padding:28px;border-left:{LINE};border-right:{LINE};display:flex;gap:18px;align-items:center">{o2('crossb',60)}<div><p class="cz" style="margin:0;font-size:18px">Pay your way</p><p style="margin:6px 0 0;font-size:14px;color:#9aa0a6">bKash, advance + COD, or cash on delivery where your district allows it.</p></div></div>
<div style="padding:28px 0 28px 28px;display:flex;gap:18px;align-items:center">{o2('stareye',44)}<div><p class="cz" style="margin:0;font-size:18px">Track it live</p><p style="margin:6px 0 0;font-size:14px;color:#9aa0a6">Every order gets a private tracking page that updates itself.</p></div></div>
</section>
<section style="display:grid;grid-template-columns:minmax(0,1fr) 420px;gap:80px;padding:80px 40px 0">
<div>{heading('The', 'details.', 44)}<div style="margin-top:26px">
{acc('Fabric', '400 GSM brushed fleece hoodie, heavyweight cotton pants. Pre-shrunk before cutting, so the size you order is the size it stays.', True)}
{acc('Fit & sizing', '')}{acc('Care', '')}{acc('Shipping & returns', '')}<div style="border-top:{LINE}"></div></div></div>
<div style="border:{LINE};padding:28px">
<p class="mono" style="margin:0 0 16px;color:#ecedef">Size chart · inches</p>
<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));font-size:14px;row-gap:14px">
<span class="mono" style="font-size:10px">Size</span><span class="mono" style="font-size:10px">Chest</span><span class="mono" style="font-size:10px">Length</span><span class="mono" style="font-size:10px">Sleeve</span>
<span>M</span><span>[ ]</span><span>[ ]</span><span>[ ]</span><span>L</span><span>[ ]</span><span>[ ]</span><span>[ ]</span><span>XL</span><span>[ ]</span><span>[ ]</span><span>[ ]</span></div>
<p class="mono" style="margin:16px 0 0;font-size:10px">Fill from your real chart</p></div>
</section>
<section style="position:relative;padding:90px 40px 0">
<div style="display:flex;justify-content:center">{o2('spine',0,'display:none')}{o2('drape',80)}</div>
<div style="display:flex;justify-content:space-between;align-items:center;margin-top:30px">{heading('Wear it', 'with.', 48)}<a href="#" class="mono" style="text-decoration:none;color:#ecedef">View all</a></div>
<div style="display:flex;gap:28px;margin-top:30px">{card(P[2],320)}{card(P[0],320)}{card(("Meme tees","Meme Tee","Shop","",TEE),320)}{card(("Hoodies","Hoodie","Shop","",HOOD),320)}</div>
</section>
<div style="position:fixed;left:0;right:0;bottom:0"></div>
</div>''' + FOOT % (1440, 3050)
open('VariantC.dc.html', 'w', encoding='utf8').write(f)

# ---------- D: add live-site sections (why, stats, categories) ----------
TILES = [("Drop Shoulder", "/_blob/07f210dfe6ed8f51ecc3173e0f497e2e"), ("Sets", "/_blob/7c3077d7b0cf0020b8e98ccfc5b036df"), ("Long Sleeves", "/_blob/fd2eacad3c8a81436c045413b17517a5"),
         ("Hoodies", "/_blob/4027a674a3fa7e1610ae18e7e9ecc25d"), ("Sweatpants", "/_blob/c6300741cf0e5ea0750d3f5cca0ea90b"), ("Meme Tees", TEE),
         ("Zip Hoodies", HOOD), ("Baggy Jeans", "/_blob/0cec8c1e5a1aa8d2fb5a18c5b3630cdb")]
WHY = [("crossb", "Heavyweight Fabric", "250+ GSM tees. 600+ GSM pants. Built to survive the wash cycle and the year."),
       ("barb", "No Shrinkage", "Every piece pre-treated. What you wear on day one, you wear on day one hundred."),
       ("star", "DTF Print", "Deep-bonded prints that don't peel, crack, or apologise for existing."),
       ("stareye", "Nationwide Delivery", "Bangladesh-wide shipping. Delivery charge paid in advance, confirmed on order.")]
why = ''.join(f'<div style="border-top:{LINE};padding-top:26px">{o2(o,58)}<p class="cz" style="margin:18px 0 0;font-size:21px">{t}</p><p style="margin:10px 0 0;font-size:15px;line-height:1.65;color:#9aa0a6">{b}</p></div>' for o, t, b in WHY)
stats = ''.join(f'<div style="border-top:{LINE};padding-top:22px"><p class="cz chrome" style="margin:0;font-size:84px;font-weight:500">{v}</p><p class="mono" style="margin:12px 0 0">{l}</p></div>' for v, l in [("20K+", "Followers"), ("250+", "GSM base"), ("64", "Districts")])
tiles = ''.join(f'<a href="#" style="position:relative;display:block;aspect-ratio:3/4;overflow:hidden;text-decoration:none;border:1px solid rgba(220,225,230,.12)"><img src="{s}" alt="" style="width:100%;height:100%;object-fit:cover"><span style="position:absolute;inset:auto 0 0 0;height:45%;background:linear-gradient(#0000,#050506e6)"></span><span style="position:absolute;left:20px;bottom:20px"><span class="mono" style="display:block;font-size:10px;color:#ecedef">Shop</span><span class="cz" style="display:block;margin-top:6px;font-size:26px">{t}</span></span></a>' for t, s in TILES)
extra = f'''
<section style="position:relative;padding:130px 40px 0">
<img class="orn" src="{O2['eye']}" alt="" style="position:absolute;right:40px;top:90px;height:300px;opacity:.16">
<p class="mono" style="margin:0 0 14px">Why Streetify</p>{heading('Made to be', 'worn hard.', 64, False)}
<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:32px;margin-top:56px">{why}</div>
<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:32px;margin-top:90px">{stats}</div>
</section>
<section style="padding:130px 40px 0"><div style="display:flex;justify-content:center">{o2('drape',90)}</div>
<p class="mono" style="margin:40px 0 14px">Shop by category</p>{heading('Pick your', 'poison.', 64)}
<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;margin-top:40px">{tiles}</div></section>
<footer style="margin-top:130px;padding:60px 40px;border-top:{LINE};display:flex;justify-content:space-between;align-items:center"><img src="{LOGO}" alt="Streetify" style="height:40px"><p class="goth chrome" style="margin:0;font-size:44px">Streetify your closet today</p><span class="mono">© Streetify</span></footer>
'''
dm = open('Main.dc.html', encoding='utf8').read()
i = dm.rindex('</div>\n</x-dc>')
dm = dm[:i] + extra + dm[i:]
dm = dm.replace("height:1900px;background", "height:4400px;background", 1).replace('"height":1900}', '"height":4400}')
open('Main.dc.html', 'w', encoding='utf8').write(dm)

c = json.load(open('canvas.json', encoding='utf8'))
c['boards']['Main.dc.html']['h'] = 4400
c['boards']['Main.dc.html']['title'] = "Homepage (D)"
c['boards']['VariantB.dc.html'].update(title="Collection page (E)", h=2350)
c['boards']['VariantC.dc.html'].update(title="Product page (F)", h=3050)
c['boards']['MobileA.dc.html']['title'] = "Homepage — phone"
c['notes']['t1']['text'] = "Streetify — homepage, collection, product"
json.dump(c, open('canvas.json', 'w', encoding='utf8'), ensure_ascii=False)
print("done2")
