---
name: "Công Sở Thực Chiến — Neo-Brutalism Comic Noir"
description: "Neo-Brutalism Công Sở x Comic Noir design system for a 100% zero-typing Vietnamese/English workplace sparring card-battler."
---

# DESIGN.md — Công Sở Thực Chiến (Workplace Sparring Arena)

> Use this document as the design system reference for **Codex**. For **Google Stitch**, paste it into the Design System settings. Treat the tokens, layout rules, and visual constraints below as requirements.

## 1. Brand & Visual Direction

* **Aesthetic:** *Neo-Brutalism Công Sở x Comic Noir* — crisp tactile paper-dossier surfaces, bold `#121215` ink outlines (`2.5px` solid), hard offset drop shadows (`4px 4px 0px` with zero blur), high-contrast Post-it yellow accents, comic-book expressive energy, and snappy indie card-battler polish (inspired by *Reigns* + *Balatro* + *Duolingo* kinetics).
* **Core Interaction Paradigm:** **100% Zero-Typing.** Never include chat text inputs, multiline forms, or typing keyboards. All actions are 1-thumb Tap, Tap-to-Preview, and Flick-Up card gestures.
* **Target Surface:** Mobile-First vertical 9:16 frame (`390×844` baseline), scaling cleanly into a centered Neo-Brutalist device shell on Desktop (`1280×800` / `1440×900`) over a dark dot-grid desk backdrop.
* **Bilingual Layout Safety (`vi` & `en`):** Vietnamese diacritics and slightly longer Vietnamese/English labels require generous line-height (`1.35–1.5`) and flexible pill/badge padding. Never clip text on 1-line badges.

---

## 2. Color System (Light Mode & Dark Mode)

### Light Mode — *"Hồ Sơ Công Sở Ban Ngày"* (Default)

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--background` | `#FBF7EE` | Warm archival dossier paper canvas + subtle dot-grid (`rgba(18,18,21,0.08)`, `16px`) |
| `--foreground` | `#121215` | Primary ink text, icons, bold headings |
| `--card` | `#FFFFFF` | Card surfaces, speech bubbles, stat bars container |
| `--primary` | `#FFE600` | Sticky-note yellow — primary CTAs, header banner, active highlights |
| `--primary-foreground` | `#121215` | High-contrast ink text on yellow |
| `--accent-tactical` | `#7C3AED` | Tactical / Self-Help strategy cards, Boundary meter, Holo card base |
| `--accent-hard` | `#FF3B30` | Blunt / Aggressive cards, Boss anger aura, Danger alerts, Stamp red |
| `--accent-soft` | `#10B981` | Soft / Yielding cards, Goal meter, Success / Unlocked badges |
| `--accent-rapport` | `#F43F5E` | Rapport heart meter, "Trà xanh" pink tint |
| `--accent-xray` | `#06B6D4` | X-Ray Mind Lens button, laser sweep beam, scanline accents |
| `--border-brutal` | `#121215` | Universal `2px–3px` solid strokes |
| `--shadow-brutal` | `4px 4px 0px #121215` | Hard Neo-Brutalist elevation (pressed state shifts `translate(2px, 2px)` with `1.5px` shadow) |

### Dark Mode — *"OT 22:30 Comic Noir"*

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--background` | `#0E0F14` | Deep midnight desk canvas + subtle yellow dot-grid (`rgba(255,230,0,0.08)`) |
| `--foreground` | `#F4F4F5` | Crisp off-white primary text |
| `--card` | `#181A22` | Elevated dark card & speech bubble surface |
| `--primary` | `#FFE600` | Retained high-visibility Post-it yellow for CTAs |
| `--primary-foreground` | `#0E0F14` | Dark ink on yellow |
| `--accent-tactical` | `#A78BFA` | Luminous violet readable on dark surfaces |
| `--accent-hard` | `#FB7185` | Vivid coral-red readable on dark surfaces |
| `--accent-soft` | `#34D399` | Mint-emerald readable on dark surfaces |
| `--accent-xray` | `#22D3EE` | Neon cyan for X-Ray scanlines & lens UI |
| `--border-brutal` | `#E4E4E7` | High-contrast light comic strokes (`2px–2.5px`) |
| `--shadow-brutal` | `4px 4px 0px #000000` | Crisp solid black drop shadow |

```yaml
colors:
  xray-surface: "#0F172A"
  xray-thought: "#FF5C77"
  light:
    background: "#FBF7EE"
    foreground: "#121215"
    surface: "#FBF7EE"
    on-surface: "#121215"
    card: "#FFFFFF"
    on-card: "#121215"
    primary: "#FFE600"
    on-primary: "#121215"
    accent-tactical: "#7C3AED"
    on-accent-tactical: "#FFFFFF"
    accent-hard: "#FF3B30"
    on-accent-hard: "#121215"
    accent-soft: "#10B981"
    on-accent-soft: "#121215"
    accent-rapport: "#F43F5E"
    on-accent-rapport: "#121215"
    accent-xray: "#06B6D4"
    on-accent-xray: "#121215"
    border-brutal: "#121215"
  dark:
    background: "#0E0F14"
    foreground: "#F4F4F5"
    surface: "#0E0F14"
    on-surface: "#F4F4F5"
    card: "#181A22"
    on-card: "#F4F4F5"
    primary: "#FFE600"
    on-primary: "#0E0F14"
    accent-tactical: "#A78BFA"
    on-accent-tactical: "#0E0F14"
    accent-hard: "#FB7185"
    on-accent-hard: "#0E0F14"
    accent-soft: "#34D399"
    on-accent-soft: "#0E0F14"
    accent-rapport: "#F43F5E"
    on-accent-rapport: "#0E0F14"
    accent-xray: "#22D3EE"
    on-accent-xray: "#0E0F14"
    border-brutal: "#E4E4E7"
```

---

## 3. Typography

* **Display & UI Sans:** `Be Vietnam Pro` — ExtraBold (`800`) / Black (`900`) for headers, card titles, stamps; SemiBold (`600`) / Bold (`700`) for dialogue and body copy. Full Vietnamese diacritic support.
* **Metadata & Tactical Tags:** `JetBrains Mono` — ExtraBold (`800`), uppercase, slight tracking (`0.05em`) for dossier codes (`HỒ SƠ #01`), turn counters (`HIỆP 1/3`), survival rates (`14%`), and card style pills (`CỨNG RẮN`, `CHIẾN THUẬT`).
* **X-Ray Inner Thoughts (Handwritten):** `Caveat` (`700`) — expressive slanted red handwritten text (`#FF5C77`) revealed inside the dark scanline X-Ray speech bubble.

```yaml
typography:
  display-lg:
    fontFamily: "Be Vietnam Pro"
    fontSize: 36px
    fontWeight: 900
    lineHeight: 1.35
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: "Be Vietnam Pro"
    fontSize: 28px
    fontWeight: 900
    lineHeight: 1.35
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: "Be Vietnam Pro"
    fontSize: 24px
    fontWeight: 900
    lineHeight: 1.35
    letterSpacing: -0.01em
  headline-md:
    fontFamily: "Be Vietnam Pro"
    fontSize: 20px
    fontWeight: 800
    lineHeight: 1.35
  title-md:
    fontFamily: "Be Vietnam Pro"
    fontSize: 16px
    fontWeight: 800
    lineHeight: 1.4
  body-lg:
    fontFamily: "Be Vietnam Pro"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
  body-md:
    fontFamily: "Be Vietnam Pro"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.5
  label-md:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 800
    lineHeight: 1.4
    letterSpacing: 0.05em
  label-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 800
    lineHeight: 1.4
    letterSpacing: 0.05em
  xray-hand:
    fontFamily: "Caveat"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.4
```

---

## 4. Geometry, Spacing & Component Rules

* **Border Radius:**
  * Containers & Dossier Cards: `16px` (`rounded-2xl`)
  * Tactical Playing Cards: `16px` (`rounded-2xl`)
  * Buttons & Chips: `10px–12px` (`rounded-xl` / `rounded-lg`)
  * Status Meters & Pills: `9999px` (`rounded-full`)
* **Borders & Shadows:** Every interactive card, button, speech bubble, and badge has a `2px` or `2.5px` solid `--border-brutal` border and hard offset shadow (`2.5px–4px`). No soft blurred SaaS shadows.
* **Touch Targets:** Minimum `44×44px` for header utility buttons (`ThemeToggle`, `LocaleSwitcher`, `AudioStealthToggle`, `X-Ray`).
* **Component Mapping (`shadcn/ui` Compatibility):**
  * `Button`, `Card`, `Badge`, `Tabs`, `Dialog` / `Sheet`, `Toast` are styled via semantic CSS variables above so Stitch designs translate 1-to-1 into customized `shadcn/ui` primitives.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 24px
  page-margin: 16px

rounded:
  sm: 8px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  full: 9999px

motion:
  press:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  card-flip:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  laser-sweep:
    duration: 300ms
    delay: 0ms
    timingFunction: ease-in-out
```

---

## 5. Signature Visual Patterns (Must Preserve Across All Screens)

1. **3-State Office Stealth Audio Toggle:** Always visible in top chrome (`🔊 Full` / `🎵 SFX Only` / `🔇 Stealth Muted`).
2. **Survival Triangle Meters:** Horizontal 3-column HUD at top of Arena (`🎯 Goal`, `❤️ Rapport`, `👑 Boundary`) with thick borders, pulsing *Reigns*-style risk prediction dots above affected meters, and floating `+18` / `-25` numbers.
3. **Expressive Comic SVG Avatar:** Circular badge-framed office character with visible emotional states (`smug`, `angry` with red veins, `shocked` with sweat drop, `impressed` with sparkles).
4. **X-Ray Mind Lens Speech Bubble:** Normal crisp comic bubble flips via a vertical cyan laser beam into a dark navy scanline surface (`#0F172A` + `#22D3EE` border) revealing red handwritten inner truth.
5. **Fanned 3-Card Tactical Hand:** Bottom hand of 3 slightly rotated cards (`-3.5deg`, `0deg`, `+3.5deg`), color-coded top badge (`Red`, `Emerald`, `Violet`), short tactical title, and `VUỐT LÊN ⬆️` / `FLICK UP ⬆️` cue. Above it sits a dark Preview Strip showing the full spoken line + 1-tap `TUNG ⬆️` CTA when a card is selected.
6. **Heavy Rubber Stamp ("CỘP!") + Holographic 3D Loot Card:** Result screen combines an angled red/green ink stamp over an HR dossier card with an iridescent deep-violet holographic collectible self-help card and a 1-tap Zalo/Email copy box.

## Components

The references below come from the Stitch export. When the HTML sticker sheets
are available, look for `<!-- COMPONENT: name -->` markers in `components/`.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
