import json, os, runpy
here = os.path.dirname(os.path.abspath(__file__))
G = runpy.run_path(os.path.join(here, "gen2.py"))
os.chdir(os.path.join(here, "design", "project"))
HEAD, FOOT, ROOT, P, O, O2, TEE, HOOD, LOGO, LINE = (G[k] for k in ("HEAD", "FOOT", "ROOT", "P", "O", "O2", "TEE", "HOOD", "LOGO", "LINE"))
ic, img, o2, TILES, WHY = G["ic"], G["img"], G["o2"], G["TILES"], G["WHY"]
S = dict(kuromi="/_blob/c163dc57368f3d5100502c5b6dbb809c", kuromi2="/_blob/8f336d972886f6568990a3511ff5c630", kuromi3="/_blob/b6bdb01011353e4827ce187ba714d1a7",
         kitty="/_blob/c138b45e2d183dadf98dfbe578e9b228", melody="/_blob/37fd23132f59c480f02e707acff702cd", cinna="/_blob/05bd2f9c02989a7c01c6bd6705c0d4c0",
         cinna2="/_blob/a7e81b4ab4c2bb23b81fe815801ba5d4", badtz="/_blob/f4d9da4724aafa4509fb6ffb5f16d5a0", bunny="/_blob/f185c6570dd280adde7e00839745c1b9",
         vixen="/_blob/7a7f6e411619e1c5f5389e04e584d307", fate="/_blob/28722b8f41e24a3727c088ce5d802e4e", orb="/_blob/a119ea13a67037849eedba64069674c8",
         lighter="/_blob/bcbc2545f1d1e8c5b9fa0d9f22c6c530", can="/_blob/a9f23776a993e5e85efb5f878646200c", flip="/_blob/d2ffd8cb9c0808dacba53b2cc75973e3",
         tvs="/_blob/fe5a25db8f2f36c76569a955b344b172", disco="/_blob/806402f7373fd81998b30e95b694a650", balloon="/_blob/3117fb7ca0d551429fd5dae033bcc1bb")
def st(k, h, x, y, r=0, op=1): return f'<img class="orn" src="{S[k]}" alt="" style="position:absolute;left:{x}px;top:{y}px;height:{h}px;transform:rotate({r}deg);opacity:{op}">'

# ---- desktop: sticker wall band on the homepage, stickers on collection + product ----
band = f'''
<section aria-label="Sticker wall" style="position:relative;height:620px;margin-top:120px;border-top:{LINE};border-bottom:{LINE};overflow:hidden">
{st('kuromi',220,60,60,-8)}{st('fate',150,300,40,4)}{st('kitty',230,470,170,6)}{st('lighter',200,700,40,-10)}{st('melody',230,880,170,8)}
{st('vixen',140,1090,50,-4)}{st('badtz',200,1220,250,10)}{st('disco',130,90,380,0)}{st('tvs',190,270,380,-4)}{st('cinna',170,640,380,-6)}
{st('orb',170,1060,380,6)}{st('can',190,1300,20,14)}{st('flip',120,850,470,-12)}{st('balloon',110,560,40,0)}
<p class="goth chrome" style="position:absolute;left:0;right:0;top:250px;text-align:center;margin:0;font-size:130px;line-height:1;text-shadow:none">Stay strange</p>
</section>'''
dm = open('Main.dc.html', encoding='utf8').read()
anchor = '\n<section style="position:relative;padding:130px 40px 0">'
dm = dm.replace(anchor, band + anchor, 1).replace("height:4400px;background", "height:5150px;background", 1).replace('"height":4400}', '"height":5150}')
open('Main.dc.html', 'w', encoding='utf8').write(dm)

em = open('VariantB.dc.html', encoding='utf8').read()
em = em.replace('<p class="mono" style="margin:0">Collection</p>', st('kuromi2', 170, 300, 150, -10) + st('cinna2', 170, 960, 160, 8) + '<p class="mono" style="margin:0">Collection</p>', 1)
open('VariantB.dc.html', 'w', encoding='utf8').write(em)
fm = open('VariantC.dc.html', encoding='utf8').read()
fm = fm.replace('<div style="position:absolute;right:40px;top:150px;width:340px">', st('kuromi3', 150, 1010, 690, -6, .9) + st('bunny', 140, 330, 700, 8, .9) + '<div style="position:absolute;right:40px;top:150px;width:340px">', 1)
open('VariantC.dc.html', 'w', encoding='utf8').write(fm)

# ---- phone: three real phone layouts, 390 wide, nothing wider than the screen ----
BTN = 'background:none;border:0;color:#ecedef;width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center'
def mhead():
    cr = f'<img src="{O["cross"]}" alt="" style="height:22px;opacity:.85">'
    return f'''<div style="position:sticky;top:0;z-index:5;background:rgba(5,5,6,.9)">
<div class="mono" style="height:28px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:8px;letter-spacing:.2em;color:#c9ccd0;border-bottom:{LINE}">Cash on delivery · bKash · 64 districts</div>
<header style="height:60px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 6px;border-bottom:{LINE}">
<button aria-label="Open menu" style="{BTN}">{ic('menu')}</button>
<a href="#" aria-label="Streetify home" style="display:flex;align-items:center;gap:8px">{cr}<img src="{LOGO}" alt="Streetify" style="height:32px">{cr}</a>
<div style="display:flex;justify-content:flex-end"><button aria-label="Bag, 2 items" style="{BTN};position:relative">{ic('bag')}<span style="position:absolute;top:6px;right:4px;width:16px;height:16px;border-radius:50%;background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c;font:700 9px Space Grotesk;display:flex;align-items:center;justify-content:center">2</span></button></div>
</header></div>'''
def mh2(a, b, size=32, cross=True):
    c = img('cross', int(size * 1.05)) if cross else ''
    return f'<h2 class="cz" style="margin:0;font-size:{size}px;line-height:1.1;display:flex;align-items:center;gap:10px">{c}<span>{a} <span class="it chrome" style="font-size:{int(size*1.12)}px">{b}</span></span></h2>'
def mcard(p, w=200):
    k, n, pr, g, src = p
    return f'''<a href="#" style="display:block;flex:0 0 {w}px;width:{w}px;text-decoration:none;scroll-snap-align:start"><div style="aspect-ratio:4/5;overflow:hidden;border:{LINE}"><img src="{src}" alt="{n}" style="width:100%;height:100%;object-fit:cover"></div>
<p class="mono" style="margin:10px 0 0;font-size:9px;letter-spacing:.2em">{k}</p><p class="cz" style="margin:6px 0 0;font-size:14px;line-height:1.3">{n}</p><p style="margin:6px 0 0;font-size:13px;display:flex;justify-content:space-between"><span>{pr}</span><span style="color:#9aa0a6">{g}</span></p></a>'''
RAIL = 'display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 18px 6px;margin:20px -18px 0;scrollbar-width:none'
MROOT = '<div style="width:390px;min-height:%dpx;background:linear-gradient(#0a0b0c,#030303);color:#ecedef;font-family:Space Grotesk,sans-serif;overflow:hidden">'

why = ''.join(f'<div style="border-top:{LINE};padding:20px 0;display:grid;grid-template-columns:56px minmax(0,1fr);gap:14px;align-items:start">{o2(o,48)}<div><p class="cz" style="margin:0;font-size:18px">{t}</p><p style="margin:6px 0 0;font-size:14px;line-height:1.6;color:#9aa0a6">{b}</p></div></div>' for o, t, b in WHY)
stats = ''.join(f'<div style="border-top:{LINE};padding-top:14px"><p class="cz chrome" style="margin:0;font-size:38px;font-weight:500">{v}</p><p class="mono" style="margin:8px 0 0;font-size:9px;letter-spacing:.2em">{l}</p></div>' for v, l in [("20K+", "Followers"), ("250+", "GSM base"), ("64", "Districts")])
tiles = ''.join(f'<a href="#" style="position:relative;display:block;aspect-ratio:3/4;overflow:hidden;text-decoration:none;border:{LINE}"><img src="{s}" alt="" style="width:100%;height:100%;object-fit:cover"><span style="position:absolute;inset:auto 0 0 0;height:50%;background:linear-gradient(#0000,#050506ee)"></span><span style="position:absolute;left:12px;bottom:12px;right:12px"><span class="mono" style="display:block;font-size:9px;color:#ecedef;letter-spacing:.2em">Shop</span><span class="cz" style="display:block;margin-top:4px;font-size:17px">{t}</span></span></a>' for t, s in TILES)
mhome = HEAD % "Streetify homepage — phone" + MROOT % 3700 + mhead() + f'''
<section style="position:relative;padding:44px 18px 0;text-align:center">
{img('crown', 52, 'display:block;margin:0 auto 4px')}
<p class="goth chrome" style="margin:0;font-size:86px;line-height:1">Streetify</p>
<div style="display:flex;justify-content:center">{img('div', 40)}</div>
<h1 class="cz" style="margin:12px 0 0;font-size:22px;font-weight:500">Your closet <span class="it chrome" style="font-size:26px">today.</span></h1>
<a href="#" class="mono" style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:24px;min-height:52px;border-radius:999px;background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c;font-size:11px;text-decoration:none">Shop the drop {ic('r',16)}</a>
</section>
<section style="padding:56px 18px 0"><div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px"><div><p class="mono" style="margin:0 0 10px;font-size:10px">Featured</p>{mh2('In stock.', 'Now.', 30, False)}</div><a href="#" class="mono" style="font-size:10px;color:#ecedef;text-decoration:none;min-height:44px;display:flex;align-items:center">View all</a></div>
<div style="{RAIL}">{''.join(mcard(p) for p in P)}{mcard(("Meme tees","Meme Tee","Shop","",TEE))}</div></section>
<section aria-label="Sticker wall" style="position:relative;height:330px;margin-top:56px;border-top:{LINE};border-bottom:{LINE};overflow:hidden">
{st('kuromi',120,4,20,-8)}{st('fate',80,150,14,4)}{st('lighter',110,280,20,-10)}{st('kitty',120,30,190,6)}{st('melody',120,250,190,8)}{st('disco',70,165,240,0)}
<p class="goth chrome" style="position:absolute;left:0;right:0;top:128px;text-align:center;margin:0;font-size:58px;line-height:1">Stay strange</p></section>
<section style="padding:56px 18px 0"><p class="mono" style="margin:0 0 10px;font-size:10px">Why Streetify</p>{mh2('Made to be', 'worn hard.', 30, False)}
<div style="margin-top:24px">{why}</div>
<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:30px">{stats}</div></section>
<section style="padding:64px 18px 0"><div style="display:flex;justify-content:center">{o2('drape',56)}</div>
<p class="mono" style="margin:26px 0 10px;font-size:10px">Shop by category</p>{mh2('Pick your', 'poison.', 30)}
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:22px">{tiles}</div></section>
<footer style="margin-top:64px;padding:36px 18px;border-top:{LINE};text-align:center"><img src="{LOGO}" alt="Streetify" style="height:34px"><p class="goth chrome" style="margin:14px 0 0;font-size:30px">Streetify your closet today</p></footer>
</div>''' + FOOT % (390, 3700)
open('MobileA.dc.html', 'w', encoding='utf8').write(mhome)

def mchip(t, on=False):
    s = "background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c;border:1px solid #d9dde1" if on else f"background:none;color:#ecedef;border:{LINE}"
    return f'<button class="mono" style="flex:0 0 auto;min-height:40px;padding:0 16px;border-radius:999px;font-size:9px;letter-spacing:.2em;{s}">{t}</button>'
def mframe(p, sold=False):
    k, n, pr, g, src = p
    so = '<span class="mono" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(5,5,6,.6);color:#ecedef;font-size:10px">Sold out</span>' if sold else ''
    return f'''<a href="#" style="display:block;text-decoration:none;min-width:0"><div style="border:1px solid #d9dde1;padding:6px"><div style="position:relative;aspect-ratio:3/4;overflow:hidden"><img src="{src}" alt="{n}" style="width:100%;height:100%;object-fit:cover">{so}</div></div>
<p class="cz" style="margin:10px 0 0;font-size:14px;line-height:1.3">{n}</p><p style="margin:4px 0 0;font-size:13px">{pr}</p></a>'''
mgrid = [mframe(P[0]), mframe(P[1]), mframe(P[2]), mframe(("", "Meme Tee", "৳—", "", TEE)), mframe(("", "Hoodie", "৳—", "", HOOD), True), mframe(P[1])]
mcol = HEAD % "Streetify collection — phone" + MROOT % 2000 + mhead() + f'''
<section style="position:relative;padding:40px 18px 0;text-align:center">
{st('kuromi2',90,6,30,-10,.85)}{st('cinna2',90,296,30,8,.85)}
<p class="mono" style="margin:0;font-size:10px">Collection</p>
<p class="goth chrome" style="margin:8px 0 0;font-size:96px;line-height:1">Sets</p>
<div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-top:4px">{img('moons',28)}<span class="mono" style="font-size:9px;color:#ecedef;letter-spacing:.2em">8 pieces</span>{img('moons',28)}</div>
</section>
<div style="display:flex;gap:8px;overflow-x:auto;padding:0 18px;margin-top:28px;scrollbar-width:none">{mchip('All',True)}{mchip('Sets')}{mchip('Hoodies')}{mchip('Meme tees')}{mchip('Long sleeves')}</div>
<div style="display:flex;justify-content:space-between;align-items:center;margin:14px 18px 0;padding:10px 0;border-top:{LINE};border-bottom:{LINE}"><button class="mono" style="background:none;border:0;color:#ecedef;min-height:44px;font-size:10px">Filter</button><span class="mono" style="font-size:9px">8 results</span><button class="mono" style="background:none;border:0;color:#ecedef;min-height:44px;font-size:10px">Sort: Newest</button></div>
<section style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 12px;padding:22px 18px 0">{''.join(mgrid)}</section>
<div style="text-align:center;padding:36px 18px 40px">{o2('drape',56,'display:block;margin:0 auto')}<a href="#" class="mono" style="display:flex;align-items:center;justify-content:center;min-height:50px;margin-top:16px;border-radius:999px;border:1px solid #d9dde1;color:#ecedef;font-size:10px;text-decoration:none">Load more</a></div>
</div>''' + FOOT % (390, 2000)
open('MobileE.dc.html', 'w', encoding='utf8').write(mcol)

k, n, pr, g, src = P[1]
sz = ''.join(f'<button class="mono" style="height:48px;border-radius:999px;font-size:11px;{s}">{t}</button>' for t, s in [
    ("S", f"border:{LINE};background:none;color:#ecedef"), ("M", "border:1px solid #d9dde1;background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c"),
    ("L", f"border:{LINE};background:none;color:#ecedef"), ("XL", f"border:{LINE};background:none;color:#5f646a;text-decoration:line-through")])
dots = ''.join(f'<span style="width:{18 if i==0 else 6}px;height:6px;border-radius:3px;background:{"#ecedef" if i==0 else "#5f646a"}"></span>' for i in range(4))
macc = ''.join(f'<div style="border-top:{LINE};min-height:56px;display:flex;justify-content:space-between;align-items:center"><span class="cz" style="font-size:16px">{t}</span><span class="mono" style="color:#ecedef">+</span></div>' for t in ("Fabric", "Fit & sizing", "Care", "Shipping & returns"))
mprod = HEAD % "Streetify product — phone" + MROOT % 2650 + mhead() + f'''
<section style="position:relative;padding:18px 18px 0">
<p class="mono" style="margin:0;font-size:9px;letter-spacing:.2em"><a href="#" style="color:#9aa0a6;text-decoration:none">Shop</a> / <a href="#" style="color:#9aa0a6;text-decoration:none">Sets</a></p>
<div style="position:relative;margin-top:14px">
<img class="orn" src="{O['oval']}" alt="" style="position:absolute;left:50%;top:-14px;transform:translateX(-50%);height:calc(100% + 28px);opacity:.2">
<div style="position:relative;aspect-ratio:4/5;overflow:hidden;border:{LINE}"><img src="{src}" alt="{n}" style="width:100%;height:100%;object-fit:cover"></div>
{st('kuromi3',80,262,-26,8,.95)}
</div>
<div style="display:flex;justify-content:center;gap:6px;margin-top:12px">{dots}</div>
<h1 class="cz" style="margin:22px 0 0;font-size:34px;line-height:1.05">Ruby Red <span class="it chrome" style="font-size:38px">Cross</span> Set</h1>
<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:12px"><p class="cz chrome" style="margin:0;font-size:30px">{pr}</p><p class="mono" style="margin:0;font-size:9px;letter-spacing:.2em">400 GSM · DTF · Oversized</p></div>
<p style="margin:14px 0 0;font-size:15px;line-height:1.65;color:#9aa0a6">Gray heavyweight zip hoodie with the red cross print, paired with black wide pants. Pre-shrunk, DTF printed.</p>
<p class="mono" style="margin:24px 0 10px;font-size:10px;color:#ecedef">Colour — Gray</p>
<div style="display:flex;gap:10px"><button aria-label="Gray" aria-pressed="true" style="width:44px;height:44px;border-radius:50%;background:#8d9196;border:2px solid #ecedef"></button><button aria-label="Black" style="width:44px;height:44px;border-radius:50%;background:#1a1b1d;border:{LINE}"></button></div>
<div style="display:flex;justify-content:space-between;align-items:center;margin:22px 0 10px"><span class="mono" style="font-size:10px;color:#ecedef">Size — M</span><a href="#" class="mono" style="font-size:10px;color:#ecedef;min-height:44px;display:flex;align-items:center">Size chart</a></div>
<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">{sz}</div>
<p class="mono" style="margin:10px 0 0;font-size:9px;letter-spacing:.2em">Only 3 left in M</p>
</section>
<section style="margin:30px 18px 0;border-top:{LINE}">
<div style="display:grid;grid-template-columns:48px minmax(0,1fr);gap:12px;align-items:center;padding:16px 0;border-bottom:{LINE}">{o2('star',40)}<p style="margin:0;font-size:14px;line-height:1.5;color:#9aa0a6"><span class="cz" style="display:block;color:#ecedef;font-size:15px">Delivery to your district</span>Exact rate at checkout. Steadfast, all 64 districts.</p></div>
<div style="display:grid;grid-template-columns:48px minmax(0,1fr);gap:12px;align-items:center;padding:16px 0;border-bottom:{LINE}">{o2('crossb',44)}<p style="margin:0;font-size:14px;line-height:1.5;color:#9aa0a6"><span class="cz" style="display:block;color:#ecedef;font-size:15px">Pay your way</span>bKash, advance + COD, or cash on delivery.</p></div>
<div style="display:grid;grid-template-columns:48px minmax(0,1fr);gap:12px;align-items:center;padding:16px 0;border-bottom:{LINE}">{o2('stareye',30)}<p style="margin:0;font-size:14px;line-height:1.5;color:#9aa0a6"><span class="cz" style="display:block;color:#ecedef;font-size:15px">Track it live</span>A private tracking page that updates itself.</p></div>
</section>
<section style="padding:40px 18px 0">{mh2('The', 'details.', 28)}<div style="margin-top:14px">{macc}<div style="border-top:{LINE}"></div></div></section>
<section style="padding:48px 18px 0"><div style="display:flex;justify-content:center">{o2('drape',50)}</div><div style="margin-top:22px">{mh2('Wear it', 'with.', 28)}</div>
<div style="{RAIL}">{mcard(P[2],180)}{mcard(P[0],180)}{mcard(("Meme tees","Meme Tee","Shop","",TEE),180)}</div></section>
<div style="height:120px"></div>
<div style="position:sticky;bottom:0;padding:12px 18px 18px;background:linear-gradient(#03030300,#030303 30%);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px">
<button class="mono" style="min-height:52px;border-radius:999px;border:1px solid #d9dde1;background:#0a0b0c;color:#ecedef;font-size:10px">Add to bag</button>
<button class="mono" style="min-height:52px;border-radius:999px;border:0;background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c;font-size:10px">Buy now</button></div>
</div>''' + FOOT % (390, 2650)
open('MobileF.dc.html', 'w', encoding='utf8').write(mprod)

# ---- real logo everywhere: sharp chrome cut-out from the brand's social preview ----
BIG = "/_blob/687171c5be26ff04763184df46c3396a"
for fn in ('Main.dc.html', 'VariantB.dc.html', 'VariantC.dc.html', 'MobileA.dc.html', 'MobileE.dc.html', 'MobileF.dc.html'):
    s = open(fn, encoding='utf8').read().replace(f'src="{LOGO}"', f'src="{BIG}"')
    s = s.replace('alt="Streetify" style="height:30px"', 'alt="Streetify" style="height:34px"')
    open(fn, 'w', encoding='utf8').write(s)

c = json.load(open('canvas.json', encoding='utf8'))
B = c['boards']
B['Main.dc.html'].update(h=5150)
B['MobileA.dc.html'] = {"x": 4560, "y": 0, "w": 390, "h": 3700, "title": "Homepage — phone"}
B['MobileE.dc.html'] = {"x": 5030, "y": 0, "w": 390, "h": 2000, "title": "Collection — phone"}
B['MobileF.dc.html'] = {"x": 5500, "y": 0, "w": 390, "h": 2650, "title": "Product — phone"}
for kk in ("MobileE.dc.html", "MobileF.dc.html"):
    if kk not in c['order']: c['order'].append(kk)
c['notes']['t1']['maxW'] = 5890
json.dump(c, open('canvas.json', 'w', encoding='utf8'), ensure_ascii=False)
print("done3")
