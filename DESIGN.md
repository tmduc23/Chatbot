---
name: Chat với tài liệu
description: A RAG chatbot laid out like a library reading desk, where a highlighter shows which source backs which sentence.
colors:
  paper: "#edf0ec"
  surface: "#fafbf9"
  surface-2: "#e2e8e3"
  ink: "#17201c"
  muted: "#55625c"
  line: "#d4dbd5"
  line-strong: "#b3beb6"
  brand: "#1f5a4c"
  brand-fg: "#f5faf7"
  shelf: "#1d3530"
  shelf-2: "#264239"
  shelf-ink: "#e7efea"
  shelf-muted: "#9fb6ac"
  mark-yellow: "#efe95f"
  mark-green: "#b7ec86"
  mark-pink: "#f6b5d4"
  mark-blue: "#a6d8f4"
  mark-orange: "#ffc786"
  warn: "#973a1d"
  warn-bg: "#f6e8df"
  danger: "#a3202a"
  ok: "#276838"
  dark-paper: "#131a17"
  dark-surface: "#19221e"
  dark-ink: "#e0e8e3"
  dark-brand: "#8fd1b6"
  dark-shelf: "#0e1412"
  dark-mark-yellow: "#d6d05a"
typography:
  display:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  answer:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.8
  slip:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "0.875rem"
    lineHeight: 1.55
  question:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.5
  meta:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontFeature: "\"tnum\""
rounded:
  xs: "3px"
  sm: "6px"
  md: "8px"
  lg: "12px"
spacing:
  measure: "680px"
  margin-column: "280px"
  sidebar: "272px"
  thread-max: "1000px"
---

# Design System: Chat với tài liệu

## Overview

**North star: "the reading desk".** A dark bottle-green shelf on the left holds the collections and past chats. To the right is cool, grey-green paper where answers are set in Literata at book measure, with their sources as slips in the margin.

**One bright colour: the highlighter.** `--mark` is the only saturated colour, and it only appears where there is evidence: citation numbers, the slip being looked at, and the claim sentence. Hover or focus a citation or a slip and the sentence it supports gets a highlighter stroke (`.claim[data-on="true"]`). That stroke is the signature interaction. The accent picker offers five real highlighter colours (yellow by default, then green, pink, blue and orange).

Everything else stays quiet: green-black ink, bottle-green primary buttons, and brick (`warn`) only for refusals, so a refusal reads as a labelled, correct outcome.

## Colour roles

- `paper` / `surface` / `surface-2`: page, slips and fields, and hover fills.
- `shelf*`: the chat sidebar and the documents page header. Focus rings on the shelf use `--mark`.
- `brand`: primary actions (Send, Choose file, Save name), selected segments and links.
- `mark` / `mark-soft` / `mark-ink`: evidence only. Text on `mark` is always `mark-ink` (dark), in both themes.
- `warn`: refusals. `danger`: errors. `ok`: success and cached answers.

## Typography

- Literata for anything you read: collection titles, answers, source slips and suggested questions.
- Be Vietnam Pro for the interface: questions as headings, buttons, labels and meta lines. Both families cover Vietnamese.
- Numbers use tabular figures. There are no all-caps labels and no eyebrows.

## Shapes and depth

- Radius by level: 3px for citation numbers and chips, 6px for buttons, inputs and slips, 8px for panels and popovers, 12px for the composer.
- Shadows only on popovers (login, appearance) and as a 1px lip under the composer.

## Components

- **Citation number**: a superscript on `mark-soft`, which turns full `mark` when active.
- **Source slip**: a 6px card with a numbered tab that turns `mark` when active. It shows a three-line excerpt and expands to the full chunk.
- **Refusal**: a `warn-bg` block with a 4px brick left rule, labelled "Không có trong tài liệu".
- **Searching**: a short highlighter stroke sweeping a 6px track (`.skim`).
- **Empty own collection**: the chat page invites the user to upload. The documents page shows a "first upload" panel with an optional collection name.
- **Collection title**: an editable heading on the documents page (Rename, then Enter to save or Esc to cancel).

## Do / Don't

- Do keep `mark` for evidence. Never use it for decoration or as a general accent.
- Do keep answers at 680px or narrower, with slips in the margin on xl screens and stacked below on smaller ones.
- Don't wrap answers in chat bubbles, and don't render sources as pills.
- Don't add a second saturated colour, or use red for refusals.
- Respect `prefers-reduced-motion`. The highlighter stroke then appears without animating.
