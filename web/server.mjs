import http from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
const root = fileURLToPath(new URL("./dist", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".bin": "application/octet-stream",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain",
};
const files = new Map();
for (const f of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue;
  const path = f.parentPath + "/" + f.name,
    bytes = readFileSync(path),
    type = types[extname(path)];
  if (!type) throw Error("Formato desconhecido " + path);
  const etag =
    'W/"' + createHash("sha256").update(bytes).digest("base64url") + '"';
  files.set(path.slice(root.length), {
    bytes,
    type,
    etag,
    gz: /text|json|svg|javascript/.test(type) ? gzipSync(bytes) : null,
  });
}
files.set("/", files.get("/index.html"));
const api = process.env.CATALOG_API?.replace(/\/+$/, "");
// Os scripts e recursos oficiais podem redirecionar para o repositório do VLibras no jsDelivr.
const vlibras =
  "https://vlibras.gov.br https://cdn.jsdelivr.net/gh/spbgovbr-vlibras/";
const resources = vlibras + " https://*.vlibras.gov.br";
const policy = [
  "default-src 'self'",
  "script-src 'self' " + vlibras,
  "style-src 'self' 'unsafe-inline' " + vlibras,
  "font-src 'self' " + vlibras,
  "connect-src 'self' " + resources,
  "frame-src 'self' " + resources,
  "img-src 'self' data: blob: https://tile.openstreetmap.org " + resources,
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'none'",
].join("; ");
const server = http.createServer(async (req, res) => {
  const route = req.url.split("?")[0];
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", route === "/lia.html" ?
    "default-src 'none'; script-src 'self' blob: 'unsafe-eval'; connect-src 'self' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; frame-ancestors 'self'; base-uri 'none'" : policy);
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    route === "/libras.html" || route === "/lia.html"
      ? "geolocation=(), microphone=(), camera=()"
      : "geolocation=(self), microphone=(), camera=()",
  );
  res.setHeader("Cache-Control", "no-cache");
  const send = (status, body = "") => {
    res.writeHead(status);
    res.end(body);
  };
  if (!["GET", "HEAD"].includes(req.method)) {
    res.setHeader("Allow", "GET, HEAD");
    return send(405);
  }
  if (route === "/healthz") return send(200, "ok");
  if (route === "/api/v1/health" && api) {
    res.setHeader("Content-Type", "application/json");
    try {
      const response = await fetch(api + "/health", {
        signal: AbortSignal.timeout(4000),
        redirect: "error",
      });
      if (response.ok && (await response.json()).status === "ok")
        return send(200, '{"status":"ok"}');
    } catch {}
    return send(503, '{"status":"unavailable"}');
  }
  if (route === "/api/v1/stories" && api) {
    res.setHeader("Content-Type", "application/json");
    try {
      const result = await fetch(api + "/stories", {
        signal: AbortSignal.timeout(4500),
        redirect: "error",
      });
      if (result.ok) return send(200, JSON.stringify(await result.json()));
    } catch {}
    return send(503, "[]");
  }
  const file = files.get(route === "/api/v1/stories" ? "/stories.json" : route);
  if (!file) return send(404);
  if (route.startsWith("/lia/")) res.setHeader("Cache-Control","public, max-age=31536000, immutable");
  const { type, etag, bytes, gz } = file;
  res.setHeader("Content-Type", type);
  res.setHeader("ETag", etag);
  if (gz) res.setHeader("Vary", "Accept-Encoding");
  if (req.headers["if-none-match"] === etag) return send(304);
  if (type === "audio/mpeg") {
    res.setHeader("Accept-Ranges", "bytes");
    const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    if (m) {
      const start = Number(m[1]),
        end = Math.min(bytes.length - 1, Number(m[2] || bytes.length - 1));
      if (start > end) {
        res.setHeader("Content-Range", "bytes */" + bytes.length);
        return send(416);
      }
      res.setHeader(
        "Content-Range",
        "bytes " + start + "-" + end + "/" + bytes.length,
      );
      res.setHeader("Content-Length", end - start + 1);
      return send(206, bytes.subarray(start, end + 1));
    }
  }
  const compress = gz && /\bgzip\b/.test(req.headers["accept-encoding"] || "");
  if (compress) res.setHeader("Content-Encoding", "gzip");
  const data = compress ? gz : bytes;
  res.setHeader("Content-Length", data.length);
  send(200, data);
});
server.listen(Number(process.env.PORT || 8080), "0.0.0.0");
process.on("SIGTERM", () => server.close());
