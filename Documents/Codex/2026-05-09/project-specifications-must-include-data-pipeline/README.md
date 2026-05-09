# AI-Powered News Intelligence Platform

An end-to-end news intelligence dashboard that fetches live articles from NewsData.io, processes them with AI-style enrichment, stores them in SQLite, and presents the results in a premium Netflix-inspired web dashboard.

## Features

- Live NewsData.io article ingestion
- Pagination-aware data pipeline
- Cleaning, validation, and URL-based deduplication
- SQLite database storage
- AI-generated style summaries
- Sentiment classification: positive, neutral, negative
- 3-5 article-level insights
- Premium responsive dashboard
- Moving headline ticker
- Search across title, source, summary, category, country, and sentiment
- Sentiment filter
- Trending, Latest, and Nearby feed tabs
- Article read-time estimate
- Article detail modal with full summary and insights
- Pagination for article browsing
- Source mix overview

## Tech Stack

- Backend: Node.js HTTP server
- Data pipeline: Node.js, NewsData.io API
- Database: SQLite
- Frontend: HTML, CSS, JavaScript
- AI enrichment: Local deterministic enrichment logic with summary, sentiment, and insights

## Project Structure

```text
.
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── scripts/
│   ├── seed-sample.js
│   └── clear-samples.js
├── src/
│   ├── ai.js
│   ├── config.js
│   ├── db.js
│   ├── pipeline.js
│   └── server.js
├── data/
│   └── news-intelligence.sqlite
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Requirements

- Node.js 20 or newer
- SQLite installed locally
- NewsData.io API key

## Setup

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
cd YOUR_REPO_NAME
```

Create your environment file:

```bash
cp .env.example .env
```

Open `.env` and add your NewsData.io API key:

```bash
NEWSDATA_API_KEY=your_newsdata_api_key
PORT=3001
DB_PATH=./data/news-intelligence.sqlite
NEWS_QUERY=technology OR business
NEWS_LANGUAGE=en
NEWS_MAX_PAGES=10
```

## Run Locally

Fetch live articles:

```bash
npm run ingest
```

Start the app:

```bash
npm start
```

Open:

```text
http://localhost:3001
```

## Preview Without API Key

If you want to test the UI without a NewsData.io key:

```bash
npm run seed
npm start
```

To remove sample articles:

```bash
npm run clear-samples
```

## Available Scripts

```bash
npm start
```

Starts the backend server and serves the dashboard.

```bash
npm run ingest
```

Fetches live articles from NewsData.io, enriches them, and saves them to SQLite.

```bash
npm run seed
```

Adds a sample article for UI testing.

```bash
npm run clear-samples
```

Removes sample articles from the database.

## API Endpoints

### Health Check

```http
GET /health
```

### Articles

```http
GET /api/articles?limit=100
```

Optional query parameters:

```text
q=search_term
sentiment=positive|neutral|negative
limit=100
offset=0
```

### Stats

```http
GET /api/stats
```

### Trigger Ingestion

```http
POST /api/ingest
```

## Data Pipeline

The ingestion pipeline:

1. Fetches articles from NewsData.io.
2. Follows NewsData pagination using `nextPage`.
3. Retries transient API failures.
4. Cleans HTML and whitespace.
5. Validates required fields.
6. Normalizes URLs.
7. Deduplicates articles.
8. Generates summaries, sentiment, and insights.
9. Stores processed articles in SQLite.

## Database

The app stores articles in SQLite at:

```text
data/news-intelligence.sqlite
```

The database is ignored by Git because it is local runtime data.

## Environment Variables

```text
NEWSDATA_API_KEY
```

Required for live NewsData.io ingestion.

```text
PORT
```

Port used by the local server. Default: `3001`.

```text
DB_PATH
```

SQLite database path.

```text
NEWS_QUERY
```

NewsData search query.

```text
NEWS_LANGUAGE
```

News language filter.

```text
NEWS_MAX_PAGES
```

Maximum number of NewsData pages to fetch.

## Deployment Notes

For public deployment, Render is the simplest option. This project includes a `Dockerfile` so the deployment environment has the SQLite command-line tool installed.

### Deploy on Render

1. Push this project to GitHub.
2. Go to [Render](https://render.com).
3. Click `New`.
4. Choose `Web Service`.
5. Connect your GitHub repository.
6. For runtime, choose `Docker`.
7. Deploy the service.

Add environment variables in Render:

```text
NEWSDATA_API_KEY=your_key
DB_PATH=./data/news-intelligence.sqlite
NEWS_QUERY=technology OR business
NEWS_LANGUAGE=en
NEWS_MAX_PAGES=10
```

Do not manually set `PORT` on Render. Render provides it automatically.

After deployment, open your public Render URL and click `Refresh News` to ingest articles.

For a long-running production deployment, replace SQLite with a hosted database such as Supabase Postgres, Neon, or MongoDB Atlas.

## Security Notes

Do not commit `.env` or local database files.

The included `.gitignore` excludes:

```text
.env
data/*.sqlite
node_modules
```

## License

MIT
