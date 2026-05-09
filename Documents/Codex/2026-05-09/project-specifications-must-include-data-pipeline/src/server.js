import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "./config.js";
import { dbFile, getStats, initDb, listArticles } from "./db.js";
import { ingestNews } from "./pipeline.js";

const publicDir = path.resolve(process.cwd(), "public");
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "application/javascript; charset=utf-8" };

function sendJson(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

async function serveStatic(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const safePath = path.normalize(url.pathname === "/" ? "/index.html" : url.pathname).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(publicDir, safePath);
  if (!filePath.startsWith(publicDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }
  try {
    const file = await fs.readFile(filePath);
    response.writeHead(200, { "Content-Type": types[path.extname(filePath)] || "application/octet-stream" });
    response.end(file);
  } catch {
    response.writeHead(404);
    response.end("Not found");
  }
}

async function handleApi(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);
  if (url.pathname === "/health") return sendJson(response, 200, { ok: true, db: dbFile });
  if (url.pathname === "/api/stats" && request.method === "GET") return sendJson(response, 200, await getStats());
  if (url.pathname === "/api/articles" && request.method === "GET") {
    const articles = await listArticles({
      limit: url.searchParams.get("limit"),
      offset: url.searchParams.get("offset"),
      sentiment: url.searchParams.get("sentiment") || "",
      q: url.searchParams.get("q") || ""
    });
    return sendJson(response, 200, {
      articles: articles.map((article) => ({ ...article, insights: JSON.parse(article.insights_json || "[]") }))
    });
  }
  if (url.pathname === "/api/ingest" && request.method === "POST") return sendJson(response, 202, await ingestNews());
  sendJson(response, 404, { error: "Not found" });
}

await initDb();

const server = http.createServer(async (request, response) => {
  try {
    if (request.url.startsWith("/api/") || request.url === "/health") return await handleApi(request, response);
    await serveStatic(request, response);
  } catch (error) {
    console.error(error);
    sendJson(response, 500, { error: error.message });
  }
});

server.listen(config.port, "0.0.0.0", () => {
  console.log(`News Intelligence Platform running on port ${config.port}`);
});
