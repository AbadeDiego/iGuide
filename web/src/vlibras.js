import { linkPlayback } from "./sync.js";
import { cues } from "./cues.js";
import { get, put } from "./catalog.js";
// VLibras local. Modelo Lia adaptado sobre Hosana. Motor e sinais do VLibras.
// O pacote local é solicitado apenas ao ativar Libras.
let current;
let library;
function status(text) {
  const label = document.querySelector('#librasStatus') || document.querySelector('#guideLibrasStatus');
  if (label) label.textContent = text;
  const transcript = document.querySelector("#transcript");
  if (text && transcript) transcript.open = true;
}
export function stopLibras() {
  const last = current;
  if (!last) return;
  current = null;
  last.link?.dispose();
  last.abort.abort();
  clearTimeout(last.timeout);
  last.urls.forEach(url => URL.revokeObjectURL(url));
  last.dock.replaceChildren();
  last.dock.hidden = true;
  last.dock.classList.remove("loading");
  last.trigger?.setAttribute("aria-expanded","false");
  status("");
}
export async function openLibras(place, audio) {
  if (current) return stopLibras();
  const dock = document.getElementById("signDock");
  if (!dock || !place) return status("Abra um atrativo em Conhecer e toque em Libras.");
  const trigger = document.querySelector('main .librasLink');
  trigger?.setAttribute("aria-expanded","true");
  const abort = new AbortController();
  const session = current = {dock,trigger,abort,urls:new Map()};
  const frame = document.createElement("iframe");
  frame.title = "VLibras · Tradução em Língua Brasileira de Sinais";
  const toolbar = document.createElement("div");
  toolbar.className = "localTools";
  toolbar.innerHTML = '<strong>iGuide</strong><select aria-label="Personagem de Libras" disabled><option value="hosana">Lia</option><option value="icaro">Ícaro</option><option value="guga">Guga</option></select><button type="button" aria-label="Fechar Libras">×</button>';
  toolbar.querySelector("button").onclick = () => {stopLibras();trigger?.focus()};
  const selection = toolbar.querySelector("select");
  const quality = document.createElement("select");
  quality.setAttribute("aria-label","Qualidade do avatar");
  quality.innerHTML = '<option value="low">Leve</option><option value="high">Nítido</option>';
  quality.value = get("iguide.render", "low")==="high" ? "high":"low";
  toolbar.insertBefore(quality,selection.nextSibling);
  const chosen = get("iguide.lia.avatar","hosana");
  if (["icaro","hosana","guga"].includes(chosen)) selection.value = chosen;
  const progress = document.createElement("div");
  progress.className="localLoad";
  progress.setAttribute("role","status");
  progress.textContent="Preparando o avatar…";
  dock.hidden=false;
  dock.classList.add("loading");
  const loaded=new Promise((resolve,reject)=>{
    frame.onload=resolve;
    frame.onerror=reject;
    frame.src="/lia.html";
  });
  dock.append(toolbar,frame,progress);
  try {
    const signal=abort.signal;
    const timeout=setTimeout(()=>abort.abort(),120000);
    session.timeout=timeout;
    const payload=library || fetch("/lia.json",{signal}).then(response=>{
      if(!response.ok) throw Error("Lia");
      return response.json();
    });
    const [,bundle]=await Promise.all([loaded,payload]);
    clearTimeout(timeout);
    if(current!==session)return;
    library=bundle;
  } catch {
    if(current===session){
      stopLibras();
      status("Lia indisponível. Verifique a conexão e tente novamente.");
    }
    return;
  }
  const doc = frame.contentDocument, view = frame.contentWindow;
  dock.dispatchEvent(new CustomEvent("guideframe",{bubbles:true,detail:{doc,signal:abort.signal}}));
  const track = cues[place.id];
  doc.documentElement.lang="pt-BR";
  doc.title="VLibras";
  const fail = (message) => {
    if (current!==session) return;
    stopLibras();
    status(typeof message==="string" ? message : "Não foi possível iniciar a tradução. Feche outras abas e tente novamente. O texto está disponível abaixo.");
  };
  if (audio && track) session.link = linkPlayback(audio,track,()=>view.vlibras,fail,library);
  session.timeout = setTimeout(()=>fail("O avatar demorou a iniciar. Verifique a aceleração gráfica e tente novamente."),120000);
  requestAnimationFrame(()=>{
    if(current!==session)return;
    const box=dock.getBoundingClientRect();
    if(box.bottom>innerHeight-85 && !dock.closest(".cinema"))
      dock.scrollIntoView({block:"center",behavior:"instant"});
    setTimeout(start,40);
  });
  function start(){
    if(current!==session)return;
    try {
      if(!view.WebAssembly || !doc.createElement("canvas").getContext("webgl"))
        return fail("O avatar precisa de WebGL e WebAssembly. Abra o arquivo no Chrome ou Edge com a aceleração gráfica ativada.");
      const {assets, signs, summaries} = library;
      function file(key, data, type="application/octet-stream") {
        if(!session.urls.has(key)) {
          const raw = atob(data || "");
          const bytes = new Uint8Array(raw.length);
          for(let i=0;i<bytes.length;i++) bytes[i]=raw.charCodeAt(i);
          session.urls.set(key,URL.createObjectURL(new Blob([bytes],{type})));
        }
        return session.urls.get(key);
      }
      const sheet=doc.createElement("style");
      sheet.textContent="body{margin:0;background:#fff;overflow:hidden}#scene{position:absolute;left:50%;top:50%;transform-origin:center}canvas{width:100%!important;height:100%!important}";
      doc.head.append(sheet);
      doc.body.innerHTML='<div id="scene"></div>';
      const scene = doc.getElementById("scene");
      function fit() {
        const high = quality.value === "high";
        const height = Math.max(1,Math.min(view.innerHeight,view.innerWidth*1.55));
        const pixels = Math.min(high ? 900 : 430, height * (high ? 1.6 : 1));
        scene.style.height = Math.round(pixels)+"px";
        scene.style.width = Math.round(pixels * Math.min(1.24,view.innerWidth/height))+"px";
        scene.style.transform = "translate(-50%,-50%) scale("+(height/pixels)+")";
      }
      quality.onchange=()=>{fit();put("iguide.render",quality.value)};
      view.addEventListener("resize",fit,{signal:abort.signal});
      fit();
      const loader=doc.createElement("script");
      // Preparar um lote pequeno por vez, antes do primeiro gesto. O leitor
      // de sinais abaixo continua disponível se a carga antecipada não terminar.
      const order=track ? track.map(c=>c[2]).join(" ") : summaries[place.id] || "";
      const queue=[...new Set(order.trim().split(/\s+/))].filter(word=>Object.hasOwn(signs,word));
      let cursor=0;
      function prepare(){
        if(current!==session||abort.signal.aborted||view.vlibras?.isLoaded)return;
        const limit=performance.now()+3;
        while(cursor<queue.length && performance.now()<limit){
          const word=queue[cursor++];
          file("sign/"+word,signs[word]);
        }
        if(cursor<queue.length) view.setTimeout(prepare,18);
      }
      view.setTimeout(prepare,0);
      loader.src=file("loader",assets["unity-loader.js"],"text/javascript");
      loader.onerror=()=>fail("O navegador bloqueou o motor local do VLibras. Abra o HTML baixado diretamente no Chrome ou Edge.");
      view.addEventListener("error",()=>fail(),{signal:abort.signal});
      const base="https://dicionario2.vlibras.gov.br/2018.3.1/WEBGL/";
      // O Unity usa XMLHttpRequest para consultar o dicionário. Apenas o iframe do
      // avatar resolve os sinais localmente. Sinais ausentes usam a soletração do motor.
      const open=view.XMLHttpRequest.prototype.open;
      view.XMLHttpRequest.prototype.open=function(method,url,...rest){
        if(typeof url==="string" && url.startsWith(base)){
          const word=decodeURIComponent(url.slice(base.length).split("?")[0]);
          url=file("sign/"+word,signs[word]);
        }
        return open.call(this,method,url,...rest);
      };
      loader.onload=()=>{
        if(current!==session)return;
        try {
          const game=view.UnityLoader.instantiate("scene",file("build",assets["playerweb.json"],"application/json"),{
            compatibilityCheck:(_,ok)=>ok(),
            onProgress:(_,n)=>{progress.textContent=n>=1?"Iniciando o avatar…":"Carregando VLibras · "+Math.round(100*n)+"%"}
          });
          game.Module.resolveBuildUrl=path=>{
            const id=path.split("?")[0];
            return assets[id]?file(id,assets[id]):path;
          };
          const send=(method,value)=>{
            if(current===session)game.SendMessage("PlayerManager",method,value);
          };
          const player=view.vlibras={
            status:"idle",countGloss:{count:0,max:0},isLoaded:false,
            play(gloss){if(gloss)send("playNow",gloss);else send("setPauseState",0)},
            pause(){send("setPauseState",1)},
            stop(){send("stopAll")},
            setSpeed(rate){send("setSlider",rate)}
          };
          const summary=summaries[place.id];
          let control;
          if(!session.link){
            control=document.createElement("button");
            control.type="button";control.textContent="Pausar";
            control.onclick=()=>{
              if(player.status==="playing")player.pause();
              else if(player.status==="paused")player.play();
              else player.play(summary);
            };
            toolbar.insertBefore(control,selection);
            control.disabled=true;
          }
          view.onPlayingStateChange=(playing,paused,_,loading)=>{
            if(paused==="True")player.status="paused";
            else if(playing==="True")player.status="playing";
            else if(loading!=="True")player.status="idle";
            if(control)control.textContent=player.status==="paused"?"Retomar":player.status==="playing"?"Pausar":"Repetir";
          };
          view.CounterGloss=(count,max)=>{player.countGloss={count:Number(count),max:Number(max)}};
          view.GetAvatar=view.FinishWelcome=()=>{};
          view.onLoadPlayer=()=>{
            if(current!==session||player.isLoaded)return;
            player.isLoaded=true;
            send("setBaseUrl",base);
            setTimeout(()=>{
              if(current!==session)return;
              clearTimeout(session.timeout);
              send("Change",selection.value);
              send("setSubtitlesState",0);
              selection.disabled=false;
              selection.onchange=()=>{send("Change",selection.value);put("iguide.lia.avatar",selection.value)};
              doc.querySelector("canvas")?.addEventListener("webglcontextlost",()=>fail("O navegador interrompeu o motor 3D. Toque em Libras para reiniciar."),{once:true});
              dock.classList.remove("loading");
              progress.remove();
              if(session.link)session.link.ready();
              else if(summary){control.disabled=false;player.play(summary)}
              else fail("Esta ficha não tem tradução preparada.");
            },500);
          };
        } catch {fail()}
      };
      doc.head.append(loader);
    } catch {fail()}
  }
}
