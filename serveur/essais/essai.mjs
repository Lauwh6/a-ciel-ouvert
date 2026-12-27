// node serveur/essais/essai.mjs : vérifie les règles d'envoi, les scores et le chiffrement, sans réseau.
import{registerHooks}from"node:module";import assert from"node:assert/strict";import crypto from"node:crypto";
registerHooks({resolve(s,c,n){return s=="cloudflare:workers"?{url:"data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}",shortCircuit:true}:n(s,c)}});
const{Groupe,Cles}=await import("../index.js"),{prochain,local}=await import("../messages.js"),{service,deb64}=await import("../pousse.js");
const vrai=Date.now;let H=0;Date.now=()=>H;const a=s=>H=Date.parse(s);
const st=()=>{const m=new Map,c=v=>v===undefined?v:structuredClone(v);let al=null;return{m,get al(){return al},get:async k=>c(m.get(k)),put:async(k,v)=>void m.set(k,c(v)),delete:async k=>m.delete(k),list:async({prefix})=>new Map([...m].filter(x=>x[0].startsWith(prefix)).map(x=>[x[0],c(x[1])])),deleteAll:async()=>m.clear(),setAlarm:async t=>{al=t},deleteAlarm:async()=>{al=null}}};
const cle=new Cles({storage:st(),blockConcurrencyWhile:f=>f()},{}),env={CLES:{idFromName:()=>0,get:()=>cle}};
// navigateur simulé : il déchiffre ce qu'il reçoit
const nav=()=>{const e=crypto.createECDH("prime256v1");e.generateKeys();const s=crypto.randomBytes(16);return{e,s,sub:u=>({e:"https://fcm.googleapis.com/fcm/send/"+u,p:e.getPublicKey().toString("base64url"),a:s.toString("base64url")})}};
const lit=(n,b)=>{b=Buffer.from(b);const sel=b.subarray(0,16),eux=b.subarray(21,86),c=b.subarray(86),hk=(k,s,i,l)=>Buffer.from(crypto.hkdfSync("sha256",k,s,i,l)),ikm=hk(n.e.computeSecret(eux),n.s,Buffer.concat([Buffer.from("WebPush: info\0"),n.e.getPublicKey(),eux]),32),d=crypto.createDecipheriv("aes-128-gcm",hk(ikm,sel,"Content-Encoding: aes128gcm\0",16),hk(ikm,sel,"Content-Encoding: nonce\0",12));d.setAuthTag(c.subarray(-16));const o=Buffer.concat([d.update(c.subarray(0,-16)),d.final()]);assert.equal(o.at(-1),2);return JSON.parse(o.subarray(0,-1))};
const N={},recu=[];let nuage=10,panne=0,mort=0;
globalThis.fetch=async(u,o)=>{u=String(u);if(/open-meteo|met\.no/.test(u)){if(panne)return new Response("",{status:429});const t0=Math.floor(H/36e5)*3600;return Response.json({hourly:{time:Array.from({length:30},(_,i)=>t0+i*3600),cloud_cover:Array(30).fill(nuage),precipitation:Array(30).fill(0)}})}
  const q=u.split("/").pop(),jwt=o.headers.Authorization.match(/t=([^,]+), k=(.+)/),[h,c,s]=jwt[1].split("."),k=deb64(jwt[2]);
  assert(crypto.verify("sha256",Buffer.from(h+"."+c),{key:crypto.createPublicKey({key:{kty:"EC",crv:"P-256",x:Buffer.from(k.slice(1,33)).toString("base64url"),y:Buffer.from(k.slice(33)).toString("base64url")},format:"jwk"}),dsaEncoding:"ieee-p1363"},Buffer.from(s,"base64url")),"signature");
  assert.equal(JSON.parse(Buffer.from(c,"base64url")).aud,"https://fcm.googleapis.com");
  if(mort)return new Response("",{status:410});recu.push([q,lit(N[q],o.body)]);return new Response("",{status:201})};
const D1="a".repeat(16),D2="b".repeat(16),S1="1".repeat(16),S2="2".repeat(16),S3="3".repeat(16),groupe=async()=>{const s=st(),g=new Groupe({storage:s},env);await g.creer("https://exemple.fr");return[g,s]};
const prog=(n={},e=[])=>({n,e}),abo=(q,qui,p,pg=prog())=>({sub:(N[q]=nav()).sub(q),qui,pref:p,la:43.52,lo:1.31,lieu:"Seysses",tz:"Europe/Paris",prog:pg});
const passe=async(g,s)=>{H=s.al;await g.alarm()},vide=()=>recu.splice(0);
const P=(n,src,xp,x={})=>({n,src,xp,sem:{w:"2026-12-21",x:x.s||0},h:x.h||{},best:x.b||{},anc:x.anc});

// heure du rendez-vous, changements d'heure compris
for(const[t,v]of[["2026-12-27T10:00Z","2026-12-27T16:30Z"],["2026-12-27T16:30Z","2026-12-28T16:30Z"],["2027-03-27T20:00Z","2027-03-28T15:30Z"],["2027-10-30T20:00Z","2027-10-31T16:30Z"]])assert.equal(new Date(prochain(Date.parse(t),"Europe/Paris")).toISOString().slice(0,16)+"Z",v,t);
assert(service("https://web.push.apple.com/x")&&service("https://updates.push.services.mozilla.com/x")&&!service("https://exemple.fr/x")&&!service("http://fcm.googleapis.com/x")&&!service("https://fcm.googleapis.com.exemple.fr/x"));

{ // scores : additionnés entre appareils, jamais deux fois, premier défi gardé, prénom changé
  a("2026-12-27T10:00Z");const[g]=await groupe();await g.sync(D1,[P("Nicolas",S1,100,{s:40,h:{"2026-12-26":7},b:{vies:9}}),P("Christelle",S2,50)]);
  let r=await g.sync(D2,[P("nicolas",S3,30,{s:10,h:{"2026-12-26":9},b:{vies:12}})]);let m=r.membres[0];assert.deepEqual([m.xp,m.sem.x,m.h["2026-12-26"],m.best.vies,r.appareils],[130,50,7,12,2]);
  r=await g.sync(D2,[P("nicolas",S3,30,{s:10})]);assert.equal(r.membres[0].xp,130);
  r=await g.sync(D1,[P("Nico",S1,110,{anc:"nicolas"})]);m=r.membres.find(x=>x.k=="nico");assert.deepEqual([m.n,m.xp,r.membres.length],["Nico",140,2]);
  r=await g.sync(D2,[P("Nicolas",S3,35,{anc:"nicolas"})]);assert.equal(r.tes[0],"nico");assert.equal(r.membres.length,2);
  r=await g.sync(D1,[P("constructor",S1,1),{n:"",src:S1},null]);assert.deepEqual(r.tes,[null,null,null])}

{ // ciel dégagé : une fois, puis pas avant trois jours ; nuages : rien
  a("2026-12-27T10:00Z");const[g,s]=await groupe();const j=d=>[Date.parse(d+"T17:50Z"),Date.parse(d+"T23:00Z"),"Saturne dès la soirée"];
  await g.abonner(D1,abo("n","Nicolas",{ciel:1},prog(Object.fromEntries(["2026-12-27","2026-12-28","2026-12-29","2026-12-30"].map(d=>[d,j(d)])))));
  await passe(g,s);assert.equal(new Date(H).toISOString().slice(11,16),"16:30");console.log(vide());await passe(g,s);await passe(g,s);assert.equal(recu.length,0);await passe(g,s);assert.equal(vide().length,1);
  nuage=90;for(let i=0;i<5;i++)await passe(g,s);assert.equal(recu.length,0);nuage=10;await passe(g,s);console.log(vide())}

{ // météo en panne : trois nouveaux essais, puis on n'insiste pas ; l'événement part quand même
  a("2026-12-27T10:00Z");const[g,s]=await groupe();panne=1;await g.abonner(D1,abo("n","Nicolas",{ciel:1,rdv:1},prog({},[{j:"2026-12-27",t:"Cette nuit : Quadrantides",x:"Meilleur moment : de 3 h à 6 h."}])));
  const h=[];for(let i=0;i<4;i++){await passe(g,s);h.push(new Date(H).toISOString().slice(11,16))}assert.deepEqual(h,["16:30","16:45","17:00","17:15"]);assert.equal(vide()[0][1].t,"Cette nuit : Quadrantides");panne=0;
  await g.alarm();assert.equal(recu.length,0)}

{ // duel : regroupé à 17 h 30, ou tout de suite en soirée ; jamais deux le même jour, jamais la nuit
  a("2026-12-27T10:00Z");const[g,s]=await groupe(),J="2026-12-27";await g.sync(D1,[P("Nicolas",S1,0)]);await g.abonner(D1,abo("n","Nicolas",{duel:1,rdv:1},prog({},[{j:"2026-12-29",t:"Cette nuit : test",x:"Regarde."}])));await g.abonner(D2,abo("c","Christelle",{duel:1}));
  await g.sync(D2,[P("Christelle",S2,80,{h:{[J]:8}})]);assert.equal(recu.length,0);await passe(g,s);let r=vide();console.log(r);assert.deepEqual(r.map(x=>x[0]),["n"]);
  a(J+"T18:00Z");await g.sync(D1,[P("Nicolas",S1,60,{h:{[J]:6}})]);r=vide();console.log(r);assert.deepEqual(r.map(x=>x[0]),["c"]);
  await passe(g,s);assert.equal(recu.length,0);a("2026-12-28T21:00Z");await g.sync(D2,[P("Christelle",S2,90,{h:{"2026-12-28":9}})]);assert.equal(recu.length,0,"la nuit");
  await passe(g,s);await g.sync(D1,[]);a("2026-12-29T18:00Z");await g.sync(D2,[P("Christelle",S2,90,{h:{"2026-12-29":9}})]);r=vide();assert.equal(r.length,1);assert.equal(r[0][1].t,"Cette nuit : test")}

{ // égalité, abonnement mort, essai, départ
  a("2026-12-27T10:00Z");const[g,s]=await groupe(),J="2026-12-27";await g.sync(D1,[P("Nicolas",S1,0,{h:{[J]:7}})]);await g.abonner(D1,abo("n","Nicolas",{duel:1}));H+=1000;await g.sync(D2,[P("Christelle",S2,0,{h:{[J]:7}})]);await passe(g,s);assert.equal(vide()[0][1].t,"Égalité avec Christelle, 7 partout");
  assert.equal((await g.essai(D1)).ok,1);assert.equal(vide().length,1);await g.essai(D1);assert.equal(recu.length,0);mort=1;H+=20000;await g.essai(D1);mort=0;assert.equal(s.m.has("a:"+D1),false);
  assert.equal((await g.abonner(D1,{...abo("n","N",{}),sub:{e:"https://exemple.fr/x",p:"",a:""}})).erreur,"adresse");
  await g.quitter(D1);assert(s.m.has("g"));await g.quitter(D2);assert.equal(s.m.size,0);assert.equal(await g.sync(D1,[]),null)}
Date.now=vrai;console.log("tout est bon");
