---
name: Pro Forma Invoices
description: Invoice tool for a used car seller, styled after a car auction inspection sheet.
colors:
  paper: "#eef2ef"
  paper-shade: "#e3e9e5"
  sheet: "#ffffff"
  ink: "#18211f"
  ink-soft: "#44524e"
  ink-quiet: "#5a6763"
  form-teal-deep: "#0f3a35"
  form-teal-dark: "#154a44"
  form-teal: "#1d5c55"
  form-teal-light: "#2f7d73"
  rule: "#b9cdc7"
  rule-strong: "#7fa39b"
  tint: "#e6f1ee"
  inspector-red: "#be2f1d"
  inspector-red-tint: "#fbebe8"
  pencil: "#6f7a76"
  blue-ink: "#1f4e8c"
  focus-amber: "#c4531a"
  selection-red: "#f3c9bf"
  placeholder: "#9aa6a2"
  row-hover: "#f6faf8"
  logo-well: "#f7faf9"
typography:
  page-title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  card-title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    letterSpacing: "-0.02em"
  grand-total:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
  empty-title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
  brand:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
  small:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
  caption:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  cell-value:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
  cell-label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    letterSpacing: "0.05em"
  section-title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    letterSpacing: "0.06em"
  figures:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontFeature: "tnum, lnum"
  code:
    fontFamily: "ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "0.85em"
rounded:
  square: "2px"
spacing:
  s1: "0.25rem"
  s2: "0.5rem"
  s3: "0.75rem"
  s4: "1rem"
  s5: "1.5rem"
  s6: "2rem"
  s7: "3rem"
components:
  button-primary:
    backgroundColor: "{colors.form-teal}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.square}"
    height: "2.5rem"
    padding: "0 1rem"
  button-primary-hover:
    backgroundColor: "{colors.form-teal-deep}"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.form-teal-dark}"
    rounded: "{rounded.square}"
    height: "2.5rem"
  cell:
    backgroundColor: "{colors.sheet}"
    padding: "0.4375rem 0.75rem 0.375rem"
  cell-focus:
    backgroundColor: "{colors.tint}"
  cell-error:
    backgroundColor: "{colors.inspector-red-tint}"
  header:
    backgroundColor: "{colors.form-teal-dark}"
    textColor: "{colors.sheet}"
    height: "3.5rem"
---

# Design System: Pro Forma Invoices

## Overview

**Creative North Star: "The Inspection Sheet"**

The app borrows from the inspection sheet a Japanese car auction attaches to every lot: a dense printed form where each fact sits in its own ruled box with a tiny label in the corner, and the inspector's red ink marks the verdict. The seller works through boxes, not floating inputs, and the only hand-made marks are the status stamps.

This is a working tool (Operate mode), so the inspection sheet lends four things only: the cell grid, the printed-form teal, the inspector's inks, and dense type. Navigation, buttons, selects and tables stay standard web controls.

**Key Characteristics:**
- Fields are cells that share hairline rules, with the label inside the box at top left.
- Printed form teal for the structure: header bar, section rules, labels, primary actions.
- Inspector inks carry status only: red for accepted, blue for sent, pencil for draft.
- Square corners everywhere (2px), no decorative shadows.
- Tabular figures for all money, dates and numbers.

## Colors

A cool printed-form palette: grey-green paper, teal print, near-black ink, and a red kept for verdicts.

### Primary
- **Form Teal** (#1d5c55): primary buttons, section rules, table headings, line items header on the invoice.
- **Form Teal Dark** (#154a44): app header bar, the invoice title, the invoice TOTAL band.
- **Form Teal Deep** (#0f3a35): hover state of primary actions, header underline.

### Inks
- **Inspector Red** (#be2f1d): accepted stamp, required marks, errors, cancelled watermark. Never decoration.
- **Blue Ink** (#1f4e8c): sent stamp only.
- **Pencil** (#6f7a76): draft stamp only.

### Neutral
- **Paper** (#eef2ef): app ground. **Paper Shade** (#e3e9e5): the desk behind the A4 preview.
- **Sheet** (#ffffff): cells, tables, the invoice page.
- **Ink** (#18211f), **Ink Soft** (#44524e), **Ink Quiet** (#5a6763): text in three steps, all at or above 4.5:1 on paper.
- **Selection Red** (#f3c9bf): text selection. **Placeholder** (#9aa6a2): input placeholders only. **Row Hover** (#f6faf8): table row hover. **Logo Well** (#f7faf9): behind the logo preview.
- **Rule** (#b9cdc7), **Rule Strong** (#7fa39b): hairlines and input borders. **Tint** (#e6f1ee): focused cell, table heads.

### Named Rules
**The Red Ink Rule.** Red means a verdict or a problem: an accepted stamp, an error, a cancellation. If it is not one of those, it is not red.

**The Focus Is Amber Rule.** Keyboard focus rings use #c4531a so they never read as an error (red) or as structure (teal).

## Typography

**Font:** Archivo (self hosted variable, weights 400 to 700, in assets/fonts), falling back to the system sans. One family for everything; hierarchy comes from size and weight, not from a second face.

### Hierarchy
- **Page title** (700, 1.75rem, 1.15, -0.02em): one per screen.
- **Section title** (700, 0.8125rem, uppercase, 0.06em): above each cell grid, sitting on a 2px teal rule.
- **Cell value** (500, 1rem): what the seller types.
- **Cell label** (600, 0.6875rem, uppercase, 0.05em, teal): inside the cell, top left.
- **Card title** (700, 1.5rem): login and setup cards. **Grand total** (700, 1.375rem): the form's TOTAL band. **Empty title** (700, 1.25rem). **Brand** (700, 1.0625rem): header name and the sticky total figure.
- **Body** (400, 0.9375rem, 1.5). **Small** (0.875rem): buttons, table text, notes. **Caption** (0.75rem): hints, chassis under vehicle, auto line note.
- **Stamp** (700, 0.6875rem, uppercase, 0.08em).
- **Code** (system monospace: ui-monospace, Cascadia Mono, Consolas; 0.85em on a tint chip): file names in setup instructions only. Never for labels, numbers or decoration.
- The printed invoice uses pt sizes: 9.25pt body, 25pt title, 6.75pt labels, 13.5pt total.

## Layout

- Content column max 76rem, padding 1.5rem (1rem under 760px).
- Cell grids are 4, 3, 2 or 1 columns; wide cells span 2. They collapse 4 to 2 at 960px and to 1 at 520px.
- Under 760px the invoice table and line items table become stacked rows.
- The form keeps a sticky action bar at the bottom with the running total.
- The A4 preview is exactly 210mm wide with 12mm by 13mm padding, matching the @page margins, so screen and paper wrap identically.

## Elevation & Depth

Flat. Structure comes from rules and tints, not shadows. Shadows appear only where something genuinely sits above the page:
- **Sheet lift** `0 1px 2px rgba(15,58,53,0.08), 0 16px 40px -16px rgba(15,58,53,0.25)`: the A4 preview.
- **Card lift** `0 1px 2px rgba(15,58,53,0.06), 0 12px 32px -12px rgba(15,58,53,0.18)`: login and setup cards.
- **Toast** `0 8px 24px -8px rgba(0,0,0,0.35)`.

## Shapes

Square: 2px radius on buttons and inputs, 0 on cells and tables. The only curves are the hand-drawn stamp rings (irregular ellipses, rotated a few degrees) and the numbered circles on the setup screen.

## Components

### Cell (signature field)
A box with a hairline right and bottom rule; the grid draws the left and top. Label in teal small caps, value below. Focus: tint fill and a 2px inset teal ring. Error: red tint fill, red label, message below.

### Status stamp (signature mark)
The status written in small caps inside a hand-drawn ring. Draft: dashed pencil ring. Sent: blue ring. Accepted: heavier red ring. Cancelled: dotted ink ring, text struck through.

### Buttons
Primary (teal fill, white text), secondary (white, teal border), ghost (no border, tint on hover), small (2rem) and large (3rem). Loading replaces the label with a spinner. Disabled at 50% opacity.

### Segmented filter
Joined buttons with counts; the pressed one fills teal.

### Data table
Tint header with a 2px teal underline, hairline rows, totals right aligned in tabular figures.

### Printed invoice
Teal title top right, labelled bar for number and dates, a two-column vehicle grid, a teal header row for line items, and a teal-dark TOTAL band. A cancelled invoice gets a red stamp across the sheet.

## Do's and Don'ts

### Do:
- **Do** put every new field in a cell inside a grid, label inside the box.
- **Do** use tabular figures (`.num`) for every amount, date and number.
- **Do** keep red for verdicts and errors only.
- **Do** keep standard controls: native selects, date inputs, radios.

### Don't:
- **Don't** add rounded cards, floating inputs or drop shadows on content.
- **Don't** add a second typeface.
- **Don't** use red, blue or pencil for anything but status.
- **Don't** use dashes as punctuation in copy (no em or en dashes anywhere).
