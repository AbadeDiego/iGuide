// Uma nova versão só assume depois que as abas anteriores forem fechadas.

self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(release).then((c) => c.addAll(shell))),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("iguide-") && ![release, media].includes(key))
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (url.origin !== location.origin || req.method !== "GET") return;
  const path = url.pathname === "/index.html" ? "/" : url.pathname;
  if(path.startsWith("/lia/")){
    event.respondWith((async()=>{
      const cache=await caches.open(release);
      const hit=await cache.match(path);
      if(hit)return hit;
      const response=await fetch(req);
      if(response.ok)event.waitUntil(cache.put(path,response.clone()).catch(()=>{}));
      return response;
    })());
    return;
  }
  if (shell.includes(path))
    event.respondWith(
      caches
        .open(release)
        .then(async (c) => (await c.match(path)) || fetch(req)),
    );
  if (audioFiles.includes(path)) event.respondWith(play(req, path));
});
async function play(req, path) {
  const file = await (await caches.open(media)).match(path);
  if (!file) return fetch(req);
  const range = req.headers.get("range");
  if (!range) return file;
  const blob = await file.blob();
  const m = /^bytes=(\d+)-(\d*)$/.exec(range);
  if (!m) return file;
  const start = Number(m[1]),
    end = Math.min(blob.size - 1, Number(m[2] || blob.size - 1));
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + blob.size },
    });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": "audio/mpeg",
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      "Content-Range": "bytes " + start + "-" + end + "/" + blob.size,
    },
  });
}
self.addEventListener("message", (event) => {
  const port = event.ports[0];
  if (!port) return;
  event.waitUntil(
    (async () => {
      try {
        if (event.data === "save")
          await (await caches.open(media)).addAll(audioFiles);
        if (event.data === "clear") await caches.delete(media);
        const cache = await caches.open(media);
        port.postMessage(
          (await cache.keys()).length === audioFiles.length ? "saved" : "empty",
        );
      } catch {
        port.postMessage("error");
      }
    })(),
  );
});
