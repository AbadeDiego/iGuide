import { pack } from "./pack.mjs";
import {
  readFileSync as read,
  writeFileSync as write,
  cpSync as copy,
  rmSync,
  mkdirSync,
  readdirSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const stories = JSON.parse(read("../Front_End/src/stories.json"));
const points = stories.filter((s) => s.latitude != null);
if (
  points.length !== 13 ||
  stories.length !== 23 ||
  new Set(stories.map((s) => s.id)).size !== 23
)
  throw Error("Inventário incompleto");
rmSync("dist", { recursive: true, force: true });
copy("src", "dist", { recursive: true });
const lia = Buffer.concat(readdirSync("lia").sort().filter(n=>n.endsWith(".part")).map(n=>read("lia/"+n)));
const data = JSON.parse(lia);
if(Object.keys(data.signs).length !== 428) throw Error("Pacote da Lia incompleto");
pack(data);
copy("../Front_End/src/geo.js", "dist/geo.js");
copy("../Front_End/src/stories.json", "dist/stories.json");
mkdirSync("dist/assets");
for (const name of [
  "mapa.png",
  "mapa-regional.png",
  "fonts",
  ...points.map((p) => p.id + ".mp3"),
]) {
  copy("../Front_End/assets/" + name, "dist/assets/" + name, {
    recursive: true,
  });
}
for (const p of points) {
  const image = read("dist/photos/" + p.id + ".webp");
  if (image.toString("ascii", 8, 12) !== "WEBP")
    throw Error("Foto inválida: " + p.id);
}
const hash = createHash("sha256");
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => f.parentPath.slice(4) + "/" + f.name)
  .sort();
for (const path of files) hash.update(path).update(read("dist" + path));
const mediaHash = createHash("sha256");
for (const path of files.filter((f) => f.endsWith(".mp3")))
  mediaHash.update(path).update(read("dist" + path));
const media = mediaHash.digest("hex").slice(0, 16);
const version = hash.update(read("worker.js")).digest("hex").slice(0, 16);
const assets = files.filter(
  (f) => !f.endsWith(".mp3") && !f.endsWith(".txt") && f != "/index.html" && !f.startsWith("/lia/"),
);
write(
  "dist/sw.js",
  'const release="iguide-' +
    version +
    '", shell=' +
    JSON.stringify(["/", ...assets]) +
    ', media="iguide-audio-' +
    media +
    '", audioFiles=' +
    JSON.stringify(files.filter((f) => f.endsWith(".mp3"))) +
    ";\n" +
    read("worker.js"),
);
console.log("iGuide", version, files.length, "arquivos");
