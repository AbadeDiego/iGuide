// O MP3 e o avatar têm relógios independentes. Cada par de trechos inicia
// junto e só avança quando os dois terminam. "playing" representa a intenção
// do ouvinte, inclusive enquanto o áudio aguarda a conclusão de um sinal.
const links = new WeakMap();
export const linked = (audio) => links.get(audio);

export function linkPlayback(audio, track, avatar, onFailure) {
  const events = new AbortController();
  const { signal } = events;
  let ready = false,
    started = false,
    signing = false;
  let speechDone = false,
    signsDone = false,
    finished = false;
  let lastChange = 0,
    count = 0,
    loading = false;
  let revision = 0,
    initialCounter,
    seekTimer;

  function notify() {
    audio.dispatchEvent(new Event("guidechange"));
  }
  function indexAt(time) {
    return Math.max(
      0,
      track.findLastIndex(([start]) => start <= time),
    );
  }
  function startAudio() {
    if (!control.playing || speechDone || !audio.paused || loading) return;
    const token = revision;
    loading = true;
    audio
      .play()
      .catch((err) => {
        if (token !== revision || signal.aborted || err.name === "AbortError")
          return;
        pause();
        control.message = "Toque em reproduzir para continuar.";
        notify();
      })
      .finally(() => {
        if (token === revision) loading = false;
      });
  }
  function setSpeed() {
    if (ready) avatar()?.setSpeed?.(audio.playbackRate);
  }
  function begin() {
    if (signal.aborted || !ready || !control.playing || started) return;
    const player = avatar();
    if (!player) return;
    started = true;
    lastChange = performance.now();
    count = 0;
    setSpeed();
    initialCounter = player.countGloss;
    player.play(track[control.index][2]);
    notify();
  }
  function reset() {
    ++revision;
    loading = started = signing = speechDone = signsDone = finished = false;
    control.message = "";
  }
  function pause() {
    if (!control.playing) return;
    control.playing = false;
    audio.pause();
    if (started && !signsDone) avatar()?.pause();
    notify();
  }
  function resume() {
    if (control.playing) return;
    control.playing = true;
    control.message = "";
    if (finished) return seek(0);
    lastChange = performance.now();
    if (started && !signsDone) avatar()?.play();
    if (signing || signsDone) startAudio();
    begin();
    notify();
  }
  function seek(time) {
    audio.pause();
    if (started) avatar()?.stop();
    reset();
    control.index = indexAt(time);
    // O widget não permite iniciar no meio de um gesto.
    audio.currentTime = control.index ? track[control.index][0] : 0;
    // Arrastar a barra pode gerar dezenas de eventos antes de soltar.
    clearTimeout(seekTimer);
    if (ready && control.playing) seekTimer = setTimeout(begin, 140);
    notify();
  }
  function tick() {
    if (signal.aborted || !ready) return;
    const player = avatar();
    if (!player || player.isBroken) return onFailure();
    if (!control.playing) {
      if (started && !signsDone && player.status === "playing") player.pause();
      return;
    }
    if (!started) return;
    const progress = Number(player.countGloss?.count || 0);
    const total = Number(player.countGloss?.max || 0);
    // O widget pode exibir o contador anterior até carregar o próximo trecho.
    const updated = initialCounter !== player.countGloss;
    if (
      updated &&
      player.status === "playing" &&
      total &&
      progress > 0 &&
      !signsDone
    ) {
      if (!signing) {
        signing = true;
        startAudio();
      }
      if (progress !== count) {
        count = progress;
        lastChange = performance.now();
      }
    }
    if (
      !signsDone &&
      signing &&
      player.status === "idle" &&
      total &&
      progress >= total
    ) {
      signsDone = true;
      startAudio();
    }
    if (!signsDone && performance.now() - lastChange > 60000)
      return onFailure();
    const end = track[control.index + 1]?.[0] ?? audio.duration;
    if (
      !speechDone &&
      (audio.ended || audio.currentTime >= end - 0.035 * audio.playbackRate)
    ) {
      speechDone = true;
      audio.pause();
    }
    if (!speechDone || !signsDone) return;
    if (control.index + 1 === track.length) {
      control.playing = false;
      finished = true;
      audio.currentTime = audio.duration;
      notify();
      return;
    }
    reset();
    control.index++;
    begin();
  }
  const control = {
    playing: true,
    index: 0,
    total: track.length,
    message: "",
    pause,
    resume,
    seek,
    get ended() {
      return finished;
    },
    ready() {
      ready = true;
      begin();
    },
    dispose() {
      if (signal.aborted) return;
      pause();
      events.abort();
      clearTimeout(seekTimer);
      clearInterval(timer);
      links.delete(audio);
      notify();
    },
  };
  links.set(audio, control);
  const timer = setInterval(tick, 35);
  audio.addEventListener("ratechange", setSpeed, { signal });
  audio.addEventListener("error", onFailure, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) pause();
    },
    { signal },
  );
  seek(audio.ended ? 0 : audio.currentTime);
  return control;
}
