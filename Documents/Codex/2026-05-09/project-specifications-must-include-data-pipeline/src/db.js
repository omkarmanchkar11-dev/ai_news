import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { config } from "./config.js";

const execFileAsync = promisify(execFile);
export const dbFile = path.resolve(process.cwd(), config.dbPath);

function sqlValue(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  return `'${String(value).replaceAll("'", "''")}'`;
}

async function sqlite(args) {
  fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  const { stdout } = await execFileAsync("sqlite3", args, { maxBuffer: 1024 * 1024 * 30 });
  return stdout;
}

export async function initDb() {
  await sqlite([
    dbFile,
    `CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_article_id TEXT UNIQUE,
      title TEXT NOT NULL,
      url TEXT NOT NULL UNIQUE,
      source_name TEXT,
      source_id TEXT,
      author TEXT,
      category TEXT,
      country TEXT,
      language TEXT,
      published_at TEXT,
      image_url TEXT,
      description TEXT,
      content TEXT,
      summary TEXT NOT NULL,
      sentiment TEXT NOT NULL CHECK (sentiment IN ('positive', 'negative', 'neutral')),
      sentiment_score REAL NOT NULL DEFAULT 0,
      insights_json TEXT NOT NULL,
      raw_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_articles_published_at ON articles(published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_sentiment ON articles(sentiment);
    CREATE INDEX IF NOT EXISTS idx_articles_source ON articles(source_name);`
  ]);
}

export async function query(sql) {
  const output = await sqlite(["-json", dbFile, sql]);
  return output.trim() ? JSON.parse(output) : [];
}

export async function run(sql) {
  await sqlite([dbFile, sql]);
}

export async function upsertArticle(article) {
  const fields = [
    "source_article_id", "title", "url", "source_name", "source_id", "author", "category",
    "country", "language", "published_at", "image_url", "description", "content", "summary",
    "sentiment", "sentiment_score", "insights_json", "raw_json"
  ];
  const values = fields.map((field) => sqlValue(article[field]));
  const updates = fields
    .filter((field) => field !== "source_article_id" && field !== "url")
    .map((field) => `${field}=excluded.${field}`)
    .join(", ");

  await run(`
    INSERT INTO articles (${fields.join(", ")})
    VALUES (${values.join(", ")})
    ON CONFLICT(url) DO UPDATE SET
      ${updates},
      source_article_id=excluded.source_article_id,
      updated_at=CURRENT_TIMESTAMP
    ON CONFLICT(source_article_id) DO UPDATE SET
      ${updates},
      url=excluded.url,
      updated_at=CURRENT_TIMESTAMP;
  `);
}

export async function listArticles({ limit = 100, offset = 0, sentiment = "", q = "" } = {}) {
  const where = [];
  if (sentiment && ["positive", "negative", "neutral"].includes(sentiment)) {
    where.push(`sentiment = ${sqlValue(sentiment)}`);
  }
  if (q) {
    const term = `%${q}%`;
    where.push(`(
      title LIKE ${sqlValue(term)} OR summary LIKE ${sqlValue(term)} OR source_name LIKE ${sqlValue(term)}
      OR category LIKE ${sqlValue(term)} OR country LIKE ${sqlValue(term)} OR description LIKE ${sqlValue(term)}
    )`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  return query(`
    SELECT id, source_article_id, title, url, source_name, author, category, country, language,
      published_at, image_url, description, content, summary, sentiment, sentiment_score,
      insights_json, created_at, updated_at
    FROM articles
    ${whereSql}
    ORDER BY datetime(published_at) DESC, id DESC
    LIMIT ${Math.min(Number(limit) || 100, 300)}
    OFFSET ${Math.max(Number(offset) || 0, 0)};
  `);
}

export async function getStats() {
  const totals = await query(`
    SELECT COUNT(*) AS total,
      SUM(CASE WHEN sentiment = 'positive' THEN 1 ELSE 0 END) AS positive,
      SUM(CASE WHEN sentiment = 'negative' THEN 1 ELSE 0 END) AS negative,
      SUM(CASE WHEN sentiment = 'neutral' THEN 1 ELSE 0 END) AS neutral,
      MAX(published_at) AS latest_published_at
    FROM articles;
  `);
  const sources = await query(`
    SELECT source_name, COUNT(*) AS count
    FROM articles
    WHERE source_name IS NOT NULL AND source_name != ''
    GROUP BY source_name
    ORDER BY count DESC, source_name ASC
    LIMIT 8;
  `);
  return { ...(totals[0] || {}), sources };
}
