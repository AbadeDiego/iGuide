import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { storiesInRange } from "../dist/geo.js";
import { validate } from "../dist/catalog.js";
const data = JSON.parse(
  readFileSync(new URL("../dist/stories.json", import.meta.url)),
);
const origin = "http://127.0.0.1:18789";
let web;
before(async () => {
  web = spawn(process.execPath, ["server.mjs"], {
    cwd: new URL("../", import.meta.url),
    env: { ...process.env, PORT: "18789", CATALOG_API: "" },
    stdio: "inherit",
  });
  for (let n = 0; n < 50; n++) {
    try {
      if ((await fetch(origin + "/healthz")).ok) return;
    } catch {}
    await sleep(100);
  }
  throw Error("Servidor não iniciou");
});
after(() => web.kill());
test("13 histórias e 10 fichas, catálogo inválido descartado", () => {
  assert.equal(data.length, 23);
  assert.equal(data.filter((p) => p.latitude != null).length, 13);
  assert.deepEqual(validate(data, data), data);
  for (const change of [
    { latitude: 91 },
    { longitude: 181 },
    { radius: 0 },
    { title: "" },
    { transcript: null },
    { id: "desconhecido" },
  ]) {
    const rows = structuredClone(data);
    Object.assign(rows[0], change);
    assert.ok(!validate(rows, data));
  }
});
test("GPS respeita precisão, distância e proximidade", () => {
  for (const s of data.filter((p) => p.latitude !== null)) {
    assert.equal(storiesInRange({ ...s, accuracy: 3 }, data)[0].id, s.id);
    assert.deepEqual(storiesInRange({ ...s, accuracy: 80 }, data), []);
  }
  assert.deepEqual(
    storiesInRange({ latitude: 0, longitude: 0, accuracy: 3 }, data),
    [],
  );
});
test("servidor entrega a página, o manifesto e o catálogo", async () => {
  const home = await fetch(origin);
  assert.equal(home.status, 200);
  assert.match(home.headers.get("permissions-policy"), /geolocation=\(self\)/);
  assert.match(await home.text(), /Cabrobó/);
  assert.equal(
    (
      await fetch(origin, {
        headers: { "If-None-Match": home.headers.get("etag") },
      })
    ).status,
    304,
  );
  for (const path of [
    "/sw.js",
    "/app.webmanifest",
    "/icons/192.png",
    "/icons/512.png",
    "/assets/mapa.png",
    "/assets/mapa-regional.png",
  ])
    assert.equal((await fetch(origin + path)).status, 200);
  assert.deepEqual(
    await (await fetch(origin + "/api/v1/stories")).json(),
    data,
  );
  assert.equal((await fetch(origin + "/server.mjs")).status, 404);
  assert.equal((await fetch(origin, { method: "POST" })).status, 405);
});
test("todas as narrações aceitam reprodução por trecho", async () => {
  for (const p of data.filter((s) => s.latitude !== null)) {
    const url = origin + "/assets/" + p.id + ".mp3";
    const audio = await fetch(url, { headers: { Range: "bytes=0-31" } });
    assert.equal(audio.status, 206);
    assert.equal((await audio.arrayBuffer()).byteLength, 32);
    assert.equal(
      (await fetch(url, { headers: { Range: "bytes=999999999-" } })).status,
      416,
    );
  }
});
