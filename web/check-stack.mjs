import assert from "node:assert/strict";
const origin = process.env.TEST_URL || "http://127.0.0.1:8080";
async function check(path, method = "GET") {
  const response = await fetch(origin + path, {
    method,
    signal: AbortSignal.timeout(6000),
  });
  assert.equal(response.status, 200, path);
  return response;
}
await check("/healthz");
assert.equal((await (await check("/api/v1/health")).json()).status, "ok");
const rows = await (await check("/api/v1/stories")).json();
assert.equal(rows.length, 23);
const narrations = rows.filter((p) => p.latitude !== null);
assert.equal(narrations.length, 13);
for (const p of narrations) {
  assert.ok(p.audioSeconds > 0 && p.photoCredit, p.id);
  await check("/photos/" + p.id + ".webp", "HEAD");
  await check("/assets/" + p.id + ".mp3", "HEAD");
}
console.log("OK: web, API, PostgreSQL, 23 fichas, 13 fotos e 13 áudios.");
