# Streetify storefront design system

Scope: the public storefront (`html.store`). The admin at `/adminsawab` keeps its own older system and is out of scope.

## World

The store is the brand's Instagram grid made walkable: flat-lay garments floating on a photocopied concrete wall, photocopy-paper category cards with a Bangla word over a heavy italic category name, the graffiti logo stamped in the corner of every product photo, and one blood red lifted from the prints. Y2K/goth through material (xerox, concrete, torn paper, blackletter red), not through chrome gradients, glows or glass.

## Color (Committed strategy)

| Token | Value | Role |
|---|---|---|
| `--color-ink` | `#0b0b0a` | page ground (with faint black photocopy mottling) and type on wall/paper |
| `--color-ink-2` | `#171715` | raised dark surfaces |
| `--color-bone` | `#ecebe6` | type on dark |
| `--color-fog` | `#acaba5` | secondary type on dark (≥4.5:1 on ink) |
| `--color-wall` | `#8e8e8a` | concrete wall bands, product plates |
| `--color-paper` | `#d9d8d2` | photocopy cards and closing band |
| `--color-blood` | `#d3262b` | the only accent: primary button, prices on dark, selected size/plan/filter, badges, focus ring, selection |
| `--color-maroon` | `#5b1a1e` | prices on the wall (red fails contrast on grey) |

Rules: red is never decorative. No gradients on type. No glass, no blur, no glows.

## Type

- Display: **Archivo** italic, weight 900, `font-stretch: 68%`, uppercase, line-height .92 (`.font-display`). Headings, product names, prices, buttons.
- Body: Archivo regular width, 400–600.
- Bangla accent: **Hind Siliguri** 700 (`.font-bangla`), only as the word above a category name (টাফ, ভারী, ঢিলা, রেট্রো).
- Gothic accent: **Grenze Gotisch** (`.font-gothic`), reserved for red print-style moments; use sparingly.
- Numbers that align (prices, counts, order numbers) use `tabular-nums`.

## Materials (CSS classes in `src/index.css`)

- `.wall` — concrete: grey base + SVG turbulence dark patches + fine white grain.
- `.paper` — photocopy paper with black speckle.
- `.tear-b` — torn photocopy bottom edge (mask), used where a wall band meets the black ground.
- `.xerox` — grayscale/high-contrast/multiply treatment for photos printed on paper cards.
- `.stamp` — the logo, whitened, bottom-right of every product photo.

## Components

- Buttons: square. `.btn-chrome` = solid blood red, bone italic display type, 3px hard black offset shadow; press moves the button into its shadow. `.btn-ghost` = 1.5px bone outline, fills bone on hover. Min height 44px.
- Selected state (`.chrome-fill`): red fill + hard shadow. Every choice marks itself.
- Inputs: black field, 1.5px border, red border on focus, 16px text on mobile.
- Header: solid black strip, logo left, nav centred (desktop), bag + menu right.
- Product card: square plate (wall behind the photo on dark ground; soft drop shadow when on the wall), corner logo stamp, red badge flush top-left, rotated "Sold out" tag, name + price in display type.
- Category card: paper square, Bangla word, italic name, `-->`, xerox photo rising from the bottom.

## Motion

- Signature: **photocopier scan** (`.scan`) — the hero plate prints top-to-bottom under a passing light bar, 0.9s, `cubic-bezier(.16,1,.3,1)`.
- Card → product: View Transition, the tapped photo grows into the product photo (0.42s).
- Bag drawer slides from the right (0.4s in, 0.24s out); support panel grows from its button.
- Bag count pops on add. Category photo rises on hover.
- `prefers-reduced-motion`: movement and scan removed; fades and state colour kept.

## Don'ts

Eyebrow labels, numbered sections, italic accent words in otherwise roman headlines, rounded pills, glass panels, chrome gradient text, cards for every section, decorative glows.
