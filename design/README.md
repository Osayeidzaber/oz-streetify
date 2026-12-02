# Streetify storefront design (Dec 2026)

Live canvas: https://claude.ai/artifact/HzowVeQU2zzxR36WvWZbeK (private until shared)

## What's here

- `boards/` — every page as a Claude Design board (`.dc.html`) plus `canvas.json`.
  - Desktop: `Main` (homepage), `VariantB` (collection), `VariantC` (product), `Checkout`, `Order` (tracking), `Track` (lookup), `About`, `Contact`, `NotFound`, `BagDrawer`
  - Phone: `MobileA` (homepage), `MobileE` (collection), `MobileF` (product), `MobileMenu`, `MobileCheckout`
  - Image paths (`/_blob/...`) only resolve on the canvas; the same files are in `assets/`.
- `generator/` — the Python scripts that produced the boards (`gen.py` → `gen4.py`, each builds on the last) and cut the ornaments (`cut*.py`).
- `assets/ornaments/` — gothic ornaments and the owner's drawings, cut to white-on-transparent.
- `assets/photos/` — product and category photos taken from streetifybd.com, and the sharp chrome logo cut from `public/brand/social-preview.png`.

## The look

- Ground: black to charcoal (`#0a0b0c` → `#030303`), soft grey glow top-left. No red, no colour accent.
- Chrome: silver gradient text (`#fff → #e3e6e9 → #7d838a → #f2f4f6 → #9fa5ab → #fff`) and silver pill buttons.
- Type: UnifrakturMaguntia (big gothic titles, e.g. hero "Streetify"), Cinzel (headings), Cormorant Garamond italic in chrome (accent word in a heading), Space Grotesk uppercase with wide tracking (small labels).
- Ornaments: gothic crosses beside headings, crown + scroll divider in the hero, drape divider between sections, sticker wall of the owner's drawings.
- Header: thin top strip (COD · bKash · 64 districts), then nav left, logo between two crosses centre, search + silver-count Bag pill right.
- Lines: 1px `rgba(220,225,230,.14)`; product frames 1px light border; pills fully round.
