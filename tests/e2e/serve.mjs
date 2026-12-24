import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".json": "application/json",
};

/** Serve a built site the way GitHub Pages does: a miss gets 404.html with status 404. */
export async function serve(dir, port) {
  const root = path.resolve(dir);
  const server = http.createServer(async (req, res) => {
    const send = (code, body, type) => {
      res.statusCode = code;
      if (type) res.setHeader("Content-Type", type);
      res.end(body);
    };
    try {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      let file = path.join(root, p);
      if (file !== root && !file.startsWith(root + path.sep)) return send(404, "not found", "text/plain");
      if ((await stat(file).catch(() => null))?.isDirectory()) file = path.join(file, "index.html");
      const body = await readFile(file);
      send(200, body, MIME[path.extname(file)] ?? "application/octet-stream");
    } catch {
      const page = await readFile(path.join(root, "404.html")).catch(() => null);
      if (page) send(404, page, MIME[".html"]);
      else send(404, "not found", "text/plain");
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  return {
    port: server.address().port,
    close: () =>
      new Promise((r) => {
        server.closeAllConnections?.();
        server.close(() => r());
      }),
  };
}
