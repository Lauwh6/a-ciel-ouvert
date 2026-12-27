// Version hébergée : scores partagés entre appareils et notifications (service dans serveur/).
(()=>{
const $=i=>document.getElementById(i),W=window.WEB,JOUR=864e5,HEURE="17\u00a0h\u00a030";let A=null;
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");
const cle=n=>String(n).normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const joli=c=>c.slice(0,4)+"\u00a0"+c.slice(4),net=v=>v.toUpperCase().replace(/[^A-Z0-9]/g,"");
const etat=()=>{const n=A.load("nuage",{});if(!n.dev){n.dev=rid();A.poser("nuage",n)}return n},range=x=>{const n={...etat(),...x};A.poser("nuage",n);return n};
async function api(quoi,b){
  const n=etat(),r=await fetch("api/"+quoi,b?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:n.code,dev:n.dev,...b}),signal:AbortSignal.timeout?.(15000)}:{signal:AbortSignal.timeout?.(15000)});
  if(!/json/.test(r.headers.get("Content-Type")||""))throw{panne:1};const o=await r.json();if(!r.ok)throw{s:r.status,e:o.erreur};return o}
const souci=x=>navigator.onLine===false?"Pas de réseau. Réessaie une fois connecté.":x?.e=="complet"?"Ce code relie déjà trop d'appareils.":x?.e=="code"?"Ce code n'existe pas. Vérifie-le sur l'autre appareil.":"Le service ne répond pas. Réessaie dans un moment.";

/* ---------- scores ---------- */
let enCours=null,tard=0,der=0;
function envoi(){return A.profs().map(p=>{
  const z=p==A.prof()?A.qz():A.load("qz",{},p),a=A.load("aut",{},p);if(!a.s){a.s=rid();A.poser("aut",a,p)}
  const h={...z.h};if(z.jour)h[z.jour.d]??=z.jour.n;const w=z.sem?.w||"";
  return{n:p.n,anc:a.k||"",src:a.s,xp:Math.max(0,(z.xp||0)-(a.x||0)),sem:{w,x:Math.max(0,(z.sem?.x||0)-(a.w==w?a.sx||0:0))},h:Object.fromEntries(Object.entries(h).sort().slice(-60)),best:A.load("best",{},p)}})}
function applique(r,env){
  const P=A.profs(),avant=P.slice(),auj=A.ymd(Date.now()),n=etat();let ch=0,sans=(n.sans||[]).filter(k=>!P.some(p=>cle(p.n)==k));
  for(const m of r.membres){
    const i=r.tes.indexOf(m.k),moi=env[i];let p=avant[i];
    if(!p){if(sans.includes(m.k)||P.length>=12)continue;p=P.find(q=>cle(q.n)==m.k)||A.ajoute(m.n);ch=1}
    else if(!A.profs().includes(p))continue;
    else if(cle(p.n)!=m.k){A.renomme(p,m.n);ch=1}
    const actif=p==A.prof(),z=actif?A.qz():{ok:{},miss:{},xp:0,...A.load("qz",{},p)},a=A.load("aut",{},p),z0=JSON.stringify(z),w=m.sem.w;
    const mien=Math.max(0,(z.xp||0)-(a.x||0)),x=Math.max(0,m.xp-(moi?.xp||0)),msem=z.sem?.w==w?Math.max(0,z.sem.x-(a.w==w?a.sx||0:0)):0,sx=Math.max(0,m.sem.x-(moi?.sem.w==w?moi.sem.x:0));
    A.poser("aut",{s:a.s||rid(),k:m.k,x,w,sx},p);z.xp=mien+x;if(w&&!(z.sem?.w>w))z.sem={w,x:msem+sx};z.h={...z.h,...m.h};
    const t=m.h[auj];if(t!=null&&(z.jour?.d!=auj||z.jour.n!=t)){let s=1,d=auj;while(m.h[d=A.addDays(d,-1)]!=null)s++;if(z.jour?.d==A.addDays(auj,-1))s=Math.max(s,(z.jour.s||0)+1);z.jour={d:auj,n:t,s};if(z.cours?.d==auj)delete z.cours}
    if(JSON.stringify(z)!=z0){A.poser("qz",z,p);ch=1}
    const b0=A.load("best",{},p),b={...b0};for(const k in m.best)b[k]=Math.max(b[k]??0,m.best[k]);if(JSON.stringify(b)!=JSON.stringify(b0)){A.poser("best",b,p);ch=1}}
  if(n.app!=r.appareils)ch=1;range({app:r.appareils,vu:Date.now(),sans});return ch}
async function sync(){ // une seule à la fois ; un changement pendant l'envoi en relance une
  clearTimeout(tard);tard=0;if(!etat().code)return 0;if(enCours){await enCours.catch(()=>{});return der&&Date.now()-der<1500?1:sync()}
  const code=etat().code,env=envoi();
  enCours=(async()=>{try{const r=await api("sync",{profils:env});if(etat().code!=code)return 0;der=Date.now();if(applique(r,env))A.redessine();if($("lien").open)dessineLien();return 1}
    catch(e){if(e?.e=="code"&&etat().code==code){range({code:null,app:0});A.poser("abo",null);A.redessine()}return 0}})();
  try{return await enCours}finally{enCours=null}}
W.bouge=k=>{if(!A||!etat().code)return;const d=k=="best"?500:20000;if(tard&&d>500)return;clearTimeout(tard);tard=setTimeout(sync,d)};
W.oublie=n=>{const e=etat();if(e.code)range({sans:[...(e.sans||[]),cle(n)]})};
W.pied=()=>{const n=A?etat():{};return`<p class="note relie">${n.code&&n.app>1?`Scores partagés entre ${n.app} appareils.`:n.code?"Pas encore d'autre appareil relié.":"Scores des parties jouées sur cet appareil."} <button type="button" data-lien="1">${n.code?"Voir le code":"Relier un autre appareil"}</button></p>`};
async function creer(){if(!etat().code){const{code}=await api("nouveau",{});range({code,app:1,sans:[]})}await sync()}

/* ---------- relier deux appareils ---------- */
let sur=0;
function dessineLien(){
  const n=etat(),oui=!!n.code;$("liNon").hidden=oui;$("liOui").hidden=!oui;sur=0;$("liQ").textContent="Ne plus relier cet appareil";
  if(oui){$("liC").textContent=joli(n.code);$("liC").setAttribute("aria-label",[...n.code].join(" "));$("liE").textContent=n.app>1?`${n.app} appareils reliés${n.vu?`, scores à jour à ${A.hm(n.vu)}`:""}.`:"En attente d'un autre appareil."}}
W.lien=code=>{dessineLien();$("liM").textContent="";if(!$("lien").open)$("lien").showModal();const recu=code&&!etat().code;$("liNon").classList.toggle("recu",!!recu);$("liR").classList.toggle("go",!!recu);if(recu){$("liI").value=joli(code);$("liR").focus()}else if(etat().code)sync()};
async function occupe(b,m,f){if(b.getAttribute("aria-busy"))return;b.setAttribute("aria-busy","true");m.textContent="";try{await f()}catch(e){m.textContent=typeof e=="string"?e:souci(e)}b.removeAttribute("aria-busy")}
async function rejoindre(c){
  c=net(c);if(!/^[2-9A-HJKMNP-TV-Z]{8}$/.test(c))throw"Un code compte huit lettres et chiffres.";const n=etat();if(c==n.code)return;
  const env=envoi(),r=await api("sync",{code:c,profils:env}); // le nouveau code répond avant qu'on quitte l'ancien
  if(n.code)await api("quitter",{}).catch(()=>{});range({code:c,sans:[]});applique(r,env);A.redessine();if(A.load("abo",null))await abonner().catch(()=>{});dessineLien();W.toast("Appareil relié. Les scores se retrouvent.")}
function brancheLien(){
  $("liN").onclick=e=>occupe(e.currentTarget,$("liM"),async()=>{await creer();dessineLien();A.redessine();$("liP").focus()});
  $("liF").onsubmit=e=>{e.preventDefault();occupe($("liR"),$("liM"),()=>rejoindre($("liI").value))};
  $("liP").onclick=async()=>{const c=etat().code,url=location.origin+location.pathname+"#duo="+c,text=`Relie ton appareil à Ciel ouvert avec le code ${joli(c)}`;
    if(navigator.share)try{await navigator.share({text,url});return}catch(e){if(e.name=="AbortError")return}
    try{await navigator.clipboard.writeText(text+" : "+url);$("liM").textContent="Copié. Colle-le dans un message."}catch{$("liM").textContent="Partage impossible ici : recopie le code sur l'autre appareil."}};
  $("liQ").onclick=e=>{if(!sur){sur=1;e.currentTarget.textContent=A.load("abo",null)?"Confirmer, et arrêter les notifications":"Confirmer : ne plus relier";return}
    occupe(e.currentTarget,$("liM"),async()=>{await sync();await api("quitter",{});await desabonne();range({code:null,app:0});dessineLien();A.redessine();carte();$("liM").textContent="C'est fait. Tes scores restent sur cet appareil."})};
  $("liX").onclick=()=>$("lien").close()}

/* ---------- notifications ---------- */
const CHOIX=["ciel","rdv","duel"],ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform=="MacIntel"&&navigator.maxTouchPoints>1,pose=matchMedia("(display-mode:standalone)").matches||navigator.standalone===true;
const peut=()=>"serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window;
let choix=null;
function dessineNotif(){
  const ab=A.load("abo",null),P=A.profs();choix??=ab?{qui:ab.qui,pref:{...ab.pref}}:{qui:A.prof().id,pref:{ciel:1,rdv:1,duel:1}};if(!P.some(p=>p.id==choix.qui))choix.qui=A.prof().id;
  const non=!peut()?ios&&!pose?"Sur iPhone et iPad, l'appli doit d'abord être sur l'écran d'accueil. Dans Safari, touche Partager, puis « Sur l'écran d'accueil », et rouvre-la depuis son icône.":"Ce navigateur ne sait pas recevoir de notifications. Essaie avec Chrome, Edge, Firefox ou Safari.":Notification.permission=="denied"?"Les notifications sont bloquées pour cette appli. Autorise-les dans les réglages de l'appareil ou du navigateur, puis reviens ici.":"";
  $("noNon").textContent=non;$("noNon").hidden=!non;$("noF").hidden=!!non;
  $("noQ").hidden=P.length<2;$("noS").innerHTML=P.map(p=>`<button type="button" data-id="${A.esc(p.id)}" aria-pressed="${p.id==choix.qui}">${A.esc(p.n)}</button>`).join("");
  for(const k of CHOIX)$("no_"+k).checked=!!choix.pref[k];$("no_duel").closest("label").hidden=P.length<2;
  $("noB").hidden=!!ab;$("noT").hidden=$("noA").hidden=!ab}
W.notif=()=>{choix=null;dessineNotif();$("noM").textContent="";$("notif").showModal()};
const deb=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
async function adresse(){const k=deb((await api("cle")).cle),r=await navigator.serviceWorker.ready;let s=await r.pushManager.getSubscription();
  const v=s?.options?.applicationServerKey;if(s&&v&&b64(v)!=b64(k)){await s.unsubscribe();s=null}return s||r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k})}
const lieu=()=>A.place().n.slice(0,60);
async function abonner(c){ // c : choix nouveaux ; sinon, on renvoie les choix gardés
  const ab=c||A.load("abo",null),s=await adresse(),o=s.toJSON(),k=A.coin(),[la,lo]=k.split(","),p=A.profs().find(p=>p.id==ab.qui)||A.prof(),prog=await A.programme(()=>A.coin()==k);if(!prog)return;
  await api("abo",{sub:{e:s.endpoint,p:o.keys.p256dh.replace(/=+$/,""),a:o.keys.auth.replace(/=+$/,"")},qui:p.n,pref:ab.pref,la:+la,lo:+lo,lieu:lieu(),tz:A.place().tz,prog});
  A.poser("abo",{qui:p.id,n:p.n,pref:ab.pref,t:Date.now(),k,l:lieu(),e:s.endpoint})}
async function desabonne(){A.poser("abo",null);try{await(await(await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription())?.unsubscribe()}catch{}}
let attente=0;function change(){dessineNotif();if(!A.load("abo",null))return;clearTimeout(attente);attente=setTimeout(()=>{$("noM").textContent="";abonner(choix).then(()=>$("noM").textContent="C'est noté.",e=>$("noM").textContent=souci(e))},700)}
function brancheNotif(){
  $("noS").onclick=e=>{const b=e.target.closest("button");if(b){choix.qui=b.dataset.id;change();[...$("noS").children].find(x=>x.dataset.id==choix.qui)?.focus()}};
  for(const k of CHOIX)$("no_"+k).onchange=e=>{choix.pref[k]=e.target.checked?1:0;change()};
  $("noB").onclick=e=>{const b=e.currentTarget;occupe(b,$("noM"),async()=>{
    if(!CHOIX.some(k=>choix.pref[k]))throw"Choisis au moins une raison de te prévenir.";
    const p=await Notification.requestPermission();if(p!="granted"){dessineNotif();throw p=="denied"?"":"Il faut accepter la demande du navigateur pour être prévenu."}
    $("noM").textContent="Préparation des rendez-vous à venir…";await creer();
    try{await abonner(choix)}catch(x){if(x?.name=="AbortError"||x?.name=="NotAllowedError")throw"L'appareil a refusé l'inscription aux notifications. Réessaie dans un moment.";throw x}
    dessineNotif();carte();const r=await api("essai",{}).catch(()=>({}));$("noM").textContent=r.ok?"C'est activé. Une première notification arrive pour vérifier.":"C'est activé, mais l'essai n'est pas passé. Touche « Envoyer un essai » dans un moment.";$("noT").focus()})};
  $("noT").onclick=e=>occupe(e.currentTarget,$("noM"),async()=>{const r=await api("essai",{});$("noM").textContent=r.ok?"Envoyé. Rien ne s'affiche ? Regarde si l'appareil est en mode Ne pas déranger.":"L'essai n'est pas passé. Réessaie dans un moment."});
  $("noA").onclick=e=>occupe(e.currentTarget,$("noM"),async()=>{await api("arret",{});await desabonne();choix=null;dessineNotif();carte();$("noM").textContent="Notifications arrêtées sur cet appareil."});
  $("noX").onclick=()=>$("notif").close()}
function carte(){$("cloche").hidden=!(peut()&&Notification.permission!="denied"&&!A.load("abo",null)&&!A.load("cloche",0)&&A.load("actif",null)!=null&&$("garde").hidden)}
async function entretien(){ // à l'ouverture : l'abonnement est toujours là, et le programme à jour
  const ab=A.load("abo",null);if(!ab||!etat().code||!peut())return;if(Notification.permission!="granted"){A.poser("abo",null);api("arret",{}).catch(()=>{});return carte()}
  const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription(),p=A.profs().find(p=>p.id==ab.qui);
  if(!s||s.endpoint!=ab.e||Date.now()-ab.t>3*JOUR||ab.k!=A.coin()||ab.l!=lieu()||p?.n!=ab.n)await abonner()}

W.relier=a=>{A=a;brancheLien();brancheNotif();
  $("whoB").onclick=()=>{$("who").close();W.notif()};$("whoK").onclick=()=>{$("who").close();W.lien()};
  $("clB").onclick=W.notif;$("clN").onclick=()=>{A.poser("cloche",1);carte();W.toast("D'accord. Tu peux les activer en touchant ton prénom.")};
  const lu=()=>{const c=location.hash.match(/^#duo=(\w{8})$/);if(!c)return;history.replaceState(null,"",location.pathname+"#quiz");dispatchEvent(new Event("hashchange"));setTimeout(()=>W.lien(net(c[1])),600)};
  addEventListener("hashchange",lu);
  navigator.serviceWorker?.addEventListener("message",e=>{if(/^#\w+$/.test(e.data?.aller||"")){document.querySelectorAll("dialog[open]").forEach(d=>d.close());location.hash=e.data.aller}});
  document.addEventListener("visibilitychange",()=>{if(document.hidden){if(tard)sync()}else if(Date.now()-der>60000){sync();entretien().catch(()=>{})}});addEventListener("online",()=>sync());
  setInterval(()=>{if(!document.hidden&&location.hash=="#quiz"&&Date.now()-der>85000)sync()},30000);$("who").addEventListener("close",()=>setTimeout(carte));
  setTimeout(()=>{lu();carte();sync();setTimeout(()=>entretien().catch(()=>{}),4000)},900)};
})();
