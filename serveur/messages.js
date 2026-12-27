// Ce qu'on écrit, et quand : une notification par jour au plus, vers 17 h 30.
export const RDV=17*60+30,SOIR=21*60+30,MIN=6e4,JOUR=864e5;
export const cle=n=>String(n).normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
export function local(t,tz){ // jour et minute de la journée, à l'heure de l'appareil
  const p={};for(const x of new Intl.DateTimeFormat("en-CA",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(t))p[x.type]=x.value;
  return{j:`${p.year}-${p.month}-${p.day}`,m:+p.hour*60+ +p.minute}}
export const hm=(t,tz)=>{const{m}=local(t,tz);return`${m/60|0}\u00a0h\u00a0${String(m%60).padStart(2,"0")}`};
export const ecart=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/JOUR);
export function prochain(now,tz){ // prochain 17 h 30 local, changement d'heure compris
  const t=now-now%MIN,m=local(t,tz).m;let r=t+((RDV-m+1440)%1440||1440)*MIN;const d=RDV-local(r,tz).m;if(d&&Math.abs(d)<=120)r+=d*MIN;return r}

const appel=(u)=>fetch(u,{signal:AbortSignal.timeout(9000),headers:{"User-Agent":"ciel-ouvert/1.0",Accept:"application/json"}}).then(r=>{if(!r.ok)throw r.status;return r.json()});
async function heures(la,lo){ // [instant, nuages %, pluie mm]
  try{const h=(await appel(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=cloud_cover,precipitation&timeformat=unixtime&forecast_days=2`)).hourly;return h.time.map((t,i)=>[t*1000,h.cloud_cover[i],h.precipitation[i]||0])}
  catch{return(await appel(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${la}&lon=${lo}`)).properties.timeseries.slice(0,40).map(x=>[Date.parse(x.time),x.data.instant.details.cloud_area_fraction,x.data.next_1_hours?.details.precipitation_amount||0])}}
export async function nuages(a,j,now){ // null si aucun service ne répond
  const n=a.prog.n[j],d0=n?n[0]:now+4*36e5,d1=n?Math.min(n[1],n[0]+4.5*36e5):now+8*36e5;
  try{const H=(await heures(a.la,a.lo)).filter(x=>x[0]>=d0-35*MIN&&x[0]<=d1+25*MIN&&x[1]!=null);if(!H.length)return null;
    const ok=H.filter(x=>x[1]<=30&&!x[2]).length/H.length,gris=H.filter(x=>x[1]>=75||x[2]).length/H.length;return{clair:ok>=.8,gris:gris>=.7}}catch{return null}}

export function duel(g,moi,j){ // le score d'un autre, s'il est tombé après le mien
  const m=g.m[moi],mien=m?.h[j],quand=k=>g.m[k].t?.d==j?g.m[k].t.t:0;
  const L=Object.keys(g.m).filter(k=>k!=moi&&g.m[k].h[j]!=null&&(mien==null||quand(k)>=(m.t?.d==j?m.t.t:0))).sort((a,b)=>g.m[b].h[j]-g.m[a].h[j]),k=L[0];if(!k)return null;
  const x=g.m[k].n,n=g.m[k].h[j];
  if(mien==null)return{t:`${x} a fait ${n} sur 10`,x:"C'est son score au défi du jour. À toi de jouer\u00a0!",c:`Au défi du jour, ${x} a fait ${n} sur 10.`};
  const t=n>mien?`${x} remporte le défi, ${n} à ${mien}`:n<mien?`Défi gagné contre ${x}, ${mien} à ${n}`:`Égalité avec ${x}, ${n} partout`;
  return{t,x:n>mien?"Revanche demain, avec dix nouvelles questions.":"Prochain défi demain.",c:t+"."}}

export function compose(a,g,j,me){ // me : l'état du ciel, ou null
  const ev=a.pref.rdv&&a.prog.e.find(e=>e.j==j),du=a.pref.duel?duel(g,a.qui,j):null,n=a.prog.n[j],peut=a.pref.ciel&&me?.clair&&(!a.ciel||ecart(j,a.ciel)>=3);let r=null;
  if(ev)r={t:ev.t,x:ev.x+(!me||ev.dem?"":me.clair?" Ciel dégagé prévu.":me.gris?" Attention, le ciel s'annonce couvert.":""),u:"#agenda",clair:!ev.dem&&!!me?.clair};
  else if(peut)r={t:"Ciel dégagé ce soir",x:`${a.lieu}${n?`, nuit noire à ${hm(n[0],a.tz)}. ${n[2]}.`:" : une belle soirée pour observer."}`,u:"#soir",clair:true};
  if(du)r=r?{...r,x:r.x+" "+du.c}:{t:du.t,x:du.x,u:"#quiz"};
  return r}
