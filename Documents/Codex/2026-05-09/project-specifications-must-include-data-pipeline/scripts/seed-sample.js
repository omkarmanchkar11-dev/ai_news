import { enrichArticle } from "../src/ai.js";
import { initDb, upsertArticle } from "../src/db.js";
import { cleanArticle } from "../src/pipeline.js";

const samples = [
  {
    article_id: "sample-ai-chip-expansion",
    title: "AI chip supplier expands production after record cloud infrastructure demand",
    link: "https://example.com/news/ai-chip-expansion",
    source_name: "Market Signal Daily",
    category: ["technology", "business"],
    country: ["us"],
    language: "en",
    pubDate: "2026-05-09 09:30:00",
    description: "A major AI chip supplier reported strong growth and announced additional manufacturing capacity.",
    content: "Executives said orders remain strong as enterprise AI workloads move into production."
  }
];

await initDb();
for (const raw of samples) {
  const article = cleanArticle(raw);
  const enrichment = await enrichArticle(article);
  await upsertArticle({
    ...article,
    summary: enrichment.summary,
    sentiment: enrichment.sentiment,
    sentiment_score: enrichment.sentiment_score,
    insights_json: JSON.stringify(enrichment.insights),
    raw_json: JSON.stringify(raw)
  });
}
console.log(`Seeded ${samples.length} sample articles.`);
