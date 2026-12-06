---
name: TwoOfUs
description: A long-distance photobooth printed like paper — ink frames, sticky tape and stamped numbers.
colors:
  booth-paper: "#FFFDF5"
  press-ink: "#1E1E1E"
  flash-butter: "#FFE66D"
  bubblegum: "#FF8FAB"
  daylight-sky: "#8ECAE6"
  mint-gel: "#B8F2E6"
  shutter-red: "#EF476F"
  postmark-blue: "#118AB2"
  midnight-stock: "#141B41"
typography:
  display:
    fontFamily: "Bricolage Grotesque, ui-rounded, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  display-compact:
    fontFamily: "Bricolage Grotesque, ui-rounded, system-ui, sans-serif"
    fontSize: "2.25rem"
  screen-title:
    fontFamily: "Bricolage Grotesque, ui-rounded, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.0
    letterSpacing: "-0.03em"
    fontWeight: 700
    lineHeight: 1.0
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Bricolage Grotesque, ui-rounded, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bricolage Grotesque, ui-rounded, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Work Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  small:
    fontFamily: "Work Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.78125rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "\"DM Mono\", ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.18em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "16px"
  xl: "18px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.flash-butter}"
    textColor: "{colors.press-ink}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
  button-secondary:
    backgroundColor: "{colors.booth-paper}"
    textColor: "{colors.press-ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  panel-paper:
    backgroundColor: "{colors.booth-paper}"
    textColor: "{colors.press-ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  chip-filter:
    backgroundColor: "{colors.booth-paper}"
    textColor: "{colors.press-ink}"
    rounded: "{rounded.pill}"
    padding: "8px 14px"
  input-field:
    backgroundColor: "{colors.booth-paper}"
    textColor: "{colors.press-ink}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
---

# Design System: TwoOfUs

## Overview

**Creative North Star: "The Paper Photobooth"**

TwoOfUs is built to look like the booth's output, not like software: sheets of cream paper with ink
frames, strips taped down, numbers stamped in a mono face, and colour coming from gels and flash rather
than from UI chrome. Density is low — one focal object per screen, generous margins, and controls that
sit beside the focal object rather than above it.

The confirmed voice is **tactile and playful**: corners are rounded but never soft enough to lose the
ink line, shadows are hard offsets that read as printed registration, and every interactive thing
physically moves when pressed. The incumbent implementation carries 2px ink outlines and
3–6px hard offset shadows; the confirmed direction of travel is **lighter and softer** — new or
revised components should move to 2px outlines and a half-step softer radius, never heavier.

Current expression lives on three surfaces: a taped poster + form column (setup), a framed viewfinder
with a control rail (capture), and a paper studio where the strip is the page (studio/export).

**Key Characteristics:**
- Cream paper ground (`#FFFDF5`) with press-ink lines (`#1E1E1E`).
- Two type voices only: Bricolage Grotesque for everything read, DM Mono for stamps, numbers and data.
- Hard offset shadows as registration marks, never ambient blur.
- Bright gel colours used as fills at small area — never as text on cream.
- Interactive elements translate 2px and drop their shadow when pressed.

## Colors

A candy-print palette on warm cream: one ink structure, five gel accents, and no gradients.

### Primary
- **Press Ink** (`#1E1E1E`): every border, every piece of body text, the hard shadows. Structural, not decorative.
- **Booth Paper** (`#FFFDF5`): the page, panel fill, and input ground. Never pure white.

### Secondary
- **Flash Butter** (`#FFE66D`): primary action fill, the camera mat, selected chips. The "do this next" colour.

### Tertiary
- **Bubblegum** (`#FF8FAB`): celebration, active shot marker, the wordmark highlight bar.
- **Daylight Sky** (`#8ECAE6`): informational strips (pose cue) and one of the two partner tints.
- **Mint Gel** (`#B8F2E6`): the second partner tint, confirmation fills, send-back success.
- **Shutter Red** (`#EF476F`): destructive or alerting only — error headers, "live" dot.
- **Postmark Blue** (`#118AB2`) and **Midnight Stock** (`#141B41`): stamps, postmarks, and the dark template ground.

### Neutral
- **Booth Paper** is the only light ground; **Press Ink** at 45–75% opacity carries secondary text, hints and rules.
- No greys are defined; muted text is ink at reduced opacity so it stays in the same hue family.

### Named Rules
**The Ink-First Rule.** A surface is either bounded by a 2px ink line or it is not a surface at all. There is no "borderless card" in this system.

**The Accent-Budget Rule.** Bright tokens are fills only, covering under ~20% of any screen. A bright colour never sets text on cream — contrast is ~1.1:1 and reads as a bug.

**The Ink-Text Rule.** Secondary text is `press-ink` at 45–75% opacity, never grey and never a tinted neutral.

## Typography

**Display Font:** Bricolage Grotesque (with ui-rounded, system-ui fallback)
**Body Font:** Work Sans (with system-ui, -apple-system fallback)
**Label/Mono Font:** DM Mono (with ui-monospace fallback)

**Character:** Three voices, three jobs. Bricolage Grotesque is the poster voice — a condensed-capable grotesque with wonky, hand-cut counters, used only for the wordmark, screen titles and section headings. Work Sans is the reading voice: a plain, slightly warm sans that carries all prose, labels on fields and buttons. DM Mono is the machine voice: frame counters, dates, codes and the smallest metadata. Nothing overlaps.

### Hierarchy
- **Display** (700, clamp 2.6rem → 4.6rem, 0.86–1.0): wordmark and screen titles; drops to 1.625rem (26px) on phones.
- **Display compact** (700, 2rem–2.25rem / 32–36px, 1.0): screen titles on desktop; 1.625rem on phones.
- **Headline** (700, 1.625rem, 1.1): section headings inside a screen.
- **Title** (700–600, 1.375rem, 1.15): panel headings and card titles.
- **Body** (400, 0.9375rem / 15px, 1.55): all prose and hints; measure held to ~60–70ch.
- **Small** (400, 0.78125rem / 12.5px, 1.5): secondary copy, captions under artefacts.
- **Label** (500, 0.6875rem / 11px, 0.12em, uppercase): stamps, counters, metadata. DM Mono only.

### Named Rules
**The Three-Voice Rule.** A family never does another family's job: Bricolage Grotesque is never set below 18px, Work Sans never appears in a display size, DM Mono never sets a sentence.

**The Stamp Rule.** DM Mono is for numbers, dates, codes, counters and micro-labels, always with `font-variant-numeric: tabular-nums` where values align.

**The Quiet Tracking Rule.** Display tracking stays between -0.02em and -0.04em; mono labels stay at 0.12em. Wider tracking on caps is the fastest way to make the interface look generated.

## Layout

Mobile-first, one column, 16px page gutters, 8px rhythm stepping to 12/16/24/32. Breakpoints are content-driven at **640px** (`sm`) and **1024px** (`lg`); there is no third desktop breakpoint.

- Content caps at **1024px** (`max-w-5xl`); the setup screen splits into a 400px poster column plus a form column, sticky on desktop.
- Capture is a two-column composition at `lg`: a vertically centred viewfinder column and a **360px control rail** (stepper, cue, filters, ghost, thumbnails, shutter). It fits a 1440×900 viewport with no vertical scroll.
- Studio and export fit the artefact to the viewport: the board column is capped by available height, never by a fixed pixel width.
- The studio board lets the page scroll through it: the Konva stage uses `touch-action: pan-y`, and only a gesture that starts on a sticker takes `none` for its duration. Scrolling the page must never require aiming at the margins.
- The bottom action bar is **fixed** on phones (with `safe-area-inset-bottom` padding and matching content padding) because a sticky last child is unreliable once the flex column overflows; on desktop it is a static grid row in the rail.
- Boards are fixed design spaces, not responsive: **900×1590** (strip) and **900×772** (split), exported at exactly 1800px wide.

## Elevation & Depth

Depth is **structural, never ambient**: no blurred shadows exist. A lifted object casts a hard offset block — `4px 4px 0` normally, `8px 8px 0` on the camera frame and poster. Sheet-like surfaces (paper panels, form groups) sit flat with an ink border and no shadow, which is what distinguishes "paper" from "control" in this system.

### Shadow Vocabulary
- **Press offset** (`box-shadow: 3px 3px 0 #1E1E1E`): buttons, chips when selected, primary panels.
- **Deep offset** (`box-shadow: 6px 6px 0 #1E1E1E`): the camera frame and full-bleed hero cards only.
- **Tiny offset** (`box-shadow: 2px 2px 0 #1E1E1E`): small chips, stamps, secondary buttons.
- No shadow at all: paper panels, inputs at rest, dividers, and anything the user does not press.

### Named Rules
**The Paper-vs-Control Rule.** If you can press it, it casts a hard shadow; if you read it, it lies flat with a border. Never both.

**The No-Blur Rule.** `blur` and `spread` stay at zero. A soft shadow breaks the printed-object illusion.

## Shapes

Form language is **printed paper**: rectangular sheets with 10/14/16px corners, 2px ink outlines, and small square-ish stamps (4–6px) for mono chips and counters. Pills (`999px`) are reserved for filter chips and circular controls (shutter).

Recurring silhouettes: punched film sprockets, torn/perforated edges, washi-tape rectangles at the top-left corner of panels, and rounded instant-photo mats in the Polaroid template. Clipping is always hard — content is cut by the frame, never faded.

## Components

### Buttons
- **Shape:** 12px radius, 2px ink border, hard offset shadow.
- **Primary:** Flash Butter fill, Press Ink text, `12px 20px`, `2px 2px 0` to `4px 4px 0` depending on size.
- **Hover / Focus:** hover shifts the fill toward butter at 40% for secondary buttons; focus is a 2px ink ring with 2px offset.
- **Secondary:** Booth Paper fill, ink text; same border and shadow one step smaller.
- **Ghost:** no border, underline offset for tertiary actions like "Dismiss".
- **Press:** every variant translates `2px 2px` and drops its shadow — the single most recognisable behaviour in the system.

### Chips
- **Style:** pill, 2px ink border, Booth Paper ground, Work Sans 13px semibold label.
- **State:** selected = ink fill with cream text; unselected = ink at 70% on paper. Filter chips wrap rather than scroll on desktop, scroll horizontally on phones.

### Cards / Containers
- **Corner Style:** 16px (`panel`) / 18px (`card`).
- **Background:** Booth Paper, Sky, Mint, Navy (dark ground) or Butter (poster).
- **Shadow Strategy:** flat for paper panels; press offset for interactive or hero cards.
- **Border:** 2px Press Ink on every panel.
- **Internal Padding:** 12–16px, 24–32px for the poster.

### Inputs / Fields
- **Style:** 10px radius, 2px ink border, Booth Paper fill, inset bottom shadow for a printed-field feel.
- **Focus:** background returns to paper and a `3px 3px 0` ink shadow appears.
- **Error / Disabled:** pink 15% fill with an ink error line; disabled drops to 55% opacity.
- **Labels:** Work Sans 13px semibold sentence case above the field; hints stay DM Mono micro type.

### Navigation
There is no global navigation. Each screen is a single task with one exit: a Back pill on the left (capture/studio) and a Start-over link at the end. Screen titles are display type, not a nav bar.

### Film Frame / Slot *(signature)*
The eight photo slots are the product's signature component: rounded 6–12px frames with ink borders, a mono frame number in the corner, clipped hard to the slot rect. Empty slots are dashed ink at 30%; the active slot is dashed ink on butter at 40%. On the strip, two rails of sprocket holes and per-partner `01–04` numbering frame the columns.

## Do's and Don'ts

### Do:
- **Do** bound every framed surface with a 2px ink border and pair liftable things with a hard offset shadow.
- **Do** use the press behaviour (`translate 2px`, shadow off) on anything clickable.
- **Do** keep one focal object per screen and put controls beside it, not stacked above it.
- **Do** use DM Mono for anything numeric, stamped, or machine-generated.
- **Do** keep the artefact's geometry fixed (900×1590 / 900×772; 1800px export) and fit the *viewport* to it.
- **Do** move new or revised components toward the confirmed lighter direction: 2px outlines, half-step softer radius, lighter weights.

### Don't:
- **Don't** soften shadows — no blur, no spread, no ambient elevation anywhere.
- **Don't** put bright tokens behind text; cream-on-butter and cream-on-pink are unreadable.
- **Don't** add a third typeface or set body copy in DM Mono.
- **Don't** introduce grey neutrals; mute ink with opacity instead.
- **Don't** nest cards, or give a paper panel a shadow just to make it feel important.
- **Don't** exceed 2px outlines or 8px offsets — heavier than the incumbent breaks the print illusion.
