const links = new WeakMap();
export const linked = (audio) => links.get(audio);

export function linkPlayback(audio, track, avatar, onFailure, library) {
  const events = new AbortController();
  const { signal } = events;
  // A narração é contínua. O VLibras informa o avanço entre glosas.
  // Estimamos o custo de cada trecho com os clipes locais, incluindo
  // sobreposição das transições e tempo extra para soletrar nomes próprios.
  const words = track.map(cue => cue[2].trim().split(/\s+/));
  const bounds = [0];
  for(const row of words) bounds.push(bounds.at(-1)+row.length);
  const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
  let startIndex=0, speed=1, target=1, lastTune=0, sent=0;
  let positions=[], segments=[], work=[], duration=0;
  const tokens=words.flat();
  // Um único fator para a voz e os sinais preserva o alinhamento dos dois relógios.
  const tempo = .82;
  let requested=audio.playbackRate, pacing=1, goal=1, lastVoice=0;
  const originalPitch=audio.preservesPitch;
  audio.preservesPitch=true;
  function spell(k){
    const w=tokens[k];
    return w && !w.startsWith("[") && !Object.hasOwn(library?.durations||{},w);
  }
  // Antecipar a datilologia em vez de acelerar a mão durante o nome.
  function anticipate(k,lag){
    let pressure=0, spelling=false;
    for(let j=k;j<Math.min(tokens.length,k+12);j++){
      if(spell(j)) spelling=true;
      if(!spelling)continue;
      const secs=positions[j+1]-positions[k];
      if(secs>10)break;
      const demand=(work[j+1]-work[k])/2.87;
      pressure=Math.max(pressure,(demand-secs)/Math.max(3,secs));
    }
    const late=Math.max(0,lag-.24);
    goal=1-clamp(pressure*.61+late*.105,0,.205);
    if(lag<-.5)goal=Math.min(1,goal+(-lag-.5)*.17);
  }
  function voice(now){
    const elapsed=Math.min(.23,(now-lastVoice)/1000);
    if(elapsed<.16 || audio.paused)return;
    lastVoice=now;
    const limit=.104*elapsed;
    pacing+=clamp(goal-pacing,-limit,limit);
    const rate=requested*tempo*pacing;
    if(Math.abs(audio.playbackRate-rate)>.005)audio.playbackRate=rate;
  }
  function plan(){
    duration=Number.isFinite(audio.duration) ? audio.duration : track.at(-1)[0]+3.75;
    const lengths=library?.durations || {};
    const cost = word => {
      if (word.startsWith("[")) return .78;
      if (Object.hasOwn(lengths,word)) return Math.max(.47,lengths[word]-1.04);
      return .96*Math.max(1,word.replace(/[^À-ÖØ-Þa-zA-Z0-9]/g,"").length);
    };
    work=[0]; positions=[]; segments=[];
    words.forEach((row,i)=>{
      const begin=i ? track[i][0] : 0;
      const end=track[i+1]?.[0] ?? duration;
      const weights=row.map(cost);
      const sum=weights.reduce((a,b)=>a+b,0);
      let at=0;
      for(const weight of weights){
        positions.push(begin+(end-begin)*at/sum);
        segments.push(i);
        at+=weight;
        work.push(work.at(-1)+weight);
      }
    });
    positions.push(duration);
  }
  function forecast(k){
    const i=segments[k];
    const j=bounds[Math.min(i+2,track.length)];
    const base=(work[j]-work[bounds[i]])/Math.max(.25,positions[j]-positions[bounds[i]]);
    const next=Math.min(bounds.at(-1),k+6);
    const near=(work[next]-work[k])/Math.max(.25,positions[next]-positions[k]);
    return clamp(base*.56+near*.44,1.14,2.75);
  }
  function desired(k,lag){
    // Limite a recuperação em trechos densos para manter os sinais legíveis.
    const correction=Math.sign(lag)*Math.max(0,Math.abs(lag)-.14);
    const nearName=Array.from({length:9},(_,i)=>k+i).some(j=>spell(j)&&positions[j]-positions[k]<7);
    const lead=nearName ? .26 : 0;
    return tempo*clamp(requested*(forecast(k)+lead+clamp(correction*.44,-.91,.86)),.7,2.94);
  }
  function setSpeed(){
    plan();
    anticipate(bounds[startIndex],0);
    pacing=goal;
    audio.playbackRate=requested*tempo*pacing;
    speed=sent=target=desired(bounds[startIndex],0);
    lastTune=performance.now();
    avatar()?.setSpeed(speed);
  }
  function tune(progress,total){
    if(!Number.isFinite(audio.duration)||!total)return;
    if(duration!==audio.duration)plan();
    const offset=bounds[startIndex];
    const k=clamp(offset+Math.round((progress-1)*(bounds.at(-1)-offset)/total),offset,positions.length-2);
    const lag=audio.currentTime-positions[k];
    anticipate(k,lag);
    target=desired(k,lag);
  }
  function glide(){
    const now=performance.now(), dt=Math.min(.105,(now-lastTune)/1000);
    if(dt<.066)return;
    lastTune=now;
    voice(now);
    const step=.34*dt;
    speed+=clamp((target-speed)*(1-Math.exp(-dt/.58)),-step,step);
    if(Math.abs(speed-sent)>.012){
      sent=speed;
      avatar()?.setSpeed(sent);
    }
  }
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
  function begin() {
    if (signal.aborted || !ready || !control.playing || started) return;
    const player = avatar();
    if (!player) return;
    started = true;
    lastChange = performance.now();
    count = 0;
    startIndex = control.index;
    setSpeed();
    initialCounter = player.countGloss;
    control.message = "Preparando sinais…";
    player.play(track.slice(startIndex).map(cue => cue[2]).join(" "));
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
    control.message = "";
    audio.pause();
    if (started && !signsDone) avatar()?.pause();
    notify();
  }
  function resume() {
    if (control.playing) return;
    control.playing = true;
    control.message = "";
    if (finished) return seek(0);
    if (speechDone) control.message = "Concluindo sinais…";
    lastChange = performance.now();
    lastTune = performance.now();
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
        control.message = "";
        notify();
        startAudio();
      }
      if (progress !== count) {
        count = progress;
        tune(progress, total);
        lastChange = performance.now();
      }
      if (!audio.paused && !speechDone) glide();
    }
    if (
      !signsDone &&
      signing &&
      player.status === "idle" &&
      total &&
      progress >= total
    ) {
      signsDone = true;goal=1;
    }
    if (!signsDone && performance.now() - lastChange > 60000)
      return onFailure();
    const index = indexAt(audio.currentTime);
    if (signsDone && !audio.ended) voice(performance.now());
    if (index !== control.index && signing) {
      control.index = index;
      notify();
    }
    if (audio.ended && !speechDone) {
      speechDone = true;
      control.message = "Concluindo sinais…";
      notify();
    }
    if (speechDone && signsDone) {
      control.playing = false;
      control.message = "";
      finished = true;
      notify();
    }
  }
  const control = {
    playing: true,
    index: 0,
    total: track.length,
    message: "",
    pause,
    resume,
    seek,
    get nominalRate(){return requested},
    changeRate(value){
      requested=value;
      audio.playbackRate=value*tempo*pacing;
      const c=avatar()?.countGloss;
      if(signing && c?.max)tune(c.count,c.max);
    },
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
      audio.playbackRate=requested;
      audio.preservesPitch=originalPitch;
      notify();
    },
  };
  links.set(audio, control);
  const timer = setInterval(tick, 35);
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
