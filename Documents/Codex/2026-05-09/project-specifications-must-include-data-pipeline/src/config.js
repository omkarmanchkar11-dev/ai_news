import fs from "node:fs";
import path from "node:path";

const envPath = path.resolve(process.cwd(), ".env");

if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [key, ...rest] = trimmed.split("=");
    if (!process.env[key]) process.env[key] = rest.join("=").trim();
  }
}

export const config = {
  port: Number(process.env.PORT || 3001),
  dbPath: process.env.DB_PATH || "./data/news-intelligence.sqlite",
  newsDataApiKey: process.env.NEWSDATA_API_KEY || "",
  newsQuery: process.env.NEWS_QUERY || "technology OR business",
  newsLanguage: process.env.NEWS_LANGUAGE || "en",
  newsMaxPages: Number(process.env.NEWS_MAX_PAGES || 10),
  openAiApiKey: process.env.OPENAI_API_KEY || "",
  openAiModel: process.env.OPENAI_MODEL || "gpt-4.1-mini"
};
