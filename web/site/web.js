// Version hébergée : position GPS (dans app.js), installation sur l'écran d'accueil, mode hors ligne.
(()=>{
const $=i=>document.getElementById(i);let tt=0;
function toast(t,b,f){clearTimeout(tt);const e=$("toast");e.replaceChildren(Object.assign(document.createElement("span"),{textContent:t}));if(b){const k=Object.assign(document.createElement("button"),{type:"button",className:"go",textContent:b});k.onclick=f;e.append(k)}e.hidden=false;e.onclick=()=>e.hidden=true;if(!b)tt=setTimeout(()=>e.hidden=true,6000)}
window.WEB={toast};
const pose=matchMedia("(display-mode:standalone)").matches||navigator.standalone===true,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform=="MacIntel"&&navigator.maxTouchPoints>1,tel=ios||/Android/.test(navigator.userAgent);
let invite=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();invite=e;carte()});
addEventListener("appinstalled",()=>{invite=null;$("garde").hidden=true;toast("Ciel ouvert est installé.")});
function carte(){if(pose||!(tel||invite))return;$("garde").hidden=false;$("gardeB").hidden=!invite;
  $("gardeP").textContent=invite?"Une icône sur l'écran d'accueil, le plein écran, et tout marche même sans réseau.":ios?"Dans Safari, touche Partager, puis « Sur l'écran d'accueil ». Tu l'ouvres ensuite comme une appli, même sans réseau.":"Ouvre le menu du navigateur, puis « Ajouter à l'écran d'accueil ». Tu l'ouvres ensuite comme une appli, même sans réseau."}
addEventListener("DOMContentLoaded",()=>{carte();$("gardeB").onclick=async()=>{const i=invite;if(!i)return;invite=null;i.prompt();await i.userChoice;$("gardeB").hidden=true}});
if("serviceWorker"in navigator)addEventListener("load",async()=>{
  try{
    const avant=!!navigator.serviceWorker.controller,r=await navigator.serviceWorker.register("sw.js",{updateViaCache:"none"});let relance=0;
    const dire=w=>{if(w&&avant)toast("Une nouvelle version est prête.","Mettre à jour",()=>{relance=1;w.postMessage("go")})};
    if(r.waiting)dire(r.waiting);
    r.addEventListener("updatefound",()=>{const w=r.installing;w?.addEventListener("statechange",()=>{if(w.state=="installed")avant?dire(w):toast("Prêt pour le hors ligne : l'appli marchera même sans réseau.")})});
    navigator.serviceWorker.addEventListener("controllerchange",()=>{if(relance)location.reload()});
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)r.update().catch(()=>{})});
    navigator.storage?.persist?.().catch(()=>{});
  }catch{}
});
})();
