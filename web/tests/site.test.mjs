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
  for (let n = 0; n < 150; n++) {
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

test("Cada foto tem descrição e cada gravação tem a transcrição completa em ordem", async () => {
  const { descriptions } = await import("../dist/descriptions.js");
  const { cues } = await import("../dist/cues.js");
  const points = data.filter((p) => p.latitude != null);
  const ids = points.map((p) => p.id).sort();
  assert.deepEqual(Object.keys(descriptions).sort(), ids);
  assert.deepEqual(Object.keys(cues).sort(), ids);
  for (const p of points) {
    assert.ok(descriptions[p.id].trim().length > 0);
    const track = cues[p.id];
    assert.equal(track.map(([, line]) => line).join(" "), p.transcript, p.id);
    let last = -1;
    for (const [start, line, gloss] of track) {
      assert.ok(gloss?.trim(), p.id + " sem glosas em " + start);
      assert.ok(
        Number.isFinite(start) && start >= 0 && start > last && line.trim(),
        p.id,
      );
      last = start;
    }
  }
});

test("A tela dos atrativos permite o VLibras e limita o CDN ao projeto oficial", async () => {
  const home = await fetch(origin);
  const reader = await fetch(origin + "/libras.html");
  assert.equal(reader.status, 200);
  const csp = home.headers.get("content-security-policy");
  assert.match(
    csp,
    /script-src 'self' https:\/\/vlibras.gov.br https:\/\/cdn.jsdelivr.net\/gh\/spbgovbr-vlibras\//,
  );
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.equal((await fetch(origin + "/vlibras.js")).status, 200);
  assert.match(
    reader.headers.get("content-security-policy"),
    /https:\/\/vlibras.gov.br/,
  );
  assert.match(reader.headers.get("permissions-policy"), /geolocation=\(\)/);
});

test("Lia local com 428 sinais, 10 resumos e carregamento sob demanda",async()=>{
  const data=JSON.parse(readFileSync(new URL("../dist/lia.json",import.meta.url)));
  const groups = [data.common, ...Object.values(data.packs)];
  assert.equal(Object.keys(data.packs).length,23);
  assert.equal(new Set(groups.flatMap(g => Object.keys(g.offsets))).size,428);
  for (const group of groups) {
    const response = await fetch(origin + group.url);
    assert.equal(response.status,200);
    assert.match(response.headers.get("cache-control"),/immutable/);
    assert.equal((await response.arrayBuffer()).byteLength,group.size);
  }
  assert.equal(Object.keys(data.summaries).length,10);
  assert.ok(data.assets["playerweb.data.unityweb"]);
  assert.ok(data.durations["CABROBÓ"]>0);
  const response=await fetch(origin+"/lia.html");
  assert.equal(response.status,200);
  assert.match(response.headers.get("content-security-policy"),/frame-ancestors 'self'/);
  assert.doesNotMatch((await (await fetch(origin+"/sw.js")).text()).split(";")[0],/\.bin/);
});
