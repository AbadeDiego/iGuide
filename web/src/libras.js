import { openLibras, stopLibras } from "./vlibras.js";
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
  let place;
  document.addEventListener(
    "click",
    (event) => {
      if (event.target !== activate) return;
      event.stopPropagation();
      openLibras(place);
    },
    true,
  );
  function show() {
    place = cached.find((p) => p.id === location.hash.slice(1)) || cached[0];
    stopLibras();
    service.textContent = "";
    activate.textContent = place.transcript
      ? "Traduzir história completa"
      : "Traduzir resumo";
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
