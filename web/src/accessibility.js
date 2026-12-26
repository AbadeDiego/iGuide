import { linked } from "./sync.js";
import { openLibras, stopLibras, warmLia } from "./vlibras.js";
import { get, put } from "./catalog.js";
import { descriptions } from "./descriptions.js";
import { cues } from "./cues.js";

const panel = document.querySelector("#accessPanel");
const preferences = {
  captions: get("iguide.captions", true) === true,
  largeText: get("iguide.largeText", false) === true,
};
let refresh = () => {};
let stopDescription = () => {};
let listeners;
let activePlayer;
let activePlace;

function updatePreferences() {
  document.documentElement.classList.toggle("largeText", accessEnabled && preferences.largeText);
  for (const button of document.querySelectorAll("[data-preference]")) {
    button.setAttribute(
      "aria-pressed",
      String(preferences[button.dataset.preference]),
    );
  }
  refresh();
}

const choice = document.querySelector("#accessChoice");
const accessButton = document.querySelector("#access");
let accessEnabled = false;
function chooseAccess(enabled) {
  accessEnabled = enabled;
  if (enabled) warmLia(activePlace);
  if (!enabled) {
    stopDescription();
    stopLibras();
    for (const id of ["voiceStatus","librasStatus","guideLibrasStatus"]) {
      const box = document.getElementById(id);
      if (box) box.textContent = "";
    }
  }
  panel.close();
  choice.close();
  document.documentElement.classList.toggle("accessOn", enabled);
  accessButton.setAttribute("aria-pressed", String(enabled));
  updatePreferences();
  accessButton.focus({preventScroll:true});
}
accessButton.setAttribute("aria-pressed","false");
accessButton.onclick = () => (accessEnabled ? panel : choice).showModal();
document.querySelector("#enableAccess").onclick = () => chooseAccess(true);
document.querySelector("#skipAccess").onclick = () => chooseAccess(false);
document.querySelector("#disableAccess").onclick = () => chooseAccess(false);
choice.addEventListener("cancel",event=>{event.preventDefault();chooseAccess(false)});
window.addEventListener("pageshow",()=>{if(!accessEnabled&&!choice.open)choice.showModal()},{once:true});
panel.querySelector("button").onclick = () => panel.close();
document.addEventListener("click", (e) => {
  const target = e.target.closest("[data-preference]");
  if (target) {
    const key = target.dataset.preference;
    preferences[key] = !preferences[key];
    put("iguide." + key, preferences[key]);
    updatePreferences();
  }
});

document.addEventListener("click", (event) => {
  if (!accessEnabled || !event.target.closest(".librasLink")) return;
  panel.close();
  if (!activePlace) {
    const hint = document.querySelector("#guideLibrasStatus");
    hint.textContent =
      "Abra um atrativo em Conhecer e toque em Libras para traduzir a história.";
    hint.scrollIntoView({ block: "center" });
    return;
  }
  if (!document.querySelector("#signDock:not([hidden])")) {
    activePlayer?.pause();
    stopDescription();
  }
  openLibras(activePlace, activePlayer);
});
window.addEventListener("pagehide", () => {
  stopDescription();
  stopLibras();
});
updatePreferences();

export function clearAccess(place) {
  listeners?.abort();
  stopDescription();
  stopLibras();
  activePlayer = null;
  activePlace = place;
  if (accessEnabled && place) warmLia(place);
  refresh = stopDescription = () => {};
  document.querySelector("#guideLibrasStatus").textContent = "";
}

// O relógio do áudio também acompanha pausas, saltos e mudanças de velocidade.
export function captionPlayer(audio, currentPlace, box) {
  activePlayer = audio;
  listeners = new AbortController();
  const { signal } = listeners;
  refresh = () => {
    const id = currentPlace()?.id;
    const time = audio.currentTime;
    const link = linked(audio);
    let text = "";
    if (
      accessEnabled && preferences.captions &&
      !audio.hasAttribute("data-describing") &&
      audio.hasAttribute("src") &&
      !audio.error &&
      (link ? !link.ended : !audio.ended && (!audio.paused || time > 0))
    ) {
      const track = cues[id] || [];
      if (link) text = track[link.index][1];
      else
        for (const [start, line] of track) {
          if (start > time) break;
          text = line;
        }
    }
    if (box.textContent !== text) box.textContent = text;
    box.hidden = !text;
  };
  for (const event of [
    "guidechange",
    "play",
    "timeupdate",
    "seeking",
    "seeked",
    "ended",
    "emptied",
    "error",
  ]) {
    audio.addEventListener(event, refresh, { signal });
  }
  updatePreferences();
}

export function describePhoto(player, place) {
  const button = document.querySelector("#describe");
  const text = document.querySelector("#photoText");
  const status = document.querySelector("#voiceStatus");
  text.textContent = descriptions[place.id];
  let utterance;
  function fallback() {
    text.closest("details").open = true;
    status.textContent =
      "Voz indisponível neste dispositivo. A descrição em texto está aberta abaixo.";
  }
  function reset() {
    utterance = null;
    player.removeAttribute("data-describing");
    refresh();
    button.textContent = "Audiodescrição";
    status.textContent = "";
  }
  stopDescription = () => {
    if (!utterance) return;
    reset();
    window.speechSynthesis.cancel();
  };
  player.addEventListener(
    "guidechange",
    () => {
      if (linked(player)?.playing) stopDescription();
    },
    { signal: listeners.signal },
  );
  player.addEventListener("play", () => stopDescription(), {
    signal: listeners.signal,
  });
  button.onclick = () => {
    if (utterance) return stopDescription();
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance)
      return fallback();
    linked(player)?.pause();
    player.pause();
    const line = new SpeechSynthesisUtterance(text.textContent);
    line.lang = "pt-BR";
    line.rate = 0.95;
    utterance = line;
    player.setAttribute("data-describing", "");
    refresh();
    line.onend = () => {
      if (utterance === line) reset();
    };
    line.onerror = () => {
      if (utterance !== line) return;
      reset();
      fallback();
    };
    button.textContent = "Parar descrição";
    status.textContent = "Descrição da imagem por voz sintetizada.";
    try {
      window.speechSynthesis.speak(line);
    } catch {
      reset();
      fallback();
    }
  };
}
