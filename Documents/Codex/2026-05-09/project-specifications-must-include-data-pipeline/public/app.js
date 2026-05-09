const articleList = document.querySelector("#articleList");
const sourceList = document.querySelector("#sourceList");
const statusText = document.querySelector("#statusText");
const searchInput = document.querySelector("#searchInput");
const sentimentFilter = document.querySelector("#sentimentFilter");
const ingestButton = document.querySelector("#ingestButton");
const headlineTicker = document.querySelector("#headlineTicker");
const prevPageButton = document.querySelector("#prevPageButton");
const nextPageButton = document.querySelector("#nextPageButton");
const pageStatus = document.querySelector("#pageStatus");
const articleModal = document.querySelector("#articleModal");
const closeModalButton = document.querySelector("#closeModalButton");
const modalImage = document.querySelector("#modalImage");
const modalMeta = document.querySelector("#modalMeta");
const modalTitle = document.querySelector("#modalTitle");
const modalSummary = document.querySelector("#modalSummary");
const modalInsights = document.querySelector("#modalInsights");
const modalLink = document.querySelector("#modalLink");
const optionTabs = document.querySelectorAll(".option-tab");

let allArticles = [];
let currentArticles = [];
let displayArticles = [];
let currentPage = 1;
let feedMode = "trending";
const pageSize = 20;

const metrics = {
  total: document.querySelector("#totalMetric"),
  positive: document.querySelector("#positiveMetric"),
  neutral: document.querySelector("#neutralMetric"),
  negative: document.querySelector("#negativeMetric")
};

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(value) {
  if (!value) return "Unknown date";
  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  const date = new Date(normalized);
  if (Number.isNaN(date.valueOf())) return value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function fallbackImage(article) {
  const label = encodeURIComponent((article.source_name || "News").slice(0, 24));
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 180'%3E%3Crect width='400' height='180' fill='%23141414'/%3E%3Ctext x='24' y='98' fill='%23ffffff' font-family='Arial' font-size='24' font-weight='700'%3E${label}%3C/text%3E%3C/svg%3E`;
}

function readTime(article) {
  const text = `${article.title || ""} ${article.description || ""} ${article.content || ""} ${article.summary || ""}`;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 220))} min read`;
}

function articleTime(article) {
  const normalized = article.published_at?.includes("T") ? article.published_at : article.published_at?.replace(" ", "T");
  const time = normalized ? new Date(normalized).valueOf() : 0;
  return Number.isNaN(time) ? 0 : time;
}

function nearbyScore(article) {
  const locationText = `${article.country || ""} ${article.source_name || ""}`.toLowerCase();
  if (locationText.includes("india")) return 4;
  if (locationText.includes("asia")) return 3;
  if (locationText.includes("pakistan") || locationText.includes("sri lanka") || locationText.includes("uae")) return 2;
  return 0;
}

function matchesSearch(article, query) {
  if (!query) return true;
  const haystack = [
    article.title,
    article.summary,
    article.description,
    article.content,
    article.source_name,
    article.category,
    article.country,
    article.sentiment
  ].join(" ").toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((term) => haystack.includes(term));
}

function shuffleArticles(articles) {
  return [...articles].map((article) => ({ article, sort: Math.random() })).sort((a, b) => a.sort - b.sort).map(({ article }) => article);
}

function renderTicker(articles) {
  if (!articles.length) {
    headlineTicker.innerHTML = `<span class="ticker-item">Add a valid NewsData.io key and run ingestion to load live headlines.</span>`;
    return;
  }
  const randomHeadlines = shuffleArticles(articles).slice(0, 12);
  headlineTicker.innerHTML = [...randomHeadlines, ...randomHeadlines]
    .map((article) => `<a class="ticker-item" href="${article.url}" target="_blank" rel="noreferrer">${escapeHtml(article.title)}</a>`)
    .join("");
}

function renderArticles() {
  const totalPages = Math.max(Math.ceil(displayArticles.length / pageSize), 1);
  currentPage = Math.min(Math.max(currentPage, 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  const articles = displayArticles.slice(start, start + pageSize);

  if (!articles.length) {
    articleList.innerHTML = `<div class="empty">No stored articles match the current filters. Try a different search term.</div>`;
    prevPageButton.disabled = true;
    nextPageButton.disabled = true;
    pageStatus.textContent = "Page 1 of 1";
    return;
  }

  articleList.innerHTML = articles.map((article) => `
    <article class="article-card">
      <button class="article-open" type="button" data-article-id="${article.id}">
        <img class="thumbnail" src="${article.image_url || fallbackImage(article)}" alt="">
        <div class="article-body">
          <div class="meta">
            <span>${escapeHtml(article.source_name || "Unknown source")}</span>
            <span>${escapeHtml(readTime(article))}</span>
            <span class="pill ${article.sentiment}">${escapeHtml(article.sentiment)}</span>
          </div>
          <h3 class="article-title">${escapeHtml(article.title)}</h3>
        </div>
      </button>
    </article>
  `).join("");

  prevPageButton.disabled = currentPage === 1;
  nextPageButton.disabled = currentPage === totalPages;
  pageStatus.textContent = `Page ${currentPage} of ${totalPages}`;
}

function applyFeedMode() {
  const query = searchInput.value.trim();
  currentArticles = allArticles.filter((article) => {
    const sentimentOk = !sentimentFilter.value || article.sentiment === sentimentFilter.value;
    return sentimentOk && matchesSearch(article, query);
  });

  if (feedMode === "latest") {
    displayArticles = [...currentArticles].sort((a, b) => articleTime(b) - articleTime(a));
  } else if (feedMode === "nearby") {
    displayArticles = [...currentArticles].sort((a, b) => nearbyScore(b) - nearbyScore(a) || articleTime(b) - articleTime(a));
  } else {
    displayArticles = [...currentArticles];
  }
  currentPage = 1;
  renderArticles();
  statusText.textContent = displayArticles.length
    ? `Showing ${Math.min(pageSize, displayArticles.length)} of ${displayArticles.length} articles`
    : "No articles shown";
}

function renderStats(stats) {
  metrics.total.textContent = stats.total || 0;
  metrics.positive.textContent = stats.positive || 0;
  metrics.neutral.textContent = stats.neutral || 0;
  metrics.negative.textContent = stats.negative || 0;
  const sources = stats.sources || [];
  sourceList.innerHTML = sources.length
    ? sources.map((source) => `<div class="source-row"><strong>${escapeHtml(source.source_name)}</strong><span>${source.count}</span></div>`).join("")
    : `<div class="empty">Sources appear after articles are ingested.</div>`;
}

function openArticleModal(articleId) {
  const article = allArticles.find((item) => String(item.id) === String(articleId));
  if (!article) return;
  modalImage.src = article.image_url || fallbackImage(article);
  modalMeta.innerHTML = `
    <span>${escapeHtml(article.source_name || "Unknown source")}</span>
    <span>${escapeHtml(formatDate(article.published_at))}</span>
    <span>${escapeHtml(readTime(article))}</span>
    <span class="pill ${article.sentiment}">${escapeHtml(article.sentiment)}</span>
    ${article.category ? `<span>${escapeHtml(article.category)}</span>` : ""}
    ${article.country ? `<span>${escapeHtml(article.country)}</span>` : ""}
  `;
  modalTitle.textContent = article.title;
  modalSummary.textContent = article.summary;
  modalInsights.innerHTML = (article.insights || []).map((insight) => `<li>${escapeHtml(insight)}</li>`).join("");
  modalLink.href = article.url;
  articleModal.showModal();
}

async function loadDashboard() {
  statusText.textContent = "Loading articles...";
  const [articlesResponse, statsResponse] = await Promise.all([
    fetch("/api/articles?limit=100"),
    fetch("/api/stats")
  ]);
  const [{ articles }, stats] = await Promise.all([articlesResponse.json(), statsResponse.json()]);
  allArticles = articles;
  renderTicker(articles);
  applyFeedMode();
  renderStats(stats);
}

let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(applyFeedMode, 120);
});

sentimentFilter.addEventListener("change", applyFeedMode);
optionTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    feedMode = tab.dataset.feedMode;
    optionTabs.forEach((item) => item.classList.toggle("active", item === tab));
    applyFeedMode();
  });
});

prevPageButton.addEventListener("click", () => {
  currentPage -= 1;
  renderArticles();
});

nextPageButton.addEventListener("click", () => {
  currentPage += 1;
  renderArticles();
});

articleList.addEventListener("click", (event) => {
  const opener = event.target.closest(".article-open");
  if (opener) openArticleModal(opener.dataset.articleId);
});

closeModalButton.addEventListener("click", () => articleModal.close());
articleModal.addEventListener("click", (event) => {
  if (event.target === articleModal) articleModal.close();
});

ingestButton.addEventListener("click", async () => {
  ingestButton.disabled = true;
  ingestButton.textContent = "Refreshing...";
  statusText.textContent = "Fetching and enriching live news...";
  try {
    const response = await fetch("/api/ingest", { method: "POST" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Refresh failed");
    await loadDashboard();
  } catch (error) {
    statusText.textContent = error.message;
  } finally {
    ingestButton.disabled = false;
    ingestButton.textContent = "Refresh News";
  }
});

loadDashboard().catch((error) => {
  statusText.textContent = error.message;
});
