---
name: Streetify
description: Black-and-chrome gothic streetwear storefront. Streetify your closet today.
colors:
  void: "#030303"
  ink: "#0a0b0c"
  ink-2: "#121316"
  bone: "#ecedef"
  fog: "#9aa0a6"
  chrome: "#d9dde1"
  chrome-shadow: "#7d838a"
  line: "rgba(220,225,230,0.14)"
typography:
  gothic:
    fontFamily: "UnifrakturMaguntia, serif"
    fontWeight: 400
    lineHeight: 1
  display:
    fontFamily: "Cinzel, ui-serif, Georgia, serif"
    fontSize: "clamp(2.25rem, 6vw, 3.75rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "0.01em"
  title:
    fontFamily: "Cinzel, ui-serif, Georgia, serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.35
  accent:
    fontFamily: "Cormorant Garamond, serif"
    fontWeight: 600
  body:
    fontFamily: "Space Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Space Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    letterSpacing: "0.22em"
rounded:
  none: "0px"
  pill: "999px"
spacing:
  gutter-mobile: "16px"
  gutter-desktop: "40px"
  section: "96px"
components:
  button-primary:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "16px 32px"
    height: "48px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.bone}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "16px 32px"
    height: "48px"
  product-card:
    backgroundColor: "{colors.ink-2}"
    textColor: "{colors.bone}"
    rounded: "{rounded.none}"
  badge:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
---

# Design System: Streetify

Scope: the public storefront (`html.store`, tokens in `src/index.css`). The admin at `/adminsawab` keeps its own system. Board reference: `design/README.md`.

## Overview

**Creative North Star: "The Chrome Reliquary"**

The store is a black vault where garments are kept like relics: silver chrome type catches the light, gothic blackletter names the house, and the owner's hand-drawn ornaments (crosses, crowns, chained hearts, bats) sit at the edges like stickers on a case. The world is Y2K goth: chrome over black, never colour.

Density is low and the ground stays dark. Chrome is the only "accent", so its value depends on its scarcity. The product photograph is the relic; chrome and ornament frame it.

**Key Characteristics:**
- Near-black ground with one soft grey glow at the top left.
- Silver chrome gradient on display words and the primary button; no hue anywhere.
- Gothic blackletter for the wordmark and big moments, Cinzel for headings, Cormorant italic for one accent word.
- Owner-drawn ornaments, white on transparent, used as punctuation.
- Round silver pills for actions; square frames for products.

## Colors

A monochrome palette: black, charcoal, bone and silver. The only "colour" is the chrome gradient's light.

### Primary
- **Polished Chrome** (chrome): the primary button fill, badges, selection highlight, and the midtone of the chrome gradient (`#fff → #e3e6e9 → #7d838a → #f2f4f6 → #9fa5ab → #fff`).
- **Chrome Shadow** (chrome-shadow): the dark band inside the chrome gradient that makes it read as metal.

### Neutral
- **Void** (void): the bottom of the page-ground gradient.
- **Vault Black** (ink): the page ground and text on chrome.
- **Case Charcoal** (ink-2): raised plates, product-photo backgrounds, drawers.
- **Bone** (bone): primary text on dark.
- **Fog** (fog): secondary text, prices struck through, labels.
- **Hairline** (line): every divider and frame border.

### Named Rules
**The No-Hue Rule.** The storefront carries no coloured accent. State (selected, active, focus) is shown with bone, chrome or a border, never with a hue. The `--color-blood` and `--color-maroon` tokens are legacy names that now resolve to silver and fog; don't reach for them expecting red.

**The Rare Chrome Rule.** Chrome gradient text appears at most once per viewport: the hero wordmark, or one accent word in a section heading. Body copy, labels, prices and stats are solid bone or fog.

## Typography

**Wordmark Font:** UnifrakturMaguntia
**Display Font:** Cinzel (with Georgia)
**Accent Font:** Cormorant Garamond italic
**Body / Label Font:** Space Grotesk (with system-ui)

**Character:** Blackletter and Roman capitals give the house its relic feel; Space Grotesk keeps prices, sizes and labels plainly legible.

### Hierarchy
- **Gothic** (400, very large, line-height 1): the "Streetify" wordmark and at most one big poster word per page. Never for anything that must be read quickly.
- **Display** (700, clamp 36–60px, 1.05): section headings, in Cinzel mixed case.
- **Accent** (Cormorant 600 italic, 1.12em of its heading): one closing word or phrase inside a display heading, in chrome.
- **Title** (Cinzel 700, 16–17px): product names on cards.
- **Body** (Space Grotesk 400, 15px, 1.6, max 65ch): descriptions and policy copy.
- **Label** (Space Grotesk 500, 12px, uppercase, 0.22em tracking): nav, buttons, badges, product meta.

### Named Rules
**The 12px Floor Rule.** No text the shopper needs to read is smaller than 12px. Uppercase tracked labels at 9–10px are below this floor and should be raised.

**The One Blackletter Rule.** Blackletter is for the brand's name and poster moments. Menus, buttons and anything scanned under pressure use Space Grotesk.

## Layout

Content sits in a `max-width: 1440px` container with 16px gutters on phones and 40px on desktop. Sections breathe at about 96px vertically on desktop and 64px on phones. The header is fixed: a thin strip (cash on delivery, bKash, 64 districts) over a 64px (phone) or 84px (desktop) bar. On desktop, nav sits left, the logo centred between crosses, and search plus the Bag pill right. On phones, a menu button replaces the nav and the bag opens as a bottom sheet. Product grids run 2 columns on phones and 4 on desktop. Layouts use `100svh` and respect safe-area insets.

## Elevation & Depth

Depth comes from tone and light, not stacked shadows. The page ground is a black gradient with one soft radial glow top left. Plates are a step lighter (ink-2) and separated by hairlines. The only cast shadows sit under the primary button and under cards on hover.

### Shadow Vocabulary
- **Button set** (`box-shadow: inset 0 1px #fff9, 0 10px 30px -14px #000`): the primary chrome pill, a highlight on top and a soft drop below.
- **Card lift** (`box-shadow: 0 30px 60px -30px #000c, 0 0 0 1px #a9afb459`): product cards on hover, with a 4px rise.

### Named Rules
**The Quiet Glow Rule.** Glows stay faint (white at 5–8% or less) so the chrome stays the brightest thing on screen.

## Shapes

Two forms: fully round pills (999px) for actions and badges, and square frames (0 radius, 1px hairline) for product photos, cards and panels. Ornaments are the only organic shapes.

## Components

### Buttons
- **Shape:** fully round pill (999px), 48px tall.
- **Primary (chrome):** silver gradient (`#f4f5f7 → #aeb3b8`) with vault-black label, uppercase, tracked. Hover brightens 8%; active scales to 0.98.
- **Ghost:** transparent with a 1px chrome border and bone label; hover fills at 6% white.
- **Rule:** one primary per viewport; a secondary action is ghost.

### Badges
- **Style:** chrome pill, vault-black uppercase label (new, limited, low stock). Sold out is a square bone-outlined tag on a darkened photo.

### Product Card
- **Frame:** square, ink-2 photo plate, no radius.
- **Behaviour:** the second photo crossfades in on hover; a "View piece" bar slides up; the photo grows into the product page through a view transition.
- **Meta:** category line (label), name (title), price (body, tabular figures) with GSM in fog. Colour swatches are round and at least 28px with 8px gaps.

### Navigation
- **Desktop:** uppercase tracked labels in fog, bone with a 1px underline when active.
- **Phone:** full-screen menu; items set in Cinzel or Space Grotesk, not blackletter.

### Section Heading
Optional label above, Cinzel heading, last phrase in chrome Cormorant italic, optionally flanked by thin gothic crosses.

### Ornaments
Owner-drawn white-on-transparent PNG/WebP art in `public/ornaments/`. Used as punctuation beside headings, around the hero wordmark, or as faint background marks.

## Do's and Don'ts

### Do:
- **Do** keep the owner-approved homepage layout (hero, section order) as shipped; fix within it.
- **Do** keep chrome scarce: one chrome moment per viewport (The Rare Chrome Rule).
- **Do** keep every readable label at 12px or larger.
- **Do** use round chrome pills for actions and square hairline frames for products.
- **Do** respect `prefers-reduced-motion`: sheen, marquee, drift and rise animations stop.

### Don't:
- **Don't** introduce a hue accent (red, blue, gold); state is shown with bone, chrome or a border.
- **Don't** set menus, buttons or prices in blackletter.
- **Don't** put chrome gradient on body copy, stats or labels.
- **Don't** use the legacy wall/paper/blood tokens to mean concrete, paper or red; they no longer render that way.
