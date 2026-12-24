import { linkPlayback } from "./sync.js";
import { cues } from "./cues.js";
const root = "https://vlibras.gov.br/app";
let current;

function status(message) {
  const box =
    document.querySelector("#librasStatus, #service") ||
    document.querySelector("#guideLibrasStatus");
  if (box) box.textContent = message;
}

function setExpanded(value) {
  document.querySelectorAll('[aria-controls="signDock"]').forEach((button) => {
    button.setAttribute("aria-expanded", String(value));
  });
}

export function stopLibras() {
  if (!current) return;
  const last = current;
  current = null;
  last.link?.dispose();
  clearInterval(last.monitor);
  last.abort.abort();
  const restoreFocus = document.activeElement === last.frame;
  last.frame.remove();
  last.dock.hidden = true;
  last.dock.classList.remove("expanded", "loading");
  setExpanded(false);
  status("");
  if (restoreFocus)
    document.querySelector('[aria-controls="signDock"]')?.focus();
}

function unavailable() {
  stopLibras();
  status(
    "VLibras indisponível. Verifique a conexão e tente novamente. O texto continua disponível.",
  );
}

// A janela do widget, inclusive em modo ampliado, é limitada ao player.
// O documento começa vazio e herda a origem do guia, inclusive no HTML local.
function mount(dock) {
  const frame = document.createElement("iframe");
  frame.title = "Tradutor de Libras e controles de reprodução";
  frame.setAttribute(
    "allow",
    "geolocation 'none'; camera 'none'; microphone 'none'",
  );
  dock.hidden = false;
  dock.classList.add("loading");
  dock.append(frame);
  const view = frame.contentWindow;
  const doc = frame.contentDocument;
  const abort = new AbortController();
  dock.dispatchEvent(
    new CustomEvent("guideframe", {
      bubbles: true,
      detail: { doc, signal: abort.signal },
    }),
  );
  doc.documentElement.lang = "pt-BR";
  doc.title = "VLibras";
  const style = doc.createElement("style");
  style.textContent =
    "body{margin:0;overflow:hidden} #vlibras-access-wrapper{display:none}";
  doc.head.append(style);
  setExpanded(true);
  return { frame, dock, view, doc, abort };
}

// Ajustes visuais do widget v7. O iframe continua delimitando o conteúdo
// mesmo se o serviço mudar o formato interno do componente.
function fitWidget(session) {
  const host = session.doc.getElementById("vlibras-app-root");
  const shadow = host?.shadowRoot;
  if (!shadow || session.styled === shadow) return;
  const style = session.doc.createElement("style");
  style.textContent = `
    #vlibras-app {
      position: absolute !important;
      inset: 0 !important;
      width: 100% !important;
      --widget-width: 100%;
      --player-height: calc(100dvh - 36px) !important;
      transform: none !important;
      translate: none !important;
      animation: none !important;
      transition: none !important;
    }
    #vlibras-app > :first-child {
      width: 100% !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }
    #vlibras-app-content > :first-child { --primary: #202631; background: #202631 }
    #vlibras-app-content .touch-none.absolute.inset-0 { pointer-events:none }
    #vlibras-app-content iframe { max-width:100% }
  `;
  if (session.link)
    style.textContent += `
    :host([data-quiet]) #vlibras-app-content > :is(:first-child,:last-child) {
      opacity:0 !important; pointer-events:none !important;
    }
    :host([data-quiet]) #vlibras-app-content {
      position:relative;
      height:100dvh !important;
    }
    :host([data-quiet]) #vlibras-app-content iframe[title="vlibras-player"] {
      position:absolute !important;
      border:0 !important;
      inset:0;
      width:100% !important;
      height:100% !important;
      max-height:none !important;
      margin:0 !important;
      pointer-events:none !important;
    }
    @media (prefers-reduced-motion:no-preference) {
      #vlibras-app-content > :is(:first-child,:last-child) {transition:opacity .24s ease}
    }
    button[aria-label="Expandir"],
    #main-action-speed-options,
    #vlibras-app-content > .absolute.bottom-15,
    #vlibras-app-content [data-slot="main-action"] { display:none !important }
    #vlibras-app-content .grid:has(>#main-action-speed-options) {
      grid-template-columns:repeat(3,1fr) !important;
    }`;
  shadow.append(style);
  session.styled = shadow;
}

function loadWidget(session) {
  const { doc, view, abort } = session;
  return new Promise((resolve, reject) => {
    const script = doc.createElement("script");
    const timeout = setTimeout(fail, 30000);
    function fail() {
      clearTimeout(timeout);
      reject(new Error("VLibras indisponível"));
    }
    abort.signal.addEventListener("abort", fail, { once: true });
    script.src = root + "/vlibras-plugin.js";
    script.referrerPolicy = "no-referrer";
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timeout);
      if (!view.VLibras?.Widget) return fail();
      resolve();
    };
    view.addEventListener(
      "error",
      (event) => {
        if (
          current === session &&
          event.target?.src?.startsWith(root + "/vlibras-plugin-app")
        )
          unavailable();
      },
      true,
    );
    doc.head.append(script);
  });
}

async function waitForAvatar(session) {
  const limit = Date.now() + 120000;
  while (current === session) {
    fitWidget(session);
    const player = session.view.vlibras;
    if (!navigator.onLine || player?.isBroken || Date.now() >= limit)
      throw Error();
    if (
      player?.isOpen &&
      player.isLoaded &&
      (player.isWelcomeFinished ||
        (player.isPlayingWelcome && player.status === "playing")) &&
      typeof player.translate === "function" &&
      typeof player.play === "function"
    )
      return player;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
}

export async function openLibras(place, audio) {
  if (current) return stopLibras();
  const dock = document.getElementById("signDock");
  const text = place?.transcript || place?.summary;
  if (!dock || !text) {
    status(
      "Abra um atrativo em Conhecer e toque em Libras para traduzir a história.",
    );
    return;
  }
  const transcript = document.getElementById("transcript");
  if (transcript) transcript.open = true;
  if (!navigator.onLine) return unavailable();
  const session = (current = mount(dock));
  const { view, doc } = session;
  if (audio && cues[place.id]) {
    session.link = linkPlayback(
      audio,
      cues[place.id],
      () => view.vlibras,
      unavailable,
    );
  }
  status("Carregando o avatar…");
  requestAnimationFrame(() => {
    if (session !== current || dock.closest(".cinema")) return;
    const { top, bottom } = dock.getBoundingClientRect();
    const safeBottom = innerWidth <= 850 ? 92 : 28;
    const distance = Math.min(top - 84, bottom - innerHeight + safeBottom);
    if (distance > 0) {
      window.scrollBy({
        top: distance,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
  });
  try {
    await loadWidget(session);
    if (current !== session) return;
    new view.VLibras.Widget({ rootPath: root, position: "R" });
    if (!doc.querySelector('script[src^="' + root + '/vlibras-plugin-app"]'))
      view.VLibrasWidget?.open?.();
    let opened = false;
    session.monitor = setInterval(() => {
      if (session !== current) return;
      const player = view.vlibras;
      if (player?.isOpen) opened = true;
      if (opened && !player?.isOpen) return stopLibras();
      dock.classList.toggle("expanded", !!player?.isExpanded);
    }, 180);
    const player = await waitForAvatar(session);
    if (!player || current !== session) return;
    if (player.isPlayingWelcome && !player.isWelcomeFinished) player.stop?.();
    dock.classList.remove("loading");
    if (session.link) {
      status("");
      session.link.ready();
      return;
    }
    status(
      place.transcript ? "Traduzindo a história…" : "Traduzindo o resumo…",
    );
    const gloss = await player.translate(text);
    if (current !== session) return;
    if (!view.vlibras?.isOpen) return stopLibras();
    if (typeof gloss !== "string" || !gloss.trim()) throw Error();
    view.vlibras.play(gloss);
    status("");
  } catch {
    if (current === session) unavailable();
  }
}
