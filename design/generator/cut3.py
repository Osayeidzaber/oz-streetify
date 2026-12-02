from PIL import Image
import os
SRC = r"C:/Users/zaber/AppData/Local/Temp/claude/8b4cf76a89e0ce72/3b4ea6a7-b27c-426f-af89-d469993114a5/images/"
OUT = os.path.join(os.path.dirname(__file__), "orn3"); os.makedirs(OUT, exist_ok=True)
CUTS = {
 "6.jpg": {"kuromi": (12, 18, 172, 212), "kitty": (325, 18, 475, 238), "melody": (588, 18, 728, 240), "cinna": (528, 248, 732, 432),
           "badtz": (98, 438, 242, 632), "kuromi2": (338, 558, 502, 752), "kuromi3": (568, 578, 732, 742), "cinna2": (8, 648, 232, 882),
           "bunny": (338, 758, 532, 938), "vixen": (8, 878, 188, 1082), "fate": (553, 888, 732, 1088), "orb": (313, 938, 477, 1098)},
 "10.jpg": {"lighter": (478, 18, 607, 257), "can": (508, 932, 652, 1112), "flip": (243, 1032, 437, 1182), "tvs": (408, 668, 657, 952),
            "disco": (13, 558, 167, 692), "balloon": (18, 678, 167, 802)},
}
for src, cuts in CUTS.items():
    im = Image.open(SRC + src).convert("L")
    for name, box in cuts.items():
        c = im.crop(box)
        a = c.point(lambda v: 0 if v > 215 else min(255, int((215 - v) * 1.7)))
        # keep white fills inside characters readable: paint ink white, keep paper dark-transparent
        out = Image.new("RGBA", c.size, (236, 237, 239, 0)); out.putalpha(a)
        bb = a.getbbox()
        if bb: out = out.crop(bb)
        out = out.resize((out.width * 2, out.height * 2), Image.LANCZOS)
        out.save(os.path.join(OUT, name + ".png"))
W = 1600; sheet = Image.new("RGB", (W, 800)); x = y = 10; rh = 0
for f in sorted(os.listdir(OUT)):
    t = Image.open(os.path.join(OUT, f)); t.thumbnail((200, 240))
    if x + t.width > W: x = 10; y += rh + 10; rh = 0
    sheet.paste(t, (x, y), t); x += t.width + 16; rh = max(rh, t.height)
sheet.save(os.path.join(os.path.dirname(__file__), "orn3_sheet.png")); print("ok")
