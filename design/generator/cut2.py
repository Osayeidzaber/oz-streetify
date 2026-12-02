from PIL import Image
import os
SRC = r"C:/Users/zaber/AppData/Local/Temp/claude/8b4cf76a89e0ce72/3b4ea6a7-b27c-426f-af89-d469993114a5/images/"
OUT = os.path.join(os.path.dirname(__file__), "orn2"); os.makedirs(OUT, exist_ok=True)
CUTS = {
 "6.jpg": {"chain-cross": (188, 18, 312, 238), "window": (483, 18, 588, 238), "bat-heart": (153, 252, 322, 442), "barb-heart": (8, 232, 142, 418),
           "chain-cross2": (438, 368, 572, 602), "window2": (208, 618, 332, 862)},
 "7.jpg": {"cross-b": (18, 372, 228, 652), "swallow": (238, 305, 502, 862), "swirl": (18, 652, 338, 908)},
 "8.jpg": {"star-eye": (105, 270, 630, 775)},
 "10.jpg": {"chrome-star": (172, 512, 318, 658), "ball8": (488, 440, 662, 612), "dragonfly": (3, 798, 182, 942)},
 "11.jpg": {"eye-horn": (12, 125, 728, 1005)},
 "12.png": {"spine": (212, 22, 462, 862), "drape": (48, 862, 632, 1182)},
 "13.jpg": {"sword": (142, 18, 512, 1182)},
}
for src, cuts in CUTS.items():
    im = Image.open(SRC + src).convert("L")
    for name, box in cuts.items():
        c = im.crop(box)
        a = c.point(lambda v: 0 if v > 215 else min(255, int((215 - v) * 1.7)))
        out = Image.new("RGBA", c.size, (236, 237, 239, 0)); out.putalpha(a)
        bb = a.getbbox()
        if bb: out = out.crop(bb)
        if out.width < 400: out = out.resize((out.width * 2, out.height * 2), Image.LANCZOS)
        out.save(os.path.join(OUT, name + ".png"))
W = 1600; sheet = Image.new("RGB", (W, 1000)); x = y = 10; rh = 0
for f in sorted(os.listdir(OUT)):
    t = Image.open(os.path.join(OUT, f)); t.thumbnail((220, 300))
    if x + t.width > W: x = 10; y += rh + 10; rh = 0
    sheet.paste(t, (x, y), t); x += t.width + 20; rh = max(rh, t.height)
sheet.save(os.path.join(os.path.dirname(__file__), "orn2_sheet.png")); print("ok")
