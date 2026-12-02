import json, os
os.chdir(os.path.join(os.path.dirname(__file__), "design", "project"))
HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>%s</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&amp;family=Cormorant+Garamond:ital,wght@1,500;1,600&amp;family=Space+Grotesk:wght@400;500;600&amp;family=UnifrakturMaguntia&amp;display=swap">
<style>
body{margin:0}
a{color:#ecedef}a:hover{color:#ffffff}
.cz{font-family:Cinzel,serif;font-weight:700;letter-spacing:.01em;line-height:1}
.it{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;text-transform:none}
.mono{font-family:'Space Grotesk',sans-serif;font-weight:500;text-transform:uppercase;letter-spacing:.28em;font-size:11px;color:#9aa0a6}
.chrome{background:linear-gradient(180deg,#ffffff 0%%,#e3e6e9 28%%,#7d838a 50%%,#f2f4f6 63%%,#9fa5ab 82%%,#ffffff 100%%);-webkit-background-clip:text;background-clip:text;color:transparent}
.goth{font-family:UnifrakturMaguntia,serif}
.orn{pointer-events:none;opacity:.9}
</style>
</helmet>
'''
FOOT = '''
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":%d,"height":%d}}'>
class Component extends DCLogic {
renderVals() { return {}; }
}
</script>
</body>
</html>
'''
LOGO = "/_blob/4046582abd259518a4428cad5a9330e0"
O = dict(cross="/_blob/b72de2473267e8ec2a6c31d1e6210290", crossO="/_blob/6035ee6027dad41a513cd0f96b12462c", crossT="/_blob/1a21ca612ceadb496ff27e909aa05154",
         crown="/_blob/0ab4deccaeaa3ea1d63753c7db76e7a5", div="/_blob/4dc018bfdd63536950dec2cca63a3ef7", divT="/_blob/2baba1eb5bcbe0cdaeff7751d22bd4eb",
         flour="/_blob/bf3d7a37a80d55fe89a3eac1100c98bf", heart="/_blob/6994e4a4c21b0a68e648437471bd4935", moons="/_blob/9c39340dbcc03bf6de8f907563ac9928",
         fly="/_blob/262228d67647f11c1ac6ed3b9126eeae", skull="/_blob/a942a4ad97567297c2f0aba21811bc5a", stars="/_blob/16e5d09aacd929bd285b656285088413",
         dagger="/_blob/7b3e5819557b3ea688aa960066aca12d", oval="/_blob/f20df42227a4803181bfc97ea1d7cbb2", spider="/_blob/c19f3e75931b9b6c482c96a9123f94f8")
# real catalogue: (kind, name, price, gsm, image)
P = [("Long sleeves · White", "You Met Me at a Very Chinese Time In My Life", "৳1,390", "200 GSM", "/_blob/4bfea84e8fca36bcf70e65b0b38b47f6"),
     ("Sets · Gray hoodie", "Ruby Red Cross Set", "৳2,490", "400 GSM", "/_blob/876f2a838c0e46327567bf46b96135d1"),
     ("Sets · Gray hoodie", "Zip up Set", "৳2,290", "400 GSM", "/_blob/4e67573d75ab7aa97c5e9295ccada718")]
TEE = "/_blob/b44251f573922c8fcf4a5317c9dac084"; HOOD = "/_blob/54747a2d895eb4b7846582d18efb5826"
def img(k, h, extra=""): return f'<img class="orn" src="{O[k]}" alt="" style="height:{h}px;{extra}">'
ICON = {'search': '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', 'bag': '<path d="M5 8h14l-1 13H6z"/><path d="M9 8a3 3 0 016 0"/>',
        'menu': '<path d="M3 7h18M3 12h18M3 17h18"/>', 'r': '<path d="M5 12h14M13 6l6 6-6 6"/>', 'l': '<path d="M15 6l-6 6 6 6"/>', 'rr': '<path d="M9 6l6 6-6 6"/>'}
def ic(n, s=20): return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">{ICON[n]}</svg>'
BTN = 'background:none;border:0;color:inherit;width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center'
def header(active="Home"):
    navs = ["Home", "Shop", "Collections", "Track order"]
    nav = ''.join(f'<a href="#" style="text-decoration:none;color:{"#ecedef" if n==active else "#8a9096"};padding:6px 0;border-bottom:1px solid {"#ecedef" if n==active else "transparent"}">{n}</a>' for n in navs)
    cr = f'<img src="{O["cross"]}" alt="" style="height:30px;opacity:.85">'
    return f'''<div style="position:absolute;top:0;left:0;right:0;z-index:6">
<div class="mono" style="height:32px;display:flex;align-items:center;justify-content:center;gap:16px;font-size:9px;color:#c9ccd0;border-bottom:1px solid rgba(220,225,230,.1);background:#050506"><img src="{O['stars']}" alt="" style="height:14px">Cash on delivery · bKash · All 64 districts<img src="{O['stars']}" alt="" style="height:14px"></div>
<header style="height:84px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 40px;border-bottom:1px solid rgba(220,225,230,.12);background:rgba(5,5,6,.82)">
<nav class="mono" style="display:flex;gap:30px;font-size:10px">{nav}</nav>
<a href="#" aria-label="Streetify home" style="display:flex;align-items:center;gap:14px">{cr}<img src="{LOGO}" alt="Streetify" style="height:44px">{cr}</a>
<div style="display:flex;justify-content:flex-end;align-items:center;gap:4px;color:#ecedef"><button aria-label="Search" style="{BTN}">{ic('search')}</button>
<button aria-label="Bag, 2 items" class="mono" style="display:inline-flex;align-items:center;gap:10px;height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(220,225,230,.22);background:none;color:#ecedef;font-size:10px">{ic('bag',18)} Bag <span style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c;font-size:10px;letter-spacing:0">2</span></button></div>
</header></div>'''
def card(p, w, h=None):
    k, n, pr, g, src = p; h = h or int(w * 1.25)
    return f'''<a href="#" style="display:block;width:{w}px;flex:0 0 {w}px;text-decoration:none"><div style="height:{h}px;overflow:hidden;border:1px solid rgba(220,225,230,.12)"><img src="{src}" alt="{n}" style="width:100%;height:100%;object-fit:cover"></div>
<p class="mono" style="margin:14px 0 0;font-size:10px">{k}</p><p class="cz" style="margin:8px 0 0;font-size:17px;line-height:1.25;color:#ecedef">{n}</p><p style="margin:8px 0 0;display:flex;justify-content:space-between;font-family:'Space Grotesk';font-size:14px;color:#ecedef"><span>{pr}</span><span style="color:#9aa0a6">{g}</span></p></a>'''
ROOT = '<div style="width:%dpx;height:%dpx;background:radial-gradient(900px 600px at 20%% -5%%,#26292d,#0000 60%%),linear-gradient(#0a0b0c,#030303);color:#ecedef;font-family:Space Grotesk,sans-serif;overflow:hidden;position:relative">'
def heading(a, b, size, orn=True):
    flank = img('cross', int(size * 1.1)) if orn else ''
    return f'<h2 class="cz" style="margin:0;font-size:{size}px;display:flex;align-items:center;gap:18px">{flank}<span>{a} <span class="it chrome" style="font-size:{int(size*1.12)}px">{b}</span></span>{flank}</h2>'

# D — chrome title + best sellers rail
d = HEAD % "Streetify home — D, best sellers rail" + ROOT % (1440, 1900) + header() + f'''
<section style="position:relative;padding:170px 40px 0;text-align:center">
{img('crown', 90, 'display:block;margin:0 auto 8px')}
<p class="goth chrome" style="margin:0;font-size:190px;line-height:1">Streetify</p>
<div style="display:flex;justify-content:center;margin-top:-6px">{img('div', 70)}</div>
<h1 class="cz" style="margin:18px 0 0;font-size:30px;font-weight:500">Your closet <span class="it chrome" style="font-size:36px">today.</span></h1>
<a href="#" class="mono" style="display:inline-flex;align-items:center;gap:10px;margin-top:30px;min-height:50px;padding:0 30px;border-radius:999px;background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c;font-size:11px;text-decoration:none">Shop the drop {ic('r',16)}</a>
<img class="orn" src="{O['crossT']}" alt="" style="position:absolute;left:120px;top:190px;height:360px;opacity:.55">
<img class="orn" src="{O['crossT']}" alt="" style="position:absolute;right:120px;top:190px;height:360px;opacity:.55">
</section>
<section style="padding:110px 0 0">
<div style="display:flex;justify-content:space-between;align-items:center;padding:0 40px"><div><p class="mono" style="margin:0 0 12px">Featured</p>{heading('In stock.', 'Now.', 52)}</div><a href="#" class="mono" style="text-decoration:none;color:#ecedef">View all</a></div>
<div style="position:relative;margin-top:36px"><div style="display:flex;gap:28px;padding-left:40px">{''.join(card(p,330) for p in P)}{card(("Meme tees","Shop meme tees","","",TEE),330)}</div>
<button aria-label="Next" style="position:absolute;right:30px;top:180px;width:52px;height:52px;border-radius:50%;border:1px solid rgba(220,225,230,.3);background:rgba(10,11,12,.7);color:#ecedef;display:flex;align-items:center;justify-content:center">{ic('rr')}</button></div>
</section></div>''' + FOOT % (1440, 1900)
open('Main.dc.html', 'w', encoding='utf8').write(d)

# E — chrome lookbook
def frame(p):
    k, n, pr, g, src = p
    return f'''<a href="#" style="text-decoration:none;display:block"><div style="border:1px solid #d9dde1;padding:10px"><div style="aspect-ratio:3/4;overflow:hidden"><img src="{src}" alt="{n}" style="width:100%;height:100%;object-fit:cover"></div></div><p class="cz" style="margin:14px 0 0;font-size:16px;line-height:1.25">{n}</p><p style="margin:6px 0 0;display:flex;justify-content:space-between;font-size:13px"><span>{pr}</span><span class="mono" style="font-size:10px">{g}</span></p></a>'''
items = P + [("Meme tees", "Meme tees", "Shop", "", TEE), ("Hoodies", "Hoodies", "Shop", "", HOOD)] + P[:3]
e = HEAD % "Streetify home — E, chrome lookbook" + ROOT % (1440, 1900) + header() + f'''
<section style="position:relative;text-align:center;padding:150px 40px 0">
<img class="orn" src="{O['fly']}" alt="" style="position:absolute;left:50%;top:120px;transform:translateX(-50%);height:300px;opacity:.18">
<p class="goth chrome" style="position:relative;margin:0;font-size:230px;line-height:.95">Streetify</p>
<div style="display:flex;justify-content:center;align-items:center;gap:20px;margin-top:10px">{img('moons',44)}<span class="mono" style="color:#ecedef">Drop · Lookbook</span>{img('moons',44)}</div>
<p style="margin:18px auto 0;max-width:58ch;font-size:15px;line-height:1.7;color:#9aa0a6">Heavyweight hoodies, sets, tees and baggy denim. Small runs from Dhaka, delivered to all 64 districts.</p>
</section>
<section style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:40px 30px;padding:60px 70px 0">{''.join(frame(p) for p in items[:8])}</section></div>''' + FOOT % (1440, 1900)
open('VariantB.dc.html', 'w', encoding='utf8').write(e)

# F — single piece
k, n, pr, g, src = P[1]
f = HEAD % "Streetify home — F, single piece" + ROOT % (1440, 1900) + header() + f'''
<section style="position:relative;height:900px">
<img class="orn" src="{O['oval']}" alt="" style="position:absolute;left:50%;top:110px;transform:translateX(-50%);height:760px;opacity:.22">
<div style="position:absolute;left:50%;top:150px;transform:translateX(-50%);width:520px;height:650px;overflow:hidden;border:1px solid rgba(220,225,230,.2)"><img src="{src}" alt="{n}" style="width:100%;height:100%;object-fit:cover"></div>
<div style="position:absolute;left:40px;top:300px;width:340px"><p class="mono" style="margin:0">New drop</p><h1 class="cz" style="margin:14px 0 0;font-size:64px;line-height:1.02">Made to be <span class="it chrome" style="font-size:72px">worn hard.</span></h1></div>
<div style="position:absolute;right:40px;top:520px;width:300px;text-align:right"><p class="mono" style="margin:0">{k}</p><p class="cz" style="margin:10px 0 0;font-size:26px">{n}</p><p style="margin:8px 0 0;font-size:16px">{pr} <span style="color:#9aa0a6">· {g}</span></p>
<a href="#" class="mono" style="display:inline-flex;align-items:center;gap:10px;margin-top:22px;min-height:50px;padding:0 28px;border-radius:999px;border:1px solid #d9dde1;color:#ecedef;font-size:11px;text-decoration:none">Shop the drop {ic('r',16)}</a></div>
</section>
<section style="padding:40px 40px 0"><div style="display:flex;justify-content:center">{img('divT',60)}</div>
<div style="display:flex;justify-content:space-between;align-items:center;margin-top:30px">{heading('Pick your', 'poison.', 48)}<a href="#" class="mono" style="text-decoration:none;color:#ecedef">All categories</a></div>
<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;margin-top:30px">
{''.join(f'<a href="#" style="position:relative;display:block;height:420px;overflow:hidden;text-decoration:none;border:1px solid rgba(220,225,230,.12)"><img src="{s}" alt="" style="width:100%;height:100%;object-fit:cover;opacity:.8"><span style="position:absolute;left:18px;bottom:18px"><span class="mono" style="display:block;font-size:10px;color:#ecedef">Shop</span><span class="cz" style="display:block;margin-top:6px;font-size:24px">{t}</span></span></a>' for t, s in [("Meme Tees", TEE), ("Hoodies", HOOD), ("Sets", P[2][4]), ("Long Sleeves", P[0][4])])}
</div></section></div>''' + FOOT % (1440, 1900)
open('VariantC.dc.html', 'w', encoding='utf8').write(f)

# Mobile of D
m = HEAD % "Streetify home — D on phone" + ROOT % (390, 1500) + f'''
<header style="margin:12px;height:56px;border-radius:999px;border:1px solid rgba(220,225,230,.14);background:rgba(10,11,12,.72);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 6px;color:#ecedef"><button aria-label="Open menu" style="{BTN}">{ic('menu')}</button><img src="{LOGO}" alt="Streetify" style="height:26px"><div style="display:flex;justify-content:flex-end"><button aria-label="Bag, 2 items" style="{BTN}">{ic('bag')}</button></div></header>
<section style="position:relative;padding:40px 20px 0;text-align:center">
{img('crown', 54, 'display:block;margin:0 auto 6px')}
<p class="goth chrome" style="margin:0;font-size:96px;line-height:1">Streetify</p>
<div style="display:flex;justify-content:center">{img('div', 44)}</div>
<h1 class="cz" style="margin:14px 0 0;font-size:22px;font-weight:500">Your closet <span class="it chrome" style="font-size:26px">today.</span></h1>
<a href="#" class="mono" style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:24px;min-height:50px;border-radius:999px;background:linear-gradient(#f4f5f7,#aeb3b8);color:#0a0b0c;font-size:11px;text-decoration:none">Shop the drop {ic('r',16)}</a></section>
<section style="padding:60px 0 0 20px"><p class="mono" style="margin:0 0 10px">Featured</p>{heading('In stock.', 'Now.', 30, False)}
<div style="display:flex;gap:16px;margin-top:22px">{''.join(card(p,250) for p in P)}</div></section></div>''' + FOOT % (390, 1500)
open('MobileA.dc.html', 'w', encoding='utf8').write(m)

c = json.load(open('canvas.json', encoding='utf8'))
c['title'] = "Streetify — monochrome chrome"
c['notes']['t1']['text'] = "Streetify home — black, silver chrome, gothic ornaments"
json.dump(c, open('canvas.json', 'w', encoding='utf8'), ensure_ascii=False)
print("done")
