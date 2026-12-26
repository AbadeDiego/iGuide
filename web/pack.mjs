import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { cues } from "./src/cues.js";

export function pack({ assets, signs, durations, summaries }) {
  mkdirSync("dist/lia");
  function save(bytes) {
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0,24);
    const url = "/lia/" + hash + ".bin";
    writeFileSync("dist" + url, bytes);
    return url;
  }
  const engine = {};
  for (const [name, encoded] of Object.entries(assets))
    engine[name] = save(Buffer.from(encoded, "base64"));

  const packs = {};
  const usage = new Map();
  const scripts = { ...summaries };
  for (const [id, rows] of Object.entries(cues))
    scripts[id] = rows.map(row => row[2]).join(" ");
  for (const [id, script] of Object.entries(scripts)) {
    packs[id] = [];
    for (const word of new Set(script.trim().split(/\s+/))) {
      if (!usage.has(word)) usage.set(word, []);
      usage.get(word).push(id);
    }
  }
  // Compartilhar sinais recorrentes e preservar o vocabulário auxiliar do motor.
  const common = [];
  for (const word of Object.keys(signs)) {
    const ids = usage.get(word);
    if (!ids || ids.length >= 5 || word.length === 1) common.push(word);
    else for (const id of ids) packs[id].push(word);
  }
  function bundle(words) {
    const offsets = {};
    let size = 0;
    const bytes = words.map(word => {
      const data = Buffer.from(signs[word], "base64");
      offsets[word] = [size, size + data.length];
      size += data.length;
      return data;
    });
    return { url: save(Buffer.concat(bytes)), offsets, size };
  }
  for (const id of Object.keys(packs)) packs[id] = bundle(packs[id]);
  writeFileSync("dist/lia.json", JSON.stringify({
    assets: engine, durations, summaries, common: bundle(common), packs
  }));
}
