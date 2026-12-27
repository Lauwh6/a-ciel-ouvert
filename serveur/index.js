// Petit service de Ciel ouvert : scores partagés entre appareils et notifications.
// Un « groupe » par code. Rien d'autre n'est gardé que ce que l'appli envoie ici.
import{DurableObject}from"cloudflare:workers";
import{nouvellesCles,pousse,service}from"./pousse.js";
import{MIN,JOUR,RDV,SOIR,cle,local,prochain,nuages,duel,compose}from"./messages.js";
const LETTRES="23456789ABCDEFGHJKMNPQRSTVWXYZ",CODE=/^[2-9A-HJKMNP-TV-Z]{8}$/,ID=/^[0-9a-f]{16}$/,DATE=/^\d{4}-\d\d-\d\d$/;
const ent=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0,mot=(v,n)=>String(v??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,n);
const obj=v=>v&&typeof v=="object"&&!Array.isArray(v)?v:{};

export class Cles extends DurableObject{ // la signature des notifications, créée au premier usage
  async cles(){let k=await this.ctx.storage.get("k");if(!k)await this.ctx.blockConcurrencyWhile(async()=>{k=await this.ctx.storage.get("k");if(!k){k=await nouvellesCles();await this.ctx.storage.put("k",k)}});return k}
  async place(){const j=new Date().toISOString().slice(0,10),c=await this.ctx.storage.get("c"),n=c?.j==j?c.n:0;if(n>=300)return false;await this.ctx.storage.put("c",{j,n:n+1});return true} // au plus 300 codes par jour
}

export class Groupe extends DurableObject{
  get st(){return this.ctx.storage}
  async abos(){return[...(await this.st.list({prefix:"a:"})).entries()]}
  async creer(org){if(await this.st.get("g"))return false;await this.st.put("g",{org,vu:Date.now(),dev:{},alias:{},m:{}});await this.reveil();return true}

  async sync(dev,profils){
    const g=await this.st.get("g");if(!g)return null;const av=JSON.stringify(g),now=Date.now(),neufs=[],tes=[];
    if(!(now-g.dev[dev]<JOUR/2)&&(g.dev[dev]||Object.keys(g.dev).length<20))g.dev[dev]=now;if(now-g.vu>JOUR)g.vu=now;
    for(const p of(Array.isArray(profils)?profils:[]).slice(0,12)){
      const n=mot(p?.n,20),k0=cle(n),anc=Object.hasOwn(g.m,mot(p?.anc,40))?mot(p.anc,40):"";if(!k0||k0 in{}||!ID.test(p.src)){tes.push(null);continue}
      let k=k0;
      if(anc&&anc!=k0){ // prénom changé sur cet appareil : la personne garde ses scores
        const v=g.m[anc],b=g.m[k0];delete g.m[anc];g.m[k0]=b?{...b,src:{...v.src,...b.src},h:{...v.h,...b.h},best:fusion(b.best,v.best)}:v;g.m[k0].n=n;delete g.alias[k0];for(const x in g.alias)if(g.alias[x]==anc)g.alias[x]=k0;g.alias[anc]=k0;
        for(const[c,a]of await this.abos())if(a.qui==anc)await this.st.put(c,{...a,qui:k0})}
      else if(!g.m[k0]&&g.alias[k0])k=g.alias[k0];
      if(!g.m[k]){if(Object.keys(g.m).length>=12){tes.push(null);continue}g.m[k]={n,src:{},h:{},best:{}}}
      const m=g.m[k];tes.push(k);
      if(m.src[p.src]||Object.keys(m.src).length<40){const s=m.src[p.src]||[0,"",0],w=DATE.test(p.sem?.w)?p.sem.w:"",x=ent(p.sem?.x,1e6);m.src[p.src]=[Math.max(s[0],ent(p.xp,1e7)),w>s[1]?w:s[1],w>s[1]?x:w==s[1]?Math.max(s[2],x):s[2]]}
      for(const[d,v]of Object.entries(obj(p.h)).slice(-60))if(DATE.test(d)&&m.h[d]==null&&Math.abs(Date.parse(d)-now)<400*JOUR){m.h[d]=ent(v,10);if(Math.abs(Date.parse(d+"T12:00Z")-now)<1.6*JOUR){neufs.push([k,d]);if(!(m.t?.d>d))m.t={d,t:now}}}
      const L=Object.keys(m.h).sort();for(const d of L.slice(0,-400))delete m.h[d];
      m.best=fusion(m.best,Object.fromEntries(["vies","chrono","mixte"].filter(x=>p.best?.[x]!=null).map(x=>[x,ent(p.best[x],9999)])))}
    if(JSON.stringify(g)!=av)await this.st.put("g",g);
    if(neufs.length)await this.duels(g,dev,neufs,now);
    return{tes,appareils:Object.keys(g.dev).length,membres:Object.entries(g.m).map(([k,m])=>{const S=Object.values(m.src),w=S.reduce((a,s)=>s[1]>a?s[1]:a,"");return{k,n:m.n,xp:S.reduce((a,s)=>a+s[0],0),sem:{w,x:S.reduce((a,s)=>a+(s[1]==w?s[2]:0),0)},h:m.h,best:m.best}})}}

  // un score marqué en soirée part tout de suite, si rien n'est encore parti ce jour-là
  async duels(g,dev,neufs,now){
    for(const[c,a]of await this.abos()){const{j,m}=local(now,a.tz);if(c=="a:"+dev||!a.pref.duel||a.env==j||a.vu!=j||m<RDV||m>SOIR||!neufs.some(([k,d])=>k!=a.qui&&d==j))continue;
      const d=duel(g,a.qui,j);if(d)await this.envoie(c,{...a,env:j},{t:d.t,x:d.x,u:"#quiz"},g)}}
  async envoie(c,a,msg,g){await this.st.put(c,a);const s=await pousse(a.sub,msg,await cles(this.env),g.org);if(s==404||s==410)await this.st.delete(c);return s}

  async abonner(dev,b){
    const g=await this.st.get("g");if(!g)return null;const c="a:"+dev,v=await this.st.get(c);if(!v&&(await this.abos()).length>=12)return{erreur:"complet"};
    const s=obj(b.sub);if(!service(s.e,this.env.ESSAI)||s.e.length>1000||!/^[\w-]{87}$/.test(s.p)||!/^[\w-]{22}$/.test(s.a))return{erreur:"adresse"};
    let tz=mot(b.tz,40);try{local(0,tz)}catch{tz="Europe/Paris"}const la=Number(b.la),lo=Number(b.lo);if(!(Math.abs(la)<=90&&Math.abs(lo)<=180))return{erreur:"position"};
    const n={},e=[];for(const[d,x]of Object.entries(obj(b.prog?.n)).slice(0,70))if(DATE.test(d)&&Array.isArray(x))n[d]=[ent(x[0],1e14),ent(x[1],1e14),mot(x[2],140)];
    for(const x of(Array.isArray(b.prog?.e)?b.prog.e:[]).slice(0,120))if(DATE.test(x?.j))e.push({j:x.j,t:mot(x.t,90),x:mot(x.x,260),...(x.dem?{dem:1}:{})});
    const q=cle(mot(b.qui,20));await this.st.put(c,{sub:{e:s.e,p:s.p,a:s.a},qui:g.m[q]?q:g.alias[q]||q,pref:{ciel:!!b.pref?.ciel,rdv:!!b.pref?.rdv,duel:!!b.pref?.duel},la:Math.round(la*10)/10,lo:Math.round(lo*10)/10,lieu:mot(b.lieu,60),tz,prog:{n,e},vu:v?.vu||"",env:v?.env||"",ciel:v?.ciel||"",ess:0,es:v?.es||0});
    await this.reveil();return{ok:1}}
  async arreter(dev){await this.st.delete("a:"+dev);await this.reveil();return{ok:1}}
  async essai(dev){
    const g=await this.st.get("g"),c="a:"+dev,a=g&&await this.st.get(c);if(!a)return null;if(Date.now()-a.es<15000)return{ok:1};
    const s=await this.envoie(c,{...a,es:Date.now()},{t:"Ciel ouvert te préviendra ici",x:"Une notification par jour au plus, vers 17\u00a0h\u00a030.",u:"#soir",k:"essai"},g);return{ok:s>199&&s<300?1:0,s}}
  async quitter(dev){
    const g=await this.st.get("g");if(!g)return{ok:1};await this.st.delete("a:"+dev);delete g.dev[dev];
    if(!Object.keys(g.dev).length){await this.st.deleteAlarm();await this.st.deleteAll()}else{await this.st.put("g",g);await this.reveil()}return{ok:1}}

  async reveil(plus=Infinity){const g=await this.st.get("g");if(!g)return;const now=Date.now();let t=Math.min(plus,Math.max(now+JOUR,g.vu+400*JOUR));for(const[,a]of await this.abos())t=Math.min(t,prochain(now,a.tz));await this.st.setAlarm(t)}
  async alarm(){await this.tour(Date.now())}
  async tour(now){
    const g=await this.st.get("g");if(!g)return;const A=await this.abos();
    if(now-g.vu>400*JOUR&&!A.length){await this.st.deleteAll();return} // groupe abandonné
    let plus=Infinity;
    for(const[c,a]of A){const{j,m}=local(now,a.tz);if(m<RDV-1||m>SOIR||a.vu==j)continue;
      const ev=a.pref.rdv&&a.prog.e.some(e=>e.j==j&&!e.dem),me=a.pref.ciel||ev?await nuages(a,j,now):null;
      if(!me&&(a.pref.ciel||ev)&&a.ess<3){await this.st.put(c,{...a,ess:a.ess+1});plus=Math.min(plus,now+15*MIN);continue}
      const r=a.env==j?null:compose(a,g,j,me),b={...a,vu:j,ess:0,...(r?{env:j}:{}),...(r?.clair?{ciel:j}:{})}; // noté avant l'envoi : jamais deux fois
      if(r)await this.envoie(c,b,{t:r.t,x:r.x,u:r.u},g);else await this.st.put(c,b)}
    await this.reveil(plus)}
}
const fusion=(a,b)=>{const o={...a};for(const k in b)o[k]=Math.max(o[k]??0,b[k]);return o};
let mem=null;const cles=async env=>mem??=await env.CLES.get(env.CLES.idFromName("cles")).cles();

const dit=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export default{async fetch(req,env){
  const u=new URL(req.url),quoi=u.pathname.match(/^\/api\/(\w+)$/)?.[1];if(!quoi)return env.ASSETS.fetch(req);
  try{
    if(quoi=="cle"&&req.method=="GET")return dit({cle:(await cles(env)).pub});
    if(req.method!="POST"||req.headers.get("Origin")!=u.origin||!/^application\/json/.test(req.headers.get("Content-Type")||""))return dit({erreur:"refus"},403);
    if(+req.headers.get("Content-Length")>9e4)return dit({erreur:"taille"},413);const txt=await req.text();if(txt.length>9e4)return dit({erreur:"taille"},413);
    let b;try{b=obj(JSON.parse(txt))}catch{return dit({erreur:"format"},400)}
    if(quoi=="nouveau"){
      if(!await env.CLES.get(env.CLES.idFromName("cles")).place())return dit({erreur:"demain"},429);
      for(let i=0;i<4;i++){const code=Array.from(crypto.getRandomValues(new Uint32Array(8)),x=>LETTRES[x%30]).join("");if(await env.GROUPES.get(env.GROUPES.idFromName(code)).creer(u.origin))return dit({code})}return dit({erreur:"code"},500)}
    if(!CODE.test(b.code)||!ID.test(b.dev))return dit({erreur:"code"},404);
    const G=env.GROUPES.get(env.GROUPES.idFromName(b.code)),r=quoi=="sync"?await G.sync(b.dev,b.profils):quoi=="abo"?await G.abonner(b.dev,b):quoi=="arret"?await G.arreter(b.dev):quoi=="essai"?await G.essai(b.dev):quoi=="quitter"?await G.quitter(b.dev):0;
    return r===0?dit({erreur:"inconnu"},404):r?dit(r,r.erreur?400:200):dit({erreur:"code"},404)
  }catch(e){console.error(e?.stack||e);return dit({erreur:"panne"},500)}}};
