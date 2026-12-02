from PIL import Image, ImageOps
import sys, os
SRC = r"C:/Users/zaber/AppData/Local/Temp/claude/8b4cf76a89e0ce72/3b4ea6a7-b27c-426f-af89-d469993114a5/images/"
OUT = os.path.join(os.path.dirname(__file__), "orn")
os.makedirs(OUT, exist_ok=True)
CUTS = {
 "4": {"cross-ornate": (22, 210, 212, 470), "cross-tall": (535, 205, 705, 645), "scrolls": (350, 450, 535, 595),
       "flourish": (10, 635, 215, 975), "oval": (250, 650, 450, 970), "diamond": (570, 20, 695, 115), "dagger": (185, 390, 290, 695)},
 "5": {"skull": (12, 12, 182, 198), "butterfly": (188, 22, 398, 218), "angel": (412, 22, 612, 248), "star": (618, 22, 728, 104),
       "cross-thin": (602, 160, 728, 360), "crown": (378, 190, 508, 372), "heart": (352, 570, 472, 708), "stars": (12, 395, 162, 540),
       "moons": (268, 790, 412, 892), "divider": (12, 785, 272, 895), "divider-top": (168, 212, 368, 332), "spider": (28, 200, 162, 390)},
}
for src, cuts in CUTS.items():
    im = Image.open(SRC + src + ".jpg").convert("L")
    for name, box in cuts.items():
        c = im.crop(box)
        # ink = darkness; soft threshold keeps the etched texture
        a = c.point(lambda v: 0 if v > 205 else min(255, int((205 - v) * 1.8)))
        out = Image.new("RGBA", c.size, (242, 242, 240, 0))
        out.putalpha(a)
        bb = a.getbbox()
        if bb: out = out.crop(bb)
        out = out.resize((out.width * 2, out.height * 2), Image.LANCZOS)
        out.save(os.path.join(OUT, name + ".png"))
        print(name, out.size)
