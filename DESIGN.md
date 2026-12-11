---
name: Chat với tài liệu
description: A RAG chatbot whose answers read like an annotated research page, with every source in the margin.
colors:
  brand: "#1f4e9c"
  brand-fg: "#ffffff"
  brand-teal: "#0f6b63"
  brand-violet: "#5b3fa0"
  brand-rose: "#a4243b"
  brand-amber: "#94560a"
  warn: "#9a3412"
  warn-bg: "#fdf3ee"
  warn-line: "#e8b9a1"
  danger: "#a11d1d"
  danger-bg: "#fcefef"
  danger-line: "#efb8b8"
  ok: "#1d6b3f"
  ok-bg: "#edf7f0"
  ok-line: "#a9d8ba"
  bg: "#f6f7f8"
  surface: "#ffffff"
  surface-2: "#eef0f3"
  ink: "#16181d"
  muted: "#5a616d"
  line: "#dfe2e6"
  line-strong: "#c4c9d0"
  dark-bg: "#111418"
  dark-surface: "#171b21"
  dark-surface-2: "#1f242c"
  dark-ink: "#e4e7ec"
  dark-muted: "#9aa3b0"
  dark-line: "#2a3039"
  dark-line-strong: "#3a424e"
  dark-brand: "#8fb3ff"
  dark-brand-fg: "#0d1015"
  dark-warn: "#f0a37c"
  dark-danger: "#f3a5a5"
  dark-ok: "#8fdcab"
typography:
  display:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.25
  wordmark:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
  headline:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.375
  answer:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.75
  note:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.375
  meta:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"tnum\""
  label:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.333
  citation:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.72em"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "\"tnum\""
rounded:
  inner: "1px"
  sm: "2px"
  dot: "9999px"
spacing:
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "32px"
  2xl: "40px"
  measure: "680px"
  margin-column: "280px"
  sidebar: "256px"
  thread-max: "1000px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.brand-fg}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "40px"
  button-outline:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.brand}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    height: "40px"
  button-outline-hover:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.brand-fg}"
  icon-button:
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    size: "36px"
  composer:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: "8px"
  select:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 36px 0 12px"
    height: "40px"
  citation-marker:
    textColor: "{colors.brand}"
    typography: "{typography.citation}"
    rounded: "{rounded.sm}"
    padding: "1px 2px"
  citation-marker-active:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.brand-fg}"
  sidenote:
    textColor: "{colors.ink}"
    typography: "{typography.note}"
    padding: "8px 0 0"
    width: "{spacing.margin-column}"
  refusal:
    backgroundColor: "{colors.warn-bg}"
    textColor: "{colors.warn}"
    padding: "12px 16px"
  error-notice:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger}"
    padding: "12px 16px"
  segmented:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "36px"
  segmented-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "{rounded.inner}"
  sample-questions:
    textColor: "{colors.ink}"
    typography: "{typography.answer}"
    padding: "14px 0"
    width: "{spacing.measure}"
  history-item-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "8px 36px 8px 8px"
---

# Design System: Chat với tài liệu

## Overview

**Creative North Star: "The Annotated Page"**

Every answer is laid out like a page from a research paper. The answer is set in serif at a book measure. Its evidence sits in the right margin as numbered sidenotes, the way a scholar annotates a printed paper. The interface around that page stays quiet: cool white paper, near-black ink, hairline rules, square corners. Only one colour does any work. Journal blue marks citations, the note you are looking at, and the one primary action. Rust appears only when the system declines to answer, so a refusal reads as a labelled, correct outcome and not as an error.

Density is set for reading, not for a dashboard. Questions are short sans headings separated by a rule. Answers have generous leading (1.75). Pipeline facts (retrieved, reranked, cited, seconds) appear as one line of small tabular figures under each answer. The machinery is shown honestly but never decorated.

The world refuses the chat-bubble column with source pills stacked underneath. Sources are never chips. They are notes that you read in place, and each one opens into the full passage the model read.

**Key Characteristics:**
- Serif answer column (680px measure) beside a 280px sidenote margin on xl screens. Below xl, the notes fold under the answer like footnotes.
- One accent (journal blue, user-swappable). Rust is kept for refusals.
- Hairline rules divide content. Panels are not used.
- Square corners (2px). No shadows except on popovers.
- Tabular figures for every number: metrics, timestamps, citation numbers.
- Light and dark themes, and five accent options, all switched by CSS variables alone.

## Colors

A restrained, cool palette of paper and ink, carried by one journal blue, with semantic tints held back for outcomes.

### Primary
- **Journal Blue** (`brand`): citation superscripts, the rule above the active sidenote, the active selection, the send button, the outlined New chat button, focus outlines, caret colour, the streaming caret and the search-scan sweep. In dark mode it lifts to **Night Blue** (`dark-brand`) so it reads on charcoal.
- **Accent swaps** (`brand-teal`, `brand-violet`, `brand-rose`, `brand-amber`): user-selectable replacements for Journal Blue, applied through `data-accent` on `<html>`. Each has its own lighter dark-mode value in globals.css. Each one replaces the brand role completely. They never appear next to blue.
- **Brand Soft** (derived: brand mixed 12% into the surface colour in oklab): the hover wash behind a citation marker and the flash behind a newly opened note.

### Secondary
- **Refusal Rust** (`warn`, on `warn-bg`, bordered by `warn-line`): the "not found in documents" block and the "should refuse" tag on sample questions. Used for nothing else.

### Tertiary
- **Error Red** (`danger`, `danger-bg`, `danger-line`): real failures only, such as network or API errors, failed documents, over-length questions, and hover on the delete action.
- **Cache Green** (`ok`, `ok-bg`, `ok-line`): the "from cache" marker and READY document status.

### Neutral
- **Cool Paper** (`bg`): the page ground behind everything, including the header and composer bar.
- **Page White** (`surface`): raised working surfaces such as the composer, the select, popovers and the active history row.
- **Rule Grey** (`surface-2`): hover fill for quiet buttons and rows.
- **Press Ink** (`ink`): all primary text.
- **Pencil Grey** (`muted`): metadata, labels, placeholders, inactive note numbers.
- **Hairline** (`line`) and **Strong Hairline** (`line-strong`): rules and borders. The strong hairline marks structure: the rule above a question, borders on inputs and controls, and the underline of a list heading.
- **Sidebar tint** (derived: brand mixed 5% into the background colour): the sidebar ground. It carries a faint trace of the accent.

### Named Rules
**The One Ink Rule.** Journal blue is the only chromatic colour at rest. If something is blue, it must be a citation, an active state or the primary action.

**The Rust Means No Rule.** Refusal Rust is reserved for abstention. Errors use red, and a refusal must never be styled as an error.

**The Variable-Only Theme Rule.** Components use role tokens only (`bg-surface`, `text-muted`, `border-line`, `text-brand`). Light/dark and accent changes happen by swapping variables. Hard-coded hex values in components are not allowed.

## Typography

**Display / Reading Font:** Source Serif 4 (with Georgia, serif)
**UI Font:** Source Sans 3 (with system-ui, sans-serif)
**Mono:** ui-monospace, Cascadia Code, Consolas

**Character:** A matched Adobe Source pair. The serif carries everything you *read*: answers, sidenotes, sample questions, the application name. The sans carries everything you *operate*. Both are self-hosted through next/font with Vietnamese subsets.

### Hierarchy
- **Display** (serif 600, 1.875rem on mobile to 2.25rem from sm up, line-height 1.25): the application name in the empty state.
- **Wordmark** (serif 600, 1.25rem): the product name at the top of the sidebar.
- **Headline** (sans 600, 1.125rem, line-height 1.375): the user's question, placed under a strong hairline rule.
- **Answer** (serif 400, 1.0625rem, line-height 1.75, max 680px): answer prose, refusal prose and sample-question rows.
- **Note** (serif 400, 0.9375rem, line-height 1.5): sidenote excerpts. Clamped to 3 lines when closed. Open notes scroll to a maximum height of 320px.
- **Body** (sans 400, 1rem, line-height 1.5): the composer, descriptions and loading text.
- **Title** (sans 600, 0.875rem): button labels, the header title (1rem) and list headings such as "Try asking" and "History".
- **Meta** (sans 400, 0.8125rem, tabular): the pipeline line, the rewritten-question line and the copy action.
- **Label** (sans 600, 0.75rem, muted): field labels, popover section labels and the file · page line on notes.
- **Citation** (sans 600, 0.72em superscript, tabular): note markers inside serif prose. Leading whitespace is removed so the number sits tight against the word, as in print.

### Named Rules
**The Read-Serif, Operate-Sans Rule.** If the user reads it as content, set it in serif. If they click it or scan it as chrome, set it in sans.

**The Tabular Figures Rule.** Every number (counts, seconds, timestamps, citation numbers, character limits) uses `font-variant-numeric: tabular-nums`.

**The No-Shouting Rule.** Labels are sentence case and semibold. Uppercase with letter-spacing appears only on the two-letter language codes (VI / EN).

## Layout

The layout is a fixed shell with a document column inside it. On lg screens and up, a 256px sidebar is docked on the left. Below lg it becomes an off-canvas drawer (85vw, max 320px) that slides in over a 40% black scrim. The main column has a header bar, a scrolling thread and a composer pinned to the bottom. The header and composer are separated from the thread by hairlines.

The thread is centred at a maximum of 1000px, with 16px side padding (32px from sm). Each answer is a two-column grid on xl screens: answer at `minmax(0, 680px)`, a 40px gutter, and a 280px sidenote margin. Below xl, and on the compact admin preview, the notes stack under the answer. Turns are separated by a 32px rhythm. Sidenotes are 16px apart. The empty state sits at 680px with 40px of top air on sm and up, then a ruled list of sample questions with 14px row padding.

Breakpoints: sm 640px (short placeholder below it, hint text above it), lg 1024px (sidebar docks), xl 1280px (sidenote margin appears).

**The Measure Rule.** Prose never runs wider than 680px. The extra width on large screens goes to the margin, not to the line length.

## Elevation & Depth

The system is flat. Depth comes from tone (cool paper ground, white surfaces, a brand-tinted sidebar) and from hairline rules, never from shadows. The one exception is floating popovers (theme menu, login), which lift off the page with a single soft drop shadow so they read as temporary. The active history row uses an inset 1px line, which is a border drawn as a shadow, not elevation.

### Shadow Vocabulary
- **Popover** (`box-shadow: 0 12px 32px -8px rgb(0 0 0 / 0.25)`): the theme menu and login popovers only.

### Named Rules
**The Flat Page Rule.** Nothing that belongs to the page casts a shadow. Only things that float over the page (popovers) may.

## Shapes

Corners are effectively square. Buttons, inputs, selects, popovers, citation markers and history rows use a 2px radius. Segments inside segmented controls use 1px. Status dots are the only round shape. Blocks such as the refusal box, error notice and composer frame use a 1px border with no radius. Content is divided by full-width hairline rules (above questions, above each sidenote, between sample-question rows, under list headings, between table rows), never by cards. The theme scale stops at 4px. Nothing rounder is part of this world.

**The Rule, Not Card Rule.** Group content with a hairline rule above it. Never put it in a boxed, rounded card.

## Components

### Buttons
Buttons are plain, confident, and square-cornered.
- **Shape:** 2px radius, 40px tall (36px for header icon buttons).
- **Primary (Send):** brand fill, brand-fg text, sans 600 at 0.875rem, 16px horizontal padding, trailing arrow-up icon. Hover drops opacity to 90%. Disabled is 35% opacity with a not-allowed cursor.
- **Outline (New chat):** 1px brand border with brand text. Hover inverts to a brand fill with brand-fg text. Disabled is 40% opacity.
- **Quiet / Icon:** muted or ink text with no border (header icon buttons use a strong-hairline border). Hover gives a surface-2 fill and ink text. Destructive quiet buttons hover to danger text.
- **Focus:** a 2px brand outline with 2px offset, applied globally.

### Composer (Inputs / Fields)
- **Style:** a 1px strong-hairline frame on page white with 8px padding. An auto-growing textarea (40px min, 220px max) sits beside the Send button.
- **Focus:** the frame border shifts to brand. The textarea has no outline of its own. The caret is brand.
- **Limit:** a tabular counter appears past 80% of 1000 characters and turns semibold danger when the limit is exceeded.
- **Select:** 40px, 2px radius, strong-hairline border on page white, custom chevron. Hover and focus change the border to brand. It has a semibold muted label above it.

### Navigation (Sidebar)
- Serif wordmark with a muted tagline. Then the application select, the outlined New chat button, a "History" label over a hairline, and the session list. A quiet admin link sits at the bottom behind a hairline.
- Session rows have a 2-line clamped title and a tabular relative time. Hover gives a surface-2 fill. The active row has a page-white fill, an inset hairline and a semibold title. The hide button appears on hover or focus at lg and up and is always visible on touch.

### Segmented Control (Language / Theme mode)
- A strong-hairline frame with 2px padding. Inner segments use a 1px radius. The selected segment is filled with ink and its text is set in the ground colour. The language switch uses bold 0.75rem uppercase codes.

### Citation Marker and Sidenote (Signature)
This is the signature component pair. A superscript number in the serif answer is linked to a numbered note in the margin.
- **Marker:** brand text, 0.72em sans semibold, 2px radius. Hover gives a brand-soft wash. When active (hovered, focused or open) it inverts to a brand fill with brand-fg text. While an answer is streaming, markers are shown but are not interactive.
- **Note:** a hairline top rule, a 16px-wide tabular number, a 3-line serif excerpt, and a muted file · page line with a chevron. When highlighted, the rule and the number turn brand. Clicking the note expands it to the full passage (scrolling at 320px). Clicking a marker opens and scrolls to its note and plays the note-flash: a brand-soft wash that fades out over 1.2s on `cubic-bezier(0.16, 1, 0.3, 1)`.
- Hover is linked both ways. Hovering a marker lights its note, and hovering a note lights its marker.

### Refusal Block
- A 1px warn-line border on a warn-bg fill, with 12px × 16px padding. A semibold sans warn label with a no-entry icon sits above serif ink prose. It reads as a labelled answer, not as an alert.

### Pipeline Line and Status
- **Pipeline line:** muted, 0.8125rem, tabular. Reads "retrieved · reranked · relevant · cited · seconds". When the answer came from cache, a green bolt with "from cache" replaces it.
- **Status badge:** an 8px round dot plus a semibold label. Pending is muted. Processing is brand with a pulse. Ready is ok. Failed is danger.

### Streaming States
- **Searching:** muted text above a 1px hairline, with a 40% brand sweep running along it (`rule-scan`, 1.4s, `cubic-bezier(0.16, 1, 0.3, 1)`).
- **Writing:** serif draft text ending in a blinking brand block caret (`caret-blink`, 1s, stepped).
- With `prefers-reduced-motion`, all animation and transitions are disabled.

## Do's and Don'ts

### Do:
- **Do** set answers in Source Serif 4 at 1.0625rem / 1.75, and never let the column exceed 680px.
- **Do** put sources in the margin as numbered sidenotes on xl screens, and fold them beneath the answer below xl.
- **Do** separate content with hairline rules (`line`, or `line-strong` for structural rules) and keep corners at 2px.
- **Do** reserve journal blue for citations, active states and the single primary action.
- **Do** render refusals in Refusal Rust with a label, as a correct outcome.
- **Do** use tabular figures for every number.
- **Do** use role tokens so that light, dark and all five accents keep working.
- **Do** draw icons as inline 24px SVG with a 1.75px stroke, from the shared Icon set.

### Don't:
- **Don't** render sources as pills or chips under a chat bubble.
- **Don't** wrap answers or questions in bubbles, cards or rounded containers.
- **Don't** add shadows to anything that sits on the page. Shadows are for popovers only.
- **Don't** use rust for errors or red for refusals.
- **Don't** introduce a second chromatic accent beside the brand colour.
- **Don't** use emoji or unicode glyphs as icons.
- **Don't** use uppercase letter-spaced labels or eyebrows above headings.
