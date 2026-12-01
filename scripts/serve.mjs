/**
 * serve.mjs — tiny zero-dependency static server for the PQ Heartbeat page.
 *
 * Serves public/ plus proof.json (the live on-chain evidence) on port 8787.
 * Run: pnpm serve   (or: node scripts/serve.mjs)
 * Open: http://localhost:8787
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const port = Number(process.env.PORT ?? 8787);

const types = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

const server = createServer(async (req, res) => {
  try {
    const path = normalize(req.url === "/" ? "/index.html" : req.url.split("?")[0]);
    const file = join(root, path === "/proof.json" ? "proof.json" : join("public", path));
    const data = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found\n");
  }
});

server.listen(port, () => {
  console.log(`PQ Heartbeat page: http://localhost:${port}`);
  console.log(`Proof JSON:         http://localhost:${port}/proof.json`);
});
