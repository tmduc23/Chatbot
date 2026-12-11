---
version: 1
slug: "frontend-src-app-page-tsx"
primary_target: "frontend/src/app/page.tsx"
related_targets: ["frontend/src/app/admin/page.tsx"]
---

# Chat + Admin surfaces

Scope: frontend/src/app/page.tsx (chat, primary) and frontend/src/app/admin/page.tsx. Visitor mode: Operate.
Audience: three-minute reviewers from the README demo link, and daily users verifying answers against their documents. Task: ask, read a grounded answer, verify each claim against its passage. Constraints: bilingual VI/EN switch; light/dark/system theme kept; streaming answers via POST /chat/stream.

## Direction contract

THESIS: The answer reads like a page of a research paper whose margin holds the evidence: each source sits beside the answer as a sidenote, not hidden behind chips. Refuses the chat-bubble column with source pills underneath.

OWN-WORLD: Cool white ground (#f6f7f8), ink #16181d, one journal blue (#1f4e9c) that marks citations, sidenote rules and the active selection; rust (#9a3412) only for refusals. Source Serif 4 for answers and display, Source Sans 3 for UI, tabular figures for metrics. Hairline rules, square corners (2–4px), no shadows except popovers.

STORY: A visitor asks (or picks a sample question), watches the answer stream in, sees superscript numbers with their notes already in the margin, clicks one to open the full passage, and sees the pipeline line (retrieved, reranked, cited, time). A refusal reads as a correct, labelled outcome.

FIRST VIEWPORT: Left: 248px sidebar (wordmark, application select, New chat, history, admin link). Centre: thread with the question as a sans heading, the serif answer at 640–680px measure, and a 300px sidenote margin to its right on xl screens (notes fold beneath the answer below xl). Composer pinned at the bottom of the thread column. Empty state: application name in serif, its description, sample questions as a ruled list.

FORM: Scholarly sidenote apparatus, position 1 of the ordered list (picked as IMPECCABLE’S PICK). seed:38bcfaac6a82864e. Signature interaction: hovering or clicking a superscript lights its margin note and vice versa; clicking expands the note to the full excerpt.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
