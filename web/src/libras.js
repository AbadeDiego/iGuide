import { catalog, get } from "./catalog.js";
import { descriptions } from "./descriptions.js";
const select = document.querySelector("#place");
const article = document.querySelector("article");
const service = document.querySelector("#service");
const activate = document.querySelector("#activate");
document.documentElement.classList.toggle(
  "largeText",
  get("iguide.largeText", false) === true,
);

function add(tag, text) {
  if (!text) return;
  const node = document.createElement(tag);
  node.textContent = text;
  article.append(node);
}
try {
  const { cached } = await catalog();
  for (const place of cached) select.add(new Option(place.name, place.id));
  function show() {
    const place =
      cached.find((p) => p.id === location.hash.slice(1)) || cached[0];
    select.value = place.id;
    document.querySelector("#back").href = "/#local/" + place.id;
    article.replaceChildren();
    add("h2", place.name);
    add("p", place.summary);
    if (descriptions[place.id]) {
      add("h3", "Descrição da imagem");
      add("p", descriptions[place.id]);
    }
    if (place.transcript) {
      add("h3", place.title);
      for (const sentence of place.transcript.split(/(?<=[.?!])\s+/))
        add("p", sentence);
    }
    if (place.curiosity) {
      add("h3", "Você sabia?");
      add("p", place.curiosity);
    }
  }
  select.onchange = () => (location.hash = select.value);
  window.addEventListener("hashchange", show);
  show();
} catch {
  service.textContent =
    "Não foi possível abrir o catálogo. Reconecte-se e recarregue a página.";
  activate.disabled = true;
}

const root = "https://vlibras.gov.br/app";
function failed() {
  service.textContent =
    "O VLibras está indisponível. Confira a conexão ou leia o texto abaixo.";
  activate.hidden = false;
  activate.disabled = false;
  activate.textContent = "Tentar novamente";
  activate.onclick = () => location.reload();
}
activate.onclick = () => {
  if (!navigator.onLine) return failed();
  activate.disabled = true;
  service.textContent = "Carregando o VLibras…";
  const script = document.createElement("script");
  const timer = setTimeout(() => {
    script.remove();
    failed();
  }, 15000);
  script.src = root + "/vlibras-plugin.js";
  script.onerror = () => {
    clearTimeout(timer);
    failed();
  };
  script.onload = () => {
    clearTimeout(timer);
    try {
      new window.VLibras.Widget(root);
      activate.hidden = true;
      service.textContent =
        "Toque no botão azul de Libras à direita. Quando o avatar aparecer, selecione uma frase abaixo.";
    } catch {
      failed();
    }
  };
  document.body.append(script);
};
window.addEventListener(
  "error",
  (event) => {
    if (
      event.target instanceof HTMLScriptElement &&
      event.target.src.startsWith(root + "/vlibras-plugin-app")
    )
      failed();
  },
  true,
);
