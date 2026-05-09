# AI-Powered News Intelligence Platform

An end-to-end local web application that ingests live articles from NewsData.io, cleans and deduplicates them, stores enriched records in SQLite, and serves a responsive dashboard with AI-generated summaries, sentiment, and insights.

## Stack

- Data pipeline: Node.js, NewsData.io API, retry/pagination handling
- Database: SQLite with normalized article fields and uniqueness constraints
- Backend: Node.js HTTP API, no runtime framework dependency
- Frontend: Responsive HTML/CSS/JavaScript dashboard served by the backend
- AI enrichment: Optional OpenAI enrichment when `OPENAI_API_KEY` is set, with a local NLP fallback for offline development

## Quick Start

1. Copy `.env.example` to `.env` and add your NewsData.io key.
2. Run an ingestion:

```bash
npm run ingest
```

3. Start the web app:

```bash
npm start
```

4. Open `http://localhost:3001`.

If you do not have a NewsData.io key yet, run `npm run seed` to load a small local sample so the dashboard can be previewed. Remove those preview rows with `npm run clear-samples`. The production ingestion path always uses real NewsData.io data and stores it in SQLite.

To show roughly 100 articles, keep `NEWS_MAX_PAGES=10` in `.env`, run `npm run ingest`, then refresh the dashboard. The exact number depends on your NewsData.io plan, query, and how many unique articles are returned after deduplication.

## API

- `GET /api/articles?limit=25&offset=0&sentiment=positive&q=ai`
- `GET /api/stats`
- `POST /api/ingest` starts a NewsData.io fetch using the configured environment variables
- `GET /health`

## Data Pipeline

The ingestion process:

1. Fetches NewsData.io pages using `nextPage` tokens.
2. Retries transient failures with exponential backoff.
3. Validates required fields and normalizes article content.
4. Deduplicates by NewsData article id and canonical URL.
5. Enriches each article with summary, sentiment, and 3-5 insights.
6. Upserts processed records into SQLite.

## Environment

`NEWSDATA_API_KEY` is required for live ingestion.

`OPENAI_API_KEY` is optional. When present, the pipeline asks a model for structured enrichment. When absent, it uses a deterministic local NLP fallback so the app remains runnable during development.
