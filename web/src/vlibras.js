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

function status(message) {
  const box =
    document.querySelector("#librasStatus") ||
    document.querySelector("#guideLibrasStatus");
  box.textContent = message;
}
function unavailable() {
  status(
    "VLibras indisponível. Verifique a conexão e toque em Libras para tentar novamente. O texto continua disponível.",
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
      unavailable();
    }
  },
  true,
);

export async function openLibras() {
  const transcript = document.querySelector("#transcript");
  if (transcript) transcript.open = true;
  if (!navigator.onLine) return unavailable();
  const screen = document.querySelector("main").firstElementChild;
  status("Carregando o VLibras…");
  try {
    await loadWidget();
    if (!screen?.isConnected) return;
    new window.VLibras.Widget({ rootPath: root, position: "R" });
    const widget = window.VLibrasWidget;
    // Algumas versões restauram o painel automaticamente.
    const app = document.getElementById("vlibras-app-root");
    const loading = document.querySelector(
      'script[src^="' + root + '/vlibras-plugin-app"]',
    );
    if (app || !loading) {
      widget?.open?.();
    }
    status(
      "Quando o avatar aparecer, toque em uma frase para traduzi-la. Se o painel estiver fechado, use o botão azul de Libras.",
    );
  } catch {
    if (screen?.isConnected) unavailable();
  }
}
