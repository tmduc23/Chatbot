# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences share one interface, and both must be served:

- **Reviewers** (recruiters, hiring managers, engineers evaluating a portfolio project) arrive from the README link to the public demo with a few minutes to spare. Their job: see what the RAG system actually does (grounded answers, clickable citations, refusing when the documents do not hold the answer, cached answers) without reading code.
- **Real users** upload their own documents (PDF, DOCX, TXT, MD) into an application and question them repeatedly. Their job: get a trustworthy answer and verify it against the exact passage, quickly.

Editors and admins manage applications and documents on the admin page.

## Product Purpose

A production-style Retrieval-Augmented Generation chatbot: chat with a document set and get answers that cite the passages they came from. Success means a visitor can trust or verify every claim in an answer, and the bot visibly declines instead of guessing.

## Positioning

Every answer is traceable: each claim links to the exact chunk the model read (file, page, excerpt), and the system abstains with a stated reason when retrieval finds nothing relevant. Hybrid retrieval (pgvector + BM25, RRF) plus reranking with a minimum score threshold is the mechanism behind that trust.

## Operating Context

- Public demo app `qasper`: 60 NLP research papers (English). Sample questions in README.md, including two that must refuse.
- `cv` app: questions about a CV.
- Chat sessions persist server-side; the browser keeps a per-application history list in localStorage. Follow-up questions are condensed into standalone queries.
- Rate limit: 10 questions per minute on the demo. Repeated questions return from the answer cache instantly.
- Login (email + password, or admin API key) unlocks private applications and the admin page.

## Capabilities and Constraints

- Chat response metadata available per answer: retrieval_count, reranked_count, relevant_count, abstain_reason, standalone_question, latency_ms, cached.
- Sources carry number, filename, page (nullable), chunk text (nullable on old messages).
- Max question length 1000 characters.
- Stack: Next.js 16, React 19, Tailwind CSS 4; FastAPI backend.
- UI must be bilingual: Vietnamese and English with a user-facing switch (confirmed 2026-12-11).
- Planned: side source panel for citations; token streaming of answers (needs a backend streaming endpoint).

## Brand Commitments

None beyond the existing name "Chat với tài liệu" / RAG chatbot. No logo assets exist.

## Evidence on Hand

- Evaluation results (Recall@k, MRR, nDCG, faithfulness on SQuAD, QASPER, PeerQA) exist in the backend evaluation module; do not invent figures in the UI.
- 530+ backend tests. Live demo at the URL in README.md.

## Product Principles

1. Verifiability over fluency: the path from claim to source passage is always one click.
2. Show the machinery honestly: retrieval, reranking, abstention and cache are features to reveal, not hide.
3. A refusal is a correct answer and should read as one, not as an error.
4. Serve the three-minute reviewer and the daily user with the same screen.
