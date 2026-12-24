// O widget oficial injeta o botão e carrega o módulo do avatar sob demanda.
const root = "https://vlibras.gov.br/app";
let pending;
function loadWidget() {
  if (window.VLibras?.Widget) return Promise.resolve();
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const timeout = setTimeout(fail, 30000);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      reject(new Error("VLibras indisponível"));
    }
    script.src = root + "/vlibras-plugin.js";
    script.referrerPolicy = "no-referrer";
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timeout);
      if (!window.VLibras?.Widget) return fail();
      resolve();
    };
    document.head.append(script);
  }).finally(() => {
    pending = null;
  });
  return pending;
}

let current;

function status(message) {
  const box =
    document.querySelector("#librasStatus") ||
    document.querySelector("#guideLibrasStatus") ||
    document.querySelector("#service");
  if (box) box.textContent = message;
}

export function stopLibras() {
  if (!current) return;
  const last = current;
  current = null;
  if (last.started) window.vlibras?.stop?.();
  status("");
}

function unavailable() {
  stopLibras();
  status(
    "VLibras indisponível. Verifique a conexão e tente novamente. O texto continua disponível.",
  );
}

window.addEventListener(
  "error",
  (event) => {
    if (
      event.target instanceof HTMLScriptElement &&
      event.target.src.startsWith(root + "/vlibras-plugin-app")
    ) {
      event.target.remove();
      if (current) unavailable();
    }
  },
  true,
);

// O widget v7 publica um novo objeto de estado a cada evento do player.
// Abrir o painel não indica que o avatar terminou de carregar ou de saudar.
async function waitForAvatar(request) {
  const limit = Date.now() + 120000;
  let opened = false;
  while (current === request) {
    const player = window.vlibras;
    if (player?.isOpen) opened = true;
    if (opened && !player?.isOpen) {
      stopLibras();
      return;
    }
    if (!navigator.onLine || player?.isBroken || Date.now() >= limit)
      throw Error();
    if (
      player?.isLoaded &&
      player.isOpen &&
      (player.isWelcomeFinished ||
        (player.isPlayingWelcome && player.status === "playing")) &&
      typeof player.translate === "function" &&
      typeof player.play === "function"
    ) {
      return player;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
}

export async function openLibras(place) {
  const transcript = document.querySelector("#transcript");
  if (transcript) transcript.open = true;
  if (!navigator.onLine) return unavailable();
  if (current?.pending && current.place === place) return;
  stopLibras();
  const request = (current = { place, pending: true, started: false });
  const text = place?.transcript || place?.summary;
  const label = place?.transcript ? "a história completa" : "o resumo";
  status("Carregando o avatar do VLibras…");
  try {
    await loadWidget();
    if (current !== request) return;
    new window.VLibras.Widget({ rootPath: root, position: "R" });
    const app = document.getElementById("vlibras-app-root");
    const loading = document.querySelector(
      'script[src^="' + root + '/vlibras-plugin-app"]',
    );
    if (app || !loading) window.VLibrasWidget?.open?.();
    if (!text) {
      status(
        "Abra um atrativo e toque em Libras para traduzir a história completa.",
      );
      current = null;
      return;
    }
    const player = await waitForAvatar(request);
    if (!player || current !== request) return;
    // Equivale a "Pular" na apresentação inicial, sem interromper a história.
    if (player.isPlayingWelcome && !player.isWelcomeFinished) player.stop?.();
    status("Traduzindo " + label + " para Libras…");
    // Separar tradução e reprodução permite descartar respostas de outra tela.
    const gloss = await player.translate(text);
    if (current !== request) return;
    if (!window.vlibras?.isOpen) return stopLibras();
    if (typeof gloss !== "string" || !gloss.trim()) throw Error();
    window.vlibras.play(gloss);
    request.started = true;
    request.pending = false;
    status(
      "O avatar recebeu " +
        label +
        ". Use os controles do VLibras para pausar ou repetir.",
    );
  } catch {
    if (current === request) unavailable();
  }
}
