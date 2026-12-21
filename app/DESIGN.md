---
name: Sadovsky Quality (דגנית QC)
description: Calm, large-target quality-control app for the Sadovsky factory floor, in Hebrew, with matching PDF reports
colors:
  brand: "#1a2f5e"
  brand-dark: "#0f1f44"
  brand-tint: "#f0f4fb"
  page: "#f0f4fb"
  ink: "#171717"
  white: "#ffffff"
  slate-50: "#f8fafc"
  slate-100: "#f1f5f9"
  slate-200: "#e2e8f0"
  slate-300: "#cbd5e1"
  slate-500: "#64748b"
  slate-600: "#475569"
  slate-700: "#334155"
  slate-900: "#0f172a"
  ok-green: "#15803d"
  ok-green-tint: "#f0fdf4"
  ok-green-ring: "#bbf7d0"
  alert-red: "#dc2626"
  alert-red-tint: "#fef2f2"
  alert-red-ring: "#fecaca"
  warn-amber: "#fbbf24"
  pdf-head: "#e6ecf8"
  pdf-border: "#cfd7e6"
typography:
  title:
    fontFamily: "Heebo, Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
  headline:
    fontFamily: "Heebo, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
  body:
    fontFamily: "Heebo, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Heebo, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 600
  pill:
    fontFamily: "Heebo, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.25rem
rounded:
  md: "6px"
  lg: "8px"
  xl: "12px"
  card: "16px"
  full: "9999px"
spacing:
  card: "16px"
  field-x: "14px"
  tap: "44px"
  nav: "48px"
components:
  header:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.white}"
    padding: "10px 16px"
  nav-tab:
    textColor: "{colors.slate-500}"
    height: "48px"
  nav-tab-active:
    textColor: "{colors.brand}"
  field:
    backgroundColor: "{colors.white}"
    textColor: "{colors.slate-900}"
    rounded: "{rounded.xl}"
    padding: "8px 14px"
    height: "44px"
  card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  pill-ok:
    backgroundColor: "{colors.ok-green}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  pill-bad:
    backgroundColor: "{colors.alert-red}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  pill-warn:
    backgroundColor: "{colors.warn-amber}"
    textColor: "{colors.slate-900}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  ok-notok-button:
    backgroundColor: "{colors.slate-100}"
    textColor: "{colors.slate-700}"
    rounded: "{rounded.xl}"
    padding: "0 16px"
    height: "44px"
  ok-notok-button-ok:
    backgroundColor: "{colors.ok-green}"
    textColor: "{colors.white}"
  ok-notok-button-not-ok:
    backgroundColor: "{colors.alert-red}"
    textColor: "{colors.white}"
  pdf-table-head:
    backgroundColor: "{colors.pdf-head}"
    textColor: "{colors.brand}"
---

# Design System: Sadovsky Quality (דגנית QC)

> This app follows the company-wide system in `תוכנות סדובסקי/סדובסקי-עיצוב/` (DESIGN.md, tokens.css, components.css). Aligned to it on 2026-12-21; where this file and the company system differ, the company system wins.

## Overview

**Creative North Star: "The Clipboard on the Factory Floor"**

(Proposed from the code and the way the app is used; to confirm with the owner.) A quality inspector holds a phone in one hand and a product in the other. The app behaves like a good clipboard: everything she has to decide is visible at once, every target is thumb-sized, nothing animates for its own sake, and what she has marked can be read from across the table. The look is quiet Sadovsky navy and white on a pale grey page, so the only saturated colours on screen are the ones that mean something: green for OK, red for not OK, amber for needs attention.

It belongs to the family of Sadovsky internal tools (order intake, box planner, container planner): Hebrew, right to left, navy, white cards. It is deliberately plainer than they are: no gradients, no glass, no decorative icons, because it is used standing up in bright light.

**Key Characteristics:**
- Navy header with the logo on a white chip; a sticky white tab strip underneath marks where you are.
- White 16px-rounded cards with a hairline ring and a faint shadow on a very light page.
- 44px minimum for every tappable element (nav is 48px).
- Status is colour plus icon plus word, never colour alone.
- Heebo throughout, tabular numerals for times and measurements.
- PDF reports share the same navy and the same restraint.

## Colors

One navy, a cool neutral ramp, and a three-signal status set. The neutrals come from the Tailwind slate ramp; the status colours are the Sadovsky design-system values (green-600 and red-600 are redefined in `globals.css` so white text on them passes AA).

### Primary
- **Sadovsky Navy** (brand, #1a2f5e): the header, the active tab underline (3px), focus outline (2px), primary buttons, `accent-color` for native controls, text selection at 22% mixed with white.
- **Deep Navy** (brand-dark, #0f1f44): pressed and hover states of navy surfaces.
- **Navy Tint** (brand-tint, #f0f4fb): quiet surfaces only: section bars, selected rows, the tab strip's hover. Keeps navy reserved for emphasis.

### Status
- **OK Green** (ok-green): OK buttons when selected, "תקין" pills, passed inspection tint (ok-green-tint with ok-green-ring).
- **Alert Red** (alert-red): "לא תקין" selected, failed inspection tint (alert-red-tint with alert-red-ring), the open-supplier-contacts badge.
- **Attention Amber** (warn-amber): "needs attention" pills, supplier contacted status. Always with dark text.

### Neutral
- **Page** (#f0f4fb) is the background; **Ink** (#171717) the default text; slate-900 for form text, slate-600/500 for secondary text and inactive tabs (slate-500 is the lightest allowed for text), slate-300 field borders, slate-200 card rings and dividers, slate-100 unselected segmented buttons, slate-50 read-only fields.

### Named Rules
**The Colour Is Never Alone Rule.** Every status colour is paired with an icon (check or triangle) and a word. Red and green are indistinguishable to many people and unreadable under factory light at a glance.

**The Reserved Navy Rule.** Navy marks emphasis and action. Backgrounds of lists and sections use navy-tint or white.

## Typography

**Font:** Heebo (loaded with `next/font`, fallback Arial). One Hebrew-native sans; hierarchy comes from weight and size.

### Hierarchy
- **Headline** (700, 24px): page titles inside the content.
- **Title** (700, 20px; 16px on phones): the header app title.
- **Body** (400, 15px, 1.5): fields and paragraphs.
- **Label** (600, 13px; tabs 13px on phones, 15px from `sm`): field labels, tab labels, button text.
- **Pill** (600, 12px, 20px line): status tags.
- Numbers: `tabular-nums` for times, counts and measurements.

## Layout

Mobile first; content max-width is 4xl (56rem) centred, with 16px side padding. The header and tab strip share that width. Tabs are equal-width on phones and padded on `sm`. Forms are single column. Fixed bottom bars (for example "finish inspection") add `env(safe-area-inset-bottom)` padding. `scroll-padding-top` is 4rem so anchors land below the sticky tab strip.

## Elevation & Depth

Almost flat. Cards use `shadow-sm` plus a 1px slate-200 ring; the header and tab strip are separated by a 1px border, not shadow. Overlays are the exception (`shadow-md`).

### Shadow Vocabulary
- **Card** (`shadow-sm` with `ring-1 ring-slate-200`): every card.
- **Raised** (`shadow-md`): menus and the fixed bottom bar only.

## Shapes

Soft but not playful: fields and segmented buttons 12px, cards 16px, small chips and the logo chip 6 to 8px, pills fully round. Toggle switches are pill-shaped with a round knob (knob moves left to turn on, because the app is right to left).

## Components

### Header
Navy bar, logo (height 36px on phones, 48px from `sm`) on a white rounded chip at the right, centred bold app title "סדובסקי · איכות ובקלות" (prefix hidden on phones), logout button (translucent white, 36px tall) at the left. User name shown from `sm`.

### Tab strip (MainNav)
Sticky white strip with a bottom border. Four tabs: הזמנות, בדיקות ייצור, קבלני משנה, פניות לספקים. Active tab: navy text and a 3px navy underline inset 8px from the tab edges. A red count badge floats over the corner of the supplier tab label.

### Fields
`field` utility: 44px tall, 12px radius, slate-300 border, white fill, 15px text, focus = navy border and a 20% navy ring. Read-only is slate-50 with slate-600 text.

### Cards
`card` utility: white, 16px radius, 16px padding, hairline ring. Tone variants (OK or not OK) only tint the surface and the ring (`green-50`/`green-200`, `red-50`/`red-200`) and add a check or triangle icon.

### OK / Not OK control
Two 44px buttons, minimum 76px wide. Unselected: slate-100 with slate-700 text. Selected OK: green with white text. Selected not OK: red with white text. Pressing the selected one again clears it. Used for every check on every screen.

### Switch
A real toggle for "inactive machine"; collapsing the machine card to its header when on.

### Pills
Rounded-full tags: green, red, amber, or neutral zinc with a ring. The label always names the status.

### Report PDF (signature component)
Built with react-pdf and the Heebo TTF. A 7pt navy band at the top of every page, a hairline footer with company line and page number, navy section titles on a pale-blue bar, table headers on `#e6ecf8` with navy text and `#cfd7e6` borders, zebra rows, and a signature rule above the inspector's name. Hebrew documents lay out rows with explicit `row-reverse` (title and first column on the right, logo on the left); English mirrors. Mixed Hebrew and Latin free text is rendered one word per element so sizes such as 40X60 keep their order.

## Do's and Don'ts

### Do:
- **Do** keep every tappable control at least 44px tall.
- **Do** pair every status colour with an icon and a word.
- **Do** use the shared pieces: `field`, `card`, `tabular` in `globals.css`; `Pill`, `OkNotOk`, `Switch`, `BackLink` and the icons in `src/components/ui.tsx`.
- **Do** isolate Latin or numeric values inside Hebrew lines with `<bdi>`.
- **Do** verify PDF layout by rendering and measuring positions, not by reading code.

### Don't:
- **Don't** use gradients, glass blur, side-stripe borders, emoji as icons, or gradient text.
- **Don't** put navy backgrounds on large list areas; use white or navy-tint.
- **Don't** change Hebrew copy as part of a visual change.
- **Don't** rely on `rtl:` variants; the app is right-to-left only.
- **Don't** use `flex: 0` for fixed PDF columns (it zeroes `flexBasis`); use `flexGrow: 0, flexShrink: 0, flexBasis: N`.
