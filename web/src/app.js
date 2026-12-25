import { linked } from "./sync.js";
import { captionPlayer, clearAccess, describePhoto } from "./accessibility.js";
import { catalog, get, put } from "./catalog.js";
import {
  distance,
  formatDistance,
  storiesInRange,
  maxAccuracy,
} from "./geo.js";
const media = {
  mapa: "/assets/mapa.png",
  "mapa-regional": "/assets/mapa-regional.png",
};
const photos = {};
const paths = {
  explorar: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 8l-3 6-5 2 3-6z",
  mapa: "M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15",
  guia: "M3 13v-2a9 9 0 0 1 18 0v2M3 13q0-2 4-2v9q-4 0-4-3zM21 13q0-2-4-2v9q4 0 4-3z",
  salvos: "M6 3h12v18l-6-4-6 4z",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  arrow: "M3 12h17m-6-6 6 6-6 6",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3",
  check: "M3 12l6 6L21 5",
  back: "M20 12H4m6 6-6-6 6-6",
};
const icon = (k) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;

const bounds = {
  regional: ["mapa-regional", -39.43, -39.15, -8.41, -8.57],
  centro: ["mapa", -39.3258, -39.2805, -8.4795, -8.527],
};
function photo(p) {
  return `<img class="photo" alt="${escape(p.photoDescription)}" src="${photos[p.id]}">`;
}
const $ = (q) => document.querySelector(q);
const main = $("main");
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const tabs = {
  explorar: "Explorar",
  mapa: "Mapa",
  guia: "Guia",
  salvos: "Salvos",
};
$("nav").innerHTML = Object.entries(tabs)
  .map(([key, label]) => `<a href="#${key}">${icon(key)}${label}</a>`)
  .join("");
$(".place").insertAdjacentHTML("afterbegin", icon("pin"));
const discoveryKey = "iguide.cabrobo.discoveries.v1",
  savedKey = "iguide.cabrobo.web.saved";
let data;
try {
  data = await catalog();
} catch {
  main.innerHTML =
    '<h1>Não foi possível abrir o catálogo.</h1><a href="/">Tentar novamente</a>';
  throw Error("Catálogo indisponível");
}
let all = data.cached;
for (const p of all)
  if (p.latitude !== null) {
    photos[p.id] = "/photos/" + p.id + ".webp";
    media[p.id] = "/assets/" + p.id + ".mp3";
  }
const points = () => all.filter((s) => s.latitude != null);
const readIds = (key) => {
  const ids = get(key, []);
  return new Set(
    Array.isArray(ids) ? ids.filter((id) => all.some((p) => p.id === id)) : [],
  );
};
const found = readIds(discoveryKey),
  saved = readIds(savedKey);
let page,
  detail,
  region = "regional",
  query = "",
  filter = "Todos",
  watch = null,
  position = null,
  message = "",
  observer,
  previous = "explorar",
  oldY = 0,
  off = false;
function toast(html) {
  $("#toast").innerHTML =
    html + '<button aria-label="Fechar aviso" id="dismiss">×</button>';
  $("#toast").onclick = () => $("#toast").replaceChildren();
}
function setNetwork() {
  $("#network").textContent = navigator.onLine
    ? ""
    : "Sem conexão · Usando o catálogo local";
}
setNetwork();
window.addEventListener("offline", setNetwork);
window.addEventListener("online", () => {
  setNetwork();
  refresh();
});
async function refresh() {
  const rows = await data.sync();
  if (!rows || JSON.stringify(rows) === JSON.stringify(all)) return;
  all = rows;
  if (detail) detail = all.find((p) => p.id === detail.id);
  if (
    !detail &&
    page !== "salvos" &&
    !document.querySelector(".playing") &&
    !document.activeElement.matches("input") &&
    page !== "guia"
  )
    render();
}
const km = (p) =>
  position && p.latitude != null ? formatDistance(distance(position, p)) : "";
const status = (p) =>
  p.latitude == null
    ? "Ficha"
    : found.has(p.id)
      ? icon("check") + " Descoberta"
      : icon("guia") + " " + (km(p) || "Audioguia");
const bookmark = (p) =>
  `<button class="save" data-save="${p.id}" aria-label="Salvar ${escape(p.name)}" aria-pressed="${saved.has(p.id)}">${icon("salvos")}</button>`;
const focusPhoto = {
  ponte: "32% 55%",
  matriz: "50% 19%",
  "padre-cicero": "0% 65%",
  morro: "50% 0%",
  "morro-sao-jose": "23% 50%",
  arquipelago: "50% 53%",
  "captacao-eixo-norte": "45% 30%",
  "ilha-do-sol": "50% 32%",
  "nova-geracao": "65% 45%",
};
function cards(rows) {
  return (
    rows
      .map(
        (
          p,
        ) => `<article class="card ${p.latitude != null ? "landscape" : ""}" style="--pos:${focusPhoto[p.id] || "50% 50%"}"><a href="#local/${p.id}">${p.latitude != null ? photo(p) : `<span class="file">${icon("mapa")}</span>`}
 <div><small>${escape(p.category)}</small><h3>${escape(p.name)}</h3><span data-status="${p.id}">${status(p)}</span></div></a>${bookmark(p)}</article>`,
      )
      .join("") || '<p class="empty">Nenhum local encontrado.</p>'
  );
}
const photoOrder = [
  ["matriz", "Igreja Matriz", "50% 10%"],
  ["arquipelago", "Arquipélago Fluvial", "50% 50%"],
  ["captacao-eixo-norte", "Eixo Norte", "44% 34%"],
  ["espaco-gaviao", "Espaço Gavião", "50% 48%"],
  ["padre-cicero", "Mirante do Padre Cícero", "0% 59%"],
  ["ilha-assuncao", "Ilha de Assunção", "50% 48%"],
  ["morro-sao-jose", "Morro São José", "27% 10%"],
  ["maria-helloa", "Balneário Maria Helloá", "50% 50%"],
  ["ponte", "Ponte da Ilha de Assunção", "28% 60%"],
  ["morro", "Morro da Conceição", "50% 0%"],
  ["ilha-do-sol", "Balneário Ilha do Sol", "50% 45%"],

  ["nova-geracao", "Balneário Nova Geração", "50% 42%"],
  ["balneario-dg", "Balneário DG", "50% 55%"],
];
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
let currentPhoto = 0,
  rotation = !calm.matches,
  releaseGallery;
function gallery() {
  const box = document.querySelector(".gallery");
  const entries = photoOrder.map(([id, title, focus]) => ({
    place: all.find((p) => p.id === id),
    title,
    focus,
  }));
  const prev = box.querySelector(".prev"),
    next = box.querySelector(".next"),
    play = box.querySelector(".play");
  const caption = box.querySelector(".caption"),
    link = box.querySelector(".openPlace");
  const count = box.querySelector(".current"),
    track = box.querySelector(".track");
  const loader = box.querySelector(".frames");
  const listen = box.querySelector(".listen"),
    audio = new Audio();
  function setAudioButton(playing) {
    const title =
      (playing ? "Pausar narração de " : "Ouvir história de ") +
      entries[currentPhoto].place.name;
    listen.setAttribute("aria-label", title);
    listen.title = title;
    listen.setAttribute("aria-pressed", String(playing));
    listen.innerHTML = playing
      ? '<svg width="19" height="19" viewBox="0 0 20 20" fill="currentColor"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>'
      : icon("guia");
  }
  captionPlayer(
    audio,
    () => entries[currentPhoto].place,
    box.querySelector(".subtitles"),
  );
  audio.onpause = audio.onended = () => setAudioButton(false);
  listen.onclick = () => {
    rotation = false;
    schedule();
    if (!audio.paused) {
      audio.pause();
      setAudioButton(false);
      return;
    }
    if (!audio.hasAttribute("src"))
      audio.src = media[entries[currentPhoto].place.id];
    setAudioButton(true);
    audio.play().catch((error) => {
      if (error.name !== "AbortError") {
        setAudioButton(false);
        toast("Não foi possível iniciar a narração.");
      }
    });
  };
  function resetAudio() {
    audio.pause();
    if (audio.hasAttribute("src")) {
      audio.removeAttribute("src");
      audio.load();
    }
    setAudioButton(false);
  }
  const pad = (n) => String(n).padStart(2, "0");
  box.querySelector(".total").textContent = pad(entries.length);
  const strips = entries.map(({ place, title, focus }, i) => {
    const button = document.createElement("button");
    button.setAttribute("aria-label", "Mostrar " + place.name);
    button.title = title;
    const thumb = new Image();
    thumb.src = photos[place.id];
    thumb.alt = "";
    thumb.draggable = false;
    thumb.style.objectPosition = focus;
    button.append(thumb);
    button.onclick = () => show(i, true);
    track.appendChild(button);
    return button;
  });
  function centerThumb(instant = false) {
    const item = strips[currentPhoto];
    track.scrollTo({
      left: item.offsetLeft - (track.clientWidth - item.offsetWidth) / 2,
      behavior: instant || calm.matches ? "instant" : "smooth",
    });
  }
  const gallerySize = new ResizeObserver(() => centerThumb(true));
  gallerySize.observe(track);
  track.onpointerdown = () => {
    rotation = false;
    schedule();
  };

  const images = entries.map(({ place, focus }) => {
    const img = new Image();
    img.alt = place.photoDescription;
    img.draggable = false;
    img.style.objectPosition = focus;
    img.src = photos[place.id];
    img.decoding = "async";
    loader.append(img);
    return img;
  });
  let timer,
    over = false,
    inView = true,
    pointing = null,
    suspendLink = false;
  function schedule() {
    clearTimeout(timer);
    const proceed =
      rotation && !document.hidden && !over && inView && !pointing;
    caption.setAttribute("aria-live", proceed ? "off" : "polite");
    play.setAttribute(
      "aria-label",
      rotation ? "Pausar carrossel" : "Reproduzir carrossel",
    );
    play.title = play.getAttribute("aria-label");
    box.classList.toggle("paused", !rotation);
    if (proceed) timer = setTimeout(() => show(currentPhoto + 1), 6500);
  }
  function show(index, user = false) {
    if (user) rotation = false;
    currentPhoto = (index + entries.length) % entries.length;
    const { place, title } = entries[currentPhoto];
    resetAudio();
    images.forEach((img, i) => {
      img.classList.toggle("active", i === currentPhoto);
      img.setAttribute("aria-hidden", i !== currentPhoto);
      strips[i].classList.toggle("here", i === currentPhoto);
      strips[i].setAttribute("aria-pressed", i === currentPhoto);
      strips[i].tabIndex = i === currentPhoto ? 0 : -1;
    });
    centerThumb();
    if (track.contains(document.activeElement))
      strips[currentPhoto].focus({ preventScroll: true });
    count.textContent = pad(currentPhoto + 1);
    caption.querySelector("h2").textContent = title;
    caption.querySelector(".kind").textContent = place.category;
    box.dataset.feature = place.id;
    link.href = "#local/" + place.id;
    link.setAttribute("aria-label", "Conhecer " + place.name);
    if (user) caption.setAttribute("aria-live", "polite");
    schedule();
  }
  prev.onclick = () => show(currentPhoto - 1, true);
  next.onclick = () => show(currentPhoto + 1, true);
  play.onclick = () => {
    if (!rotation) resetAudio();
    rotation = !rotation;
    over = false;
    schedule();
  };
  box.onkeydown = (e) => {
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      show(e.key === "Home" ? 0 : entries.length - 1, true);
      return;
    }
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      show(currentPhoto + (e.key === "ArrowRight" ? 1 : -1), true);
    }
  };
  box.onfocusin = (e) => {
    if (e.target.matches(":focus-visible") && e.target !== play) {
      rotation = false;
      schedule();
    }
  };
  box.onpointerenter = (e) => {
    if (e.pointerType === "mouse") {
      over = true;
      schedule();
    }
  };
  box.onpointerleave = (e) => {
    if (e.pointerType === "mouse") {
      over = false;
      schedule();
    }
  };
  box.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest("button,.track"))
      return;
    pointing = { id: e.pointerId, x: e.clientX, y: e.clientY };
    suspendLink = false;
    if (!e.target.closest("a")) box.setPointerCapture(e.pointerId);
    schedule();
  };
  box.onpointerup = (e) => {
    if (!pointing || e.pointerId !== pointing.id) return;
    const dx = e.clientX - pointing.x,
      dy = e.clientY - pointing.y;
    pointing = null;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      suspendLink = true;
      show(currentPhoto + (dx < 0 ? 1 : -1), true);
    } else schedule();
  };
  box.onpointercancel = box.onlostpointercapture = () => {
    pointing = null;
    schedule();
  };
  link.onclick = (e) => {
    if (suspendLink && e.detail) e.preventDefault();
    suspendLink = false;
  };
  const watchBox = new IntersectionObserver(
    ([entry]) => {
      inView = entry.intersectionRatio > 0.3;
      schedule();
    },
    { threshold: [0, 0.3, 0.5] },
  );
  watchBox.observe(box);
  const reduce = () => {
    if (calm.matches) rotation = false;
    schedule();
  };
  document.addEventListener("visibilitychange", schedule);
  calm.addEventListener("change", reduce);
  releaseGallery = () => {
    resetAudio();
    gallerySize.disconnect();
    watchBox.disconnect();
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", schedule);
    calm.removeEventListener("change", reduce);
  };
  show(currentPhoto);
}

function explore() {
  main.innerHTML = `<h1 class="visuallyHidden">Descubra Cabrobó</h1>
<section class="gallery" aria-label="Atrativos de Cabrobó" aria-roledescription="carrossel">
 <div class="frames"></div><div class="swipeArea" aria-hidden="true"></div>
 <button class="play glass" type="button">
 <span aria-hidden="true"><span class="current"></span><span class="between">/</span><span class="total"></span></span>
 <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="currentColor"><path class="playGlyph" d="M5 2.9a1 1 0 0 1 1.5-.85l11 7a1.1 1.1 0 0 1 0 1.9l-11 7A1 1 0 0 1 5 17.1Z"/><path class="pauseGlyph" d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>
 </button>
 <div class="subtitles" hidden></div>
 <div class="caption" aria-atomic="true">
 <div class="kind"></div>
 <h2></h2>
 </div>
 <div class="actions">
 <a class="openPlace" draggable="false">Conhecer ${icon("arrow")}</a><button class="listen glass" aria-pressed="false">${icon("guia")}</button>
 </div><div class="film"><button class="prev glass" aria-label="Foto anterior"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"><path d="M15 5l-7 7 7 7"/></svg></button>
 <div class="track" role="group" aria-label="Escolher foto"></div><button class="next glass" aria-label="Próxima foto"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"><path d="M9 5l7 7-7 7"/></svg></button>
 </div>

</section>
<div class="split"><h2>Atrativos<span id="count" role="status"></span></h2><label class="search">${icon("search")}<input type="search" aria-label="Buscar lugares" placeholder="Buscar" value="${escape(query)}"></label></div>
 <div class="filters">${["Todos", "Histórias", "Fichas", "Descobertas"].map((tag) => `<button aria-pressed="${tag === filter}" data-filter="${tag}">${tag}</button>`).join("")}</div>
 <div class="grid"></div>`;
  gallery();
  $("input").oninput = (e) => {
    query = e.target.value;
    results();
  };
  results();
}
function results() {
  const rows = all.filter(
    (p) =>
      (filter === "Todos" ||
        (filter === "Histórias"
          ? p.latitude != null
          : filter === "Fichas"
            ? p.latitude == null
            : found.has(p.id))) &&
      normalize(p.name + " " + p.category + " " + p.title).includes(
        normalize(query.trim()),
      ),
  );
  rows.sort(
    (a, b) => Number(b.id === "arquipelago") - Number(a.id === "arquipelago"),
  );
  $("#count").textContent = rows.length;
  $(".grid").innerHTML =
    !rows.length && filter === "Descobertas" && !query
      ? '<p>Ative o <a href="#guia">guia</a> e visite um atrativo para descobrir sua história.</p>'
      : cards(rows);
}
let liveMap,
  mapMemory = null;
function mapPage() {
  const [image, w, e, n, s] = bounds[region];
  const rows = points().filter(
    (p) =>
      p.latitude >= s &&
      p.latitude <= n &&
      p.longitude >= w &&
      p.longitude <= e,
  );
  const coord = (p) => [p.latitude, p.longitude];
  const old = mapMemory?.area === region ? mapMemory : null;
  let chosen = rows.find((p) => p.id === old?.id),
    cluster = [],
    focusTarget = null;
  main.innerHTML = `<section class="atlas">
 <div class="atlasTop"><h1>Mapa</h1><div class="regions"><button data-area="regional" aria-pressed="${region === "regional"}">Município</button><button data-area="centro" aria-pressed="${region === "centro"}">Centro</button></div></div>
 <div class="scene"><div id="atlasMap" aria-label="Mapa dos atrativos de Cabrobó"></div>
 <div class="tools"><button aria-label="Enquadrar todos os atrativos" id="fit">${icon("full")}</button><button aria-label="Aproximar" id="zin">+</button><button aria-label="Afastar" id="zout">−</button></div>
 <div id="peek" hidden aria-live="polite"></div></div>
 <div class="placesHead"><h2>Atrativos <span>${rows.length}</span></h2><small>Localizações aproximadas</small></div>
 <div class="placeList">${rows.map((p) => `<button data-place="${p.id}">${photo(p)}<span>${escape(p.name)}</span>${icon("pin")}</button>`).join("")}</div></section>`;
  const el = $("#atlasMap"),
    peek = $("#peek");
  const m = (liveMap = L.map(el, {
    zoomSnap: 0.25,
    minZoom: 9,
    maxZoom: 19,
    zoomControl: false,
    scrollWheelZoom: false,
    attributionControl: true,
  }));
  const box = [
    [s, w],
    [n, e],
  ];
  m.attributionControl.setPrefix(false);
  if (region === "centro")
    L.imageOverlay(media["mapa-regional"], [
      [-8.57, -39.43],
      [-8.41, -39.15],
    ]).addTo(m);
  L.imageOverlay(media[image], box, {
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(m);
  if (navigator.onLine)
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(m);
  function fit() {
    m.fitBounds(rows.map(coord), {
      paddingTopLeft: [38, 72],
      paddingBottomRight: [76, 44],
      animate: false,
    });
  }
  if (old) m.setView(old.center, old.zoom);
  else if (region === "regional")
    m.setView(
      [-8.501, -39.292],
      el.clientWidth < 600 ? 12.75 : Math.max(13.5, m.getBoundsZoom(box, true)),
    );
  else m.setView([-8.502, -39.303], 14.25);
  let dot;
  m.updateGPS = () => {
    if (dot) dot.remove();
    if (position)
      dot = L.circleMarker(coord(position), {
        radius: 7,
        color: "#fff",
        fillColor: "#007aff",
        fillOpacity: 1,
      }).addTo(m);
  };
  m.updateGPS();
  const layer = L.layerGroup().addTo(m);
  let groups = [];
  function remember() {
    mapMemory = {
      area: region,
      id: chosen?.id,
      center: m.getCenter(),
      zoom: m.getZoom(),
    };
  }
  function highlight() {
    groups.forEach((g) => {
      const active = g.items.includes(chosen);
      const node = g.marker.getElement();
      if (!node) return;
      node.classList.toggle("selected", active);
      node.setAttribute("aria-pressed", String(active));
      g.marker.setZIndexOffset(active ? 1200 : 0);
      const pic = active ? chosen : g.items[0];
      if (node.dataset.placeId !== pic.id) {
        node.querySelector("img").src = photos[pic.id];
        node.dataset.placeId = pic.id;
      }
    });
    document
      .querySelectorAll(".placeList button")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.place === chosen?.id)),
      );
  }
  function hide() {
    chosen = null;
    peek.hidden = true;
    peek.replaceChildren();
    highlight();
    remember();
  }
  function show(p, items, pan = true) {
    chosen = p;
    cluster = items;
    const index = items.indexOf(p);
    peek.hidden = false;
    peek.innerHTML = `<button class="hidePeek" aria-label="Fechar cartão">${icon("close")}</button>
   <div class="mini">${photo(p)}<div class="miniInfo"><small>${escape(p.category)}</small><h2>${escape(p.name)}</h2><a class="openStory" href="#local/${p.id}">Conhecer ${icon("arrow")}</a></div></div>
   ${items.length > 1 ? `<div class="near"><button data-go="-1" aria-label="Atrativo anterior">${icon("back")}</button><span>${index + 1} de ${items.length} nesta área</span><button data-go="1" aria-label="Próximo atrativo">${icon("arrow")}</button></div>` : ""}`;
    peek.querySelector(".hidePeek").onclick = () => {
      hide();
      focusTarget?.focus({ preventScroll: true });
    };
    peek.querySelectorAll("[data-go]").forEach(
      (b) =>
        (b.onclick = () => {
          const j =
            (index + Number(b.dataset.go) + items.length) % items.length;
          show(items[j], items);
          peek
            .querySelector('[data-go="' + b.dataset.go + '"]')
            .focus({ preventScroll: true });
        }),
    );
    highlight();
    if (pan) {
      const g = groups.find((g) => g.items.includes(p));
      const pt = m.latLngToContainerPoint(coord(g?.items[0] || p));
      const target = L.point(
        el.clientWidth / 2,
        Math.max(79, (el.clientHeight - peek.offsetHeight) / 2 + 16),
      );
      m.panBy(pt.subtract(target), { animate: false });
    }
    remember();
  }
  function paint() {
    layer.clearLayers();
    groups = [];
    for (const p of rows) {
      const xy = m.latLngToLayerPoint(coord(p));
      const g = groups.find((a) => xy.distanceTo(a.xy) < 67);
      if (g) g.items.push(p);
      else groups.push({ xy, items: [p] });
    }
    for (const g of groups) {
      const items = g.items,
        p = items[0];
      const label = items.map((p) => p.name).join(" · ");
      const pin = L.divIcon({
        className: "photoPin",
        iconSize: [54, 62],
        iconAnchor: [27, 61],
        html: `<span><img alt="" src="${photos[p.id]}"></span>${items.length > 1 ? "<b>" + items.length + "</b>" : ""}`,
      });
      g.marker = L.marker(coord(p), {
        icon: pin,
        title: label,
        riseOnHover: true,
      }).addTo(layer);
      const node = g.marker.getElement();
      node.setAttribute("aria-label", label);
      node.dataset.placeId = p.id;
      g.marker.on("click", () => {
        focusTarget = node;
        show(items[0], items);
        peek.querySelector(".openStory").focus({ preventScroll: true });
      });
      node.onkeydown = (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          g.marker.fire("click");
        }
      };
    }
    if (chosen)
      show(chosen, groups.find((g) => g.items.includes(chosen)).items, false);
    highlight();
  }
  paint();
  m.on("zoomend", paint).on("moveend", remember).on("click", hide);
  $("#fit").onclick = () => {
    hide();
    fit();
  };
  $("#zin").onclick = () => m.zoomIn();
  $("#zout").onclick = () => m.zoomOut();
  main.onkeydown = (e) => {
    if (e.key === "Escape" && !peek.hidden) {
      hide();
      el.focus({ preventScroll: true });
    }
  };
  document.querySelectorAll(".placeList button").forEach(
    (b) =>
      (b.onclick = () => {
        const p = rows.find((p) => p.id === b.dataset.place);
        focusTarget = b;
        show(p, groups.find((g) => g.items.includes(p)).items);
        $(".scene").scrollIntoView({ block: "center" });
        peek.querySelector(".openStory").focus({ preventScroll: true });
      }),
  );
  observer = new ResizeObserver(() => {
    if (liveMap === m) m.invalidateSize();
  });
  observer.observe(el);
  remember();
}
function guideControl() {
  return `<button class="primary" id="toggle">${icon("pin")} ${watch === null ? "Ativar guia" : "Parar guia"}</button><p role="status" id="gpsmsg">${message}</p>`;
}
function guide() {
  const active = watch !== null,
    list = points(),
    done = list.filter((p) => found.has(p.id)),
    n = done.length,
    total = list.length;
  const percent = Math.round((100 * n) / total);
  const remaining = list.filter((p) => !found.has(p.id));
  if (position)
    remaining.sort((a, b) => distance(position, a) - distance(position, b));
  const next = remaining[0];
  const current = storiesInRange(position, list)[0];
  const pin =
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 3.9 14 21.2c-.5 1.1-2.1.9-2.4-.2l-1.7-7-7-1.7c-1.1-.3-1.3-1.9-.2-2.4l17.3-7.6c1-.5 2 .6 1.6 1.6Z"/></svg>';
  main.innerHTML = `<section class="tour ${active ? "running" : ""}">
 <div class="tourHeader"><h1>Guia de visita</h1><div class="state"><i></i>${active ? "Guia ativo" : "Desativado"}</div></div>
 <div class="tourTop">
 <section class="launch"><img alt="" src="${photos.arquipelago}">
 <div class="launchLabel">${icon("pin")} CABROBÓ · PE</div>
 <h2>${active ? "Passeio em curso" : "Explore Cabrobó"}</h2>
 <p>${active ? "Mantenha esta página aberta. O guia registra sua visita ao chegar perto do atrativo." : "Permita a localização para registrar suas visitas. As histórias também podem ser ouvidas com o guia desligado."}</p>
 <button id="toggle">${active ? '<span class="stopSquare"></span> Parar guia' : pin + " Ativar guia"}</button>
 <small><span id="gpsmsg" role="status">${escape(message) || "Sua localização fica neste aparelho."}</span></small></section>
 <section class="journey">
 <div class="meterBox"><div class="dial" role="progressbar" aria-label="Atrativos descobertos" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${total}" aria-valuetext="${n} de ${total} atrativos">
 <svg viewBox="0 0 120 120" aria-hidden="true">${list.map((_, i) => `<circle cx="60" cy="60" r="53" fill="none" stroke="${i < n ? "#087afa" : "#e9edf4"}" stroke-width="9" pathLength="130" stroke-dasharray="9 121" transform="rotate(${-90 + ((i + 0.05) * 360) / total} 60 60)"/>`).join("")}</svg>
 <strong>${percent}<em>%</em></strong></div>
 <div class="numbers" role="status"><h2>Descobertas</h2><p><b>${n}</b> de ${total} atrativos</p><small>${n === total ? "Você completou o passeio!" : n === 0 ? "Seu passeio começa aqui." : remaining.length === 1 ? "Falta apenas um lugar." : "Faltam " + remaining.length + " lugares."}</small></div></div>
 <div class="destination">
 ${
   next
     ? `<img src="${photos[next.id]}" alt=""><div><small>${n ? "Próxima descoberta" : "Primeira descoberta"}</small><h3>${escape(next.name)}</h3></div>
 <a class="step" href="#local/${next.id}" aria-label="Conhecer ${escape(next.name)}">${icon("arrow")}</a>`
     : `<div><small>Passeio completo</small><h3>13 histórias para ouvir de novo</h3></div><a class="step" href="#explorar" aria-label="Explorar">${icon("arrow")}</a>`
 }
 </div></section></div>
 ${active && current ? `<a href="#local/${current.id}" class="nowPlaying">${icon("guia")}<span><small>Ouvir história</small>${escape(current.title)}</span>${icon("arrow")}</a>` : ""}
 <div class="tourHeader collect"><h2>Seu roteiro</h2><a href="#mapa">${icon("mapa")} Ver mapa</a></div>
 <div class="tripGrid">${[...done.reverse(), ...remaining]
   .map((p) => {
     const unlocked = found.has(p.id);
     return `<div class="tripRow"><a href="#local/${p.id}"><img alt="" src="${photos[p.id]}"><span><strong>${escape(p.name)}</strong><small class="${unlocked ? "complete" : ""}">${unlocked ? "Descoberto" : escape(p.category)}</small></span></a>
 <a class="step ${unlocked ? "complete" : ""}" aria-label="Conhecer ${escape(p.name)}" href="#local/${p.id}">${icon(unlocked ? "check" : "arrow")}</a></div>`;
   })
   .join("")}</div>
 <p class="tourNote">Salve as narrações para ouvir durante o passeio sem internet. O mapa detalhado requer conexão.</p><button class="secondary" id="download" disabled>Verificando armazenamento…</button><p id="storage" role="status"></p></section>`;
  offline("status");
}

async function offline(action) {
  const button = $("#download"),
    note = $("#storage");
  button.disabled = true;
  try {
    if (!("serviceWorker" in navigator)) throw Error();
    if (action === "save") button.textContent = "Baixando áudios…";
    const state = await Promise.race([
      new Promise((resolve, reject) => {
        navigator.serviceWorker.ready
          .then((reg) => {
            const channel = new MessageChannel();
            channel.port1.onmessage = (e) => resolve(e.data);
            reg.active.postMessage(action, [channel.port2]);
          })
          .catch(reject);
      }),
      new Promise((_, reject) =>
        setTimeout(reject, action === "save" ? 120000 : 15000),
      ),
    ]);
    if (state === "error") throw Error();
    off = state === "saved";
    button.textContent = off ? "Remover áudios" : "Baixar áudios";
    note.textContent = off
      ? "13 áudios disponíveis offline."
      : action === "clear"
        ? "Áudios removidos."
        : "";
    button.disabled = false;
  } catch {
    button.textContent = "Tentar novamente";
    button.disabled = false;
    off = false;
    note.textContent =
      "Confira a conexão, o espaço livre e o suporte a navegação offline.";
  }
}
const peaks = {
  morro: [
    47, 62, 64, 78, 73, 62, 62, 69, 48, 15, 68, 56, 56, 44, 64, 63, 63, 72, 29,
    50, 50, 64, 54, 59, 66, 69, 62, 61, 69, 45, 28, 84, 68, 59, 74, 77, 67, 57,
    78, 52, 69, 50, 10, 62, 65, 74, 74, 75, 67, 44, 43, 45, 60, 68, 49, 65, 52,
    52, 62, 46, 19, 99, 82, 58, 84, 85, 92, 65, 18, 65, 71, 66, 72, 76, 87, 67,
    73, 74, 76, 71, 75, 41,
  ],
  ponte: [
    62, 58, 60, 60, 71, 61, 60, 24, 58, 68, 61, 60, 65, 64, 76, 52, 48, 57, 62,
    60, 51, 59, 68, 50, 16, 49, 74, 73, 64, 53, 44, 59, 60, 46, 17, 50, 52, 57,
    53, 57, 51, 64, 49, 40, 9, 65, 44, 41, 67, 37, 53, 54, 57, 34, 57, 59, 31,
    32, 99, 57, 16, 64, 67, 78, 71, 72, 53, 63, 75, 44, 15, 53, 60, 49, 50, 41,
    50, 53, 49, 50, 52, 27,
  ],
  matriz: [
    68, 67, 60, 53, 9, 57, 55, 49, 57, 62, 68, 64, 58, 57, 68, 69, 54, 59, 8,
    60, 61, 72, 64, 75, 76, 68, 58, 47, 49, 78, 81, 78, 60, 59, 11, 73, 49, 75,
    99, 50, 68, 87, 56, 8, 69, 73, 59, 49, 65, 67, 17, 59, 64, 64, 70, 68, 58,
    77, 73, 62, 65, 66, 43, 53, 63, 59, 61, 60, 67, 59, 77, 59, 23, 66, 70, 52,
    75, 75, 83, 84, 80, 31,
  ],
  "captacao-eixo-norte": [
    47, 68, 73, 82, 78, 63, 58, 73, 8, 49, 68, 45, 83, 64, 65, 57, 82, 48, 20,
    66, 63, 57, 58, 50, 46, 61, 49, 67, 54, 51, 18, 7, 80, 75, 72, 74, 56, 79,
    66, 53, 79, 71, 81, 67, 13, 64, 71, 79, 99, 80, 73, 87, 71, 18, 7, 71, 83,
    80, 58, 53, 84, 78, 80, 71, 43, 8, 77, 89, 69, 93, 61, 14, 45, 54, 75, 59,
    63, 66, 69, 59, 49, 13,
  ],
  arquipelago: [
    44, 77, 77, 63, 88, 58, 46, 33, 67, 75, 67, 63, 78, 67, 70, 66, 60, 53, 9,
    51, 65, 65, 51, 66, 56, 39, 31, 86, 70, 70, 83, 62, 66, 59, 66, 84, 46, 7,
    65, 78, 54, 76, 99, 62, 68, 69, 57, 16, 30, 67, 72, 70, 68, 58, 62, 72, 65,
    59, 12, 34, 60, 62, 62, 57, 57, 51, 55, 58, 9, 54, 70, 75, 72, 60, 65, 69,
    83, 70, 78, 98, 56, 22,
  ],
  "nova-geracao": [
    45, 67, 75, 74, 83, 79, 87, 72, 14, 13, 87, 67, 63, 85, 77, 79, 80, 74, 27,
    40, 68, 65, 71, 79, 55, 78, 81, 57, 43, 8, 63, 75, 97, 73, 97, 74, 61, 66,
    62, 47, 7, 42, 64, 53, 60, 60, 63, 79, 62, 67, 61, 57, 70, 81, 59, 58, 77,
    41, 7, 74, 77, 65, 82, 92, 83, 99, 64, 9, 55, 66, 72, 67, 74, 61, 63, 84,
    76, 60, 80, 71, 69, 12,
  ],
  "padre-cicero": [
    66, 60, 77, 86, 56, 46, 77, 71, 80, 64, 81, 32, 43, 52, 63, 54, 68, 55, 57,
    58, 57, 57, 64, 62, 33, 53, 97, 92, 84, 84, 42, 67, 77, 78, 82, 67, 83, 81,
    76, 20, 47, 88, 80, 83, 59, 79, 76, 78, 65, 63, 76, 64, 77, 44, 76, 71, 65,
    63, 68, 62, 17, 72, 72, 48, 70, 47, 68, 86, 72, 99, 86, 74, 65, 27, 73, 70,
    62, 81, 73, 69, 60, 34,
  ],
  "ilha-assuncao": [
    48, 63, 67, 78, 58, 57, 21, 67, 59, 74, 66, 75, 83, 65, 61, 37, 28, 89, 67,
    86, 88, 84, 99, 86, 89, 62, 73, 13, 36, 95, 67, 76, 90, 83, 79, 57, 34, 42,
    64, 71, 74, 85, 76, 71, 31, 31, 59, 62, 74, 56, 71, 71, 48, 81, 63, 53, 9,
    71, 66, 68, 77, 47, 10, 57, 72, 37, 76, 59, 76, 74, 58, 41, 63, 61, 54, 50,
    43, 68, 53, 64, 55, 27,
  ],
  "morro-sao-jose": [
    48, 86, 64, 57, 83, 80, 73, 67, 8, 64, 97, 87, 71, 84, 85, 81, 71, 23, 36,
    60, 79, 71, 62, 39, 7, 65, 80, 84, 57, 83, 88, 66, 81, 86, 76, 89, 27, 22,
    82, 76, 88, 99, 67, 74, 64, 88, 36, 9, 59, 75, 83, 48, 69, 79, 78, 82, 72,
    60, 11, 50, 63, 48, 66, 59, 54, 69, 74, 40, 7, 82, 49, 60, 44, 52, 42, 57,
    69, 50, 73, 54, 50, 25,
  ],
  "maria-helloa": [
    47, 70, 83, 82, 69, 90, 56, 16, 35, 99, 89, 74, 70, 86, 70, 49, 26, 72, 65,
    73, 78, 72, 46, 11, 38, 57, 69, 65, 33, 61, 65, 55, 62, 59, 57, 57, 44, 20,
    24, 65, 62, 75, 52, 56, 55, 7, 77, 64, 55, 47, 80, 78, 67, 55, 35, 22, 53,
    53, 40, 50, 48, 56, 66, 51, 56, 38, 49, 52, 7, 77, 46, 73, 70, 83, 92, 59,
    54, 66, 72, 56, 51, 9,
  ],
  "ilha-do-sol": [
    45, 94, 96, 88, 83, 88, 79, 82, 94, 71, 75, 80, 70, 39, 7, 77, 77, 79, 71,
    82, 68, 79, 60, 7, 57, 70, 95, 87, 94, 75, 71, 63, 12, 15, 92, 82, 85, 65,
    70, 63, 18, 46, 73, 56, 66, 47, 89, 80, 71, 64, 65, 79, 71, 52, 11, 52, 99,
    71, 76, 57, 92, 79, 55, 7, 45, 56, 39, 63, 57, 55, 51, 40, 53, 61, 60, 62,
    19, 68, 55, 69, 56, 26,
  ],
  "espaco-gaviao": [
    51, 81, 74, 90, 83, 86, 35, 7, 80, 57, 63, 66, 74, 48, 60, 25, 22, 69, 65,
    75, 73, 77, 67, 58, 69, 64, 70, 76, 56, 7, 43, 63, 52, 58, 82, 84, 70, 60,
    58, 11, 69, 99, 96, 82, 81, 71, 55, 75, 82, 95, 77, 71, 70, 43, 41, 83, 63,
    69, 63, 82, 83, 74, 72, 33, 25, 59, 67, 51, 68, 71, 60, 59, 62, 57, 47, 49,
    68, 79, 63, 54, 71, 23,
  ],
  "balneario-dg": [
    43, 66, 59, 57, 55, 43, 64, 68, 51, 37, 64, 59, 35, 7, 67, 53, 84, 83, 61,
    68, 72, 69, 76, 66, 52, 8, 65, 93, 99, 58, 21, 7, 69, 84, 85, 79, 87, 66,
    69, 82, 40, 67, 78, 58, 15, 57, 46, 60, 51, 59, 52, 17, 54, 64, 70, 60, 65,
    60, 69, 39, 7, 86, 55, 57, 74, 52, 51, 58, 67, 66, 56, 55, 61, 44, 72, 74,
    66, 63, 65, 51, 53, 18,
  ],
};
let closeNarration;
const soundIcons = {
  full: "M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  down: "M6 9l6 6 6-6",
  close: "M5 5l14 14M5 19 19 5",
};
Object.assign(paths, soundIcons);
const switchIcon = (playing) =>
  '<svg viewBox="0 0 24 24" width="29" height="29" fill="currentColor" aria-hidden="true">' +
  (playing
    ? '<rect x="5" y="3" width="5" height="18" rx="1.5"/><rect x="14" y="3" width="5" height="18" rx="1.5"/>'
    : '<path d="M6 4Q6 1.7 8.3 3L21 10.7q2 1.3 0 2.6L8.3 21Q6 22.3 6 20Z"/>') +
  "</svg>";
function jump(dir) {
  return `<button data-jump="${dir * 10}" aria-label="${dir < 0 ? "Voltar" : "Avançar"} 10 segundos"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path transform="translate(16 0) scale(${dir} 1)" d="M-2 5a12 12 0 1 0 8 1.6M-5 2l4 3-4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><text x="16" y="21" text-anchor="middle" font-size="11" font-weight="650" fill="currentColor">10</text></svg></button>`;
}
// Manter o mesmo iframe é essencial para preservar o avatar em execução.
function signScreen(deck) {
  const button = deck.querySelector("#fullSigns");
  const adjust = deck.querySelector("#captionStyle");
  const tools = deck.querySelector("#captionTools");
  const pages = deck.querySelector("#captionPages");
  const colors = tools.querySelector("#captionColors");
  const ink = tools.querySelector("#customInk");
  const fade = tools.querySelector("#backFade");
  const percent = tools.querySelector("#fadeValue");
  function selectPage(name) {
    colors.hidden = name !== "colors";
    for (const tab of pages.querySelectorAll("button"))
      tab.setAttribute("aria-pressed", String(tab.dataset.page === name));
  }
  pages.onclick = (event) => {
    if (event.target.dataset.page) selectPage(event.target.dataset.page);
  };
  const styleKey = "iguide.libras.captionStyle";
  const saved = get(styleKey, {});
  const style = {
    size: ["large", "extra"].includes(saved.size) ? saved.size : "normal",
    tone: ["high", "light"].includes(saved.tone) ? saved.tone : "default",
    position: saved.position === "top" ? "top" : "bottom",
  };
  function preset() {
    style.ink = style.tone === "light" ? "#000000" : "#ffffff";
    style.fade = style.tone === "default" ? 100 : 0;
  }
  preset();
  if (typeof saved.ink === "string" && /^#[0-9a-f]{6}$/.test(saved.ink))
    style.ink = saved.ink;
  if (Number.isInteger(saved.fade) && saved.fade >= 0 && saved.fade <= 100)
    style.fade = saved.fade;

  // Contorno contrastante quando a cor escolhida se aproxima do fundo.
  function luminance(rgb) {
    return rgb.reduce((sum, channel, i) => {
      const n = channel / 255;
      const linear = n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
      return sum + linear * [0.2126, 0.7152, 0.0722][i];
    }, 0);
  }
  function applyStyle() {
    const light = style.tone === "light";
    const alpha = (100 - style.fade) / 100;
    const bg = light ? 255 : 0;
    const fg = luminance(style.ink.slice(1).match(/../g).map(n => parseInt(n, 16)));
    const ratio = Math.min(...[[38, 49, 66], [16, 19, 24]].map(rgb => {
      const fill = luminance(rgb.map(n => bg * alpha + n * (1 - alpha)));
      return (Math.max(fg, fill) + 0.05) / (Math.min(fg, fill) + 0.05);
    }));
    deck.style.setProperty("--caption-ink", style.ink);
    deck.style.setProperty("--caption-fill", `rgba(${bg},${bg},${bg},${alpha})`);
    deck.style.setProperty("--caption-edge", fg > 0.18 ? "#000" : "#fff");
    deck.classList.toggle("outlineCaption", ratio < 4.5);
    ink.value = style.ink;
    fade.value = style.fade;
    percent.value = style.fade + "%";
    fade.setAttribute("aria-valuetext", style.fade + "% transparente");
    ink.parentElement.classList.toggle("customSelected",
      !tools.querySelector('[data-ink="' + style.ink + '"]'));
    deck.dataset.captionSize = style.size;
    deck.dataset.captionTone = style.tone;
    deck.dataset.captionPosition = style.position;
    for (const option of tools.querySelectorAll("button")) {
      const selected =
        option.dataset.size === style.size ||
        option.dataset.tone === style.tone ||
        option.dataset.position === style.position ||
        option.dataset.ink === style.ink;
      if (option.dataset.ink) option.style.setProperty("--ink-sample", option.dataset.ink);
      option.setAttribute("aria-pressed", String(selected));
    }
  }
  applyStyle();
  ink.oninput = () => {
    style.ink = ink.value;
    applyStyle();
    put(styleKey, style);
  };
  fade.oninput = () => {
    style.fade = fade.valueAsNumber;
    applyStyle();
    put(styleKey, style);
  };
  tools.onclick = (event) => {
    const choice = event.target.closest("button");
    if (!choice) return;
    if (choice.dataset.size) style.size = choice.dataset.size;
    if (choice.dataset.tone) {
      style.tone = choice.dataset.tone;
      preset();
    }
    if (choice.dataset.ink) style.ink = choice.dataset.ink;
    if (choice.dataset.position) style.position = choice.dataset.position;
    applyStyle();
    put(styleKey, style);
  };
  function showTools(open) {
    if (open) selectPage("style");
    tools.hidden = !open;
    adjust.setAttribute("aria-expanded", String(open));
    adjust.textContent = open ? "OK" : "Aa";
    adjust.setAttribute("aria-label", open
      ? "Concluir ajustes das legendas"
      : "Ajustar estilo e cores das legendas");
    reveal();
  }
  adjust.onclick = () => showTools(tools.hidden);
  const events = new AbortController();
  const options = { signal: events.signal };
  const outside = [];
  let active = false;
  const audio = deck.querySelector("audio");
  let timer,
    keyboard = false,
    holding = false,
    started = false;
  function quiet(value) {
    deck.classList.toggle("quiet", value);
    const doc = deck.querySelector("#signDock iframe")?.contentDocument;
    doc
      ?.getElementById("vlibras-app-root")
      ?.toggleAttribute("data-quiet", value);
  }
  function reveal() {
    clearTimeout(timer);
    quiet(false);
    if (!active || !tools.hidden || keyboard || holding || !started || !linked(audio)?.playing)
      return;
    timer = setTimeout(() => quiet(true), 3200);
  }
  audio.addEventListener(
    "playing",
    () => {
      if (!linked(audio) || started) return;
      started = true;
      reveal();
    },
    options,
  );
  audio.addEventListener(
    "guidechange",
    () => {
      if (!linked(audio)?.playing) {
        clearTimeout(timer);
        timer = undefined;
        quiet(false);
        if (!linked(audio)) started = false;
      } else if (active && !timer) reveal();
    },
    options,
  );
  function key(e) {
    if (!active) return;
    if (e.key === "Escape" && !tools.hidden) {
      e.preventDefault();
      showTools(false);
      adjust.focus({ preventScroll: true });
      return;
    }
    if (e.key === "Escape") return leave();
    keyboard = true;
    reveal();
  }
  // Um toque sobre a legenda pode reposicionar o botão de pausa sob o dedo.
  let revealOnly = false;
  function listen(surface, signal) {
    const capture = { capture: true, signal };
    surface.addEventListener("keydown", key, capture);
    surface.addEventListener(
      "pointerdown",
      () => {
        if (!active) return;
        keyboard = false;
        revealOnly = deck.classList.contains("quiet");
        holding = true;
        reveal();
      },
      capture,
    );
    const release = (event) => {
      if (!active) return;
      if (event.type === "click" && revealOnly && event.detail) {
        event.preventDefault();
        event.stopImmediatePropagation();
        revealOnly = false;
      }
      holding = false;
      reveal();
    };
    for (const type of ["pointerup", "pointercancel", "click"])
      surface.addEventListener(type, release, capture);
    surface.addEventListener(
      "pointermove",
      (e) => {
        if (
          active &&
          e.pointerType === "mouse" &&
          (e.movementX || e.movementY)
        ) {
          keyboard = false;
          holding = !!e.buttons;
          reveal();
        }
      },
      capture,
    );
  }
  listen(document, events.signal);
  deck.addEventListener(
    "guideframe",
    (e) => listen(e.detail.doc, e.detail.signal),
    options,
  );
  function leave() {
    if (!active) return;
    active = false;
    holding = false;
    showTools(false);
    if (document.fullscreenElement === deck)
      document.exitFullscreen().catch(() => {});
    deck.classList.remove("cinema");
    document.documentElement.classList.remove("watching");
    outside.splice(0).forEach((node) => (node.inert = false));
    button.innerHTML = icon("full") + " Tela cheia";
    button.setAttribute("aria-label", "Tela cheia com Libras");
    const target = button.closest("[hidden]")
      ? deck.querySelector(".librasLink")
      : button;
    target.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (active || !button.isConnected || button.closest("[hidden]")) return;
      const avatar = deck.querySelector("#signDock").getBoundingClientRect();
      const controls = deck.querySelector(".transport").getBoundingClientRect();
      if (avatar.top >= innerHeight || controls.bottom < 0)
        button.scrollIntoView({ block: "center", behavior: "instant" });
    });
  }
  button.onclick = (event) => {
    if (active) return leave();
    keyboard = event.detail === 0;
    active = true;
    deck.classList.add("cinema");
    reveal();
    document.documentElement.classList.add("watching");
    button.innerHTML = icon("close") + " Sair";
    button.setAttribute("aria-label", "Sair da tela cheia");
    for (let node = deck; node !== document.body; node = node.parentElement) {
      for (const sibling of node.parentElement.children) {
        if (
          sibling !== node &&
          sibling instanceof HTMLElement &&
          !sibling.inert
        ) {
          sibling.inert = true;
          outside.push(sibling);
        }
      }
    }
    button.focus({ preventScroll: true });
    // Em navegadores sem a API, o cartão já ocupa a área visível.
    if (document.fullscreenEnabled && deck.requestFullscreen)
      deck.requestFullscreen().catch(() => {});
  };
  document.addEventListener(
    "fullscreenchange",
    () => {
      if (document.fullscreenElement !== deck) leave();
      else if (!active) document.exitFullscreen().catch(() => {});
    },
    options,
  );
  return {
    leave,
    dispose() {
      leave();
      events.abort();
    },
  };
}

function story(p) {
  const back = `<a class="return" href="#${previous}" aria-label="Voltar para ${tabs[previous]}">${icon("back")}</a>`;
  const libras = `<button class="librasLink" type="button" aria-controls="signDock" aria-expanded="false" aria-label="Libras, traduzir ${p.transcript ? "história completa" : "resumo"} nesta tela">Libras</button>`;
  const librasStatus =
    '<div id="signDock" hidden></div><div id="librasStatus" role="status"></div>';
  if (p.latitude == null) {
    main.innerHTML = `<section class="story"><div class="line">${back}${bookmark(p)}</div><small>${escape(p.category)}</small><h1>${escape(p.name)}</h1><p>${escape(p.summary)}</p><p>Ficha do inventário municipal sem coordenadas individuais ou narração.</p>${libras}${librasStatus}</section>`;
    return;
  }
  const credit =
    p.photoCredit ||
    (["ponte", "arquipelago"].includes(p.id)
      ? "Imagem ilustrativa recriada com IA a partir de foto da Pulsar."
      : "Imagem aprimorada com IA a partir de foto do inventário turístico.");
  const focus =
    focusPhoto[p.id] ||
    photoOrder.find((item) => item[0] === p.id)?.[2] ||
    "center";
  main.innerHTML = `<article class="visit">
 <section class="portrait" style="--focus:${focus}">
 ${photo(p)}
 <div class="photoButtons">${back}<button class="expandPhoto" aria-label="Ampliar foto">${icon("full")}</button>${bookmark(p)}</div>
 <div class="overTitle"><span>${escape(p.category)}</span><h1>${escape(p.name)}</h1></div>
 </section>
 <div class="notes">
 <section class="deck" aria-label="Player de áudio">
 <div class="soundLine"><div><div class="audioLabel">${icon("guia")} AUDIOGUIA</div><h2>${escape(p.title)}</h2></div><button class="speed" aria-label="Velocidade de reprodução" title="Alterar velocidade">1×</button></div>
 <audio preload="metadata" src="${media[p.id]}"></audio>
 <div class="wave" aria-hidden="false"><div class="bars" aria-hidden="true">${peaks[p.id].map((h) => `<i style="height:${h}%"></i>`).join("")}</div><input type="range" min="0" max="1" value="0" step="0.1" aria-label="Posição da narração" disabled></div>
 <div class="clock"><span id="elapsed">0:00</span><span id="duration">–:––</span></div>
 <div class="transport">${jump(-1)}<button id="listenNow" aria-label="Ouvir história">${switchIcon(false)}</button>${jump(1)}</div>
 <div class="linkInfo" hidden><span>Áudio + Libras</span><span id="segment"></span>
 <div id="captionPages" role="group" aria-label="Ajustes das legendas">
   <button type="button" data-page="style" aria-pressed="true">Estilo</button>
   <button type="button" data-page="colors" aria-pressed="false">Cores</button>
 </div>
 <button type="button" id="captionStyle" aria-label="Ajustar estilo e cores das legendas" aria-controls="captionTools" aria-expanded="false">Aa</button><button type="button" id="fullSigns" aria-label="Tela cheia com Libras">${icon("full")} Tela cheia</button></div>
 <div class="subtitles" hidden></div>
 <div id="captionTools" hidden>
   <div role="group" aria-label="Tamanho da legenda">
     <span>Tamanho</span>
     <button data-size="normal" aria-label="Tamanho padrão">A</button>
     <button data-size="large" aria-label="Grande">A</button>
     <button data-size="extra" aria-label="Extra grande">A</button>
   </div>
   <div role="group" aria-label="Contraste da legenda">
     <span>Contraste</span>
     <button data-tone="default">Padrão</button>
     <button data-tone="high" aria-label="Alto contraste, branco sobre preto">Alto</button>
     <button data-tone="light" aria-label="Fundo claro, preto sobre branco">Claro</button>
   </div>
   <div role="group" class="captionPosition" aria-label="Posição da legenda">
     <span>Posição</span>
     <button type="button" data-position="top">Superior</button>
     <button type="button" data-position="bottom">Inferior</button>
   </div>
   <div id="captionColors" hidden>
     <div id="inkLabel">Cor do texto</div>
     <div class="inkChoices" role="group" aria-labelledby="inkLabel">
       <button type="button" data-ink="#ffffff" aria-label="Branco"></button>
       <button type="button" data-ink="#ffda52" aria-label="Amarelo"></button>
       <button type="button" data-ink="#77dcff" aria-label="Azul claro"></button>
       <button type="button" data-ink="#82efba" aria-label="Verde menta"></button>
       <button type="button" data-ink="#000000" aria-label="Preto"></button>
       <label class="pickInk" title="Cor personalizada"><input type="color" id="customInk" aria-label="Cor personalizada do texto"></label>
     </div>
     <label for="backFade">Transparência do fundo <output id="fadeValue" for="backFade"></output></label>
     <input id="backFade" type="range" min="0" max="100" step="1">
   </div>
 </div>
 <div class="accessControls">
 <button data-preference="captions"><b aria-hidden="true">CC</b> Legendas</button>
 <button id="describe">Audiodescrição</button>
 ${libras}
 </div>
 ${librasStatus}
 <div id="voiceStatus" role="status"></div>
 <p id="audioError" role="status"></p>
 <details id="transcript"><summary>${icon("book")} Transcrição ${icon("down")}</summary>${p.transcript
   .split(/(?<=[.?!])\s+/)
   .map((sentence) => `<p>${escape(sentence)}</p>`)
   .join("")}</details>
 <details><summary>${icon("full")} Descrição da imagem ${icon("down")}</summary><p id="photoText"></p></details>
 </section>
 <section class="readMore"><h2>Sobre o lugar</h2><p>${escape(p.summary)}</p><h2>Você sabia?</h2><p>${escape(p.curiosity)}</p>
 <div class="visitLinks"><a href="#mapa">${icon("mapa")} Abrir mapa</a>${guideControl()}</div>
 ${["ponte", "matriz"].includes(p.id) ? '<p class="locationNote">Localização estimada. Use o guia em um lugar seguro, fora da via e da ponte.</p>' : ""}
 <p class="locationNote">${escape(credit)}</p></section>
 </div>
 <dialog class="zoom"><button aria-label="Fechar foto">${icon("close")}</button>${photo(p)}</dialog>
 </article>`;
  const zoom = $(".zoom");
  $(".expandPhoto").onclick = () => zoom.showModal();
  zoom.onclick = () => zoom.close();
  const player = $(".deck audio"),
    play = $("#listenNow"),
    seek = $(".wave input"),
    rate = $(".speed");
  captionPlayer(player, () => p, $(".deck .subtitles"));
  describePhoto(player, p);
  const screenMode = signScreen($(".deck"));
  const bars = [...document.querySelectorAll(".bars i")];
  const rates = [1, 1.25, 1.5, 1.75, 2, 0.75];
  const fmt = (n) =>
    Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
  function refreshTime() {
    if (!Number.isFinite(player.duration) || !player.duration) return;
    seek.disabled = false;
    const t = player.currentTime,
      d = player.duration;
    seek.max = d;
    seek.value = t;
    seek.setAttribute("aria-valuetext", fmt(t) + " de " + fmt(d));
    $("#elapsed").textContent = fmt(t);
    $("#duration").textContent = fmt(d);
    bars.forEach((bar, i) =>
      bar.classList.toggle("passed", i < (t / d) * bars.length),
    );
  }
  function sync() {
    const link = linked(player);
    const playing = link ? link.playing : !player.paused;
    const info = $(".deck .linkInfo");
    info.hidden = !link;
    if (!link) screenMode.leave();
    if (link) {
      $("#segment").textContent =
        link.message ||
        (link.ended
          ? "Concluído"
          : (link.playing ? "" : "Pausado · ") +
            "Trecho " +
            (link.index + 1) +
            " de " +
            link.total);
    }
    play.innerHTML = switchIcon(playing);
    play.setAttribute(
      "aria-label",
      link
        ? playing
          ? "Pausar áudio e Libras"
          : link.ended
            ? "Repetir áudio e Libras"
            : "Retomar áudio e Libras"
        : player.paused
          ? "Ouvir história"
          : "Pausar história",
    );
    refreshTime();
  }
  const fail = () => {
    if (play.isConnected)
      $("#audioError").textContent =
        "Não foi possível reproduzir o áudio. A transcrição está disponível abaixo.";
  };
  player.onloadedmetadata =
    player.ontimeupdate =
    player.ondurationchange =
      refreshTime;
  player.addEventListener("guidechange", sync);
  player.onplay = player.onpause = player.onended = sync;
  player.onerror = fail;
  play.onclick = () => {
    const link = linked(player);
    if (link) return link.playing ? link.pause() : link.resume();
    if (!player.paused) player.pause();
    else {
      $("#audioError").textContent = "";
      player.play().catch(fail);
    }
  };
  rate.onclick = () => {
    const link=linked(player);
    const next=rates[(rates.indexOf(link?.nominalRate ?? player.playbackRate)+1)%rates.length];
    if(link)link.changeRate(next);else player.playbackRate=next;
    rate.textContent = String(next).replace(".", ",") + "×";
    rate.setAttribute(
      "aria-label",
      "Velocidade de reprodução " + rate.textContent,
    );
  };
  function move(time) {
    const link = linked(player);
    if (link) link.seek(time);
    else player.currentTime = time;
  }
  seek.oninput = () => {
    move(Number(seek.value));
    refreshTime();
  };
  document.querySelectorAll("[data-jump]").forEach(
    (b) =>
      (b.onclick = () => {
        if (!seek.disabled)
          move(
            Math.max(
              0,
              Math.min(
                player.duration,
                player.currentTime + Number(b.dataset.jump),
              ),
            ),
          );
        refreshTime();
      }),
  );
  closeNarration = () => {
    screenMode.dispose();
    player.removeEventListener("guidechange", sync);
    player.onplay =
      player.onpause =
      player.onended =
      player.onloadedmetadata =
      player.ontimeupdate =
      player.ondurationchange =
      player.onerror =
        null;
    player.pause();
    player.removeAttribute("src");
    player.load();
    closeNarration = null;
  };
  refreshTime();
}
function about() {
  main.innerHTML = `<section class="story"><h1>Sobre o iGuide</h1><p>Guia de Cabrobó, Pernambuco, com base no inventário turístico municipal da SEPLAC. Os mapas usam dados do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>. As imagens foram aprimoradas com IA a partir de fotos do inventário turístico. Alguns detalhes podem diferir do local real. As imagens da Ponte da Ilha de Assunção e do Arquipélago Fluvial são reconstruções ilustrativas por IA com base em fotos da Pulsar. Uso público pendente de autorização. Narração sintética de demonstração com Piper, voz pt_BR Faber.</p>
 <p>As posições da Matriz e da Ponte são estimadas. Respeite os acessos autorizados e as orientações das comunidades. Use o guia apenas em local seguro.</p>
 <h2>Privacidade</h2><p>O guia usa sua localização enquanto a página está visível e o guia está ativo. As coordenadas do visitante não são enviadas à API. O navegador guarda os identificadores dos locais salvos e descobertos, as preferências de leitura, o catálogo e os arquivos offline. A audiodescrição usa a síntese de voz do dispositivo, que pode depender de serviços online. Se ativar o VLibras, o navegador carrega o tradutor externo e usa a tradução automática preparada para o áudio. Para as fichas sem áudio, envia o resumo ao serviço. Outras seleções de texto também são enviadas para tradução. A hospedagem pode registrar dados técnicos de acesso, como IP e caminhos solicitados.</p>
 <p>Para remover os áudios, acesse Guia. Para apagar todo o conteúdo local e revogar permissões, use as configurações do site no navegador.</p><button id="erase" class="secondary">Apagar salvos e descobertas</button></section>`;
}
const lengths = {
  morro: 69,
  ponte: 71,
  matriz: 71,
  "captacao-eixo-norte": 63,
  arquipelago: 63,
  "nova-geracao": 63,
  "padre-cicero": 69,
  "ilha-assuncao": 63,
  "morro-sao-jose": 63,
  "maria-helloa": 63,
  "ilha-do-sol": 63,
  "espaco-gaviao": 63,
  "balneario-dg": 63,
};
let releaseFavorites;
const stamp = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
function favorites() {
  const rows = [...saved]
    .reverse()
    .map((id) => all.find((p) => p.id === id))
    .filter(Boolean);
  const tracks = rows.filter((p) => p.latitude != null),
    files = rows.filter((p) => p.latitude == null);
  for (const p of tracks)
    if (Number.isSafeInteger(p.audioSeconds) && p.audioSeconds > 0)
      lengths[p.id] = p.audioSeconds;
  const total = tracks.reduce((sum, p) => sum + lengths[p.id], 0);
  const subtitle = rows.length === 1 ? "1 lugar" : rows.length + " lugares";
  main.innerHTML = `<section class="favorites">
 <div class="subtitles" hidden></div>
 <div class="favHead"><div><h1>Salvos</h1><p>${subtitle}${tracks.length ? " · " + stamp(total) + " de áudio" : ""}</p></div>
 ${tracks.length > 1 ? `<button class="allAudio">${switchIcon(false)} Ouvir todos</button>` : ""}</div>
 ${!rows.length ? `<div class="noFav"><div class="stack">${["matriz", "arquipelago", "espaco-gaviao"].map((id) => '<img alt="" src="' + photos[id] + '">').join("")}</div><h2>Guarde seus lugares favoritos</h2><p>Toque no marcador de um atrativo para rever as fotos e ouvir as histórias aqui.</p><a class="openPlace" href="#explorar">Explorar Cabrobó ${icon("arrow")}</a></div>` : ""}
 <div class="favGrid">${tracks
   .map(
     (p) => `<article class="favCard" data-fav="${p.id}">
 <a class="imageLink" href="#local/${p.id}"><img alt="${escape(p.photoDescription)}" src="${photos[p.id]}" style="object-position:${focusPhoto[p.id] || "50% 48%"}">
 <div class="favTitle"><small>${escape(p.category)}</small><h2>${escape(p.name)}</h2></div></a>
 <button class="unpin" data-save="${p.id}" aria-label="Remover ${escape(p.name)} dos salvos">${icon("salvos")}</button>
 <div class="favSound"><button class="single" aria-label="Ouvir história de ${escape(p.name)}">${switchIcon(false)}<span>Ouvir história</span></button>
 <div class="favWave"><div aria-hidden="true">${peaks[p.id]
   .filter((_, i) => i % 2 === 0)
   .map((h) => `<i style="height:${h}%"></i>`)
   .join(
     "",
   )}</div><input aria-label="Posição do áudio de ${escape(p.name)}" type="range" min="0" max="${lengths[p.id]}" step="0.1" value="0"></div>
 <time>${stamp(lengths[p.id])}</time></div></article>`,
   )
   .join("")}</div>
 ${files.length ? `<h2 class="filesTitle">Fichas sem narração</h2><div class="grid">${cards(files)}</div>` : ""}
 <audio id="favPlayer" preload="metadata"></audio></section>`;
  const player = $("#favPlayer"),
    allButton = $(".allAudio"),
    items = [...document.querySelectorAll(".favCard")];
  let index = -1,
    queue = false;
  captionPlayer(player, () => tracks[index], $(".favorites .subtitles"));
  function update() {
    items.forEach((el, i) => {
      const active = index === i && !player.paused,
        btn = el.querySelector(".single");
      const label = active
        ? "Pausar"
        : index === i && player.currentTime > 0 && !player.ended
          ? "Continuar"
          : "Ouvir história";
      btn.innerHTML = switchIcon(active) + "<span>" + label + "</span>";
      btn.setAttribute("aria-label", label + " · " + tracks[i].name);
      el.classList.toggle("playing", active);
    });
    if (allButton)
      allButton.innerHTML =
        switchIcon(queue && !player.paused) +
        (queue && !player.paused
          ? "Pausar fila"
          : queue
            ? "Continuar fila"
            : "Ouvir todos");
  }
  function tick() {
    items.forEach((el, i) => {
      const t = i === index ? player.currentTime : 0,
        d =
          i === index && isFinite(player.duration)
            ? player.duration
            : lengths[tracks[i].id];
      const input = el.querySelector("input");
      input.max = d;
      input.value = t;
      input.setAttribute("aria-valuetext", stamp(t) + " de " + stamp(d));
      el.querySelector("time").textContent = stamp(
        Math.ceil(Math.max(0, d - t)),
      );
      const bars = el.querySelectorAll("i");
      bars.forEach((b, k) =>
        b.classList.toggle("heard", k < (bars.length * t) / d),
      );
    });
  }
  function select(i) {
    if (index === i) return;
    index = i;
    player.src = media[tracks[i].id];
    tick();
  }
  function play(i) {
    select(i);
    player.play().catch((e) => {
      if (e.name !== "AbortError" && player.isConnected)
        toast("Não foi possível reproduzir esta história.");
    });
  }
  items.forEach((el, i) => {
    el.querySelector(".single").onclick = () => {
      if (index === i && !player.paused) player.pause();
      else {
        queue = false;
        play(i);
      }
    };
    el.querySelector("input").oninput = (e) => {
      const t = Number(e.target.value);
      if (i !== index) {
        queue = false;
        select(i);
      }
      player.currentTime = t;
      tick();
      update();
    };
  });
  if (allButton)
    allButton.onclick = () => {
      if (queue && !player.paused) player.pause();
      else {
        const i = queue ? index : 0;
        queue = true;
        play(i);
        update();
      }
    };
  player.onplay = player.onpause = update;
  player.ontimeupdate = player.onloadedmetadata = tick;
  player.onended = () => {
    if (queue && index + 1 < tracks.length) play(index + 1);
    else {
      index = -1;
      queue = false;
      tick();
      update();
    }
  };
  releaseFavorites = () => {
    player.onplay =
      player.onpause =
      player.onended =
      player.ontimeupdate =
      player.onloadedmetadata =
        null;
    player.pause();
    player.removeAttribute("src");
    player.load();
    releaseFavorites = null;
  };
}
function render() {
  clearAccess(detail);
  releaseFavorites?.();
  main.onkeydown = null;
  closeNarration?.();
  releaseGallery?.();
  releaseGallery = null;
  observer?.disconnect();
  if (liveMap) {
    liveMap.remove();
    liveMap = null;
  }
  if (detail) story(detail);
  else if (page === "mapa") mapPage();
  else if (page === "guia") guide();
  else if (page === "salvos") favorites();
  else if (page === "sobre") about();
  else explore();
}
function route() {
  const path = location.hash.slice(1) || "explorar";
  const wasDetail = detail;
  detail = all.find((p) => "local/" + p.id === path);
  if (detail && Object.hasOwn(tabs, page)) {
    previous = page;
    oldY = scrollY;
  }
  page = detail
    ? "local"
    : Object.hasOwn(tabs, path) || path === "sobre"
      ? path
      : "explorar";
  document.title =
    (detail?.name || tabs[page] || "Sobre") + " · iGuide Cabrobó";
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.hash === "#" + (detail ? previous : page))
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  $("#toast").replaceChildren();
  render();
  main.focus({ preventScroll: true });
  window.scrollTo(0, wasDetail && page === previous ? oldY : 0);
}
function gpsStatus(text) {
  message = text;
  const msg = $("#gpsmsg");
  if (msg) msg.textContent = text;
  $(".place").classList.toggle("active", watch !== null);
  if (page === "guia") {
    if (
      document.querySelector(".tour").classList.contains("running") !==
      (watch !== null)
    )
      guide();
    return;
  }
  if ($("#toggle"))
    $("#toggle").innerHTML =
      icon("pin") + (watch === null ? "Ativar guia" : "Parar guia");
}
function stop(text) {
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  watch = null;
  position = null;
  gpsStatus(text);
  updateDistances();
}
function updateDistances() {
  document
    .querySelectorAll("[data-status]")
    .forEach(
      (el) =>
        (el.innerHTML = status(all.find((p) => p.id === el.dataset.status))),
    );

  liveMap?.updateGPS?.();
}
let sequence = 0;
function start() {
  const current = ++sequence;
  if (!navigator.geolocation || !isSecureContext)
    return gpsStatus("O GPS requer HTTPS e um navegador com localização.");
  watch = navigator.geolocation.watchPosition(
    ({ coords }) => {
      if (current !== sequence || watch === null || document.hidden) return;
      if (coords.accuracy == null || coords.accuracy > maxAccuracy) {
        position = null;
        updateDistances();
        return gpsStatus("Sinal impreciso. Aguarde em um local aberto.");
      }
      position = coords;
      gpsStatus(
        "Guia ativo · Precisão de " +
          Math.round(coords.accuracy) +
          " m" +
          (detail ? " · Distância de " + km(detail) : ""),
      );
      const fresh = storiesInRange(coords, points()).filter(
        (p) => !found.has(p.id),
      );
      if (fresh.length) {
        fresh.forEach((p) => found.add(p.id));
        const persisted = put(discoveryKey, [...found]);
        if (
          page === "guia" ||
          (detail && found.has(detail.id) && !$("audio"))
        ) {
          if (detail) detail = all.find((p) => p.id === detail.id);
          render();
        } else if ($(".filters") && page === "explorar") results();
        toast(
          `<a href="#local/${fresh[0].id}">${icon("guia")} ${fresh.length > 1 ? fresh.length + " descobertas" : "Ouvir agora"} · ${escape(fresh[0].name)}</a>${persisted ? "" : " Apenas nesta sessão."}`,
        );
      }
      updateDistances();
    },
    (error) => {
      if (current !== sequence || watch === null) return;
      if (error.code === 1)
        stop(
          "Localização bloqueada. Permita o acesso nas configurações do site e tente novamente.",
        );
      else {
        position = null;
        updateDistances();
        gpsStatus("Sem sinal de GPS. Aguardando uma nova posição…");
      }
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
  );
  gpsStatus("Buscando sua posição…");
}
let resume = false;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    resume = watch !== null;
    if (resume) stop("Guia pausado.");
  } else {
    if (resume) {
      resume = false;
      start();
    }
    refresh();
  }
});
main.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { save, filter: tag, area } = b.dataset;
  if (save) {
    if (saved.has(save)) saved.delete(save);
    else saved.add(save);
    if (!put(savedKey, [...saved])) toast("Salvo apenas nesta sessão.");
    b.setAttribute("aria-pressed", saved.has(save));
    if (page === "salvos") render();
  }
  if (tag) {
    filter = tag;
    document
      .querySelectorAll("[data-filter]")
      .forEach((btn) => btn.setAttribute("aria-pressed", btn === b));
    results();
  }
  if (area) {
    region = area;
    render();
  }
  if (b.id === "toggle") watch === null ? start() : stop("Guia desligado.");
  if (b.id === "download") offline(off ? "clear" : "save");
  if (
    b.id === "erase" &&
    confirm("Apagar os locais salvos e as descobertas deste navegador?")
  ) {
    stop("Guia desligado.");
    saved.clear();
    found.clear();
    toast(
      put(savedKey, []) && put(discoveryKey, [])
        ? "Dados apagados."
        : "Confira os dados do site no navegador.",
    );
  }
};
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
history.scrollRestoration = "manual";
window.addEventListener("hashchange", route);
route();
refresh();
