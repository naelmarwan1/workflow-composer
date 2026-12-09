---
name: Workflow composer
description: An interlocking signal-box panel for chaining Claude Code skills and agents into a route that only clears when every section is proved.
colors:
  enamel-ground: "light-dark(#f6f8fa, #0d1117)"
  enamel-panel: "light-dark(#eaeef2, #010409)"
  enamel-raised: "light-dark(#ffffff, #161b22)"
  ink: "light-dark(#1f2328, #e6edf3)"
  ink-muted: "light-dark(#59636e, #9198a1)"
  rule: "light-dark(#d1d9e0, #30363d)"
  rail: "light-dark(#818b98, #484f58)"
  band: "#010409"
  band-ink: "#e6edf3"
  band-muted: "#9198a1"
  band-rule: "#21262d"
  band-track: "#484f58"
  band-post: "#6e7681"
  band-hover: "#161b22"
  plate-button: "#21262d"
  plate-rule: "#3d444d"
  code-ink: "#e6edf3"
  band-red: "#ff7b72"
  signal-housing: "#000000"
  lamp-off: "#21262d"
  lamp-white: "#f0f6fc"
  lamp-red: "#f85149"
  lamp-amber: "#d29922"
  lamp-green: "#3fb950"
  lens-red-highlight: "#ffc1bc"
  lens-red-rim: "#b62324"
  lens-amber-highlight: "#f8e3a1"
  lens-amber-rim: "#845306"
  lens-green-highlight: "#aff5b4"
  lens-green-rim: "#196c2e"
  lens-white-highlight: "#fff"
  lens-white-rim: "#9198a1"
  lamp-red-ink: "#0d1117"
  lamp-amber-ink: "#0d1117"
  lamp-green-ink: "#0d1117"
  aspect-red-text: "light-dark(#d1242f, #ff7b72)"
  aspect-amber-text: "light-dark(#9a6700, #d29922)"
  aspect-green-text: "light-dark(#1a7f37, #3fb950)"
  aspect-red-tint: "light-dark(#ffebe9, #25171c)"
  aspect-amber-tint: "light-dark(#fff8c5, #272115)"
  aspect-green-tint: "light-dark(#dafbe1, #12261e)"
  focus: "light-dark(#1f2328, #1f6feb)"
typography:
  display:
    fontFamily: "Barlow Semi Condensed, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "27px"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Barlow Semi Condensed, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    letterSpacing: "0.01em"
  title:
    fontFamily: "Barlow Semi Condensed, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    letterSpacing: "0.02em"
  aspect:
    fontFamily: "Barlow Semi Condensed, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    letterSpacing: "0.02em"
  section:
    fontFamily: "Barlow Semi Condensed, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.01em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  item:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "14.5px"
    fontWeight: 700
  control:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  compact:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
  secondary:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  label:
    fontFamily: "Barlow Semi Condensed, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
    letterSpacing: "0.07em"
  caption:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 400
  signal-caption:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "11.5px"
    fontWeight: 400
    lineHeight: 1.25
  tag:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    letterSpacing: "0.04em"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "13px"
    lineHeight: 1.55
rounded:
  stop: "2px"
  tag: "3px"
  control: "4px"
  plate-head: "5px"
  panel: "6px"
  gate-head: "15px"
  housing: "999px"
  lamp: "50%"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "40px"
  button-hover:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.ink}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.enamel-ground}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "40px"
  chip:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 11px"
    height: "36px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.enamel-ground}"
    rounded: "{rounded.control}"
  input:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 10px"
    height: "40px"
  field-label:
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
  catalogue-panel:
    backgroundColor: "{colors.enamel-panel}"
    rounded: "{rounded.panel}"
    padding: "16px"
  route-diagram:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
    rounded: "{rounded.panel}"
    padding: "12px 18px 14px"
  step-plate:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "0 16px 14px"
  step-plate-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
    typography: "{typography.title}"
    padding: "10px 12px 10px 16px"
  gate-panel:
    backgroundColor: "{colors.enamel-panel}"
    rounded: "{rounded.panel}"
    padding: "12px 16px"
  verdict-red:
    backgroundColor: "{colors.aspect-red-tint}"
    textColor: "{colors.aspect-red-text}"
    rounded: "{rounded.panel}"
    padding: "12px 16px"
  verdict-amber:
    backgroundColor: "{colors.aspect-amber-tint}"
    textColor: "{colors.aspect-amber-text}"
    rounded: "{rounded.panel}"
    padding: "12px 16px"
  verdict-green:
    backgroundColor: "{colors.aspect-green-tint}"
    textColor: "{colors.aspect-green-text}"
    rounded: "{rounded.panel}"
    padding: "12px 16px"
  tab-selected:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
    rounded: "4px 4px 0 0"
  code-output:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.panel}"
    padding: "16px"
---

# Design System: Workflow composer

## Overview

**Creative North Star: "The Interlocking Signal Box"**

The composer is a railway signal-box panel. A workflow is a route: steps are track sections, gates are signals, and the route clears only when every section is proved. The engineer reads the aspect at a glance (clear, caution, danger), finds the section at fault, and fixes it in that step's plate. Everything else on the page is the enamel panel the route is mounted on.

The panel is calm, matte and dense, a working instrument rather than a dashboard. Enamel green-grey ground, a near-black band for anything that is part of the interlocking (header, route diagram, step name plates, selected tab, export output), thin 1px rules, small engraved-caps labels in a semi-condensed face, and system sans for everything you read at length. Colour is earned: the three lamp colours exist only as aspects of state. The system works in light and dark from one set of `light-dark()` tokens; the band and the lamps stay fixed across both, the way a real panel's signal fittings do.

The world refuses the category default of a three-column card builder with a blue accent. There is no blue anywhere in the system.

**Key Characteristics:**
- One continuous route diagram leads the work column at every width; section colour carries each step's verdict.
- Lamp colours (red, amber, green) appear only as state, never as decoration or brand.
- Gates are position-light signal heads: solid white lamps for HARD, hollow rings for SOFT.
- Near-black band surfaces mark the interlocking; enamel surfaces carry the controls.
- Square, engineered form: 4px controls, 6px panels, 1px rules, round only for lamps and step numbers.
- Tabular numerals wherever a count or step number appears.

## Colors

A muted enamel green-grey panel with a near-black band, lit only by three signal lamps and a warm white.

### Primary
- **Panel Ink** (`ink`): the one non-lamp accent. Body text, primary button fill, selected chip fill, HARD gate border, skill tag fill. It inverts with the theme, so the primary action is always the darkest or lightest thing on the enamel.

### Signal Lamps (state only)
- **Danger Red** (`lamp-red`): a section or signal that will fail. Rail segment, step number disc, step plate border.
- **Caution Amber** (`lamp-amber`): a risky section; also text selection highlight.
- **Clear Green** (`lamp-green`): a proved section.
- **Position White** (`lamp-white`): warm white of gate heads and the START stop; not a state colour.
- **Aspect text and tints** (`aspect-*-text`, `aspect-*-tint`): legible text-strength versions of each lamp plus a pale (light) or smoked (dark) wash, used by the verdict banner, the checks list and `why` lines. Lamps themselves are never used as text colour on the enamel. The dark value of `aspect-red-text` is the same colour as `band-red`.
- **Lamp lens stops** (`lens-*-highlight`, `lens-*-rim`): the pale highlight and dark rim of each lit lamp's radial gradient. Part of the lamp material, never used on their own.
- **Lamp ink** (`lamp-red-ink`, `lamp-amber-ink`, `lamp-green-ink`): the near-black, lamp-tinted numerals on a lit step disc or route section number.

### Neutral
- **Enamel Ground** (`enamel-ground`): page background.
- **Enamel Panel** (`enamel-panel`): recessed surfaces: catalogue panel, gate panels, lint rows, unlit step discs.
- **Enamel Raised** (`enamel-raised`): controls and step plates, one step lighter than ground.
- **Muted Ink** (`ink-muted`): secondary text, field labels, counts, catalogue descriptions.
- **Rule** (`rule`): every 1px border and list divider.
- **Rail** (`rail`): the vertical track beside the step plates, unlit rail sections, hover borders on fields.
- **Band** (`band`), **Band Ink**, **Band Muted**, **Band Rule**: the fixed near-black interlocking surfaces and their text and rules. Identical in light and dark.
- **Band fittings**: `band-track` (unlit rail on the band: route START segment, template mini-route links), `band-post` (signal posts), `band-hover` (hovered route section), `plate-button` and `plate-rule` (icon buttons on a step name plate), `code-ink` (export text on the band), `band-red` (red text on the band, such as a missing-gate caption). All fixed across themes.
- **Signal Housing** (`signal-housing`) and **Lamp Off** (`lamp-off`): the black housing of a signal head and an unlit lamp.

### Named Rules
**The Aspect-Only Rule.** Red, amber and green mean state: will fail, risky, passes. They never decorate, brand, or mark a category. A grey or dashed section means no contract, not a fourth colour.

**The Fixed Fittings Rule.** Band, housing and lamp values do not change with the theme. Only the enamel and ink tokens flip through `light-dark()`.

## Typography

**Display Font:** Barlow Semi Condensed 600 (inlined woff2, with -apple-system, Segoe UI, Roboto fallback)
**Body Font:** System sans (-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial)
**Label/Mono Font:** Barlow Semi Condensed caps for labels; ui-monospace / SF Mono / Menlo for textareas and export output

**Character:** A narrow engineered face for anything that names a part of the panel (title, section names, step plates, gate labels, START and EXIT), set against an invisible system sans for everything that is read.

### Hierarchy
The ramp is fine-grained and real: 27, 20, 18, 17, 16, 15, 14.5, 14, 13.5, 13, 12.5, 12, 11.5 and 11px. Half-pixel steps exist because the panel is dense; do not add steps between these.

- **Display** (600, 27px, 1.1): the page title in the header band only.
- **Headline** (600, 20px, 0.01em): section headings such as Checks and Output.
- **Title** (600, 18px, 0.02em): step plate names on the band.
- **Aspect** (600, 17px, 0.02em): the header aspect name and template names.
- **Section** (600, 16px, 1.2): route section names; the empty-state heading.
- **Body** (400, 15px, 1.5): all reading text and fields (16px under 600px).
- **Item** (700, 14.5px): catalogue item names.
- **Control** (600, 14px): buttons, verdict explanation, `why` lines, lint rows.
- **Compact** (13.5px): chips, small buttons, the inventory line, template descriptions.
- **Secondary** (13px): catalogue descriptions, notes, plate command lines; START and EXIT plates use the label face at 13px, 0.08em.
- **Label** (600, 12.5px, 0.07em, uppercase): engraved field labels; also counts and the mini-route text.
- **Caption** (12px): route tokens, catalogue tags, route section numbers.
- **Signal caption** (11.5px, 1.25): captions under route signal heads.
- **Tag** (700, 11px, 0.04em): kind tags and mini-route stop numbers.
- **Mono** (13px, 1.55): textareas and the export output.

### Named Rules
**The Engraved Plate Rule.** Uppercase spaced caps belong only to field labels and the START / EXIT plates, things engraved on the panel. Never above a heading as a decorative tag.

**The Tabular Count Rule.** Step numbers, chip counts and "N of M shown" use `font-variant-numeric: tabular-nums`.

## Layout

Two columns on a max 1520px frame with a fluid side gutter of `max(4vw, 16px)`: a sticky 340px catalogue panel on the left (full viewport height minus 24px, own scroll) and the work column on the right, 24px apart. The header band spans full width, title and inventory line left, exit-signal aspect right.

The work column is ordered: route diagram, verdict, workflow fields, template bar, then the track of step plates and gates, then Checks and Output. The route diagram is forced first by `order` at every width.

The step track is a 52px left gutter carrying a 4px rail, numbered 40px step discs and gate signal heads; plates sit to the right of it.

Spacing rhythm is small and even: 6 and 8px inside clusters, 12px between fields, 14 to 18px between plates, 16px panel padding, 24px column gap.

- **At 900px and below:** single column. The work column dissolves (`display: contents`) so its parts and the catalogue interleave in one order: route, verdict, template bar, catalogue (unsticky, 50vh list), fields, steps, checks, output. Header stacks.
- **At 600px and below:** the route diagram turns vertical, the rail running in a 6px left column with names, signals and captions beside it; fields stack to one column, the track gutter tightens to 40px with 32px discs, and inputs go to 16px text.

## Elevation & Depth

Flat. There are no drop shadows. Depth comes from tonal layering of the enamel (panel below ground, raised above it) and from the band, which reads as the dark glass of the interlocking set into the panel. The only luminous effect is the lit lamp: a radial gradient centred at 38% 35% from the lens highlight (0) through the lamp colour (45%, white 50%) to the lens rim (100%). Hollow lamps and outlined tags use inset 1 to 2px rings, which act as strokes, not shadows.

### Named Rules
**The Lit-Lamp-Only Rule.** Glow and gradient belong to lit lamps alone. Panels, buttons and plates stay matte.

## Shapes

Square and engineered. Controls, chips, inputs, lint rows, mini routes and selected tabs take 4px; panels, plates, gates, the route diagram, the verdict and the output take 6px; a plate's name band takes 5px on its top corners so it sits inside the 6px plate's 1px border; tags 3px; the START stop and the track rail 2px. Route sections are square (0). Circles are reserved for lamps, step number discs and route section numbers. Signal heads are pill-shaped black housings: 999px for lamp housings, 15px for the 30px-wide gate head in the track, 6px for the 12px mini-route gate. Every border is 1px; dashed borders mean "not yet proved or optional" (SOFT gates, sections without a contract, the add-gate button).

## Components

### Buttons
- **Shape:** gently square (4px), 40px tall, 14px side padding, 600 weight 14px text.
- **Default:** raised enamel with a 1px rule border; hover darkens the border to ink.
- **Primary:** solid ink fill with ground-colour text.
- **Icon:** 40px square, 16px stroked SVG at 2px.
- **Disabled:** 45% opacity, not-allowed cursor.
- **Focus:** 2px focus-colour outline, 2px offset, on every control.

### Chips
- **Style:** 36px tall buttons, 13.5px text, count in muted ink tabular numerals.
- **State:** selected (`aria-pressed`) inverts to ink fill, count at 75% opacity.

### Inputs / Fields
- **Style:** raised enamel, 1px rule border, 4px radius, 40px minimum, 15px text; hover border goes to rail.
- **Label:** engraved caps label above (see Typography).
- **Textarea:** monospace 13px, 120px minimum.

### Catalogue Panel
Recessed enamel panel, 6px radius, 16px padding, sticky on desktop. Items are divided by 1px rules: name, kind tag (skill: solid ink; agent: ink ring), plugin, a two-line clamped description that expands on click, and an Add button.

### Route Diagram (signature)
A band-coloured strip holding one continuous rail: a white START stop with the starting inputs on a `band-track` segment, then numbered sections (rail segment coloured by the step's verdict, numbered disc in the same lamp colour with lamp ink, display-face name, muted role and argument tokens), signal heads on 4px `band-post` posts between sections, and an EXIT signal showing the route aspect. Sections are buttons that jump to their step plate; hover fills them with `band-hover`.

Signals: a gate shows two 16px lamps, solid white for HARD and hollow for SOFT. When the next step writes and no HARD human gate precedes it, the head carries a third lit lamp (amber or red, from the step's verdict) and the caption reads "<check> / needs HARD". An empty slot that needs a gate shows a missing-gate signal: a two-lamp head with the amber or red lamp lit and the caption "missing gate" in `band-red` (or lamp amber), 600 weight.

Motion: when the route turns clear (green, from a non-idle, non-green aspect), the section rails light in order from `lamp-off`, 110ms apart, each over 0.55s on `cubic-bezier(.16,1,.3,1)`. Only under `prefers-reduced-motion: no-preference`.

### Signal Heads and Lamps
Black housing with a 1px band-rule border and 4 to 5px padding, lamps 14 to 16px. Lit lamps use the radial lamp gradient; unlit use lamp-off; hollow uses a 2px white inset ring. The header aspect is a horizontal three-lamp head; when the aspect changes, the newly lit lamp ignites from 25% opacity and 60% brightness over 0.5s, only under `prefers-reduced-motion: no-preference`.

### Template Mini Routes
Each template row carries a 4px band strip of its route in 12.5px 600 text. Every stop is one nowrap group: an 18px numbered disc (11px tabular), the name, then the gate head if any (a 12 by 20px housing with two 3px white lamps, 55% opacity when SOFT) and a 16 by 3px `band-track` rail stub to the next stop. Stops wrap as whole groups, never mid-stop.

### Step Plates
Raised enamel plate, 1px rule border, 6px radius, with a band-coloured name plate across the top (display-face name, muted slash-command line, icon controls as `plate-button` buttons with `plate-rule` borders that go to band ink on hover). Left of the plate, a 40px number disc on the rail. Verdict colours the plate border, the disc and the rail segment; a step with no contract gets a dashed border. `Why` lines below use 8px lamp dots, coloured text for red and amber.

### Gates
Recessed enamel panel between plates. HARD: solid 1px ink border; SOFT: dashed rail border. In the track gutter, a 30 by 46px black signal head with two 14px lamps, solid white for HARD and hollow rings for SOFT.

### Verdict
A 6px panel in the aspect tint with the aspect text colour and a 1px currentColor border, bold headline plus a regular ink explanation line.

### Output
Tabs on a 1px rule; the selected tab becomes a band-coloured tab. Export text sits in a band-coloured mono block in `code-ink`, max 520px tall, with amber selection.

## Do's and Don'ts

### Do:
- **Do** keep the route diagram first in the work column at every width, with section colour carrying each step's verdict.
- **Do** draw every gate as a position-light head: solid white lamps for HARD, hollow rings for SOFT.
- **Do** use band surfaces (`#010409`) for parts of the interlocking: header, route, step name plates, selected tab, export output.
- **Do** define every themed colour once with `light-dark()` and leave band, housing and lamp values fixed.
- **Do** use tabular numerals for step numbers and counts.
- **Do** keep motion to lamp ignition on an aspect change and rail-setting when the route turns clear (110ms stagger, 0.55s), behind `prefers-reduced-motion: no-preference`.
- **Do** mark a write without an earlier HARD human gate on the route itself: a third lamp and "needs HARD" on an existing gate, or a missing-gate signal in an empty slot.

### Don't:
- **Don't** use red, amber or green for anything but state.
- **Don't** introduce a blue accent or a three-column card builder layout.
- **Don't** add drop shadows to panels, plates or buttons; glow belongs to lit lamps only.
- **Don't** round controls past 4px or panels past 6px; circles are for lamps and step numbers, pills for signal housings.
- **Don't** load external fonts, scripts or CDNs; the display face is inlined.
- **Don't** put uppercase spaced caps above headings as decorative tags; caps are for field labels and the START / EXIT plates.
