"""Turn the streetifybd.com catalogue scrape into the storefront's product shape,
for local development only (src/dev/demo-catalog.json).

  python scripts/build-demo-catalog.py [path/to/products-full.json]
"""
import json, re, sys, os

SRC = sys.argv[1] if len(sys.argv) > 1 else r"E:/code/medusa-backend/reference/streetifybd/products-full.json"
OUT = os.path.join(os.path.dirname(__file__), "..", "src", "dev", "demo-catalog.json")
SITE = "https://streetifybd.com"
SIZE_OK = re.compile(r"^(XXS|XS|S|M|L|XL|XXL|XXXL|\d{2})$")

def img(u):
    return u if u.startswith("http") else SITE + u

def handle(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

raw = [p for p in json.load(open(SRC, encoding="utf8")) if not p.get("archived_at")]
raw.sort(key=lambda p: (p.get("sort_order") or 0))

products, cats = [], {}
for p in raw:
    sizes = [s for s in (p.get("sizes") or []) if SIZE_OK.match(s.strip().upper())] or ["M", "L", "XL"]
    sold = p.get("status") == "sold-out"
    base_price = p.get("price") or None
    variants = []
    for v in p.get("variants") or []:
        stock = {s: (0 if sold else int((v.get("stock") or {}).get(s, 5) or 0)) for s in sizes}
        price = v.get("price") or base_price
        variants.append({"id": v["id"], "name": v.get("name") or "Default", "hex": v.get("hex") or "#1a1a1a",
                         "swatchImage": v.get("swatchImage") and img(v["swatchImage"]),
                         "images": [img(u) for u in v.get("images") or []] or [img(u) for u in p.get("images") or []],
                         "price": price, "prices": {s: price for s in sizes}, "stock": stock, "ids": {s: f'{v["id"]}-{s}' for s in sizes}})
    if not variants:
        stock = {s: (0 if sold else 5) for s in sizes}
        variants.append({"id": "default", "name": p.get("colorway") or "Default", "hex": "#1a1a1a", "swatchImage": None,
                         "images": [img(u) for u in p.get("images") or []], "price": base_price,
                         "prices": {s: base_price for s in sizes}, "stock": stock, "ids": {s: f'{p["id"]}-{s}' for s in sizes}})
    if not variants[0]["images"]:
        continue
    cat = p.get("category") or "Drop Shoulder"
    h = handle(cat)
    cats.setdefault(h, {"id": f"demo-{h}", "handle": h, "title": cat, "show_on_home": True, "image_url": variants[0]["images"][0], "size_guide": "pants" if "pant" in h or "jean" in h else "tshirt"})
    products.append({
        "id": p["id"], "slug": p["slug"], "name": p["name"], "description": p.get("description") or "",
        "category": cat, "collectionIds": [f"demo-{h}"], "collectionHandles": [h],
        "gsm": p.get("gsm") or "", "fabric": p.get("fabric") or "", "print": p.get("print"), "fit": p.get("fit") or "",
        "fitNotes": p.get("fit_notes") or "", "sizes": sizes, "images": variants[0]["images"],
        "status": "in-stock", "badge": None, "price": base_price, "compareAt": None, "variants": variants,
        "sizeGuide": "custom" if p.get("custom_sizing") and p.get("custom_sizes") else cats[h]["size_guide"],
        "customSizes": [{"size": c.get("size"), "waist": c.get("waist"), "length": c.get("length"), "legOpening": c.get("leg_opening") or c.get("legOpening")} for c in p.get("custom_sizes") or []],
    })

order = ["drop-shoulder", "sets", "long-sleeves", "jerseys", "sweatpants", "meme-tees", "hoodies", "baggy-jeans"]
collections = sorted(cats.values(), key=lambda c: order.index(c["handle"]) if c["handle"] in order else 99)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump({"collections": collections, "products": products}, open(OUT, "w", encoding="utf8"), ensure_ascii=False)
print(len(products), "products,", len(collections), "collections ->", os.path.normpath(OUT))
