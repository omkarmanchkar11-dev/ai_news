const positiveWords = new Set(["gain", "growth", "improve", "success", "surge", "boost", "record", "profit", "win", "strong", "launch"]);
const negativeWords = new Set(["loss", "decline", "risk", "crisis", "fall", "drop", "weak", "lawsuit", "warning", "concern", "attack", "layoff"]);

function splitSentences(text) {
  return String(text || "").replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).map((item) => item.trim()).filter(Boolean);
}

export async function enrichArticle(article) {
  const text = `${article.title} ${article.description || ""} ${article.content || ""}`;
  const words = text.toLowerCase().match(/[a-z][a-z-]+/g) || [];
  let score = 0;
  for (const word of words) {
    if (positiveWords.has(word)) score += 1;
    if (negativeWords.has(word)) score -= 1;
  }
  const normalized = words.length ? score / Math.sqrt(words.length) : 0;
  const sentiment = normalized > 0.18 ? "positive" : normalized < -0.18 ? "negative" : "neutral";
  const sentences = splitSentences(`${article.description || ""} ${article.content || ""}`);
  const summary = sentences.slice(0, 2).join(" ") || `${article.title}. More details are available from ${article.source_name || "the source"}.`;
  const insights = [
    article.source_name ? `Coverage source: ${article.source_name}.` : "Source attribution is limited.",
    article.category ? `Primary category signal: ${article.category}.` : "Category signal is unavailable.",
    article.country ? `Geographic relevance: ${article.country}.` : "Geographic relevance is unspecified.",
    `Original article published ${article.published_at || "recently"}.`
  ];
  return { summary, sentiment, sentiment_score: Number(normalized.toFixed(3)), insights };
}
