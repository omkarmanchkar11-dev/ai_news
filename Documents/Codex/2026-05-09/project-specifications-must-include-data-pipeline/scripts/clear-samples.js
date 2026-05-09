import { initDb, run } from "../src/db.js";

await initDb();
await run("DELETE FROM articles WHERE url LIKE 'https://example.com/%';");
console.log("Removed sample articles.");
