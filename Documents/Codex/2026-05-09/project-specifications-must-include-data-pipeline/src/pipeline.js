import { config } from "./config.js";
import { enrichArticle } from "./ai.js";
import { initDb, upsertArticle } from "./db.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function normalizeText(value) {
  return String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function canonicalUrl(value) {
  try {
    const url = new URL(value);
    url.hash = "";
    url.searchParams.sort();
    return url.toString();
  } catch {
    return "";
  }
}

function normalizeList(value) {
  if (Array.isArray(value)) return value.filter(Boolean).join(", ");
  return normalizeText(value);
}

export function cleanArticle(raw) {
  const title = normalizeText(raw.title);
  const url = canonicalUrl(raw.link || raw.url);
  if (!title || !url) return null;
  return {
    source_article_id: normalizeText(raw.article_id || raw.id) || null,
    title,
    url,
    source_name: normalizeText(raw.source_name || raw.source_id),
    source_id: normalizeText(raw.source_id),
    author: normalizeList(raw.creator),
    category: normalizeList(raw.category),
    country: normalizeList(raw.country),
    language: normalizeText(raw.language),
    published_at: normalizeText(raw.pubDate || raw.pub_date || raw.published_at),
    image_url: canonicalUrl(raw.image_url) || "",
    description: normalizeText(raw.description),
    content: normalizeText(raw.content || raw.full_description),
    raw_json: JSON.stringify(raw)
  };
}

async function requestNewsData(pageToken = "") {
  if (!config.newsDataApiKey || config.newsDataApiKey.includes("your_")) {
    throw new Error("NEWSDATA_API_KEY is required. Add a valid key to .env, save, then run npm run ingest.");
  }
  const url = new URL("https://newsdata.io/api/1/latest");
  url.searchParams.set("apikey", config.newsDataApiKey);
  url.searchParams.set("language", config.newsLanguage);
  url.searchParams.set("q", config.newsQuery);
  if (pageToken) url.searchParams.set("page", pageToken);

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url);
      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 401) throw new Error("NewsData.io rejected the API key in .env.");
        throw new Error(`NewsData.io HTTP ${response.status}: ${payload.message || response.statusText}`);
      }
      if (payload.status === "error") throw new Error(payload.message || "NewsData.io API error");
      return payload;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await sleep(500 * 2 ** attempt);
    }
  }
  throw lastError;
}

export async function ingestNews({ maxPages = config.newsMaxPages } = {}) {
  await initDb();
  const seenUrls = new Set();
  let pageToken = "";
  let fetched = 0;
  let stored = 0;
  let skipped = 0;

  for (let page = 1; page <= maxPages; page += 1) {
    const payload = await requestNewsData(pageToken);
    const results = Array.isArray(payload.results) ? payload.results : [];
    fetched += results.length;
    for (const raw of results) {
      const article = cleanArticle(raw);
      if (!article || seenUrls.has(article.url)) {
        skipped += 1;
        continue;
      }
      seenUrls.add(article.url);
      const enrichment = await enrichArticle(article);
      await upsertArticle({
        ...article,
        summary: enrichment.summary,
        sentiment: enrichment.sentiment,
        sentiment_score: enrichment.sentiment_score,
        insights_json: JSON.stringify(enrichment.insights)
      });
      stored += 1;
    }
    pageToken = payload.nextPage || "";
    if (!pageToken) break;
  }
  return { fetched, stored, skipped };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  ingestNews()
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
