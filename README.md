# RAG Chatbot for CV & Research Papers

[![CI](https://github.com/tmduc23/Chatbot/actions/workflows/ci.yml/badge.svg)](https://github.com/tmduc23/Chatbot/actions/workflows/ci.yml)
[![Retrieval eval](https://github.com/tmduc23/Chatbot/actions/workflows/eval.yml/badge.svg)](https://github.com/tmduc23/Chatbot/actions/workflows/eval.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Live demo:** https://minhduc-rag.duckdns.org (no login needed)

A production-style Retrieval-Augmented Generation system: upload documents (PDF, DOCX, TXT), then chat with them.
Every answer cites the passages it came from, and the bot declines to answer when the documents don't contain the answer.

## Try it

The public `qasper` app holds 60 NLP research papers from the [QASPER](https://allenai.org/data/qasper) dataset.
These are the same papers used in the retrieval evaluation. Pick `qasper` in the app selector and ask:

| Question | Expected behaviour |
|---|---|
| In the paper 'Deep Learning the EEG Manifold for Phonological Categorization from Active Thoughts': How many subjects does the EEG data come from? | Answers **14**, with citations |
| In the paper 'Word2Vec: Optimal Hyper-Parameters and Their Impact on NLP Downstream Tasks': What Named Entity Recognition dataset is used? | Answers **Groningen Meaning Bank (GMB)**, with citations |
| In the paper 'Automatic Classification of Pathology Reports using TF-IDF Features': How many annotators participated? | **Refuses**: the paper does not say |
| Who won the 2022 FIFA World Cup? | **Refuses**: outside the documents |

Click a citation number (or its note in the margin) to see the exact passage the answer came from. Asking the same question twice returns the cached answer instantly (marked ⚡).
The demo is rate-limited (10 questions per minute).

## Features

- **Hybrid retrieval**: vector search (pgvector) + BM25 keyword search (pg_textsearch), merged with Reciprocal Rank Fusion
- **Reranking** with Cohere Rerank, plus a minimum-score threshold so the bot abstains instead of guessing
- **Answers with citations**: each claim links back to the source chunk, shown as sidenotes in the margin; click a number to read the full passage
- **Ask only some files**: pick 1–10 files above the question box and every cited source comes from those files
- **Right / Wrong feedback** on each answer, with a reason when it is wrong; ratings export as an evaluation dataset
- **Streaming answers** over Server-Sent Events (`POST /api/v1/chat/stream`); the final, citation-checked answer replaces the draft
- **Bilingual UI** (Vietnamese / English) with light, dark and system themes
- **Chat sessions** with follow-up question condensing (“what about the second one?” becomes a standalone query)
- **Multi-tenant applications**: each app has its own document set; public or private, with viewer/editor roles
- **Self-service sign-up** (optional, `REGISTRATION_ENABLED`): every new account gets its own private collection that no one else can see, with per-IP and daily sign-up limits and per-collection file/storage quotas
- **Background ingestion**: a worker parses, chunks and embeds uploads with retries
- **Security**: JWT auth, rate limiting per user/IP, strict CORS, security headers, hidden API docs in production
- **Performance**: answer cache keyed on question, corpus and config; in-memory query-embedding cache
- **Observability**: structured JSON logs with request IDs, Prometheus metrics and alert rules
- **Evaluation**: retrieval metrics (Recall@k, MRR, nDCG) and LLM-judged faithfulness on SQuAD, QASPER and PeerQA

## Architecture

```mermaid
flowchart LR
    U[Browser] -->|HTTPS| C[Caddy<br/>auto TLS]
    C -->|/api| B[FastAPI backend]
    C -->|/| F[Next.js frontend]
    B --> P[(PostgreSQL 17<br/>pgvector + pg_textsearch)]
    W[Ingestion worker] --> P
    B --> E[Embeddings / Rerank<br/>Cohere]
    B --> L[LLM provider]
```

## Tech stack

| Layer | Tools |
|---|---|
| Backend | Python 3.11, FastAPI, SQLAlchemy 2, Alembic |
| Database | PostgreSQL 17, pgvector, pg_textsearch (BM25) |
| AI | Cohere embed-v4.0 and rerank, pluggable LLM providers (OpenRouter, NVIDIA, Groq, Gemini) |
| Frontend | Next.js 16, React 19, Tailwind CSS 4 |
| Ops | Docker Compose, Caddy, Prometheus, AWS EC2 |
| Tests | pytest (550+ tests, real Postgres), `node --test`, GitHub Actions |

## Run locally

```bash
cp .env.example .env          # fill in your API keys
docker compose up -d --build
docker compose exec backend python scripts/manage_users.py create-user you@example.com --superadmin
```

- Frontend: http://localhost:3000
- API docs: http://localhost:8000/docs

Run the tests:

```bash
docker compose exec backend pytest -q
```

## Continuous integration

- **`CI`** (every push and pull request): backend tests against a real Postgres with pgvector and pg_textsearch, using fake AI providers so no API key is needed; frontend typecheck, unit tests and production build.
- **`Retrieval eval`** (nightly, on demand, and on pull requests that touch retrieval code): ingests the six SQuAD 2.0 articles in `eval/squad/docs` with deterministic fake embeddings, scores 70 questions in vector, keyword and hybrid mode, and fails if Recall@5, MRR@10 or nDCG@5 drops more than 2 percentage points below `eval/baselines/retrieval_squad_fake.json`. This guards the code (chunking, BM25, fusion, filtering), not the quality of a real embedding model.

To block merging a red pull request, add a branch protection rule on the main branch that requires the `backend` and `frontend` checks.

After an intentional retrieval change, refresh the baseline on an empty database and commit it with the change:

```bash
docker compose exec postgres sh -c 'createdb -U "$POSTGRES_USER" -T template0 ragci'
docker compose exec backend sh -c 'env -i PATH=$PATH HOME=/tmp PYTHONPATH=/app TIKTOKEN_CACHE_DIR=$TIKTOKEN_CACHE_DIR \
  DATABASE_URL=$(echo $DATABASE_URL | sed "s#/[^/]*$#/ragci#") sh scripts/ci_eval.sh --write-baseline'
```

## Feedback to evaluation set

Readers rate answers Right or Wrong. Turn those ratings into a dataset the evaluation scripts can run:

```bash
docker compose exec backend python scripts/export_feedback.py --app qasper
# eval/feedback_qasper.json         answers rated Right (cited chunks become the expected passages)
# eval/feedback_qasper.review.json  answers rated Wrong, with the reason and note, for a person to fix by hand
docker compose exec backend python scripts/evaluate_retrieval.py --app qasper --dataset eval/feedback_qasper.json
```

## Deploy

Production runs on one VPS with `docker-compose.prod.yml`. Only Caddy is exposed (ports 80/443), and it gets HTTPS certificates automatically.

```bash
cp .env.prod.example .env      # set DOMAIN, secrets, provider keys
docker compose up -d --build
python scripts/check_deploy.py https://your-domain   # checks HTTPS, headers, auth, open ports from outside
```

Nightly backups: `deploy/backup.sh`. Restore test: `deploy/restore_check.sh`.

## License

The code is released under the [MIT License](LICENSE).
Evaluation data keeps its own license: SQuAD 2.0 (`eval/squad`) is CC BY-SA 4.0, and QASPER is CC BY 4.0 (not stored in this repository).
