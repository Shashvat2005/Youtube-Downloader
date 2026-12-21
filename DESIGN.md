---
name: Playlist Downloader
description: A minimal monochrome local media utility.
colors:
  ink: "#202221"
  muted: "#666967"
  line: "#dedfdb"
  surface: "#ffffff"
  canvas: "#f5f5f3"
  control-border: "#d5d7d3"
  selected: "#f3f4f1"
  secondary-track: "#f0f1ee"
  success-text: "#335a40"
  success-fill: "#e6f0e9"
  error-text: "#8d342e"
  error-fill: "#f8e4e0"
  focus: "#515651"
  success-indicator: "#52785d"
  selected-border: "#2b2e2b"
  radio-border: "#a2a6a0"
  idle-indicator: "#8b908c"
  progress-fill: "#353a35"
  folder-label: "#484d48"
  offline-indicator: "#994b42"
  hover-border: "#8d918c"
  focus-border: "#454945"
  focus-outline: "#b9bfba"
  placeholder: "#6e726e"
  active-indicator: "#303430"
  clip-track: "#9fa39d"
  form-error-fill: "#fff1ee"
  error-indicator: "#a4453b"
  active-fill: "#e5e7e2"
typography:
  headline:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "34px"
    fontWeight: 680
    lineHeight: 1.2
    letterSpacing: "-.035em"
  title:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "18px"
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: "-.025em"
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "14px"
    lineHeight: 1.5
  label:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "13px"
    fontWeight: 620
  hint:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "12.5px"
    lineHeight: 1.45
  brand:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "17px"
    fontWeight: 700
  intro:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "15px"
  supporting:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "12px"
  status-label:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "11.5px"
    fontWeight: 600
  metric-label:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "11px"
  compact-headline:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "29px"
    fontWeight: 680
  narrow-connection:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "10px"
rounded:
  control: "7px"
  choice: "8px"
  panel: "12px"
  status: "20px"
  icon-detail: "2px"
  icon: "3px"
  progress: "4px"
  range-tab: "5px"
  circle: "50%"
spacing:
  compact: "8px"
  field-gap: "24px"
  panel-padding: "26px"
  workspace-gap: "22px"
  mobile-panel-padding: "21px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.choice}"
    height: "48px"
    width: "100%"
  button-primary-hover:
    backgroundColor: "#383c38"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "46px"
    padding: "10px 12px"
  format-choice:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.choice}"
    height: "64px"
    padding: "11px 13px"
  format-choice-selected:
    backgroundColor: "{colors.selected}"
  range-selector:
    backgroundColor: "{colors.secondary-track}"
    rounded: "{rounded.choice}"
    padding: "4px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel-padding}"
  transfer:
    backgroundColor: "{colors.surface}"
    padding: "5px 0 6px"
  status:
    backgroundColor: "#f1f2ef"
    textColor: "#666a64"
    rounded: "{rounded.status}"
    padding: "4px 9px"
  status-complete:
    backgroundColor: "{colors.success-fill}"
    textColor: "{colors.success-text}"
  status-error:
    backgroundColor: "{colors.error-fill}"
    textColor: "{colors.error-text}"
---
# Design System: Playlist Downloader

## Overview

**Creative North Star: "Minimal monochrome utility"**

The downloader uses white surfaces, off-white surroundings, and charcoal controls to make everyday media tasks feel orderly and direct. The interface brings configuration and live transfer information into a compact workspace. Fine separators distinguish groups of controls and operational details, while system type provides a familiar, native character.

Color carries operational meaning. The active action and progress indicators use charcoal, green marks successful downloads and local availability, and muted red communicates errors.

**Key Characteristics:**

- Quiet, near-neutral surfaces and dark primary controls.
- Compact, legible system typography.
- Flat panels with hairline dividers.
- Clearly labeled modes and visible transfer feedback.

## Colors

A warm-neutral palette keeps attention on the media task and its status.

### Primary

- **Charcoal** (#202221) anchors main text, selected controls, and the download button.

### Neutral

- **Canvas** (#f5f5f3) surrounds the workspace.
- **Surface** (#ffffff) fills panels, inputs, and selected range tabs.
- **Muted text** (#666967) supports hints, metadata, and secondary information.
- **Hairline** (#dedfdb) defines panels and dividers.
- **Control border** (#d5d7d3) outlines editable fields and choices.
- **Selected** (#f3f4f1) fills the selected format option.
- **Secondary track** (#f0f1ee) supports the range selector and transfer icon.
- **Focus** (#515651) outlines keyboard focus.
- Secondary control colors define hover (#8d918c), selected (#2b2e2b), radio outline (#a2a6a0), focused border (#454945), focus outline (#b9bfba), and placeholder text (#6e726e).
- Transfer and clip controls use progress fill (#353a35), clip handle (#303430), clip track (#9fa39d), and active status fill (#e5e7e2). The save location label is #484d48.

### Secondary

- **Success text** (#335a40) and **Success fill** (#e6f0e9) communicate a completed download.
- **Error text** (#8d342e), **Error fill** (#f8e4e0), and form error fill (#fff1ee) indicate failed operations.
- Status dots distinguish idle (#8b908c), active (#303430), success (#52785d), offline (#994b42), and failed (#a4453b).

## Typography

**System sans serif.** The platform's native font uses Helvetica Neue and Arial fallbacks. Tight heading tracking and moderately strong weights provide hierarchy without introducing a separate display family.

- **Headline** uses 34px, weight 680, 1.2 line-height, and -0.035em tracking. It reduces to 29px at the compact layout breakpoint.
- **Title** uses 18px, weight 650, 1.3 line-height, and -0.025em tracking for section headings.
- **Body** uses 14px and 1.5 line-height.
- **Label** uses 13px and weight 620 for field labels and legends.
- **Hint** uses 12.5px and 1.45 line-height with muted text.
- The brand is 17px and the introductory copy is 15px.
- Supporting text is 12px. Status labels use 11.5px and metrics and log labels use 11px. At the narrow breakpoint the connection label is 10px.
- Transfer percentages and metric values use tabular numerals for stable widths.

## Layout

The identity bar is 65px high with a 1260px maximum inner width. The page has a 1176px maximum width with 32px horizontal padding and 48px top padding.

The workspace presents two columns at a 1.25:1 ratio, separated by 22px. Each panel has 26px padding. Form groups use 24px vertical margins. Format cards and timestamp fields remain paired in two columns.

At 780px or below, the workspace becomes a single column with a 16px gap and a 620px maximum main width. Side padding reduces to 20px and panel padding to 21px. At 365px or below, panel padding reduces to 16px and the identity bar adapts to smaller text.

## Elevation & Depth

Panels sit flat on the canvas. Tonal fills, single-pixel borders, and dividers establish hierarchy. The current transfer group sits flat within the activity panel. Selected controls use a darker border or a lighter inset surface.

## Shapes

Main panels use 12px corners. Choices and the primary button use 8px, and editable controls use 7px. Status badges use 20px corners and pair a small dot with a written state. Line icons use 2px and 3px details, progress bars use 4px radii, and range tabs use 5px. Status dots and radio indicators use circular geometry.

## Components

- **Primary button.** A full-width charcoal control, at least 48px high, with centered text and a download icon. Hover uses a softer charcoal and pressing translates the button by 1px. Disabled state uses a muted gray fill.
- **Text input and select.** White fields with a 46px minimum height, subtle border, 7px corners, and 10px by 12px padding. Hover darkens the border and focus applies an additional visible outline. The URL field uses success fill and a written verification state when metadata resolves. An unsuccessful lookup displays the error state with its reason and an inline retry action.
- **Format choice.** Side-by-side radio cards with a filled selection marker, 64px minimum height, and 8px corners. The selected choice uses a near-neutral fill and charcoal border.
- **Range selector.** A two-option segmented control with a quiet gray track and a white selected tab. When video duration is known, the custom clip layout uses two keyboard-accessible handles on a shared track, a charcoal selected span, the selected duration, and synchronized timestamp fields. Manual timestamps remain available for sources without a detected duration.
- **Transfer group.** A flat activity group with title, status copy, progress bar, and three evenly arranged metrics. Determinate progress animates over 220ms. An indeterminate transfer pulses over 1.4s. Reduced motion disables the animations.
- **Status badge.** A compact capsule with labeled ready, active, complete, or error states. Success and error states use their semantic colors.

## Do's and Don'ts

### Do:

- **Do** retain the white, off-white, and charcoal foundation.
- **Do** use 1px separators and tonal fills for grouping.
- **Do** make selected and keyboard-focused controls visibly distinct.
- **Do** include written labels for status and progress.

### Don't:

- **Don't** add decorative accent colors to the primary flow.
- **Don't** introduce floating shadows or glossy treatments into the flat workspace.
- **Don't** rely on color alone to communicate success or failure.
