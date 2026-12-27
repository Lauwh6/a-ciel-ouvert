{
const A=Astronomy,C=CATALOG,N=NOTES,$=i=>document.getElementById(i),RAD=Math.PI/180,MIN=6e4,DAY=864e5;
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
// Réglages : communs au téléphone (lieu, mode rouge) ou propres au profil actif.
let prof={id:""};const COMMUN=/^(place|choisi|red|profils|actif|meteo|meteoOff|noel|cale|nuage|abo|cloche)$/,clef=(k,p=prof)=>"ciel."+(COMMUN.test(k)?"":p.id)+k;
const load=(k,d,p)=>{try{return JSON.parse(localStorage.getItem(clef(k,p)))??d}catch{return d}};
const poser=(k,v,p)=>{try{localStorage.setItem(clef(k,p),JSON.stringify(v))}catch{}},save=(k,v)=>{poser(k,v);if(k=="qz"||k=="best"||k=="profils")window.WEB?.bouge?.(k)};
let profs=load("profils",null)||N.profils.map((n,i)=>({id:i?`p${i}.`:"",n}));prof=profs.find(p=>p.id===load("actif",null))||profs[0];

/* ---------- état ---------- */
const cities=N.cities.split("\n").map(l=>{const[n,c,a,o,z]=l.split("|");return{n,c,lat:+a,lon:+o,tz:z||"Europe/Paris"}});
// Paris était enregistré d'office par la première version : on ne le garde que s'il a été choisi depuis
let place=load("place",null);if(!place||place.n=="Paris"&&!load("choisi",0))place=cities[0];
let inst=load("inst","jumelles"),layers=load("layers",{lines:1,names:1,deep:1,milky:1});
let date,T,sel=null,night,quiz=null,evFilter="tout",evMois=6,evSuite=12,obs;
const view={z:1,x:0,y:0,face:180};

/* ---------- temps et fuseau ---------- */
const num=(x,d=1)=>(Math.round(x*10**d)/10**d).toLocaleString("fr-FR",{minimumFractionDigits:0,maximumFractionDigits:d}).replace("-","−").replace(/^−0$/,"0");
const fmt=(t,o)=>new Intl.DateTimeFormat("fr-FR",{timeZone:place.tz,...o}).format(t).replace(o.day&&o.month?/(^|\s)1(?=\s\p{L})/u:/(?!)/,"$11er");
const nuitDu=nd=>{const a=noon(nd),b=noon(addDays(nd,1)),j=t=>fmt(t,{day:"numeric"}).replace(/^1$/,"1er"),m=t=>fmt(t,{month:"long"});return`Nuit du ${j(a)}${m(a)==m(b)?"":` ${m(a)}`} au ${j(b)}${m(a)==m(b)?"":` ${m(b)}`}`};
const hm=t=>{if(!t)return"–";const[h,m]=fmt(t,{hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).split(":");return +h+"\u00a0h\u00a0"+m};
const ymd=t=>new Intl.DateTimeFormat("en-CA",{timeZone:place.tz,year:"numeric",month:"2-digit",day:"2-digit"}).format(t);
const addDays=(s,n)=>new Date(Date.parse(s+"T12:00Z")+n*DAY).toISOString().slice(0,10);
function noon(s){ // midi local, en ms
  const u=Date.parse(s+"T12:00Z"),p={};
  new Intl.DateTimeFormat("en-US",{timeZone:place.tz,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"}).formatToParts(u).forEach(x=>p[x.type]=+x.value);
  return u-(Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-u);
}
const curNight=()=>{const t=Date.now(),d=nightDate(t),r=js(A.SearchRiseSet("Sun",obs,1,new Date(noon(d)+4*36e5),1));return r&&t>r+45*MIN?addDays(d,1):d};
const nightDate=t=>{const d=ymd(t);return t<noon(d)?addDays(d,-1):d};

/* ---------- repères du ciel ---------- */
const vec=(ra,de)=>[Math.cos(de*RAD)*Math.cos(ra*RAD),Math.cos(de*RAD)*Math.sin(ra*RAD),Math.sin(de*RAD)];
const ang=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))/RAD;
const mat=t=>A.Rotation_EQJ_HOR(A.MakeTime(new Date(t)),obs).rot;
function hor(v,r){
  const x=r[0][0]*v[0]+r[1][0]*v[1]+r[2][0]*v[2],y=r[0][1]*v[0]+r[1][1]*v[1]+r[2][1]*v[2],z=r[0][2]*v[0]+r[1][2]*v[1]+r[2][2]*v[2];
  return{alt:Math.asin(Math.max(-1,Math.min(1,z)))/RAD,az:(Math.atan2(-y,x)/RAD+360)%360};
}
const DIR=["nord","nord-est","est","sud-est","sud","sud-ouest","ouest","nord-ouest"];
const dir=az=>DIR[Math.round(az/45)%8];
const vers=az=>{const d=dir(az);return(/^[eo]/.test(d)?"à l'":"au ")+d.replace("-","\u2060-\u2060")};
const consOf=(ra,de)=>{const s=A.Constellation(((ra+360)%360)/15,de).symbol;return consName[s]||s};
const consName={};C.cons.forEach(c=>consName[c[0]]=c[1].replace("Eridan","Éridan"));

const BODIES=[["Moon","Lune","#f4efdc",13],["Mercury","Mercure","#c9bba8",9],["Venus","Vénus","#fff3c9",18],["Mars","Mars","#ff9d73",13],["Jupiter","Jupiter","#f3d3a4",30],["Saturn","Saturne","#e9cf8b",24],["Uranus","Uranus","#a5e4e0",14],["Neptune","Neptune","#8fb9f2",14]]
  .map(([b,n,c,r])=>({id:n,b,name:n,color:c,r,planet:1}));
const bodyEq=(b,t)=>A.Equator(b,A.MakeTime(new Date(t)),obs,false,true);
const bodyVec=(b,t)=>{const e=bodyEq(b,t);return vec(e.ra*15,e.dec)};
const sunAlt=(t,r=mat(t))=>hor(bodyVec("Sun",t),r).alt;

const deep=C.messier.map(m=>({id:m[0],name:N.fr[m[0]]||m[0],ngc:m[1],type:m[3],mag:N.mag[m[0]]||m[4],dim:m[5],ra:m[6],dec:m[7]}))
  .concat(N.extra.map(m=>({id:m[0],name:m[1],ngc:"",type:m[2],mag:m[3],dim:m[4],ra:m[5],dec:m[6]})));
deep.forEach(d=>{d.v=vec(d.ra,d.dec);d.tip=N.tips[d.id]||"";d.size=Math.max(0,...String(d.dim).split("x").map(Number))||0;d.deep=1;d.cons=consOf(d.ra,d.dec)});
const stars=C.stars.map(s=>({ra:s[0],dec:s[1],mag:s[2],bv:s[3],name:N.starFr[s[4]]||s[4],v:vec(s[0],s[1]),star:1}));
const eyes=N.eye.map(([id,name,ra,dec,col,tip])=>({id,name,type:"eye",mag:0,ra,dec,col,tip,v:vec(ra,dec),cons:consOf(ra,dec)}));
const faint=window.FAINT.map(s=>({mag:s[2],bv:s[3],v:vec(s[0],s[1])}));
const cons=C.cons.map(c=>({id:c[0],name:consName[c[0]],la:c[2],rank:c[3],ra:c[4],dec:c[5],v:vec(c[4],c[5]),fig:1}));
const lines=Object.entries(C.lines).map(([id,l])=>({id,l:l.map(s=>s.map(p=>vec(p[0],p[1])))}));
const milky=C.milky.map(m=>[vec(m[0],m[1]),m[2]]);

/* ---------- calcul d'une nuit ---------- */
const js=x=>x?x.date.getTime():null;
function makeNight(d){
  const n0=noon(d),n1=noon(addDays(d,1)),cross=(alt,dr,from=n0)=>{const t=js(A.SearchAltitude("Sun",obs,dr,new Date(from),1.1,alt));return t&&t<n1?t:null};
  const o={d,set:js(A.SearchRiseSet("Sun",obs,-1,new Date(n0),1)),rise:null};
  o.rise=js(A.SearchRiseSet("Sun",obs,1,new Date(o.set||n0),1));
  for(const[a,l]of[[-18,"Nuit noire"],[-12,"Ciel sombre (sans nuit noire)"],[-6,"Crépuscule seulement"]]){
    const s=cross(a,-1),e=s&&cross(a,1,s);if(s&&e){o.d0=s;o.d1=e;o.label=l;break}
  }
  if(!o.d0){o.d0=o.set||n0+9*36e5;o.d1=o.rise||n1-9*36e5;o.label="Du coucher au lever"}
  o.a=Math.floor(((o.set||n0+36e5)-45*MIN)/(5*MIN))*5*MIN;o.z=Math.ceil(((o.rise||n1-36e5)+45*MIN)/(5*MIN))*5*MIN;
  o.times=[];for(let t=o.a;t<=o.z;t+=10*MIN)o.times.push(t);
  o.m=o.times.map(mat);
  o.sun=o.times.map((t,i)=>sunAlt(t,o.m[i]));
  o.bodies=BODIES.map(b=>{
    const v0=bodyVec(b.b,o.a),h=o.times.map((t,i)=>hor(b.b=="Moon"?bodyVec(b.b,t):v0,o.m[i]));
    const il=A.Illumination(b.b,new Date((o.d0+o.d1)/2)),e=bodyEq(b.b,(o.d0+o.d1)/2);
    let best=-1;h.forEach((p,i)=>{if(o.sun[i]<(il.mag<0?-5:-9)&&(best<0||p.alt>h[best].alt))best=i});
    const ok=best>=0&&h[best].alt>8;
    return{...b,h,mag:il.mag,frac:il.phase_fraction,best,ok,cons:consOf(e.ra*15,e.dec),
      rise:js(A.SearchRiseSet(b.b,obs,1,new Date(n0),1.05)),set:js(A.SearchRiseSet(b.b,obs,-1,new Date(n0),1.05))};
  });
  o.phase=A.MoonPhase(new Date((o.d0+o.d1)/2));
  return o;
}
function bestDeep(d,o){
  let b=null;o.times.forEach((t,i)=>{if(t<o.d0||t>o.d1)return;const h=hor(d.v,o.m[i]);if(!b||h.alt>b.alt)b={...h,t,i}});
  return b;
}

/* ---------- Lune dessinée ---------- */
const litPath=(p,r)=>{p=(p+360)%360;const w=p>180,q=w?360-p:p,k=Math.abs(Math.cos(q*RAD))*r,s=w?0:1;
  return`M0 ${-r}A${r} ${r} 0 0 ${s} 0 ${r}A${k.toFixed(2)} ${r} 0 0 ${(q<90)==w?1:0} 0 ${-r}Z`};
let uid=0;
function moonSpot(la,lo,L){const a=la*RAD,l=(lo-L.elon)*RAD,e=L.elat*RAD,y=Math.sin(a),z=Math.cos(a)*Math.cos(l);return[Math.cos(a)*Math.sin(l),-(y*Math.cos(e)-z*Math.sin(e)),z*Math.cos(e)+y*Math.sin(e)]}
let moonTex=null;const moonC=new Map();
{const im=new Image();im.onload=()=>{try{const W=im.width,H=im.height/3,c=document.createElement("canvas");c.width=W;c.height=im.height;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,0);const q=x.getImageData(0,0,W,im.height).data,n=W*H,al=new Uint8Array(n),sx=new Float32Array(n),sy=new Float32Array(n),f=v=>{v=(v-128)/127;return Math.sign(v)*v*v*.5};for(let i=0;i<n;i++){al[i]=q[i*4];sx[i]=f(q[(i+n)*4]);sy[i]=f(q[(i+2*n)*4])}moonTex={W,H,al,sx,sy};if(night)render()}catch{}};im.src=window.MOONMAP||""}
function moonCanvas(p,r,L,ecl){ // disque calculé pixel par pixel : phase, libration, relief éclairé par le Soleil, ombre de la Terre
  const S=r<24?96:r<62?240:r<150?620:900,k=[S,Math.round(p*(S>300?1:.4)),Math.round(L.elon*2),Math.round(L.elat*2),ecl?ecl.map(v=>v.toFixed(2)).join():""].join("/");if(moonC.has(k))return moonC.get(k);
  const{W,H,al,sx,sy}=moonTex,c=document.createElement("canvas");c.width=c.height=S;const g=c.getContext("2d"),D=g.createImageData(S,S),o=D.data,ce=Math.cos(L.elat*RAD),se=Math.sin(L.elat*RAD),lx=Math.sin(p*RAD),lz=-Math.cos(p*RAD),ly=lz*-se,lzz=lz*ce,full=(1-Math.cos(p*RAD))/2,dim=.024*(1-full)+.004;
  for(let j=0,i=0;j<S;j++)for(let q=0;q<S;q++,i+=4){const X=(q+.5)/S*2-1,Y=1-(j+.5)/S*2,rr=X*X+Y*Y;if(rr>1.02)continue;const Z=Math.sqrt(Math.max(.0004,1-rr)),y=Y*ce+Z*se,z=Z*ce-Y*se,ca=Math.sqrt(Math.max(1e-6,1-y*y)),lo=Math.atan2(X,z)/RAD+L.elon;
    let u=(lo+100)/200*W-.5,v=(90-Math.asin(Math.max(-1,Math.min(1,y)))/RAD)/180*H-.5;u=Math.max(0,Math.min(W-1.01,u));v=Math.max(0,Math.min(H-1.01,v));const a=u|0,b=v|0,fu=u-a,fv=v-b,n=b*W+a,B=t=>(t[n]*(1-fu)+t[n+1]*fu)*(1-fv)+(t[n+W]*(1-fu)+t[n+W+1]*fu)*fv;
    const A0=B(al)/255,ex=B(sx)*1.5,ny=B(sy)*1.5,sl=X/ca,cl=z/ca,nx=X-ex*cl+ny*y*sl,nyy=y-ny*ca,nz=z+ex*sl+ny*y*cl,nn=Math.sqrt(nx*nx+nyy*nyy+nz*nz),flat=X*lx+y*ly+z*lzz,m=Math.max(0,(nx*lx+nyy*ly+nz*lzz)/nn)*Math.max(0,Math.min(1,flat*14+.55));
    const bri=(S<100?1.3:1)*(.2+.86*Math.pow(A0,1.25))*Math.pow(2*m/(m+Z*.9+.12),.8);let R=bri*1.04+dim*.7,G=bri*1.01+dim,Bb=bri*.93+dim*1.5;
    if(ecl){const d=Math.hypot(X-ecl[0],Y-ecl[1])/ecl[2],w=Math.max(0,Math.min(1,(1.035-d)*16)),pn=Math.max(.35,Math.min(1,(d-1)*2.2+.35)),e=.16+.3*d*d;R=R*pn*(1-w)+R*e*1.7*w;G=G*pn*(1-w)+G*e*.62*w;Bb=Bb*pn*(1-w)+Bb*e*.38*w}
    let al1=1;if(S<100&&!ecl){const li=Math.min(1,bri*2.6);al1=.12+.88*li;const b=Math.min(1,.42+bri*.95);R=b*li+.2*(1-li);G=b*.985*li+.31*(1-li);Bb=b*.92*li+.38*(1-li)}
    o[i]=R*255;o[i+1]=G*255;o[i+2]=Bb*255;o[i+3]=255*al1*Math.max(0,Math.min(1,(1-Math.sqrt(rr))*S/2+.5))}
  g.putImageData(D,0,0);if(moonC.size>50)moonC.delete(moonC.keys().next().value);moonC.set(k,c);return c}
function earthShadow(t){ // centre et rayon de l'ombre sur le disque, nord lunaire en haut ; null hors éclipse
  const D=new Date(t);if(Math.abs(A.MoonPhase(D)-180)>2.2)return null;const xy=q=>[q.x*AU,q.y*AU,q.z*AU],m=xy(A.GeoVector("Moon",D,true)),u=xy(A.GeoVector("Sun",D,true)),ds=Math.hypot(...u),x=u.map(v=>-v/ds),al=D3(m,x),q=x.map((v,i)=>v*al-m[i]),a=aspect("Moon",t),e=-D3(q,a.E)/1737.4,n=D3(q,a.N)/1737.4,R=(6500-al*(696000-6378)/ds)/1737.4;
  if(Math.hypot(e,n)>R+1.4)return null;const c=Math.cos(a.rot*RAD),w=Math.sin(a.rot*RAD);return[e*c-n*w,e*w+n*c,R]}
function moonSvg(p,r,L={elon:0,elat:0},ecl=null){ // nord lunaire en haut
  if(moonTex){const c=moonCanvas(p,r,L,ecl);return`<image href="${c.url??=c.toDataURL()}" x="${-r}" y="${-r}" width="${2*r}" height="${2*r}"/>`}
  const id="mo"+uid++,n=v=>v.toFixed(1),el=(la,lo,a,b,f,o)=>{const q=moonSpot(la,lo,L);return q[2]<.12?"":`<ellipse cx="${n(q[0]*r)}" cy="${n(q[1]*r)}" rx="${n(a*RAD*r*Math.max(.3,Math.sqrt(1-q[0]**2)))}" ry="${n(b*RAD*r*Math.max(.3,Math.sqrt(1-q[1]**2)))}" fill="${f}" opacity="${o}"/>`};
  return`<radialGradient id="${id}m"><stop offset=".55" stop-color="#a9a899"/><stop offset="1" stop-color="#a9a899" stop-opacity="0"/></radialGradient><radialGradient id="${id}l"><stop offset=".6" stop-color="#23303a" stop-opacity="0"/><stop offset="1" stop-color="#23303a" stop-opacity=".5"/></radialGradient><clipPath id="${id}"><circle r="${r}"/></clipPath><g clip-path="url(#${id})"><circle r="${r}" fill="#f4efdf"/>${N.maria.map(m=>el(m[0],m[1],m[2]*1.25,m[3]*1.25,`url(#${id}m)`,.9)).join("")}${[[-43.3,-11.2,8],[9.6,-20.1,5],[8.1,-38,3.500],[23.7,-47.4,2.500]].map(c=>el(c[0],c[1],c[2],c[2],"#fffdf2",.55)+el(c[0],c[1],1.500,1.500,"#fff",1)).join("")}${N.moon.filter(m=>m[3]>75&&m[3]<230&&!/Val|Mur|Ril|Gol/.test(m[0])).map(m=>{const q=moonSpot(m[1],m[2],L),k=m[3]/3474*r;return q[2]<.15?"":`<ellipse cx="${n(q[0]*r)}" cy="${n(q[1]*r)}" rx="${n(k*Math.sqrt(1-q[0]**2))}" ry="${n(k*Math.sqrt(1-q[1]**2))}" fill="#d6d1bd" stroke="#99957f" stroke-width="${n(r/140)}"/>`}).join("")}<circle r="${r}" fill="url(#${id}l)"/>${(p<180?[7,4.5,2.5,1,0]:[-7,-4.5,-2.5,-1,0]).map((k,i)=>{const q=p-k;return p>172&&p<188?"":`<path d="${litPath(Math.max(p<180?.5:180.5,Math.min(p<180?179.5:359.5,q))+180,r*1.01)}" fill="#081a24" fill-opacity="${[.22,.28,.4,.55,.9][i]}"/>`}).join("")}</g>`}
const moonUp=g=>`<g transform="rotate(${place.lat<0?180:0})">${g}</g>`;
const phaseName=p=>p<7||p>353?"Nouvelle lune":p<83?"Premier croissant":p<97?"Premier quartier":p<173?"Lune gibbeuse croissante":p<187?"Pleine lune":p<263?"Lune gibbeuse décroissante":p<277?"Dernier quartier":"Dernier croissant";

/* ---------- vue Ce soir ---------- */
const list=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" et "+a.at(-1);
function vedettes(o){ // les planètes brillantes d'une nuit, et la phrase qui les annonce
  const bright=o.bodies.filter(b=>b.b!="Moon"&&b.mag<2.5&&b.ok),cut=Math.max(noon(o.d)+11*36e5,(o.set||o.a)+1.5*36e5),hi=(b,f)=>o.times.findIndex((t,i)=>f(t)&&o.sun[i]<-5&&b.h[i].alt>18);
  const eve=bright.filter(b=>hi(b,t=>t<=cut)>=0).map(b=>b.name),late=bright.filter(b=>!eve.includes(b.name)&&hi(b,t=>t>cut)>=0).sort((a,b)=>hi(a,t=>t>cut)-hi(b,t=>t>cut)).map(b=>b.name);
  return{eve,late,titre:eve.length&&late.length?`${list(eve)} en soirée, ${list(late)} plus tard dans la nuit`:eve.length?`${list(eve)} dès la soirée`:late.length?`${list(late)} en seconde partie de nuit`:"Pas de planète brillante, place au ciel profond"}}
function drawTonight(){
  const o=night,tn=o.d==curNight();
  $("date").value=o.d;$("dateLbl").textContent=fmt(noon(o.d),{weekday:"long",day:"numeric",month:"long",...(o.d.slice(0,4)==ymd(Date.now()).slice(0,4)?{}:{year:"numeric"})});
  $("tonight").hidden=tn;const hr=parseInt(hm(Date.now()));$("helloT").textContent=`${hr>=18||hr<5?"Bonsoir":"Bonjour"} ${prof.n}`;
  const{eve,late,titre}=vedettes(o);
  $("head").textContent=titre;
  if(autoD!=o.d+place.lat){autoD=o.d+place.lat;sAz=autoAz=null;const m=mat(T);for(const n of[...eve,...late]){const h=hor(bodyVec(o.bodies.find(b=>b.name==n).b,T),m);if(h.alt>8){autoAz=h.az;break}}if(autoAz==null&&o.bodies[0].frac>.1){const h=hor(bodyVec("Moon",T),m);if(h.alt>5)autoAz=h.az}}
  const mo=o.bodies[0],up=o.times.filter((t,i)=>t>=o.d0&&t<=o.d1&&mo.h[i].alt>0).length*10,dk=(o.d1-o.d0)/MIN,pc=Math.round(mo.frac*100);
  $("sub").textContent=pc<15||up<20?`La Lune ne gêne pas : bonne nuit pour les galaxies et les nébuleuses, si le ciel est dégagé.`:pc>60&&up>dk*.6?`La Lune, éclairée à ${pc} %, reste levée presque toute la nuit : vise plutôt les planètes, les amas et les étoiles doubles.`:`La Lune, éclairée à ${pc} %, est levée une partie de la nuit : garde les galaxies et les nébuleuses pour les heures où elle est couchée.`;
  $("moon").innerHTML=moonUp(moonSvg(o.phase,50,A.Libration(new Date((o.d0+o.d1)/2))));drawRelief();drawMonth();
  const sm=superMoon(o);$("moonName").textContent=sm&&!sm.past?"Super pleine lune":phaseName(o.phase);
  if(sm){$("head").textContent=tn?"Super Lune ce soir":"Super Lune cette nuit-là";$("sub").textContent=`${sm.past?`Pleine la nuit précédente à ${hm(sm.t)}, elle est encore éclairée à ${pc} % et à ${sm.now.toLocaleString("fr-FR")} km seulement.`:`Pleine à ${hm(sm.t)}, à ${sm.d.toLocaleString("fr-FR")} km seulement.`}${sm.y?` C'est la pleine lune la plus proche depuis ${sm.y}.`:""} Regarde-la dès son lever, à ${hm(mo.rise)} : près de l'horizon, elle paraît énorme. ${eve.length?`Au programme aussi : ${list(eve)} en soirée${late.length?`, puis ${list(late)}`:""}.`:""}`}
  const nx=a=>js(A.SearchMoonPhase(a,new Date(o.a),31)),dd=t=>fmt(t,{day:"numeric",month:"long"});
  const dl=a=>a.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join("");
  $("moonDl").innerHTML=dl([["Éclairée",pc+" %"],["Lever",hm(mo.rise)],["Coucher",hm(mo.set)],["Distance",(Math.round(A.Libration(new Date((o.d0+o.d1)/2)).dist_km/100)*100).toLocaleString("fr-FR")+" km"],["Pleine lune",dd(nx(180))],["Nouvelle lune",dd(nx(0))]]);
  $("nightDl").innerHTML=dl([["Coucher du Soleil",hm(o.set)],[o.label,`${hm(o.d0)} à ${hm(o.d1)}`],["Lever du Soleil",hm(o.rise)],["Durée utile",`${Math.floor(dk/60)} h ${String(Math.round(dk%60)).padStart(2,"0")}`]]);
  $("planets").innerHTML=o.bodies.slice(1).map(b=>{const p=b.h[b.best];
    return`<div class="${b.ok?"":"low"}"><svg viewBox="-34 -34 68 68" aria-hidden="true">${planetArt(b.b,aspect(b.b,(o.d0+o.d1)/2),{Jupiter:26,Saturn:13.500,Venus:19,Mars:15,Mercury:11}[b.b]||15)}</svg><em>${b.name}</em><small>${b.ok?`au mieux à ${hm(o.times[b.best])}<br>${Math.round(p.alt)}° ${vers(p.az)}`:"Trop bas ou de jour"}</small><span>${b.cons}, magnitude ${num(b.mag)}${b.mag>5?", aux instruments":""}. Lever ${hm(b.rise)}, coucher ${hm(b.set)}.</span></div>`}).join("");
  meteo();drawTargets();drawChart();$("evNow").hidden=true;clearTimeout(evT);$("must").innerHTML="";evT=setTimeout(()=>{ // rendez-vous de cette nuit, calculé après l'affichage
    if(night!=o)return;if(o.bodies.find(b=>b.b=="Jupiter").ok&&!near("Jupiter",o.d0)){const l=moonEvents().sort((a,b)=>a[0]-b[0]),k=l.filter(x=>!tn||x[0]>Date.now()-10*MIN).slice(0,4);if(k.length)$("must").innerHTML=`<h2>Les lunes de Jupiter</h2><p class="note">Cette nuit au télescope. Touche une ligne pour voir la scène.</p>${k.map(([t,m,x])=>`<button type="button" class="evm" data-t="${t}"><b>${hm(t)}</b> ${m.n} ${x}</button>`).join("")}`}
    const D1=addDays(o.d,1),e=events().out.filter(e=>e.sun?[o.d,D1].includes(ymd(e.t)):(e.nd||nightDate(e.at||e.t))==o.d&&(e.good||e.f=="meteores")&&e.f!="lune").sort((a,b)=>(b.sun|0)-(a.sun|0)||(b.f=="eclipse")-(a.f=="eclipse")||(b.good|0)-(a.good|0))[0];if(!e||night!=o)return;
    const td=ymd(Date.now()),dy=e.sun&&ymd(e.t),w=dy?dy==td?"Aujourd'hui":dy==addDays(td,1)?"Demain":fmt(e.t,{weekday:"long",day:"numeric",month:"long"}):tn?"Cette nuit":"Cette nuit-là";
    evSee=e;$("evNow").hidden=false;$("evNow").textContent=`${w[0].toUpperCase()+w.slice(1)} : ${e.s||e.n}`;if(e.f=="eclipse"&&!e.sun){moonDay=o.d;$("sub").textContent=e.x;$("head").textContent=e.n+(tn?" cette nuit":"");$("evNow").textContent=e.s.split(", ").pop().replace(/^./,c=>c.toUpperCase())}askScene()},evCache.k?0:900);
}
let evSee=null,evT=0,smC={};
function superMoon(o){ // pleine lune de cette nuit à moins de 360 000 km ; y : dernière année où elle fut plus proche
  if(smC.d==o.d)return smC.v;let v=null;if(Math.abs(o.phase-180)<16){const x=A.SearchMoonPhase(180,new Date(noon(o.d)-DAY),3.5),t=js(x);if(t&&Math.abs(t-(o.d0+o.d1)/2)<27*36e5&&(nightDate(t)==o.d||nightDate(t)==addDays(o.d,-1))){const D=u=>A.Libration(u).dist_km,d=D(x);if(d<360000){let y=0,q=new Date(t);for(let i=0;i<150;i++){q=A.SearchMoonPhase(180,new Date(+q-31*DAY),4).date;if(D(q)<d){y=q.getFullYear();break}}const Y=new Date(t).getFullYear();v={t,d:Math.round(d/100)*100,y:y&&Y-y>1?y:0,past:nightDate(t)!=o.d,now:Math.round(D(new Date((o.d0+o.d1)/2))/100)*100}}}}
  smC={d:o.d,v};return v}
const INST={oeil:["Œil nu",4.8],jumelles:["Jumelles",7.4],telescope:["Télescope",10.4]};
// ciel : nom, magnitudes perdues sur les étoiles et amas, puis sur les objets diffus
const SKYQ={ville:["Ville",1.4,3.2],peri:["Périurbain",.6,1.7],camp:["Campagne",0,.3],mont:["Montagne",-.3,-.3]};
let skyq=load("skyq","peri"),span=load("span","soir");
const DIFF=/^(s|e|i|sfr|rn|snr)$/;
const seg=(l,v)=>l.map(([k,n])=>`<button type="button" data-k="${k}" aria-pressed="${k==v}">${n}</button>`).join("");
const elong=(b,t)=>A.AngleFromSun(b,new Date(t));
const DANGER="Trop près du Soleil en ce moment : ne la cherche surtout pas, ni aux jumelles ni au télescope. Un regard suffit à brûler l'œil.";
const near=(b,t)=>b&&b!="Sun"&&elong(b,t)<15&&(b!="Moon"||sunAlt(t)>-1);
const limMag=()=>inst=="telescope"?Math.max(8.6,Math.min(12,5*Math.log10(gear.d)-.48)):INST[inst][1];
function advice(d,h,top){ // conseil adapté à l'instrument, à la hauteur et à la phase
  if(d.b&&top&&h.alt<30&&top.alt>h.alt+14)return`Encore bas : il sera à ${Math.round(top.alt)}° vers ${hm(top.t)}.`;
  if(d.b=="Moon"&&d.frac>.95)return"Presque pleine : peu de relief, mais les traînées claires de Tycho et de Copernic ressortent.";
  if(d.type=="eye")return d.tip;
  if(inst=="oeil")return d.b?N.pnu[d.b]||"":N.nu[d.id]||"Une petite tache floue, à deviner en regardant juste à côté.";
  if(d.b)return inst=="telescope"?N.ptips[d.b]:N.pjum[d.b]||"Un point lumineux, sans détail à ce grossissement.";
  return inst=="telescope"?d.tip:N.jum[d.id]||{gc:"Une petite étoile floue et ronde.",oc:"Une poignée d'étoiles à balayer lentement.",s:"Un halo pâle. Regarde juste à côté pour mieux le voir.",sfr:"Une lueur diffuse entre les étoiles.",pn:"Une minuscule tache, presque stellaire."}[d.type]||"";
}
function program(){ // choisit les cibles, puis répartit les rendez-vous sur la soirée
  const o=night,mo=o.bodies[0],q=SKYQ[skyq],L=limMag(),dk={ville:-1.5,peri:0,camp:1.2,mont:1.8}[skyq],nu=inst=="oeil";
  const i0=o.sun.findIndex(a=>a<-8),i1=o.sun.findLastIndex(a=>a<-8);if(i0<0)return{r:[]};
  const a=Math.ceil(o.times[i0]/(5*MIN))*5*MIN,z=o.times[i1],end=span=="soir"?Math.min(z,Math.max(noon(addDays(o.d,1))-11.5*36e5,o.d0+1.5*36e5)):z;
  const best=(alt,lim,e=end)=>{let b=null;o.times.forEach((t,i)=>{if(t<a||t>e||o.sun[i]>lim)return;const h=alt(i);if(!b||h.alt>b.alt+.01)b={...h,t,i}});return b};
  const dn=Date.parse(o.d)/DAY;let c=deep.filter(d=>!(inst=="telescope"&&/^(Cr 399|Mel 111)$/.test(d.id))&&!(nu&&/^(Cr 399|Mel 111|IC 4665)$/.test(d.id)&&!/camp|mont/.test(skyq))&&(!N.hard.includes(d.id)||inst!="oeil"&&/camp|mont/.test(skyq))&&d.mag<=L-(DIFF.test(d.type)?q[2]:q[1])&&(d.type!="dbl"||inst=="telescope"||d.id=="Mizar"||inst=="jumelles"&&d.id=="Epsilon Lyrae")&&(d.type!="pn"||inst=="telescope"||/^(M27|NGC 7293)$/.test(d.id))).map(d=>{
    const diff=DIFF.test(d.type)||d.type=="pn",b=best(i=>hor(d.v,o.m[i]),diff?-15:-8),cul=90-Math.abs(place.lat-d.dec);if(!b||b.alt<Math.min(25,Math.max(15,cul*.9)))return null;
    let s=3*b.alt/cul+Math.min(b.alt,60)/40+(9-d.mag)*.28+(d.tip?.8:0)+(N.must[inst].includes(d.id)?3.2:N.plus.includes(d.id)?d.id=="NGC 4565"?3.6:2.8:0)+(((dn*7+d.id.length*13+d.ra*3|0)%10)/10);
    if(diff)s+=dk-(mo.h[b.i].alt>0?mo.frac*(d.mag<4.5?1.8:4):0);
    if(inst=="telescope"){if(d.size>80&&!/^M(31|8)$/.test(d.id))s-=3;if(/pn|gc|dbl/.test(d.type))s+=.6}
    return{d,b,s,cul,diff}}).filter(x=>x&&x.s>2.5&&!(mo.frac>.4&&mo.h[x.b.i].alt>0&&x.d.type!="dbl"&&ang(x.d.v,bodyVec("Moon",x.b.t))<12));
  if(nu)for(const d of eyes){const b=best(i=>hor(d.v,o.m[i]),-8),cul=90-Math.abs(place.lat-d.dec);if(b&&b.alt>22)c.push({d,b,s:5+b.alt/30,cul})}
  for(const p of o.bodies){if(p.mag>(nu?2.5:8.2)||p.b=="Mercury"||p.b=="Moon"&&p.frac<.04||near(p.b,o.d0))continue;const b=best(i=>p.h[i],-8);if(b&&b.alt>15)c.push({d:p,b,top:best(i=>p.h[i],-8,z),cul:Math.max(...p.h.map(h=>h.alt)),s:p.mag<3?20-p.mag:4})}
  const soir=span=="soir",max=soir?12:16,G=Math.max((soir?20:25)*MIN,(end-a)/(Math.min(max,c.length)-1||1)),n=Math.min(max,c.length,Math.floor((end-a)/Math.min(G,(soir?32:55)*MIN))+1),step=Math.min(G,(end-a)/Math.max(1,n-1));
  c=c.sort((x,y)=>y.s-x.s).slice(0,n+8);
  const slots=Array.from({length:n},(_,i)=>{const t=Math.round((a+i*step)/(5*MIN))*5*MIN,m=mat(t);const mv=bodyVec("Moon",t);return{t,m,mv,sun:sunAlt(t,m),moon:hor(mv,m).alt}});
  // valeur d'une cible à une heure donnée : assez haute, pas au zénith, ciel assez noir
  const U=c.map(x=>slots.map(k=>{const h=hor(x.d.b?bodyVec(x.d.b,k.t):x.d.v,k.m).alt;let u=Math.min(1,h/Math.max(18,Math.min(42,x.cul*.92)));if(h<12)u=-1;if(h>74&&!nu)u-=(h-74)/40;if(x.diff&&k.sun>-15)u=-1;if(x.diff&&k.moon>0)u-=mo.frac*.5;if(x.d.deep&&x.d.type!="dbl"&&mo.frac>.4&&k.moon>0&&ang(x.d.v,k.mv)<12)u=-1;return u*x.s}));
  const at=[...c.keys()].sort((x,y)=>c[x].b.t-c[y].b.t).filter(k=>k<n);for(let k=n;k<c.length;k++)at.push(k);
  const val=(k,i)=>i<n?Math.max(0,U[k][i])-(U[k][i]<0?1:0):0;
  for(let go=1,it=0;go&&it<30;it++){go=0;for(let x=0;x<at.length;x++)for(let y=x+1;y<at.length;y++)if(val(at[x],y)+val(at[y],x)>val(at[x],x)+val(at[y],y)+1e-6){[at[x],at[y]]=[at[y],at[x]];go=1}}
  const r=[];slots.forEach((k,i)=>{const x=c[at[i]];if(!x||U[at[i]][i]<=0)return;r.push({...x,t:k.t,h:hor(x.d.b?bodyVec(x.d.b,k.t):x.d.v,k.m)})});
  return{r};
}
let allT=0;
let pgC={};const progIds=()=>{const k=[night.d,inst,skyq,span,gear.d,place.lat,place.lon].join();if(pgC.k!=k)pgC={k,v:new Set(program().r.map(x=>x.d.id))};return pgC.v};
function drawTargets(){
  $("inst").innerHTML=seg(Object.entries(INST).map(([k,v])=>[k,v[0]]),inst);$("skyq").innerHTML=seg(Object.entries(SKYQ).map(([k,v])=>[k,v[0]]),skyq);$("span").innerHTML=seg([["soir","En soirée"],["nuit","Toute la nuit"]],span);
  $("optS").textContent=`Ciel ${{ville:"de ville",peri:"périurbain",camp:"de campagne",mont:"de montagne"}[skyq]}, ${span=="soir"?"en soirée":"toute la nuit"}`;
  const{r}=program();
  const nw=Date.now()-20*MIN,k0=Math.max(0,Math.min(r.length-6,night.d==curNight()?Math.max(0,r.findIndex(x=>x.t>nw)):0)),rest=r.length-6;$("moreT").hidden=allT||rest<1;$("moreT").textContent=rest>1?`Voir les ${rest} autres rendez-vous`:"Voir l'autre rendez-vous";
  $("instNote").textContent=r.length?`${r.length} rendez-vous, de ${hm(r[0].t)} à ${hm(r.at(-1).t)}${inst=="telescope"?`, pour ton ${gear.d} mm`:""}. Touche une cible pour la trouver sur la carte.`:"";
  $("targets").innerHTML=r.map(({d,t,h,top,diff},i)=>`<button type="button" ${allT||i>=k0&&i<k0+6?"":"hidden "}data-id="${esc(d.id)}" data-t="${t}">${lens(d,t)}<h3>${esc(d.name)}</h3><b>${hm(t)}</b><p><small>${d.type=="eye"?esc(d.cons):d.b?d.b=="Moon"?`Éclairée à ${Math.round(d.frac*100)} %`:`Magnitude ${num(d.mag)}, ${esc(d.cons)}`:`${d.name!=d.id&&d.type!="dbl"&&d.id!="Hyades"?esc(d.id)+", "+N.types[d.type].toLowerCase():N.types[d.type]}, ${esc(d.cons)}`}. À ${Math.round(h.alt)}° ${vers(h.az)}.</small>${esc(advice(d,h,top))}${diff&&night.bodies[0].frac>.45&&hor(bodyVec("Moon",t),mat(t)).alt>5?" <i>Pâlie par la Lune à cette heure.</i>":""}</p></button>`).join("")||"<p>Rien d'assez haut ou d'assez lumineux avec ces réglages. Essaie un ciel plus noir ou toute la nuit.</p>";
}
function skyColor(a){ // couleur du ciel selon la hauteur du Soleil
  const k=[[-18,7,24,32],[-12,12,42,54],[-6,34,84,98],[-2,186,112,96],[3,120,168,178]];
  if(a<=-18)return k[0].slice(1);for(let i=1;i<k.length;i++)if(a<=k[i][0]){const f=(a-k[i-1][0])/(k[i][0]-k[i-1][0]);return[1,2,3].map(j=>Math.round(k[i-1][j]+f*(k[i][j]-k[i-1][j])))}
  return k.at(-1).slice(1);
}
function drawChart(){
  const s=$("chart"),W=s.clientWidth,H=s.clientHeight;if(!W||!night)return;
  const o=night,x=t=>(t-o.a)/(o.z-o.a)*W,b=H-34,y=a=>b-Math.max(-3,a)/90*(b-16),n=o.times.length-1;
  let g=`<defs><linearGradient id="gs">${o.sun.map((a,i)=>i%2?"":`<stop offset="${i/n}" stop-color="rgb(${skyColor(a)})"/>`).join("")}</linearGradient><clipPath id="cp"><rect width="${W}" height="${b}"/></clipPath></defs><rect width="${W}" height="${H}" fill="url(#gs)"/><rect width="${W}" height="${H}" fill="#04111a" opacity=".5"/>`;
  for(const a of[30,60])g+=`<path d="M0 ${y(a)}H${W}" stroke="#eef3ea" stroke-opacity=".18"/>`;
  const placed=[],vis=o.bodies.filter(k=>k.h.some(p=>p.alt>4)&&(k.mag<6||k.ok));
  const lab=[];
  vis.forEach(k=>{
    let d="",on=0;k.h.forEach((p,i)=>{if(p.alt<-3){on=0;return}d+=(on?"L":"M")+x(o.times[i]).toFixed(1)+" "+y(p.alt).toFixed(1);on=1});
    const thin=k.mag>4;
    g+=`<path clip-path="url(#cp)" d="${d}" fill="none" stroke="${k.color}" stroke-width="${thin?1.5:k.b=="Moon"?5:3}" ${thin?'stroke-dasharray="2 5"':""} stroke-linecap="round" stroke-linejoin="round" opacity="${k.b=="Moon"?.6:.95}"/>`;
    let bst=null;const w=k.name.length*7.5;
    for(let i=2;i<=n-2;i+=2){const X=x(o.times[i]),Y=y(k.h[i].alt)-9;if(k.h[i].alt<7||X<w/2+6||X>W-w/2-46||Y<16)continue;
      let q=60;for(const l of placed)q=Math.min(q,Math.hypot((l[0]-X)/1.8,(l[1]-Y)*1.6));
      for(const v of vis)if(v!=k)for(const j of[-3,0,3]){const p=v.h[i+j];if(p)q=Math.min(q,Math.abs(y(p.alt)-Y+4)*1.3)}
      if(placed.some(l=>Math.abs(l[1]-Y)<17&&Math.abs(l[0]-X)<(l[2]+w)/2+4))q-=200;q+=k.h[i].alt/12;if(!bst||q>bst[0])bst=[q,X,Y,w]}
    if(bst){placed.push([bst[1],bst[2],bst[3]]);lab.push(`<text x="${bst[1]}" y="${bst[2]}" text-anchor="middle" style="font-weight:700;fill:${k.color};paint-order:stroke;stroke:#061620;stroke-width:5px">${k.name}</text>`)}
  });
  g+=`<path d="M0 ${H}V${b+2}${Array.from({length:25},(_,i)=>`Q${(i+.5)*W/25} ${b-3-(i*7%5)*1.6} ${(i+1)*W/25} ${b+1+(i%3)}`).join("")}V${H}Z" fill="#071820"/>`;
  const step=W/((o.z-o.a)/36e5)<34?2:1;
  for(let t=Math.ceil(o.a/36e5)*36e5;t<o.z;t+=36e5){const h=parseInt(hm(t));if(h%step==0&&x(t)>14&&x(t)<W-14)g+=`<text x="${x(t)}" y="${H-10}" text-anchor="middle" opacity=".85">${h} h</text>`}
  s.innerHTML=g+'<g id="cur"></g><g pointer-events="none">'+[30,60].map(a=>`<text x="${W-8}" y="${y(a)-6}" text-anchor="end" style="paint-order:stroke;stroke:#0b2029;stroke-width:5px;stroke-linejoin:round">${a}°</text>`).join("")+lab.join("")+"</g>";drawCursor();
}
function drawCursor(){
  $("sceneT").textContent=hm(T);askScene();
  const o=night,s=$("chart"),W=s.clientWidth,H=s.clientHeight,b=H-34,X=(T-o.a)/(o.z-o.a)*W,i=Math.max(0,Math.min(o.times.length-1,Math.round((T-o.a)/(10*MIN)))),up=o.bodies.filter(k=>k.h[i].alt>0&&(k.mag<6||k.ok)&&!near(k.b,T));
  if($("cur"))$("cur").innerHTML=`<path d="M${X} 0V${b}" stroke="#ff8a6b" stroke-width="2"/>`+up.map(k=>`<circle cx="${X}" cy="${b-k.h[i].alt/90*(b-16)}" r="5" fill="${k.color}" stroke="#0c242e" stroke-width="1.500"/>`).join("");
  const eyeOk=up.filter(k=>k.mag<3),fa=up.filter(k=>k.mag>=3).map(k=>k.name);$("read").textContent=`${eyeOk.sort((p,q)=>p.mag-q.mag).map(k=>`${k.name} ${k.h[i].alt<3?"au ras de l'horizon":`à ${Math.round(k.h[i].alt)}°`} ${vers(k.h[i].az)}`).join(", ")||"Aucune planète visible à l'œil nu"}.${fa.length?` Aux instruments\u00a0: ${list(fa)}.`:""}`;
}

/* ---------- carte ---------- */
const cv=$("sky"),cx=cv.getContext("2d");const aim={on:0,want:0,m:[[1,0,0],[0,0,1],[0,1,0]],yaw:0,z:1};let hits=[],raf=0,cw=0,ch=0;
const starCol=bv=>bv<0?"#b9d2ff":bv<.35?"#e3ecff":bv<.8?"#fffaf0":bv<1.3?"#ffe2b8":"#ffc394";
const glows={};
function halo(c,x,y,r,col,o){let g=glows[col];if(!g){g=glows[col]=document.createElement("canvas");g.width=g.height=96;const k=g.getContext("2d"),q=k.createRadialGradient(48,48,0,48,48,48);for(const[a,b]of[[0,"ff"],[.12,"aa"],[.35,"3a"],[1,"00"]])q.addColorStop(a,col+b);k.fillStyle=q;k.fillRect(0,0,96,96)}const a=c.globalAlpha;c.globalAlpha=o;c.drawImage(g,x-r,y-r,2*r,2*r);c.globalAlpha=a}
const ask=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;drawSky()})};
const mist=[1,2].map(()=>{const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d"),r=g.createRadialGradient(32,32,0,32,32,32);for(let i=0;i<=10;i++)r.addColorStop(i/10,`rgba(185,215,214,${(.62*(Math.exp(-((i/5.2)**2))-Math.exp(-3.698))).toFixed(3)})`);g.fillStyle=r;g.fillRect(0,0,64,64);return c})[0];
const brume=document.createElement("canvas");
function voie(cx,cw,ch,s,P,al){
  const q=Math.max(1,Math.min(7,s/14)),w=Math.ceil(cw/q)+2,h=Math.ceil(ch/q)+2,c=brume.getContext("2d");if(brume.width!=w||brume.height!=h){brume.width=w;brume.height=h}else c.clearRect(0,0,w,h);
  for(const[v,l]of milky){const p=P(v);if(p&&p[0]>-s&&p[0]<cw+s&&p[1]>-s&&p[1]<ch+s){c.globalAlpha=Math.min(1,2.5*al(l));c.drawImage(mist,(p[0]-s/2)/q,(p[1]-s/2)/q,s/q,s/q)}}
  cx.imageSmoothingQuality="high";cx.globalAlpha=.5;cx.drawImage(brume,0,0,w*q,h*q);cx.globalAlpha=1}
const topR=()=>cw<700&&ch>cw*.9?46:0,midY=()=>(ch+topR())/2;
function geom(){if(aim.on)return aimGeom();const m=topR(),R0=Math.max(40,Math.min(cw,ch-m)/2-22);return{R:R0*view.z,X:cw/2+view.x,Y:midY()+view.y}}
function proj(h,g){if(aim.on){const w=aimCam(h.alt,h.az),k=1+w[2];return w[2]<.2?null:[cw/2+g.S*w[0]/k,ch/2-g.S*w[1]/k]}const r=Math.tan((90-h.alt)/2*RAD)*g.R,a=(h.az-view.face)*RAD;return[g.X+r*Math.sin(a),g.Y+r*Math.cos(a)]}
function clampView(){if(aim.on)return;const m=Math.min(cw,ch)/2*view.z;view.x=Math.max(-m,Math.min(m,view.x));view.y=Math.max(-m,Math.min(m,view.y));if(view.z<=1.02){view.x=0;view.y=sel&&!$("info").hidden?Math.min(0,view.y):0}} // sans zoom, seule une fiche ouverte décale la carte
function drawSky(){
  const d=Math.min(2,devicePixelRatio||1);cw=cv.clientWidth;ch=cv.clientHeight;if(!cw)return;
  if(cv.width!=Math.round(cw*d)||cv.height!=Math.round(ch*d)){cv.width=Math.round(cw*d);cv.height=Math.round(ch*d)}
  clampView();cx.setTransform(d,0,0,d,0,0);cx.fillStyle="#071820";cx.fillRect(0,0,cw,ch);
  const g=geom(),r=mat(T),Z=aim.on?1.7+aim.z*.7:view.z,ec=Math.max(1,Math.min(1.35,Math.min(cw,ch)/520)),px=n=>Math.round(n*Math.sqrt(ec)),sa=aim.on?-20:sunAlt(T,r),P=(v,m=aim.on?2.5:-1)=>{const h=hor(v,r);return h.alt<m?null:proj(h,g)},inn=(p,m=20)=>p&&p[0]>-m&&p[0]<cw+m&&p[1]>-m&&p[1]<ch+m,boxes=[];
  hits=[];boxes.push([0,0,132,62],[cw-(aim.on?250:190),0,cw,62]);if(aim.on&&hudR)boxes.push(hudR);if(aim.on&&innerWidth>=900&&innerHeight>560&&innerWidth>innerHeight)boxes.push([cw-340,ch-165,cw,ch]);dits.clear();if(sel&&!$("info").hidden)boxes.push([0,$("info").offsetTop-4,460,ch]);
  const pg=Z<1.35?progIds():null,dp=[];if(layers.deep&&sa<-6)for(const o of deep){if(pg?!pg.has(o.id)&&o!=sel:o.mag>4.6+Z*1.5)continue;const p=P(o.v);if(inn(p)){dp.push([o,p]);boxes.push([p[0]-6,p[1]-6,p[0]+6,p[1]+6])}}
  const text=(s,x,y,col,font,al="center",force)=>{cx.font=font;const w=cx.measureText(s).width,x0=al=="center"?x-w/2:x,b=[x0-2,y-12,x0+w+2,y+4];
    if(!force&&(b[0]<2||b[2]>cw-2||[b[0],b[2]].some(q=>{const e=g.R-Math.hypot(q-g.X,y-5-g.Y);return aim.on?(g.out?-e:e)<24:e<3})))return;
    if(!force&&boxes.some(q=>q[0]<b[2]&&q[2]>b[0]&&q[1]<b[3]&&q[3]>b[1]))return;boxes.push(b);dits.add(s);cx.textAlign=al;cx.fillStyle=col;cx.fillText(s,x,y)};
  const F='"Alegreya Sans",sans-serif',SF='"Josefin Sans",sans-serif';
  cx.save();cx.beginPath();cx.arc(g.X,g.Y,g.R,0,7);if(g.out)cx.rect(0,0,cw,ch);cx.clip("evenodd");
  const c=skyColor(sa),gr=aim.on?cielVise(g):cx.createRadialGradient(g.X,g.Y,0,g.X,g.Y,g.R);if(!aim.on)gr.addColorStop(0,`rgb(${c.map(v=>v*.9|0)})`);if(!aim.on)gr.addColorStop(1,`rgb(${c.map(v=>Math.min(255,v*1.25+12)|0)})`);cx.fillStyle=gr;cx.fillRect(0,0,cw,ch);
  if(layers.milky&&sa<-9){ // peinte en petit puis agrandie : plus douce, sans grain, et bien moins de travail pour le téléphone
    const s=(g.S||g.R)*.17,k=1/Math.sqrt(Math.max(1,Z*.45));voie(cx,cw,ch,s,v=>P(v,-1),l=>(.05+l*.035)*k)}
  cx.strokeStyle="rgba(238,243,234,.1)";cx.lineWidth=1;for(const a of aim.on?[]:[30,60]){cx.beginPath();cx.arc(g.X,g.Y,Math.tan((90-a)/2*RAD)*g.R,0,7);cx.stroke()}
  if(layers.lines)for(const k of lines){const on=sel?.fig&&sel.id==k.id;cx.strokeStyle=on?"#ff8a6b":"rgba(150,196,196,.5)";cx.lineWidth=on?2.5:1.1;cx.beginPath();for(const l of k.l){let q=null;for(const v of l){const h=hor(v,r),p=h.alt>-25?proj(h,g):null;if(p&&q){cx.moveTo(...q);cx.lineTo(...p)}q=p}}cx.stroke()}
  const lim=sa>-1?0:sa>-6?2:sa>-12?4:Math.min(5.6,4.3+Z*.45),named=[];
  for(const s of stars){if(s.mag>lim)break;const p=P(s.v);if(!inn(p))continue;const q=Math.max(.55,(4.9-s.mag)*.62)*(1+(Z-1)*.12)*ec;cx.fillStyle=starCol(s.bv);cx.globalAlpha=s.mag>4.5?.7:1;if(s.mag<1.6)halo(cx,p[0],p[1],q*4.5,starCol(s.bv),.5);cx.beginPath();cx.arc(p[0],p[1],q,0,7);cx.fill();if(s.name){hits.push([p,s]);if(s.mag<.9+Z*.75)named.push([s,p,q])}}
  if(Z>3.4&&sa<-12){const l=Math.min(6.7,5.6+(Z-3.4)*.35);cx.globalAlpha=.65;for(const s of faint){if(s.mag>l)break;const p=P(s.v);if(!inn(p,2))continue;cx.fillStyle=starCol(s.bv);cx.fillRect(p[0]-.8,p[1]-.8,1.6,1.6)}}
  cx.globalAlpha=1;
  const bods=BODIES.map(b=>{const v=bodyVec(b.b,T);return{...b,v,p:P(v,-1)}}).concat({id:"Soleil",b:"Sun",name:"Soleil",color:"#fff2b8",planet:1,v:bodyVec("Sun",T),p:P(bodyVec("Sun",T),-1)}).filter(b=>inn(b.p));
  {const b=sel&&bods.find(b=>b.b==sel.b);if(b)boxes.push([b.p[0]-17,b.p[1]-17,b.p[0]+17,b.p[1]+17])}
  for(const b of bods){const faint=/Ur|Ne/.test(b.b),R=/Moon|Sun/.test(b.b)?11:faint?3:/Mars|Merc/.test(b.b)?4.5:6;
    if(!faint)halo(cx,b.p[0],b.p[1],R*3.6,b.color,.55);
    if(b.b=="Moon"&&moonTex)drawMoon(cx,b.p,R+2,T,v=>proj(hor(v,r),g));
    else{cx.fillStyle=b.color;cx.beginPath();cx.arc(...b.p,R,0,7);cx.fill();if(b.b=="Saturn"){cx.strokeStyle=b.color;cx.lineWidth=1.5;cx.beginPath();cx.ellipse(...b.p,R*1.9,R*.6,-.35,0,7);cx.stroke()}}
    const hw=b.name.length*4+4,hf=aim.on?1e9:Math.max(0,Math.sqrt(Math.max(0,g.R**2-(b.p[1]-g.Y)**2))-hw-8),bx=Math.max(hw+2,Math.min(cw-hw-2,Math.max(g.X-hf,Math.min(g.X+hf,b.p[0])))),hit=y=>boxes.some(q=>q[0]<bx+hw&&q[2]>bx-hw&&q[1]<y+4&&q[3]>y-12),ly=b.p[1]-(sel&&sel.b==b.b?Math.max(R+6,24):R+6);text(b.name,bx,hit(ly)?b.p[1]+(sel&&sel.b==b.b?34:R+16):ly,b.color,`700 ${px(15)}px ${F}`,"center",1);hits.push([b.p,b,8])}
  if(layers.names){for(const k of cons){const p=P(k.v);if(!inn(p)||k.rank>1+Z||!aim.on&&Math.hypot(p[0]-g.X,p[1]-g.Y)>g.R-k.name.length*3.6)continue;text(k.name,p[0],p[1],"rgba(169,198,195,.95)",`600 ${px(Z>1.6?16:13)}px ${SF}`);hits.push([p,k,0])}
    for(const[s,p,q]of named)text(s.name,p[0]+q+4,p[1]+4,"#eef3ea",px(14)+"px "+F,"left")}
  for(const[o,p]of dp){const gal=/^[sei]$/.test(o.type);cx.strokeStyle="#ff8a6b";cx.lineWidth=1.5;cx.beginPath();if(gal)cx.ellipse(...p,6,3,-.5,0,7);else cx.arc(...p,4.5,0,7);cx.stroke();hits.push([p,o,4]);if(Z>1.4)text(o.id,p[0]+8,p[1]+4,"#ffb29c",px(14)+"px "+F,"left")}
  if(sel&&!sel.fig){const p=P(sel.b?bodyVec(sel.b,T):sel.v);if(p){const h=hor(sel.b?bodyVec(sel.b,T):sel.v,r),k=aim.on?0:g.R*RAD/2/Math.cos((90-h.alt)/2*RAD)**2;cx.strokeStyle="#ff5a4d";cx.lineWidth=1.6;if(k*2>24&&sel.b!="Sun"){for(const d of[.25,1,2])if(k*d>4){cx.beginPath();cx.arc(...p,k*d,0,7);cx.stroke()}}else{cx.lineWidth=2.5;cx.beginPath();cx.arc(...p,17,0,7);cx.stroke()}}}
  cx.restore();
  if(aim.on)solVise(g);else{cx.strokeStyle="#2a525e";cx.lineWidth=2;cx.beginPath();cx.arc(g.X,g.Y,g.R,0,7);cx.stroke()}
  if(aim.on)drawAim(g,r,SF);else [["N",0],["NE",45],["E",90],["SE",135],["S",180],["SO",225],["O",270],["NO",315]].forEach(([s,a])=>{const q=(a-view.face)*RAD,k=g.R+12;cx.font=`600 ${s[1]?13:18}px ${SF}`;cx.textAlign="center";cx.fillStyle=s[1]?"#a9c6c3":"#ff8a6b";cx.fillText(s,g.X+k*Math.sin(q),g.Y+k*Math.cos(q)+6)});
  drawInfo(r);
}
let infoOf=null;
const figDeep=c=>deep.filter(d=>d.cons==c.name&&d.mag<9).sort((a,b)=>a.mag-b.mag).slice(0,3);
let culC={};function figTxt(c){ // étoiles principales et meilleure heure de la nuit affichée
  const k=[c.id,night.d,place.lat,place.lon].join();if(culC.k!=k){const e=stars.filter(x=>x.name&&x.mag<3.6&&consOf(x.ra,x.dec)==c.name).sort((a,b)=>a.mag-b.mag).slice(0,3).map(x=>x.name);let b=null;night.times.forEach((t,i)=>{if(night.sun[i]>-10)return;const h=hor(c.v,mat(t));if(!b||h.alt>b[1])b=[t,h.alt,h.az]});
    culC={k,t:(e.length>1?`Ses étoiles les plus brillantes : ${list(e)}. `:e.length?`Son étoile la plus brillante : ${e[0]}. `:"")+(b&&b[1]>8?`Au plus haut à ${hm(b[0])}, ${Math.round(b[1])}° ${vers(b[2])}.`:"Elle reste trop basse cette nuit.")}}return culC.t}
function recenter(){ // place l'astre dans l'espace libre au-dessus de la fiche
  if(!sel||aim.on)return;if(cv.clientHeight!=ch)drawSky();const h=hor(sel.b?bodyVec(sel.b,T):sel.v,mat(T));if(h.alt<0)return;const p=proj(h,geom()),top=topR()?62:20,b=$("info").hidden||$("info").offsetWidth<cw*.7?ch:$("info").offsetTop;if(view.z<1.1){const d=p[1]-(b-42);if(d>0){view.y-=d;drawSky()}return}const i=$("info"),dx=ch<500&&b==ch&&!i.hidden?i.offsetLeft+i.offsetWidth:0;view.x+=(dx+cw)/2-p[0];view.y+=(top+Math.max(b,top+60))/2-p[1];drawSky()} // téléphone couché : à droite de la fiche
function drawInfo(r){
  const e=$("info");if(e.hidden!=!sel){e.hidden=!sel;if(cv.clientHeight!=ch)ask()}if(!sel)return; // sur un écran court, ouvrir la fiche agrandit la carte
  const s=sel;if(infoOf!=s){infoOf=s;e.classList.remove("open")}let v=s.v,ra=s.ra,de=s.dec,t="";
  if(s.b){const q=bodyEq(s.b,T);ra=q.ra*15;de=q.dec;v=vec(ra,de);const il=A.Illumination(s.b,new Date(T));t=`${s.b=="Sun"?"Étoile":s.b=="Moon"?phaseName(A.MoonPhase(new Date(T)))+", éclairée à "+Math.round(il.phase_fraction*100)+" %":"Planète, magnitude "+num(il.mag)}. ${consOf(ra,de)}.`;if(s.b=="Sun")t+=" Ne jamais le viser sans filtre adapté.";if(near(s.b,T))t+=" "+DANGER}
  else if(s.rad)t="Les météores semblent jaillir de ce point, mais ils filent dans tout le ciel. Allonge-toi et regarde un peu à côté.";
  else if(s.fig)t=figTxt(s);
  else if(s.star)t=`Étoile de magnitude ${num(s.mag)}. ${consOf(ra,de)}.`;
  else t=`${s.id!=s.name?s.id+". ":""}${N.types[s.type]}, magnitude ${num(s.mag)}${s.size>=1?`, ${s.dim.replace("x"," × ")} minute${s.size<2?"":"s"} d'arc`:""}. ${s.cons}. ${s.tip}`;
  const h=hor(v,r),R=((ra+360)%360)/15,D=Math.abs(de);
  const go=near(s.b,T)?"Trop près du Soleil, ne la vise pas":N.go[s.id];const html=`<h3>${esc(s.name)}</h3><p><b>${h.alt>0?`${Math.round(h.alt)}° de haut, ${vers(h.az)}`:"Sous l'horizon à cette heure"}</b>${go?`. ${esc(go)}`:""}</p>${s.fig?`<p class="figt">${esc(t).replace(/^(Ses? .*?|Son .*?)\. (?=Au plus|Elle)/,"<span>$1. </span>")}</p>`:""}<div class="more"><p>${esc(t)}</p>${s.fig?"":`<p class="note">AD ${Math.floor(R)} h ${String(Math.floor(R%1*60)).padStart(2,"0")}, déc. ${de<0?"−":"+"}${Math.floor(D)}° ${String(Math.floor(D%1*60)).padStart(2,"0")}′ (J2000)</p>`}${s.deep||s.b&&s.b!="Sun"?`<p class="note">Cercles rouges en zoomant : 0,5°, 2° et 4°, comme un Telrad.</p>`:""}</div><div class="acts">${s.fig?figDeep(s).map(d=>`<button type="button" class="goeye" data-aller="${esc(d.id)}">${esc(d.name)}</button>`).join(""):`<button type="button" class="goeye" data-more="1">${e.classList.contains("open")?"Réduire":"Détails"}</button>`}${s.b!="Sun"&&(s.b||s.deep)?`<button type="button" class="goeye" data-eye="${esc(s.id)}">Voir à l'oculaire</button>`:""}</div><button type="button" aria-label="Fermer la fiche">×</button>`;if(e._h!=html)e.innerHTML=e._h=html;
}
function zoomAt(f,x,y){if(aim.on){aim.z=Math.max(.7,Math.min(5,aim.z*f));return ask()}const z=Math.max(1,Math.min(18,view.z*f)),k=z/view.z;x-=cw/2;y-=midY();view.x=x-(x-view.x)*k;view.y=y-(y-view.y)*k;view.z=z;ask()}
function focusOn(o,z=2.4){sel=o;if(aim.on)return ask();const h=hor(o.b?bodyVec(o.b,T):o.v,mat(T));cw=cv.clientWidth;ch=cv.clientHeight;if(h.alt>0){view.z=Math.max(z,view.z);view.face=Math.round(h.az/90)*90%360;view.x=view.y=0;const p=proj(h,geom());view.x=cw/2-p[0];view.y=ch*.42-p[1]}drawFace();drawSky();recenter()}
const pts=new Map;let moved=0;
cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.offsetX,e.offsetY]);if(pts.size==1)moved=0});
cv.addEventListener("pointermove",e=>{const p=pts.get(e.pointerId);if(!p)return;const q=[e.offsetX,e.offsetY];moved+=Math.hypot(q[0]-p[0],q[1]-p[1]);
  if(pts.size==1){if(moved>5&&aim.on){aim.yaw-=(q[0]-p[0])*115/aimGeom().S;aim.tip=0;aim.tire=1}else if(moved>5){view.x+=q[0]-p[0];view.y+=q[1]-p[1]}}
  else{const o=[...pts].find(k=>k[0]!=e.pointerId)[1],a=Math.hypot(p[0]-o[0],p[1]-o[1]),b=Math.hypot(q[0]-o[0],q[1]-o[1]);moved=99;zoomAt(b/(a||1),(q[0]+o[0])/2,(q[1]+o[1])/2)}
  pts.set(e.pointerId,q);ask()});
const end=e=>{if(aim.tire){aim.tire=0;garde()}if(!pts.delete(e.pointerId)||aim.cal||e.type!="pointerup"||moved>8||pts.size)return;let b=null;for(const[p,o,bonus=0]of hits){const d=Math.hypot(p[0]-e.offsetX,p[1]-e.offsetY)-bonus;if(d<26&&(!b||d<b[0]))b=[d,o]}sel=b?b[1]:null;drawSky();if(!sel&&view.z<1.1&&!aim.on){view.x=view.y=0;ask()}if(sel&&!aim.on&&e.offsetY>$("info").offsetTop-24)recenter()};
cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end);
cv.addEventListener("wheel",e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY)},{passive:false});
cv.addEventListener("keydown",e=>{const k={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];if(k){view.x+=k[0];view.y+=k[1]}else if(e.key=="+"||e.key=="=")zoomAt(1.3,cw/2,ch/2);else if(e.key=="-")zoomAt(.77,cw/2,ch/2);else return;e.preventDefault();ask()});
const zoomBtn=f=>{let x=cw/2,y=ch/2;if(sel&&!aim.on){const h=hor(sel.b?bodyVec(sel.b,T):sel.v,mat(T)),p=h.alt>0&&proj(h,geom());if(p&&p[0]>0&&p[0]<cw&&p[1]>0&&p[1]<ch)[x,y]=p}zoomAt(f,x,y)};
$("zin").onclick=()=>zoomBtn(1.5);$("zout").onclick=()=>zoomBtn(1/1.5);$("z0").onclick=()=>{view.z=aim.z=1;ask()};
$("info").onclick=e=>{const y=e.target.dataset.eye,al=e.target.dataset.aller;if(al)return focusOn(deep.find(d=>d.id==al),4);if(e.target.dataset.more){$("info").classList.toggle("open");drawSky();return recenter()}if(y){eyeId=y;save("eye",y);fitEye();location.hash="oculaire"}else if(e.target.closest("button")){sel=null;if(view.z<1.1)view.x=view.y=0;ask()}};
function drawFace(){$("face").innerHTML=[["N",0,"nord"],["E",90,"est"],["S",180,"sud"],["O",270,"ouest"]].map(f=>`<button type="button" data-a="${f[1]}" aria-label="Regarder vers : ${f[2]}" aria-pressed="${view.face==f[1]}">${f[0]}</button>`).join("")}
$("face").onclick=e=>{const b=e.target.closest("button");if(!b)return;const old=view.face;view.face=+b.dataset.a;const a=(old-view.face)*RAD,{x,y}=view;view.x=x*Math.cos(a)+y*Math.sin(a);view.y=-x*Math.sin(a)+y*Math.cos(a);drawFace();ask()};
const LAY={lines:"Figures",names:"Noms",deep:"Ciel profond",milky:"Voie lactée"};
const drawLayers=()=>$("layers").innerHTML=Object.entries(LAY).map(([k,n])=>`<button type="button" data-k="${k}" aria-pressed="${!!layers[k]}">${n}</button>`).join("");
$("layers").onclick=e=>{const k=e.target.dataset.k;if(k){layers[k]=layers[k]?0:1;save("layers",layers);drawLayers();ask()}};
const key=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/œ/g,"oe").replace(/^(l'|les? |la )/,"").replace(/\s+/g,"");
const index=[...BODIES,{id:"Soleil",b:"Sun",name:"Soleil",color:"#fff2b8",planet:1},...cons,...deep,...stars.filter(s=>s.name)];
$("objs").innerHTML=[...new Set(index.flatMap(o=>o.deep&&o.id!=o.name?[o.name,o.id]:[o.name]))].map(n=>`<option value="${esc(n)}">`).join("");
function search(final){let q=key($("find").value);q=N.alias[q]?key(N.alias[q]):q;$("findMsg").textContent="";if(!q)return;
  const ex=index.find(o=>key(o.name)==q||key(String(o.id||""))==q||key(o.la||"")==q||o.ngc&&key(o.ngc)==q),o=ex||final&&index.find(o=>key(o.name).includes(q)||key(String(o.id||"")).includes(q));
  if(!o){if(final){sel=null;ask()}if(final)$("findMsg").textContent="Aucun astre de ce nom dans le catalogue.";return}
  focusOn(o);if(hor(o.b?bodyVec(o.b,T):o.v,mat(T)).alt<0)$("findMsg").textContent=`${o.name} est sous l'horizon à ${hm(T)}. Déplace l'heure.`}
$("find").oninput=()=>search(0);$("find").onkeydown=e=>{if(e.key=="Enter"){search(1);e.target.blur()}};

/* ---------- panorama de l'accueil ---------- */
const sv=$("scene"),sc=sv.getContext("2d");let sRaf=0,sAz=null,intro=0,nait=1,vide=load("vide",0),son=load("son",0);const cote={},pas01=v=>Math.max(0,Math.min(1,v)),calme=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
const zs={z:1,x:0,y:0}; // zoom du ciel de l'accueil : point affiché = point × z + (x, y)
const askScene=()=>{if(!sRaf&&cur=="soir")sRaf=requestAnimationFrame(()=>{sRaf=0;drawScene(intro||T)})};
const ridge=(n,seed)=>{let s=seed;const R=()=>(s=s*16807%2147483647)/2147483647,a=[.5,.5];while(a.length<n)for(let i=a.length-1,k=1/a.length;i>0;i--)a.splice(i,0,(a[i]+a[i-1])/2+(R()-.5)*k*1.5);return a};
const PEAKS=[ridge(64,4242),ridge(64,977),ridge(32,31337)],SOL=PEAKS[2].map((v,i)=>.5+.35*Math.sin(i/5.5+2.2)+.1*Math.sin(i/2.1));let zo=null,astresVus=[];
// neige de saison sur les sommets lointains
const neigeA=d=>{const m=(+d.slice(5,7)-1+(place.lat<0?6:0))%12;return Math.abs(place.lat)<30?0:[1,1,.85,.5,.15,0,0,0,0,.1,.5,.8][m]};
const sceneGeo=(W,H)=>{const hy=H-(H<560?146:W<900?272:190);return{hy,S:Math.min(W*.85,H<560?(hy-40)/.5:W<900?(hy-70)/.62:(hy-280)/.56)}};
let lastAz=180,moonDay="",autoAz=null,autoD="";
function drawMoon(c,p,R,t,P){const a=aspect("Moon",t),q=a.rot*RAD,v=bodyVec("Moon",t),w=P(v.map((k,i)=>k+.01*(a.N[i]*Math.cos(q)-a.E[i]*Math.sin(q))));c.save();c.translate(...p);if(w){const q=Math.atan2(w[0]-p[0],p[1]-w[1]);c.rotate(zo?q+wrap(zo.rot-q/RAD)*RAD*zo.e:q)}const im=moonCanvas(A.MoonPhase(new Date(t)),zo?160:Math.max(56,R*1.4),A.Libration(new Date(t)),earthShadow(t)),cl=R<40?zo?1-pas01(zo.k/.6):1:0;c.imageSmoothingQuality="high";c.drawImage(im,-R,-R,2*R,2*R);if(cl){c.globalCompositeOperation="lighter";c.globalAlpha=.42*cl;c.drawImage(im,-R,-R,2*R,2*R)}c.restore()}
// l'observateur (bonhomme.js) vit sur son propre calque : il bouge sans redessiner le ciel
const obsC=$("obs"),oc=obsC.getContext("2d"),bh=Bonhomme.neuf(),obG={};let obR=0,obN=0,obA=0,obVu=true;const obLa=()=>bh.d<24;
function dessObs(n){if(!obG.w)return;const d=Math.min(3,devicePixelRatio||1),w=Math.round(obG.w*d),h=Math.round(obG.h*d);if(obsC.width!=w||obsC.height!=h){obsC.width=w;obsC.height=h}oc.setTransform(1,0,0,1,0,0);oc.clearRect(0,0,w,h);if(bh.d>=obG.loin)return;oc.setTransform(-obG.ob*d,0,0,obG.ob*d,obG.x*d,obG.y*d);Bonhomme.dessine(oc,bh,n/1000,{rim:obG.rim,lampe:obG.lampe,froid:obG.froid,vie:calme()?0:1})}
const obBouge=()=>bh.but?bh.d<obG.loin:bh.p>0;
function obTour(n){obR=0;if(cur!="soir"||document.hidden||!obVu||calme())return;const m=obBouge();if(m){const la=obLa(),p0=bh.p,k0=Math.floor(bh.d/22);Bonhomme.avance(bh,Math.min(.04,Math.max(0,n-obN)/1000),obG.loin);if(la!=obLa())askScene();if(k0!=Math.floor(bh.d/22))Sons.joue("pas",obG.neige);for(const s of[.34,.55])if((p0<s)!=(bh.p<s))Sons.joue("pas",obG.neige);for(const s of[1,1.18,1.32])if((p0<s)!=(bh.p<s))Sons.joue("clic")}obN=n;if(m||n-obA>30){obA=n;dessObs(n)}if(m||!bh.but)obR=requestAnimationFrame(obTour)}
const obVa=()=>{if(!obR&&!calme()){obN=performance.now();obR=requestAnimationFrame(obTour)}};
function placeObs(oX,sol,ob,W,rim,lampe,froid,neige){const g=obG,x=130*ob,y=160*ob,l=oX-x,neuf=g.l!==l||g.t!==sol-y||g.W!==W||g.ob!==ob;Object.assign(g,{l,t:sol-y,W,ob,x,y,w:W-l,h:y+14,rim,lampe,froid,neige,loin:(W-oX)/ob+92});
  if(neuf){obsC.style.cssText=`left:${l}px;top:${g.t}px;width:${g.w}px;height:${g.h}px`;$("obsB").style.cssText=`left:${oX-116*ob}px;top:${sol-138*ob}px;width:${Math.min(W-oX,58*ob)+116*ob}px;height:${138*ob+8}px`;if(bh.but&&!obR)bh.d=g.loin;dessObs(performance.now())}else if(calme())dessObs(0);obVa()}
function bouge(){bh.but=bh.but?0:1;$("obsB").setAttribute("aria-label",bh.but?"Rappeler l'observateur":"Faire partir l'observateur");try{navigator.vibrate?.(8)}catch{}
  if(calme()){Object.assign(bh,bh.but?{p:Bonhomme.PLI,phi:1,d:obG.loin}:{p:0,phi:0,d:0});dessObs(0);return askScene()}obVa()}
new IntersectionObserver(e=>{obVu=e.at(-1).isIntersecting;if(obVu)obVa()}).observe(obsC.parentNode);document.addEventListener("visibilitychange",()=>{if(!document.hidden)obVa()});
function drawScene(t){
  const d=Math.min(2,devicePixelRatio||1),W=sv.clientWidth,H=sv.clientHeight;if(!W||!night)return;
  if(sv.width!=Math.round(W*d)||sv.height!=Math.round(H*d)){sv.width=Math.round(W*d);sv.height=Math.round(H*d)}
  const c=sc,r=mat(t),az0=lastAz=sAz??(moonDay==night.d||superMoon(night)?hor(bodyVec("Moon",t),r).az:autoAz??(place.lat<0?0:180)),{hy,S}=sceneGeo(W,H),Zs=zs.z,hz=hy*Zs+zs.y,sun=hor(bodyVec("Sun",t),r),sa=sun.alt;
  const D=v=>{const h=hor(v,r),a=(h.az-az0)*RAD,k=Math.cos(h.alt*RAD),z=k*Math.cos(a);return[k*Math.sin(a),Math.sin(h.alt*RAD),z,h.alt]},P0=v=>{const w=D(v);return w[2]<-.3||w[3]<-2?null:[(W/2+S*w[0]/(1+w[2]))*Zs+zs.x,(hy-S*w[1]/(1+w[2]))*Zs+zs.y]},zp=zo?zo.z:1,zz=zp*Zs,q0=zo&&P0(bodyVec(zo.b,t)),fx=q0?q0[0]+(zo.c[0]-q0[0])*zo.e:0,fy=q0?q0[1]+(zo.c[1]-q0[1])*zo.e:0,P=q0?v=>{const p=P0(v);return p&&[fx+(p[0]-q0[0])*zp,fy+(p[1]-q0[1])*zp]}:P0,inn=p=>p&&p[0]>-20&&p[0]<W+20&&p[1]>-20&&p[1]<(zo?H:hz)+20;
  const mixc=(a,b,f)=>a.map((v,i)=>Math.round(v+(b[i]-v)*f)),rgb=a=>`rgb(${a})`,day=Math.max(0,Math.min(1,(sa+14)/14)),low=mixc([22,66,82],skyColor(Math.min(3,sa+1)),day);
  c.setTransform(d,0,0,d,0,0);const g=c.createLinearGradient(0,zs.y,0,hz);g.addColorStop(0,rgb(mixc([4,13,20],[28,82,104],day*day)));g.addColorStop(.55,rgb(mixc([8,30,41],[52,122,138],day*day)));g.addColorStop(1,rgb(low));c.fillStyle=g;c.fillRect(0,0,W,H);
  if(sa>-15&&sa<4){const x=(W/2+S*Math.tan(wrap(sun.az-az0)*RAD/2))*Zs+zs.x,q=c.createRadialGradient(x,hz,0,x,hz,W*.9*Zs),o=Math.min(1,(sa+15)/9);q.addColorStop(0,`rgba(255,170,120,${.85*o})`);q.addColorStop(.4,`rgba(255,120,95,${.32*o})`);q.addColorStop(1,"rgba(255,120,95,0)");if(Math.abs(x)<W*4*Zs){c.fillStyle=q;c.fillRect(0,0,W,hz+64)}}
  const dark=Math.max(0,Math.min(1,(-sa-5)/9));
  const mh=hor(bodyVec("Moon",t),r).alt,mf=mh>0?A.Illumination("Moon",new Date(t)).phase_fraction:0,mw=Math.max(0,Math.min(1,(-sa-10)/7))*(1-.82*mf**1.6)*{ville:.25,peri:.8,camp:1,mont:1.15}[skyq];
  const ob=H<560?.82:W<700?.98:1.35,oX=W<700?W-48:W*.76,onOb=(x,y,w)=>Zs==1&&obLa()&&x<oX+36*ob&&x+w>oX-106*ob&&y>hy+61-(x+w<oX-30*ob?132:108)*ob;
  const hd=document.querySelector("header").offsetHeight-2,oR=sv.getBoundingClientRect(),TB=vide||zo||Zs>1?[]:["head","evNow","hello","cielB"].map(i=>$(i)).filter(e=>!e.hidden).map(e=>{const q=e.getBoundingClientRect();return[q.left-oR.left-6,q.top-oR.top-4,q.right-oR.left+6,q.bottom-oR.top+6]}),na=pas01((nait-.75)*4);
  if(dark){const k=mw*pas01((nait-.3)*2);if(k>.01)voie(c,W,H,S*.24*Zs,P,l=>k*(.04+l*.034));
    c.globalAlpha=dark*.28;c.strokeStyle="#a9d4d4";c.lineWidth=1;c.beginPath();for(const k of lines)for(const l of k.l){let q=null;for(const v of l){const p=P(v);if(p&&q&&Math.abs(p[0]-q[0])<W/2*zz){const f=pas01((nait-.35)*1.8);if(f){c.moveTo(...q);c.lineTo(q[0]+(p[0]-q[0])*f,q[1]+(p[1]-q[1])*f)}}q=p}}c.stroke()}
  const names=[],sci=[];for(const s of stars){if(s.mag>5.3)break;const o=Math.max(0,Math.min(1,(-sa-3-s.mag*1.6)/3))*pas01((nait*1.7-(s.mag+1.5)/6.8)*4);if(!o)continue;const p=P(s.v);if(!inn(p))continue;const q=Math.max(.5,(4.700-s.mag)*.5)*(1+(Zs>1?Math.min(4,Zs-1)*.2:0)+(zp-1)*.1);c.globalAlpha=o*(s.mag>4?.6:1);if(s.mag<1.7)halo(c,p[0],p[1],q*6,starCol(s.bv),o*.7);if(s.mag<2.1&&sci.length<14&&p[1]<hz-4&&!TB.some(b=>p[0]>b[0]&&p[0]<b[2]&&p[1]>b[1]&&p[1]<b[3]))sci.push([p[0],p[1],q,o,(hz-p[1])/hz]);c.fillStyle=starCol(s.bv);c.beginPath();c.arc(p[0],p[1],q,0,7);c.fill();if(s.name&&s.mag<1.3+(zo?0:(Zs-1)*.5))names.push([s.name,p[0]+9,p[1]+4,o*.75])}
  if(!zo&&Zs>1.3&&sa<-12){const l=Math.min(6.7,5.3+(Zs-1.3)*.6);c.fillStyle="#dfeaf0";c.globalAlpha=.7*Math.min(1,(Zs-1.3)*1.5);for(const s of faint){if(s.mag>l)break;const p=P(s.v);if(inn(p))c.fillRect(p[0]-.8,p[1]-.8,1.6,1.6)}}
  if(Zs>1&&!zo){const g=c.createLinearGradient(0,hz-14,0,hz+30);g.addColorStop(0,"rgba(6,21,29,0)");g.addColorStop(1,"#06151d");c.globalAlpha=Math.min(1,(Zs-1)/.15);c.fillStyle=g;c.fillRect(0,hz-14,W,Math.max(0,H-hz+14))}
  for(const q of TB){const w=(q[2]-q[0])/2,h=(q[3]-q[1])/2,f=c.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,`rgba(5,18,26,${.72*(1-day)})`);f.addColorStop(.55,`rgba(5,18,26,${.6*(1-day)})`);f.addColorStop(1,"rgba(5,18,26,0)");c.save();c.globalAlpha=1;c.translate(q[0]+w,q[1]+h);c.scale(w*1.3,h*1.75);c.fillStyle=f;c.fillRect(-1,-1,2,2);c.restore()}
  c.globalAlpha=1;
  // astres d'abord, noms ensuite : chaque nom cherche une place libre autour de son astre
  const astres=[];for(const b of BODIES){if(b.mag>5||/Ur|Ne/.test(b.b)||sa>-3&&!/Moon|Ven/.test(b.b)||near(b.b,t))continue;const v=bodyVec(b.b,t);let p=P(v);if(!inn(p))continue;const m=b.b=="Moon",lu=!m&&!zo&&astres.find(q=>q.m);if(lu){const x=p[0]-lu.p[0],y=p[1]-lu.p[1],e=Math.hypot(x,y)||1,w=lu.R+9;if(e<w)p=[lu.p[0]+x/e*w,lu.p[1]+y/e*w]} /* la Lune est dessinée agrandie : une planète voisine reste à côté, jamais devant */let R=(m?17:b.b=="Venus"?5.5:b.b=="Jupiter"?5:3.8)*zz**.4,cib=zo&&b.b==zo.b;if(cib)R*=(zo.Rf/R)**(zo.k**1.5);astres.push({b,p,R,m});halo(c,p[0],p[1],m?95*zz**.5:R*(cib?8-5*zo.k:8),b.color,cib?.85-.6*zo.k:m?.5:.85);
    if(m){if(moonTex)drawMoon(c,p,R,t,P);else{c.fillStyle="#fbf6e6";c.beginPath();c.arc(...p,R,0,7);c.fill()}}
    else if(cib&&zo.img&&zo.k>.3){const s=R*zo.dem;c.drawImage(zo.img,p[0]-s,p[1]-s,2*s,2*s)}
    else{c.fillStyle=b.color;c.beginPath();c.arc(...p,R,0,7);c.fill();if(b.b=="Saturn"){c.strokeStyle=b.color;c.lineWidth=1.500;c.beginPath();c.ellipse(...p,R*2.2,R*.6,-.3,0,7);c.stroke()}}}
  if(!vide&&!zo){const dq=document.querySelector(".over .dates").getBoundingClientRect(),pris=[...astres.map(a=>[a.p[0]-a.R-3,a.p[1]-a.R-3,a.p[0]+a.R+3,a.p[1]+a.R+3,a]),Zs>1?[0,hy+2,W<700?W:360,hy+60,1]:[dq.left-oR.left,dq.top-oR.top,dq.right-oR.left,dq.bottom-oR.top,1]],libre=(x,y,w,a)=>x>4&&x+w<W-4&&y-14>hd&&y<Math.min(hz,hy+56)-3&&!onOb(x,y,w)&&![...TB,...pris].some(q=>q[4]!==(a||0)&&x<q[2]+3&&x+w>q[0]-3&&y+4>q[1]&&y-13<q[3]);
    c.fillStyle="#fff";c.textAlign="left";c.globalAlpha=na;c.font='600 16px "Josefin Sans",sans-serif';
    for(const a of astres.sort((x,y)=>y.m-x.m||x.b.mag-y.b.mag)){const[x,y]=a.p,w=c.measureText(a.b.name).width,C=[[x-w/2,y+a.R+18],[x+a.R+9,y+5],[x-a.R-9-w,y+5],[x-w/2,y-a.R-9]],k=cote[a.b.b],o=k?[k,0,1,2,3]:[0,1,2,3],f=o.find(i=>libre(...C[i],w,a));if(f==null)continue;cote[a.b.b]=f;c.fillText(a.b.name,...C[f]);a.nom=[C[f][0]-10,C[f][1]-26,C[f][0]+w+10,C[f][1]+14];pris.push([C[f][0],C[f][1]-13,C[f][0]+w,C[f][1]+4,1])}
    c.font='14px "Alegreya Sans",sans-serif';c.fillStyle="#dbe8e4";for(const n of names){const w=c.measureText(n[0]).width;if(!libre(n[1],n[2],w))continue;c.globalAlpha=n[3]*na;c.fillText(n[0],n[1],n[2]);pris.push([n[1],n[2]-13,n[1]+w,n[2]+4,1])}
    if(Zs>1.5&&sa<-8){c.font='600 16px "Josefin Sans",sans-serif';c.fillStyle="#a9c6c3";c.globalAlpha=Math.min(1,(Zs-1.5)*2)*.9;for(const k of cons){if(k.rank>1+Zs)continue;const p=P(k.v);if(!inn(p))continue;const w=c.measureText(k.name).width,x=p[0]-w/2;if(!libre(x,p[1],w))continue;c.fillText(k.name,x,p[1]);pris.push([x,p[1]-13,x+w,p[1]+4,1])}}
    c.globalAlpha=1}
  // paysage : relief, sol, nuages prévus et précipitations vivent sur leurs propres calques (paysage.js)
  const mo=hor(bodyVec("Moon",t),r),me=mtoA(t),bas=me?Math.max(me.lo,me.mi*.8)/100:0,haut=me?me.ha/100:0,lx=Math.max(-W,Math.min(2*W,W/2+S*Math.tan(Math.max(-88,Math.min(88,wrap(mo.az-az0)/2))*RAD))),ll=mh>0?mf**1.3*Math.min(1,mh/12+.15)*(1-.75*bas):0,hv=neigeA(night.d),dd=Math.min(2,devicePixelRatio||1),blanc=me?me.nj>=.5?1:me.te<=.5?.5:0:hv>.75&&place.lat>40?.35:0;
  const lettres=[];for(let a=0;a<360;a+=45){const q=wrap(a-az0);if(Math.abs(q)<95){const x=(W/2+S*Math.tan(q*RAD/2))*Zs+zs.x;if(x>16&&x<W-16)lettres.push([0,x,a/45])}}
  if(!zo){Paysage.relief($("loin").firstChild,{W,H,hy,S,az:az0,day,lx,ll,neige:hv,feux:{ville:12,peri:8,camp:3,mont:1}[skyq]||0,h:(t-noon(night.d))/36e5+12,peaks:PEAKS,d:dd});Paysage.sol($("pres"),{W,H,hy,day,ll,lx,blanc,a:SOL,d:dd});const cr=$("car");cr.style.top=hz+66+"px";for(let i=0;i<8;i++){const l=lettres.find(q=>q[2]==i),e=cr.children[i];e.style.opacity=l?Math.min(1,(Math.min(l[1],W-l[1])-14)/26)*pas01(1-(hz-hy)/14):0;if(l)e.style.transform=`translate3d(calc(${l[1].toFixed(1)}px - 50%),0,0)`}
    const nu=$("nues");nu.style.height=hy+44+"px";Paysage.nuages(nu,{bas:bas*nait,haut:haut*nait,vent:mtoV(),az:az0,S,day,ll,ville:{ville:1,peri:.45}[skyq]||0,W});Paysage.chute($("chute"),me&&me.ne>.05?"neige":me&&me.pl>.1?"pluie":"",me?Math.max(me.ne,me.pl/2):0,me?.v||0,()=>cur=="soir"&&!document.hidden&&obVu&&!calme());
    placeObs(oX,hy+61,ob,W,.55+day*.25+ll*.3,dark>.3?1:0,(me?me.te<=6:hv>.4)?1:0,blanc>.6)}
  // les plus brillantes scintillent, davantage près de l'horizon (l'air y est plus épais) ; le navigateur anime seul, sans redessiner
  const sn=$("scin");sn.style.opacity=zo||nait<1?0:1;if(!zo&&nait==1)for(let i=0;i<14;i++){const e=sn.children[i],q=sci[i];if(!q){e.style.opacity=0;continue}const z=q[2]*(5+3*(1-q[4]));e.style.cssText=`opacity:${(q[3]*(.35+.65*(1-q[4]))).toFixed(2)};transform:translate3d(${(q[0]-z).toFixed(1)}px,${(q[1]-z).toFixed(1)}px,0);width:${(2*z).toFixed(1)}px;height:${(2*z).toFixed(1)}px`}
  if(!zo){sv.parentNode.style.setProperty("--zy",Math.min(H,hz-hy).toFixed(1)+"px");$("loupA").style.top=hy+8+"px";{const e=$("zsD");e.hidden=Zs==1;if(Zs>1){const x=(zMil()[0]-zs.x)/Zs-W/2,y=hy-(zMil()[1]-zs.y)/Zs,X=x/S,Y=y/S,q=1+X*X+Y*Y;const h=Math.asin(Math.min(1,2*Y/q))/RAD;e.textContent=h>75?"presque au zénith":`${Math.round(Math.max(0,h))}° ${vers(((az0+Math.atan2(2*X,2-q)/RAD)%360+360)%360)}`}}if(Zs>1)$("nues").style.opacity*=Math.max(.25,1-(Zs-1)*.6)}
  astresVus=astres;drawPouls()
}
const zClamp=()=>{const W=sv.clientWidth,H=sv.clientHeight,{hy}=sceneGeo(W,H),z=zs.z;if(z<1.02){zs.z=1;zs.x=zs.y=0}else{zs.x=Math.max(W*(1-z),Math.min(0,zs.x));zs.y=Math.max(hy*(1-z),Math.min(hd0()*(z-1),zs.y))}
  const on=zs.z>1,p=sv.parentNode;if(p.classList.contains("loupe")!=on){p.classList.toggle("loupe",on);sv.style.touchAction=on?"none":""}if(!on)for(const k in cote)delete cote[k];$("zsP").disabled=zs.z>7.9;$("zsM").hidden=$("zsX").hidden=!on};
const hd0=()=>document.querySelector("header").offsetHeight;
let zAnim=0;function zoomer(z2,m,M){ // le point m de l'écran va en M pendant que le ciel grandit
  cancelAnimationFrame(zAnim);z2=Math.max(1,Math.min(8,z2));const z1=zs.z,bx=(m[0]-zs.x)/z1,by=(m[1]-zs.y)/z1,p=performance.now(),D=calme()?0:420,x0=zs.x,y0=zs.y,pas=n=>{const k=D?pas01((n-p)/D):1,e=1-(1-k)**3;zs.z=z1*(z2/z1)**e;
    if(z2==1){zs.x=x0*(1-e);zs.y=y0*(1-e);if(k==1)zs.z=1}else{zs.x=m[0]+(M[0]-m[0])*e-bx*zs.z;zs.y=m[1]+(M[1]-m[1])*e-by*zs.z}zClamp();askScene();if(k<1)zAnim=requestAnimationFrame(pas)};pas(p)}
const zMil=()=>{const W=sv.clientWidth,{hy}=sceneGeo(W,sv.clientHeight);return[W/2,(hy+hd0())/2]};
function zRaz(){if(zs.z>1){cancelAnimationFrame(zAnim);zs.z=1;zClamp();askScene()}}
$("zsP").onclick=()=>{const c=zMil(),a=zs.z==1?[...astresVus].sort((p,q)=>q.m-p.m||p.b.mag-q.b.mag)[0]:null;playStop();zoomer(zs.z*(zs.z==1?2.4:1.6),a?a.p:c,c)};
$("zsM").onclick=()=>{const c=zMil(),z=zs.z/1.6;zoomer(z<1.3?1:z,c,c);if(z<1.3)$("zsP").focus({preventScroll:true})};
$("zsX").onclick=()=>{zoomer(1,zMil(),zMil());$("zsP").focus({preventScroll:true})};
sv.addEventListener("wheel",e=>{if(!e.ctrlKey)return;e.preventDefault();cancelAnimationFrame(zAnim);const r=sv.getBoundingClientRect();zPince(Math.exp(-e.deltaY*.01),[e.clientX-r.left,e.clientY-r.top])},{passive:false});
for(const el of[sv,$("obsB")])for(const n of["touchstart","touchmove"])el.addEventListener(n,e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false}); // à deux doigts, c'est le ciel qui bouge, pas la page
function zPince(k,m,dx=0,dy=0){const z=Math.max(1,Math.min(8,zs.z*k));k=z/zs.z;zs.x=m[0]-(m[0]-zs.x)*k+dx;zs.y=m[1]-(m[1]-zs.y)*k+dy;zs.z=z<1.02&&k<1?1:z;if(z>1)zs.z=Math.max(1.021,z);zClamp();askScene()}
const doigts=new Map();let pince=0;
for(const el of[sv,$("obsB")]){let q=null,q0=0,y0=0,qy=0,glisse=0;
  el.addEventListener("pointerdown",e=>{doigts.set(e.pointerId,[e.clientX,e.clientY]);cancelAnimationFrame(zAnim);q=q0=e.clientX;qy=y0=e.clientY;if(doigts.size==1){glisse=0;pince=0}else pince=1;el.setPointerCapture(e.pointerId)});
  el.addEventListener("pointermove",e=>{const d=doigts.get(e.pointerId);if(!d)return;
    if(doigts.size==2){const[a,b]=[...doigts.values()],l0=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;d[0]=e.clientX;d[1]=e.clientY;const r=sv.getBoundingClientRect(),nx=(a[0]+b[0])/2,ny=(a[1]+b[1])/2;return zPince(Math.hypot(a[0]-b[0],a[1]-b[1])/Math.max(20,l0),[mx-r.left,my-r.top],nx-mx,ny-my)}
    d[0]=e.clientX;d[1]=e.clientY;if(q==null||pince||doigts.size>2)return;const Z=zs.z;
    if(!glisse&&Math.hypot(e.clientX-q0,Z>1?e.clientY-y0:0)<(el!=sv?12:Z>1?6:3))return;glisse=1;const H=sv.clientHeight,{hy,S}=sceneGeo(sv.clientWidth,H),h=2*Math.atan((hy-(H/2-zs.y)/Z)/S),c=Z>1?Math.max(.2,Math.cos(h)):1;
    sAz=(lastAz-(e.clientX-q)/(S*Z)*57.5*(1+c)/c+360)%360;if(Z>1){zs.y+=e.clientY-qy;zClamp()}q=e.clientX;qy=e.clientY;askScene()});
  for(const n of["pointerup","pointercancel"])el.addEventListener(n,e=>{doigts.delete(e.pointerId);q=null});
  el.onclick=e=>{if(!glisse&&!pince){if(el!=sv)bouge();else{const r=sv.getBoundingClientRect(),b=astreA(e.clientX-r.left,e.clientY-r.top);if(b)plonge(b)}}glisse=0}}
addEventListener("keydown",e=>{if(e.key=="Escape"&&cur=="soir"&&zs.z>1&&!document.querySelector("dialog[open]"))$("zsX").click()});
/* ---------- plongée : on touche un astre, le ciel s'ouvre jusqu'à l'oculaire ---------- */
function astreA(x,y){let b=null,m=1e9;for(const a of astresVus){const d=Math.hypot(a.p[0]-x,a.p[1]-y),n=a.nom,k=d<Math.max(30,a.R+14)?d:n&&x>n[0]&&x<n[2]&&y>n[1]&&y<n[3]?25:1e9;if(k<m){m=k;b=a.b}}return b}
function drawPouls(){const e=$("pouls"),a=!vide&&!zo&&zs.z==1&&nait==1&&!playing&&!load("plonge",0)?[...astresVus].sort((p,q)=>p.m-q.m||p.b.mag-q.b.mag)[0]:null;e.hidden=!a;if(a){e.style.left=a.p[0]+"px";e.style.top=a.p[1]+"px";e.setAttribute("aria-label",`Plonger vers ${a.b.name}`);e.onclick=()=>plonge(a.b)}}
function plonge(b){if(zo)return;lp=lpT=0;playStop();save("plonge",1);eyeId=b.id;save("eye",eyeId);gear.kit="tele";fitEye();try{navigator.vibrate?.(10)}catch{}
  const vers=()=>{history.pushState(null,"","#oculaire");show()};if(calme())return vers();
  // place exacte de l'oculaire sur sa page, mesurée sans rien afficher
  const vs=$("v-soir"),vo=$("v-oculaire"),mn=document.querySelector("main"),sr=sv.getBoundingClientRect(),lune=b.b=="Moon";mr=mn.getBoundingClientRect();vo.style.cssText=`position:fixed;left:${mr.left}px;top:${mr.top}px;width:${mn.clientWidth}px;visibility:hidden;animation:none`;vo.hidden=false;drawEye();const er=$("eye").getBoundingClientRect();vo.hidden=true;vo.style.cssText="animation:none";
  const X=er.left+er.width/2,Y=er.top+er.height/2,ks=er.width/344,a=aspect(b.b,T),{sx,sy,rq,u}=eyTr,Rv=Math.max(1.2,a.arc/120*u),Rg=lune?Rv:b.b=="Saturn"?56:92,Z=lune?6:15,sc0=vs.querySelector(".scene"),art=`<g transform="scale(${sx} ${sy}) rotate(${rq.toFixed(1)})">${lune?"":planetArt(b.b,a,Rg)}</g>`;
  zo={b:b.b,z:1,e:0,k:0,c:[X-sr.left,Y-sr.top],Rf:Rg*ks,rot:a.rot+rq+(sy<0?180:0)};
  const depart=()=>{intro=0;nait=1;sc0.classList.add("plonge");Sons.joue("plonge");
    const p=performance.now(),D1=1300,D2=950,D3b=lune?0:1900;let ir=null,im=null,gr=null;const go=n=>{const k=pas01((n-p)/D1);if(k<1){zo.k=k;zo.e=k*k*(3-2*k);zo.z=Z**(k**2.1);drawScene(T);return requestAnimationFrame(go)}
      if(!ir){Object.assign(zo,{k:1,e:1,z:Z});drawScene(T);const d=Math.min(2,devicePixelRatio||1);im=document.createElement("canvas");im.width=sv.width;im.height=sv.height;im.getContext("2d").drawImage(sv,0,0);ir=document.createElement("canvas");ir.id="iris";ir.width=innerWidth*d;ir.height=innerHeight*d;ir.d=d;document.body.append(ir);sc0.classList.remove("plonge");zo=null;vers();vo.style.animation="none";if(lune)Sons.joue("arrive");
        else{gr=document.createElementNS("http://www.w3.org/2000/svg","g");gr.innerHTML=art;$("eyG").after(gr);$("eyG").style.opacity=0}}
      // l'œil s'approche : le bord de l'oculaire se referme sur l'astre
      const q=pas01((n-p-D1)/D2),o=q<.6?1-(1-q/.6)**3:1,g=ir.getContext("2d"),d=ir.d,rr=150*ks+(Math.hypot(innerWidth,innerHeight)-150*ks)*(1-o);if(ir.isConnected){g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,innerWidth,innerHeight);g.save();g.beginPath();g.arc(X,Y,rr,0,7);g.clip();g.fillStyle="#071a24";g.fillRect(0,0,innerWidth,innerHeight);g.drawImage(im,sr.left,sr.top,sr.width,sr.height);g.restore();g.strokeStyle="#5f9aa6";g.lineWidth=3;g.beginPath();g.arc(X,Y,rr,0,7);g.stroke();ir.style.opacity=1-pas01((q-.55)/.45);if(q==1)ir.remove()}
      // puis la planète recule jusqu'à sa vraie taille, et ses lunes s'allument
      const w=pas01((n-p-D1-D2)/D3b-.25)/.75;if(gr?.isConnected){const e=w*w*(3-2*w);gr.setAttribute("transform",`scale(${((Rv/Rg)**e).toFixed(4)})`);$("eyG").style.opacity=pas01((w-.45)/.5);if(w>.3&&!gr.s){gr.s=1;Sons.joue("arrive")}if(w>=1){gr.remove();$("eyG").style.opacity="";gr=null}}
      if(q<1||gr?.isConnected)requestAnimationFrame(go)};requestAnimationFrame(go)};
  if(lune){if(moonTex)moonCanvas(A.MoonPhase(new Date(T)),160,A.Libration(new Date(T)),earthShadow(T));return depart()}
  const i=new Image(),R2=Math.min(480,Math.round(300*ks*Math.min(2,devicePixelRatio||1)*1.1));let ok=0;const part=()=>{if(!ok){ok=1;depart()}};i.onload=()=>{if(zo)zo.img=i;part()};i.onerror=part;setTimeout(part,250);i.src="data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${R2}" height="${R2}" viewBox="-150 -150 300 300">${art}</svg>`);zo.dem=150/Rg}
/* ---------- inclinaison : les plans du paysage glissent les uns sur les autres ---------- */
{const sc1=$("scene").parentNode;let x=0,y=0,X=0,Y=0,g0=null,b0=null,rf=0;const va=()=>{rf=0;x+=(X-x)*.12;y+=(Y-y)*.12;sc1.style.setProperty("--px",x.toFixed(2));sc1.style.setProperty("--py",y.toFixed(2));if(Math.abs(X-x)+Math.abs(Y-y)>.06)rf=requestAnimationFrame(va)},vers=(a,b)=>{if(cur!="soir"||calme()||document.hidden)return;X=Math.max(-1,Math.min(1,a))*9;Y=Math.max(-1,Math.min(1,b))*4;if(!rf)rf=requestAnimationFrame(va)};
  addEventListener("deviceorientation",e=>{if(e.gamma==null||cur!="soir")return;const pa=(screen.orientation?.angle||0)%180!=0,g=pa?e.beta:e.gamma,b=pa?e.gamma:e.beta;if(Math.abs(e.beta)>80)return;g0=g0==null||Math.abs(g-g0)>60?g:g0+(g-g0)*.012;b0=b0==null||Math.abs(b-b0)>60?b:b0+(b-b0)*.012;vers((g-g0)/16,(b-b0)/20)});
  sc1.addEventListener("pointermove",e=>{if(e.pointerType=="mouse"&&!e.buttons)vers((innerWidth/2-e.clientX)/innerWidth*1.4,(innerHeight/2-e.clientY)/innerHeight*1.4)})}
/* ---------- sons et mot de Noël ---------- */
let geste=0;const ambi=()=>{const m=+date.slice(5,7),e=place.lat<0?m<4||m>10:m>4&&m<10;if(geste)Sons.ambiance(son&&cur=="soir"?e?"ete":"hiver":null)};
function drawSon(){$("son").hidden=!Sons.dispo;$("son").setAttribute("aria-pressed",!!son);$("son").setAttribute("aria-label",son?"Couper les sons":"Activer les sons");Sons.regle(son);ambi()}
$("son").onclick=()=>{geste=1;son=son?0:1;save("son",son);drawSon();if(son)Sons.joue("etoile")};
document.addEventListener("click",()=>{geste=1;if(son){Sons.pret();ambi()}},true);
const noelSaison=()=>[0,11].includes(new Date().getMonth()),noelDu=()=>{const d=new Date(),v=load("noel",null);return noelSaison()&&(!v||d.getMonth()==11&&/^2[45]$/.test(d.getDate())&&v!=ymd(Date.now()))};
function motNoel(suite){save("noel",ymd(Date.now()));Noel.joue({nom:prof.n,calme:calme(),rouge:!$("red").hidden,son:{debut(){geste=1;Sons.pret();Sons.joue("eclat",0,1);setTimeout(()=>Sons.joue("noel",0,1),1500)},fin(){Sons.coupe();setTimeout(ambi,1100)}},fini:suite})}
$("whoV").onclick=()=>{who.close();location.hash="soir";motNoel(()=>sceneIntro())};
function sceneIntro(){ // à l'ouverture, la nuit tombe, les étoiles s'allument des plus brillantes aux plus faibles, puis les constellations se tracent
  if(calme()||cur!="soir")return;const p=performance.now(),a=night.a,go=n=>{const k=pas01((n-p)/3400),e=1-(1-pas01(k*1.5))**3;nait=cur=="soir"?k:1;intro=nait<1?a+(T-a)*e:0;askScene();if(intro)requestAnimationFrame(go)};intro=a;nait=0;requestAnimationFrame(go);ecrire();$("hello").classList.add("vient")}
let ecR=0;function ecrire(){ // le titre s'écrit lettre à lettre, sans faire bouger la mise en page
  const e=$("head"),p=performance.now()+1100,sp=(t,o)=>{const x=document.createElement("span");x.textContent=t;x.style.opacity=o;return x};let f=e.textContent;cancelAnimationFrame(ecR);
  const go=n=>{if(e.textContent!=f)f=e.textContent;const v=Math.max(0,(n-p)/27),i=Math.max(0,Math.floor(v)-6);if(i>=f.length||cur!="soir"){e.textContent=f;e.removeAttribute("aria-label");return}
    e.setAttribute("aria-label",f);e.replaceChildren(f.slice(0,i),...[...f.slice(i,i+7)].map((c,j)=>sp(c,pas01((v-i-j)/6).toFixed(2))),sp(f.slice(i+7),0));ecR=requestAnimationFrame(go)};go(performance.now())}
function ouverture(suite,sans){const o=$("ouv");if(!o)return suite();if(sans||calme()){o.remove();return suite()} // l'accueil sort du noir ; au tout premier lancement, le choix du profil attend la fin du fondu
  requestAnimationFrame(()=>requestAnimationFrame(()=>{o.classList.add("fin");setTimeout(()=>o.remove(),2100)}));if(load("actif",null)==null)setTimeout(suite,1500);else suite()}
function drawVide(){$("vide").setAttribute("aria-pressed",!!vide);$("vide").setAttribute("aria-label",vide?"Afficher les textes":"Masquer les textes");$("scene").parentNode.classList.toggle("nu",!!vide);askScene()}
$("cielB").onclick=()=>{const m=document.querySelector("main");m.scrollTo({top:m.scrollTop+$("meteo").getBoundingClientRect().top-90,behavior:calme()?"auto":"smooth"})};
$("vide").onclick=()=>{vide=vide?0:1;save("vide",vide);drawVide()};
function lens(d,t){const id="ln"+uid++;let g;if(d.type=="eye")g=figure(d.id).replace("<svg ",'<svg x="-24" y="-24" width="48" height="48" ').replace(/ role="img" aria-label="[^"]*"/,"")+(d.col?`<circle r="4" fill="${d.col}"/>`:"");else if(d.b=="Moon")g=moonSvg(A.MoonPhase(new Date(t)),28,A.Libration(new Date(t)));else if(d.b)g=planetArt(d.b,aspect(d.b,t),{Jupiter:22,Saturn:12,Venus:17}[d.b]||13);else if(d.type=="dbl"){const[,pa,a,b]=N.dbl[d.id];g=`<circle r="5" fill="${a}"/><circle cx="${-13*Math.sin(pa*RAD)}" cy="${-13*Math.cos(pa*RAD)}" r="3.200" fill="${b}"/>`}else g=deepArt(d,46/Math.max(1,d.size||30));
  return`<svg viewBox="-34 -34 68 68" aria-hidden="true"><clipPath id="${id}"><circle r="31"/></clipPath><circle r="33" fill="#030b10" stroke="#356674"/><g clip-path="url(#${id})">${g}</g></svg>`}

/* ---------- viser le ciel avec les capteurs du téléphone ---------- */
// Repère terrestre : x est, y nord, z haut. m = [droite, haut, avant] de l'écran, avant = dos du téléphone.
const D3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)},cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function orient(al,be,ga,scr){ // angles W3C (Z-X'-Y'') vers les axes de l'écran
  const[cA,sA,cB,sB,cG,sG]=[al,be,ga].flatMap(v=>[Math.cos(v*RAD),Math.sin(v*RAD)]);
  const X=[cA*cG-sA*sB*sG,sA*cG+cA*sB*sG,-cB*sG],Y=[-sA*cB,cA*cB,sB],F=[-(cA*sG+sA*sB*cG),-(sA*sG-cA*sB*cG),-cB*cG],c=Math.cos(scr*RAD),s=Math.sin(scr*RAD);
  return[X.map((v,i)=>v*c-Y[i]*s),X.map((v,i)=>v*s+Y[i]*c),F];
}
function aimCam(alt,az){const a=(az-aim.yaw)*RAD,c=Math.cos(alt*RAD),w=[c*Math.sin(a),c*Math.cos(a),Math.sin(alt*RAD)];return aim.m.map(v=>D3(v,w))}
function aimGeom(){ // l'horizon est un cercle en projection stéréographique
  const S=Math.min(cw,ch)/2/Math.tan(15*RAD)*aim.z,[a,b,c0]=aim.m.map(v=>v[2]),c=Math.abs(c0)<.005?(c0<0?-.005:.005):c0;
  return{S,X:cw/2+S*a/c,Y:ch/2-S*b/c,R:S/Math.abs(c)*Math.sqrt(a*a+b*b+c*c),out:c<0};
}
let hudR=null;const dits=new Set();
// pendant la visée : un ciel qui s'éclaircit vers l'horizon, puis les collines et le sol
function cielVise(g){const e=g.S*.42,q=g.out?cx.createRadialGradient(g.X,g.Y,g.R,g.X,g.Y,g.R+e):cx.createRadialGradient(g.X,g.Y,Math.max(0,g.R-e),g.X,g.Y,g.R),c=["#1b4a57","#123542","#0c2632"];c.forEach((v,i)=>q.addColorStop(g.out?i/2:1-i/2,v));return q}
function solVise(g){
  const e=g.S*.3,q=g.out?cx.createRadialGradient(g.X,g.Y,Math.max(0,g.R-e),g.X,g.Y,g.R):cx.createRadialGradient(g.X,g.Y,g.R,g.X,g.Y,g.R+e);q.addColorStop(g.out?1:0,"#0b2631");q.addColorStop(g.out?0:1,"#050f17");
  cx.fillStyle=q;cx.beginPath();if(!g.out)cx.rect(0,0,cw,ch);cx.arc(g.X,g.Y,g.R,0,7);cx.fill("evenodd");
  const n=PEAKS[0].length-1,f=aim.m[2],mid=Math.atan2(f[0],f[1])/RAD+aim.yaw,ht=(p,a,k)=>{const u=((a*k/360)%1+1)%1*n,i=Math.floor(u),t=u-i;return p[i]+(p[i+1]-p[i])*t};
  for(const[p,k,b,h,col]of[[PEAKS[0],5,.3,2.6,"#113542"],[PEAKS[1],7,-1,2.1,"#0b2631"]]){cx.fillStyle=col;cx.beginPath();let on=0;const bas=[];for(let a=Math.floor(mid-66);a<=mid+66;a+=1){const t=proj({alt:b+ht(p,a,k)*h,az:a},g),d=proj({alt:-2.4,az:a},g);if(!t||!d)continue;cx[on++?"lineTo":"moveTo"](t[0],t[1]);bas.push(d)}for(const d of bas.reverse())cx.lineTo(d[0],d[1]);if(on)cx.fill()}
}
const wrap=d=>((d+540)%360+360)%360-180;
function drawAim(g,r,SF){
  const X=cw/2,Y=ch/2;cx.textAlign="center";
  for(let a=0;a<360;a+=45){const p=proj({alt:-3.8,az:a},g);if(!p)continue;cx.font=`600 ${a%90?16:24}px ${SF}`;cx.fillStyle=a%90?"#a9c6c3":"#ff8a6b";cx.fillText(["N","NE","E","SE","S","SO","O","NO"][a/45],p[0],p[1]+7)}
  cx.strokeStyle="#eef3ea";cx.lineWidth=1.5;cx.beginPath();cx.arc(X,Y,26,0,7);for(const[x,y]of[[1,0],[-1,0],[0,1],[0,-1]]){cx.moveTo(X+x*26,Y+y*26);cx.lineTo(X+x*36,Y+y*36)}cx.stroke();
  let best=null;for(const[p,o]of hits){const d=Math.hypot(p[0]-X,p[1]-Y)+(o.planet?-14:o.fig?18:o.bv!=null?Math.max(0,o.mag-2)*8:0);if(d<46&&(!best||d<best[0]))best=[d,o,p]}
  const f=aim.m[2],az=((Math.atan2(f[0],f[1])/RAD+aim.yaw)%360+360)%360,alt=Math.asin(Math.max(-1,Math.min(1,f[2])))/RAD;
  if(sel&&aim.cal)finCale();if(best&&!sel&&!aim.calT&&alt>-3&&!best[1].fig){const[,o,p]=best;cx.strokeStyle="rgba(238,243,234,.55)";cx.lineWidth=1.2;cx.beginPath();cx.arc(...p,o.planet?19:12,0,7);cx.stroke();if(!dits.has(o.name)&&!dits.has(o.id)){cx.font='14px "Alegreya Sans",sans-serif';cx.textAlign="left";cx.lineJoin="round";cx.lineWidth=4;cx.strokeStyle="#0f2c38";cx.strokeText(o.bv!=null?o.name:o.id,p[0]+16,p[1]+5);cx.fillStyle="#eef3ea";cx.fillText(o.bv!=null?o.name:o.id,p[0]+16,p[1]+5)}}
  const bas=aim.live&&alt<-10&&!sel;if(bas){const t=Math.atan2(-aim.m[1][2],aim.m[0][2]);cx.save();cx.translate(X,Y);cx.rotate(t);cx.fillStyle="#ff8a6b";cx.beginPath();cx.moveTo(78,0);cx.lineTo(52,-15);cx.lineTo(58,0);cx.lineTo(52,15);cx.fill();cx.restore()}
  let gh=null;let msg=aim.live?`${alt<-3?"Sous l'horizon : lève l'appareil":`${best?best[1].name:"Rien au centre"} (${alt>78?"presque au zénith":`${Math.round(Math.max(0,alt))}° ${vers(az)}`})`}`:"Recherche des capteurs…";
  if(sel){const h=hor(sel.b?bodyVec(sel.b,T):sel.v,r);if(h.alt>0){const w=aimCam(h.alt,h.az),d=Math.acos(Math.max(-1,Math.min(1,w[2])))/RAD;gh=[h,w,d];
    const c=proj(h,g),dc=c?Math.hypot(c[0]-X,c[1]-Y):1e9,pres=d>6&&dc<150&&c[1]>66&&(w[2]>0)&&($("info").hidden||c[1]<$("info").offsetTop-10);
    if(pres){if(dc>66){const a=Math.atan2(c[1]-Y,c[0]-X);cx.save();cx.setLineDash([3,6]);cx.lineCap="round";cx.lineWidth=2.5;cx.strokeStyle="#ff8a6b";cx.beginPath();cx.moveTo(X+Math.cos(a)*42,Y+Math.sin(a)*42);cx.lineTo(X+Math.cos(a)*(dc-21),Y+Math.sin(a)*(dc-21));cx.stroke();cx.restore()}msg=`${sel.name} : tout près, encore ${Math.round(d)}°`}
    else if(d>6){const t=Math.atan2(-w[1],w[0]);cx.save();cx.translate(X,Y);cx.rotate(t);cx.fillStyle="#ff8a6b";cx.beginPath();cx.moveTo(78,0);cx.lineTo(52,-15);cx.lineTo(58,0);cx.lineTo(52,15);cx.fill();cx.restore();msg=`${sel.name} : suis la flèche, encore ${Math.round(d)}°`}else{msg=`${sel.name} est au centre`;if(!aim.hit){aim.hit=1;try{navigator.vibrate?.(35)}catch{}}}if(d>9)aim.hit=0}}
  if(aim.tip&&aim.live&&!aim.rel&&performance.now()-aim.live>14e3)aim.tip=0; // le conseil a été lu
  guide(...(gh||[null,null,0]),alt,az,best);
  const pn=performance.now();let aide="";if(aim.calT){const c=cible(aim.calT),er=$("cale").querySelector(".err");if(er?.textContent&&Math.abs(alt-c.alt)<8)er.textContent="";msg=`Vise ${aim.calT.name}`;aide=`Hauteur : ${Math.round(alt)}°, objectif ${Math.round(c.alt)}°.`}
  else if(aim.note&&pn<aim.note[1])aide=aim.note[0];else if(aim.live&&alt>-3)aide=aim.trouble&&pn-aim.trouble<8e3?"Boussole perturbée : éloigne-toi du métal, fais un 8 avec l'appareil, ou touche « Caler ».":aim.tip?aim.rel?"Boussole indisponible : touche « Caler » et choisis un astre que tu vois.":"Carte décalée ? Touche « Caler ».":"";
  hud(msg,aide);
}
function hud(a,b=""){$("hud").hidden=!a;const c=$("hudA").textContent!=a||$("hudB").textContent!=b;if(c){$("hudA").textContent=a;$("hudB").textContent=b}if(!a)hudR=null;else if(c||!hudR){const h=$("hud");hudR=[h.offsetLeft,h.offsetTop,h.offsetLeft+h.offsetWidth,h.offsetTop+h.offsetHeight]}}
function onOrient(e){
  if(!aim.want||e.alpha==null||e.beta==null)return;
  const abs=e.type=="deviceorientationabsolute"||e.absolute===true,ios=typeof e.webkitCompassHeading=="number"&&e.webkitCompassHeading>=0&&!(e.webkitCompassAccuracy<0);
  const scr=screen.orientation?.angle??window.orientation??0;
  // le gyroscope seul ne dérive presque pas : si la boussole s'en écarte d'un coup, c'est du métal ou un aimant
  if(!ios){const f=orient(e.alpha,e.beta,e.gamma||0,scr)[2];if(Math.hypot(f[0],f[1])>.35){const n=performance.now(),a=Math.atan2(f[0],f[1])/RAD;if(!abs)aim.gyro=[a,n];else if(aim.gyro&&n-aim.gyro[1]<60){const o=wrap(a-aim.gyro[0]);if(aim.ecart==null)aim.ecart=o;const d=wrap(o-aim.ecart);aim.ecart+=d*.002;if(Math.abs(d)<12)aim.saut=0;else if(!aim.saut)aim.saut=n;else if(n-aim.saut>500)aim.trouble=n}}}
  else if(e.webkitCompassAccuracy>=35&&!aim.cale)aim.trouble=performance.now();
  if(aim.abs&&!abs)return;                       // une source absolue l'emporte
  if(abs&&!aim.abs){aim.abs=1;aim.t=null}
  aim.rel=!abs&&!ios;
  if(ios){ // la boussole de l'iPhone n'est fiable que téléphone peu incliné ; ensuite le gyroscope prend le relais
    const d=wrap(e.webkitCompassHeading+e.alpha);
    if(aim.head==null)aim.head=d;else if(!aim.cale&&Math.abs(e.beta)<60&&Math.abs(e.gamma)<45)aim.head+=wrap(d-aim.head)*(aim.sure?.04:1),aim.sure=1;
  }
  aim.t=orient(e.alpha-(aim.head||0)-(ios||aim.abs||aim.head!=null?aim.dec:0),e.beta,e.gamma||0,scr);
  if(!aim.live){aim.live=performance.now()||1;aim.m=aim.t}
  if(!aim.rel&&!aim.repris){aim.repris=1;const c=load("cale",null);if(c&&!aim.cale&&c.n==place.n&&Date.now()-c.t<30*MIN&&Date.now()>=c.t){aim.yaw=c.y;aim.cale=1;aim.tip=0;note("Calage de tout à l'heure repris.");calBtn()}}
}
function aimLoop(){
  if(!aim.on)return;
  const n=performance.now(),dt=Math.min(100,n-(aim.vu||n-16));aim.vu=n;let bouge=1;
  if(aim.t){ // on lisse fort quand la main tremble, peu quand elle balaie le ciel
    const e=Math.acos(Math.min(1,D3(unit(aim.m[2]),unit(aim.t[2]))))/RAD+Math.acos(Math.min(1,D3(unit(aim.m[1]),unit(aim.t[1]))))/RAD*.4,k=1-Math.exp(-dt/(55+130/(1+e*e*1.5)));bouge=e>.02;
    const f=unit(aim.m[2].map((v,i)=>v+(aim.t[2][i]-v)*k)),u0=aim.m[1].map((v,i)=>v+(aim.t[1][i]-v)*k),q=D3(u0,f),u=unit(u0.map((v,i)=>v-q*f[i]));aim.m=[cross3(f,u),u,f]}
  if(aim.now&&Math.abs(Date.now()-T)>2e4){T=Date.now();$("t2").value=T;$("mapT").textContent=`${hm(T)}, en direct`}
  if(bouge||n-(aim.peint||0)>200){aim.peint=n;drawSky()}requestAnimationFrame(aimLoop); // téléphone posé : on économise la batterie
}
/* caler la carte : on vise un astre connu, la carte s'aligne dessus. La hauteur vient de la pesanteur, seule la direction est à corriger. */
const note=t=>{aim.note=[t,performance.now()+6e3]},calBtn=()=>{$("caler").textContent=aim.cale?"Recaler":"Caler"};
const cible=o=>hor(o.b?bodyVec(o.b,Date.now()):o.v,mat(Date.now()));
function garde(){aim.cale=1;calBtn();if(!aim.rel)save("cale",{y:aim.yaw,t:Date.now(),n:place.n})} // sans boussole, le zéro change à chaque départ : rien à garder
function finCale(){aim.cal=0;aim.calT=null;$("cale").hidden=true}
function reperes(){ // astres faciles à reconnaître, ni trop bas ni trop près du zénith ; jamais le Soleil
  const t=Date.now(),sa=sunAlt(t,mat(t)),ok=(o,a=8,b=72)=>{const h=cible(o).alt;return h>a&&h<b},il=b=>A.Illumination(b,new Date(t)),L=[];
  if(sa<8&&il("Moon").phase_fraction>.04)L.push(BODIES.find(b=>b.b=="Moon"));
  if(sa<-5)for(const b of["Venus","Jupiter","Saturn","Mars"])if(il(b).mag<1.3)L.push(BODIES.find(x=>x.b==b));
  const R=L.filter(o=>ok(o));if(sa<-8){const P=stars.filter(s=>s.name&&s.mag<1.7||/^Étoile polaire|^Polaris/.test(s.name||"")).filter(s=>ok(s,14));R.push(...P.filter(s=>/olai|olar/.test(s.name)),...P.filter(s=>!/olai|olar/.test(s.name)))}
  return R.slice(0,6)}
function drawCale(){
  const e=$("cale"),o=aim.calT;e.hidden=false;
  const x='<button type="button" data-x="1" aria-label="Fermer">×</button>';
  if(o){e.innerHTML=`${x}<h3 tabindex="-1">Vise ${o.name}</h3><p>Place l'appareil pile devant, comme pour ${o.b=="Moon"?"la cacher":"cacher l'astre"}, puis valide.</p><p class="err" role="alert"></p><div class="rep6"><button type="button" class="goeye plein" data-ok="1">Valider</button><button type="button" class="goeye doux" data-autre="1">Autre astre</button></div>`}
  else{const L=reperes();e.innerHTML=`${x}<h3 tabindex="-1">Caler la carte</h3><p>${L.length?"Choisis un astre que tu vois en vrai.":"Aucun astre assez brillant pour l'instant. Tu peux faire glisser la carte à la main."}</p><div class="rep6">${L.map((o,i)=>`<button type="button" class="goeye" data-i="${i}">${o.name}</button>`).join("")}</div>${aim.cale?'<button type="button" class="goeye doux" data-zero="1">Revenir à la boussole</button>':""}`;e.L=L}
  e.querySelector("h3").focus({preventScroll:true});
}
$("caler").onclick=()=>{if(!aim.on||!aim.live)return;sel=null;aim.cal=1;aim.calT=null;aim.now=1;T=0;aim.peint=0;drawCale()};
$("cale").onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(d.x){finCale();$("caler").focus({preventScroll:true})}else if(d.i){aim.calT=$("cale").L[d.i];drawCale()}else if(d.autre){aim.calT=null;drawCale()}
  else if(d.zero){aim.yaw=0;aim.cale=0;save("cale",null);finCale();calBtn();note("Retour à la boussole de l'appareil.")}
  else if(d.ok){const o=aim.calT,h=cible(o),f=aim.m[2],alt=Math.asin(Math.max(-1,Math.min(1,f[2])))/RAD,D=wrap(h.az-Math.atan2(f[0],f[1])/RAD-aim.yaw);
    if(Math.abs(alt-h.alt)>12){$("cale").querySelector(".err").textContent=`Tu vises trop ${alt<h.alt?"bas":"haut"} : ${o.name} est à ${Math.round(h.alt)}° de haut. Vérifie que c'est le bon astre.`;return}
    aim.yaw+=D;aim.tip=0;aim.trouble=0;garde();finCale();try{navigator.vibrate?.(35)}catch{}
    const q=Math.round(Math.abs(D));note(q?`Carte calée sur ${o.name}, corrigée de ${q}°.`:`Carte calée sur ${o.name} : elle était déjà juste.`);if(voix)dire(`Carte calée sur ${o.name}.`)}};
const EVTS=["deviceorientationabsolute","deviceorientation"];
let perms=null,aimWait=0;window.claude?.use?.("permissions").then(p=>perms=p,()=>{});
function aimStop(msg){
  clearTimeout(aimWait);veille(0);const was=aim.on;aim.want=aim.on=0;VX?.cancel();EVTS.forEach(n=>removeEventListener(n,onOrient));
  finCale();document.body.classList.remove("aiming");$("aimBtn").textContent="Viser le ciel";$("aimBtn").setAttribute("aria-pressed",false);
  hud(msg||"");if(msg)aimWait=setTimeout(()=>{if(!aim.want)hud("")},9000);if(was){setT(T);render()}
}
const NOSENSOR=window.WEB?"Capteurs inaccessibles. Vérifie que tu es sur un téléphone ou une tablette et que l'accès aux mouvements est autorisé pour ce site.":"Capteurs inaccessibles ici. Ouvre le lien dans Safari ou Chrome (pas dans l'appli Claude) et accepte l'accès aux mouvements.";
let lock=null; // empêche l'écran de s'éteindre pendant la visée
async function veille(on){try{if(on&&!lock){const l=await navigator.wakeLock?.request("screen");if(!aim.want)return l?.release();lock=l;l?.addEventListener("release",()=>{if(lock==l)lock=null})}else if(!on&&lock){const l=lock;lock=null;await l.release()}}catch{}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&aim.on)veille(1)});
async function aimStart(){
  const D=window.DeviceOrientationEvent;if(!D)return hud(NOSENSOR);
  playStop();aim.want=1;hud("Demande d'accès aux capteurs…");
  try{
    if(perms){let s;try{s=await perms.state?.("motion")}catch{}
      if(s=="unavailable")return aimStop(NOSENSOR);
      if(s!="granted"){hud("Accepte l'accès aux mouvements. Si la page se recharge, touche de nouveau « Viser le ciel ».");await perms.request(["motion"])}}
    for(const E of[D,window.DeviceMotionEvent])if(E?.requestPermission&&await E.requestPermission()!="granted")return aimStop("Accès aux mouvements refusé. Pour l'activer, autorise-le puis touche de nouveau « Viser le ciel ».");
  }catch{return aimStop(NOSENSOR)}
  if(!aim.want)return;
  Object.assign(aim,{live:0,abs:0,rel:0,t:null,head:null,sure:0,yaw:0,z:1,tip:1,now:1,hit:0,cale:0,cal:0,calT:null,repris:0,trouble:0,gyro:null,ecart:null,saut:0,note:null,dec:window.declinaison?.(place.lat,place.lon)||0});veille(1);
  EVTS.forEach(n=>addEventListener(n,onOrient));
  aimWait=setTimeout(()=>{if(!aim.live)aimStop(NOSENSOR)},2500);
  const d=nightDate(Date.now());if(d!=date)setNight(d);T=0;
  aim.on=1;finCale();calBtn();document.body.classList.add("aiming");$("aimBtn").textContent="Arrêter";$("aimBtn").setAttribute("aria-pressed",true);
  aimLoop();
}
$("aimBtn").onclick=()=>{if(aim.want)return aimStop();if(voix){gd.sel=0;gd.last=null;dire("Lève l'appareil vers le ciel.")}aimStart()};

/* ---------- relief lunaire et nuits du mois ---------- */
function drawRelief(){
  const o=night,t=new Date((o.d0+o.d1)/2),p=o.phase,L=A.Libration(t),wax=p<180,tl=(wax?90:270)-p+L.elon;
  const c=N.moon.map(m=>({m,d:wax?m[2]-tl:tl-m[2]})).filter(x=>x.d>0&&x.d<17).sort((a,b)=>b.m[3]/(4+b.d)-a.m[3]/(4+a.d)).slice(0,6);
  $("reliefP").textContent=p<20||p>340?"La Lune est trop fine cette nuit pour détailler son relief.":c.length?`Le Soleil ${wax?"se lève":"se couche"} sur ces reliefs : leurs ombres sont longues, c'est le moment de grossir.`:"Peu de relief marquant sur la ligne d'ombre cette nuit. Explore les traînées claires de Tycho et de Copernic.";
  $("relief").innerHTML=p<20||p>340?"":c.map(({m})=>`<p><b>${esc(m[0])}</b>, ${m[3]} km. ${esc(m[4][0].toUpperCase()+m[4].slice(1))}.</p>`).join("");
}
let monthC={};
function drawMonth(){
  const d0=curNight(),k=d0+place.lat+place.lon;
  if(monthC.k!=k)monthC={k,v:Array.from({length:30},(_,i)=>{const d=addDays(d0,i),n0=noon(d);let s=null,e=null;
    for(const a of[-18,-12]){s=js(A.SearchAltitude("Sun",obs,-1,new Date(n0),1,a));e=s&&js(A.SearchAltitude("Sun",obs,1,new Date(s),1,a));if(s&&e)break}
    let h=0;if(s&&e)for(let t=s;t<e;t+=20*MIN)if(hor(bodyVec("Moon",t),mat(t)).alt<0)h+=1/3;
    return{d,h,t:n0,s,e}})};
  const nu=x=>mtoOn()?ciel(x.s,x.e):null;const v=monthC.v,mx=Math.max(1,...v.map(x=>x.h));
  $("monthN").textContent=`Heures de ciel sombre sans Lune. ${v.some(nu)?"Le rond se remplit avec les nuages prévus. ":""}Touche une nuit pour la préparer.`;
  $("month").innerHTML=v.map(x=>`<button type="button" data-d="${x.d}" class="${x.h>mx*.85?"top":""}" aria-pressed="${x.d==date}" aria-label="${fmt(x.t,{weekday:"long",day:"numeric",month:"long"})}, ${num(x.h,0)} heures sans Lune${(p=>p?`, ciel ${mtoMot(p.moy)}`:"")(nu(x))}">${(p=>p?`<em style="--c:${Math.round(p.moy)}%"></em>`:"")(nu(x))}${num(x.h,0)} h<i style="height:${Math.round(x.h/mx*78)+2}px"></i>${fmt(x.t,{weekday:"short"})}<b>${fmt(x.t,{day:"numeric"})}</b></button>`).join("");
}
$("moreT").onclick=()=>{allT=1;drawTargets()};
$("month").onclick=e=>{const b=e.target.closest("button");if(b){const x=$("month").scrollLeft;go(b.dataset.d);$("month").scrollLeft=x;document.querySelector("main").scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})}};

/* ---------- oculaire ---------- */
const GEAR0={kit:"tele",d:150,f:1200,e:10,m:"az",flip:"n"},gear={...GEAR0,...load("gear",{})};let eyeId=load("eye",null);
const KM={Moon:1737.4,Mercury:2440,Venus:6052,Mars:3396,Jupiter:71492,Saturn:60268,Uranus:25559,Neptune:24764},AU=149597870.7,ASEC=206264.8;
const MOONS=[["io","Io","#ffd98a"],["europa","Europe","#eef3ea"],["ganymede","Ganymède","#a5e4e0"],["callisto","Callisto","#ff9d73"]];
const xyz=v=>[v.x,v.y,v.z];
function aspect(b,t){ // disque vu de la Terre : est à gauche, nord en haut
  const D=new Date(t),g=xyz(A.GeoVector(b,D,true)),dist=Math.hypot(...g),d=unit(g),E=unit([-d[1],d[0],0]),Nn=cross3(d,E),n=xyz(A.RotationAxis(b,D).north),s=xyz(A.GeoVector("Sun",D,true)).map((v,i)=>v-g[i]),il=A.Illumination(b,D);
  return{d,E,N:Nn,dist,arc:2*KM[b]/AU/dist*ASEC,rot:Math.atan2(-D3(n,E),D3(n,Nn))/RAD,tilt:Math.asin(-D3(n,d))/RAD,sun:Math.atan2(-D3(s,Nn),-D3(s,E))/RAD,sunv:unit(s),ph:il.phase_angle,mag:il.mag};
}
function jupMoons(t,a=aspect("Jupiter",t)){
  const J=A.JupiterMoons(new Date(t-a.dist*499.005*1000)),R=KM.Jupiter/AU;
  return MOONS.map(([k,n,c])=>{const v=xyz(J[k]).map(x=>x/R),x=-D3(v,a.E),y=-D3(v,a.N),z=D3(v,a.d),q=D3(v,a.sunv),off=Math.sqrt(Math.max(0,D3(v,v)-q*q)),over=Math.hypot(x,y)<1;return{n,c,x,y,hid:over&&z>0,front:over&&z<0,ecl:q<0&&off<1,shad:q>0&&off<1}});
}
function planetArt(b,a,R){
  const id="pl"+uid++,col=BODIES.find(p=>p.b==b).color,fl={Jupiter:.935,Saturn:.902}[b]||1,k=Math.abs(Math.sin(a.tilt*RAD)),band=(y,h,c,o)=>`<rect x="${-R}" y="${y*R}" width="${2*R}" height="${h*R}" fill="${c}" opacity="${o}"/>`;
  const rings=()=>[[2.27,2.03,"#d9c08a"],[1.95,1.53,"#f0dcae"],[1.5,1.24,"#8d7d5c"]].map(([o,i,c])=>{const e=r=>`M${-r*R} 0A${r*R} ${Math.max(.004,r*k)*R} 0 1 0 ${r*R} 0A${r*R} ${Math.max(.004,r*k)*R} 0 1 0 ${-r*R} 0`;return`<path d="${e(o)}${e(i)}" fill="${c}" fill-rule="evenodd"/>`}).join("");
  const half=lo=>`<clipPath id="${id+lo}"><rect x="${-3*R}" y="${lo?0:-3*R}" width="${6*R}" height="${3*R}"/></clipPath><g clip-path="url(#${id+lo})">${rings()}</g>`,front=a.tilt>0?1:0,lines=R>4;
  const shade=`<radialGradient id="${id}s" cx=".42" cy=".4" r=".62"><stop stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0a1016" stop-opacity=".62"/></radialGradient>`;
  let g=b=="Saturn"?half(1-front):"";
  g+=`<clipPath id="${id}"><ellipse rx="${R}" ry="${R*fl}"/></clipPath><g clip-path="url(#${id})"><circle r="${R}" fill="${col}"/>${!lines?"":b=="Jupiter"?band(-1,.35,"#c9a27c",.5)+band(-.32,.18,"#a86848",.9)+band(.13,.2,"#b37450",.85)+band(-.5,.05,"#b98a66",.6)+band(.48,.06,"#b98a66",.6)+band(.68,.4,"#c9a27c",.55):b=="Saturn"?band(-1,.4,"#c9ab6a",.5)+band(-.32,.14,"#c9a45e",.6)+band(.2,.14,"#c9a45e",.5):b=="Mars"?`<g transform="scale(${R})" fill="#8a3f2b" opacity=".55"><path d="M-1 .22C-.7 .1-.55 .3-.3 .2S0 .42.2 .3.5 .12.62 .28 .9 .3 1 .2V.52C.7 .62.4 .5.1 .6S-.6 .5-1 .55Z"/><path d="M.12 .3C.1 .05.2-.2.32-.22S.42 .1.4 .32Z"/><path d="M-.75-.62C-.4-.5 0-.6 .5-.52S.8-.7 .6-.74-.5-.8-.75-.62Z" opacity=".6"/></g><ellipse cy="${(a.tilt>0?-.96:.96)*R}" rx="${.36*R}" ry="${.11*R}" fill="#fff" opacity=".95"/>`:""}${lines?`${shade}<circle r="${R}" fill="url(#${id}s)"/>`:""}</g>`;
  if(b=="Saturn")g+=half(front);
  return`<g transform="rotate(${a.rot.toFixed(1)})">${g}</g>`+(a.ph>14&&b!="Saturn"?`<g transform="rotate(${a.sun.toFixed(1)})"><path d="${litPath(360-a.ph,R*1.03)}" fill="#071319" fill-opacity=".95"/></g>`:"");
}
function titan(t){ // théorie circulaire de Meeus : est, nord, profondeur en rayons de Saturne
  const D=new Date(t),q=A.GeoVector("Saturn",D,true),g=[q.x,q.y,q.z],R=Math.hypot(...g),un=a=>{const n=Math.hypot(...a);return a.map(k=>k/n)},L=(261.8582+22.57697855*(t/864e5+2440587.5-R*499.005/86400-2411368))*RAD;
  const d=un(g),E=un([-d[1],d[0],0]),Nn=cross3(d,E),a=A.RotationAxis("Saturn",D).north,n=[a.x,a.y,a.z],e=23.4393*RAD,ec=[0,-Math.sin(e),Math.cos(e)],nd=un(cross3(ec,n)),pq=cross3(n,nd),w=L-Math.atan2(D3(nd,cross3(ec,[1,0,0])),nd[0]);
  const v=nd.map((k,i)=>20.27*(k*Math.cos(w)+pq[i]*Math.sin(w)));return[D3(v,E),D3(v,Nn),D3(v,d)]}
function deepArt(d,u,real){ // u : pixels par minute d'arc
  const [w,h]=String(d.dim).split("x").map(Number),a=Math.max(1.5,(w||6)*u/2),b=Math.max(1.2,(h||w||6)*u/2);let s=[...d.id].reduce((x,c)=>x*31+c.charCodeAt(0)|0,7)&0xffffff||9;const R=()=>(s=s*16807%2147483647)/2147483647;
  const dots=(n,f,r)=>Array.from({length:n},()=>{const t=R()*6.283,q=f(R());return`<circle cx="${(a*q*Math.cos(t)).toFixed(1)}" cy="${(b*q*Math.sin(t)).toFixed(1)}" r="${(r*(.4+R()*.9)).toFixed(2)}" fill="${R()<.12?"#ffd9ae":"#eaf1ff"}" opacity="${(.5+R()*.5).toFixed(2)}"/>`}).join("");
  const id="gl"+uid++,glow=(x,y,c,o)=>`<ellipse rx="${x}" ry="${y}" fill="url(#${id})" opacity="${o}"/>`,def=c=>`<radialGradient id="${id}"><stop stop-color="${c}"/><stop offset=".35" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`,tilt=g=>`<g transform="rotate(${{M31:55,M33:67,M81:-67,M82:25,M104:0,M51:-73,M63:-15,M64:-25,M65:-84,M66:-83,M106:-60,M108:10,M109:22,M110:-80,M98:-65,M102:-38,M84:-45,M86:-40,M88:-50,M90:67,M77:20,"NGC 253":38,"NGC 891":68,"NGC 4565":-46,"NGC 2903":73,"NGC 4631":4}[d.id]??R()*180|0})">${g}</g>`;
  if(d.type=="gc")return def("#dfe8ee")+glow(a,b,"",.75)+(gear.kit=="bino"?"":dots(Math.min(260,60+a*3|0),x=>x**1.700,Math.min(1.300,.4+a/70)));
  if(d.id=="NGC 869/884")return[-14,14].map(x=>`<g transform="translate(${x*u} ${x*u*-.12})">${Array.from({length:42},()=>{const t=R()*6.283,q=R()**.8*13*u;return`<circle cx="${(q*Math.cos(t)).toFixed(1)}" cy="${(q*Math.sin(t)).toFixed(1)}" r="${(.5+R()**2*1.1).toFixed(2)}" fill="${R()<.1?"#ffc08a":"#e4edff"}"/>`}).join("")}</g>`).join("");
  if(d.id=="Cr 399"&&!real)return[[1.1,-22.8,5.1,"#ffd9a8"],[11.9,-4.8,5.6],[15.2,-17.3,5.8,"#ffc394"],[-.4,5.5,6.3],[55.6,6,6.3],[-22.8,5.1,6.4],[15.6,4.7,6.6],[35.2,4,6.9],[-30.9,5.9,7.1]].map(q=>`<circle cx="${(-(q[0]-12)*.58).toFixed(1)}" cy="${(-(q[1]+8)*.58).toFixed(1)}" r="${((8.6-q[2])*.72).toFixed(1)}" fill="${q[3]||"#e4edff"}"/>`).join("");
  if(d.id=="NGC 2264"){const k=real?u:1.75,o=real?0:-11;return[[0,0],[-7.3,2.2],[7.1,4.3],[-2.6,3],[2.8,3.6],[-5,8.5],[5,9.5],[-3,14],[3.8,14],[0,21]].slice(real?1:0).map((q,i)=>`<circle cx="${(q[0]*k).toFixed(1)}" cy="${((q[1]+o)*k).toFixed(1)}" r="${real?1.3:i?1.7:3}" fill="#e4edff"/>`).join("")+(real?dots(14,x=>x**.6,.6):"")}
  if(d.id=="M45"&&!real)return[[56.871,24.105,2.87],[57.291,24.053,3.63],[56.219,24.113,3.7],[56.457,24.368,3.87],[56.582,23.948,4.18],[56.302,24.467,4.3],[57.297,24.137,5.09],[56.201,24.29,5.46],[56.477,24.555,5.76],[57.087,23.421,5.44],[56.291,24.839,5.66]].map(q=>`<circle cx="${(-(q[0]-56.75)*54.76*u).toFixed(1)}" cy="${(-(q[1]-24.12)*60*u).toFixed(1)}" r="${((6.7-q[2])*.46).toFixed(2)}" fill="#dfe9ff"/>`).join("");
  if(d.type=="oc"||d.type=="pos")return real&&(d.mag<3.5||d.size>45)?"":dots(real?Math.min(60,16+a*.7|0):d.id=="Hyades"||d.id=="M45"?26:Math.min(90,24+a|0),x=>x**.62,real?1:1.4);
  if(d.id=="NGC 7000"){const p=[[-38,-34],[-10,-46],[22,-40],[30,-18],[14,-6],[18,8],[6,16],[-2,40],[-10,44],[-12,24],[-22,10],[-20,-4],[-44,-14]].map(q=>q.map(v=>(v*u).toFixed(1)).join(" "));return def("#c9d8d2")+glow(75*u,66*u,"",.16)+`<filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${(3.5*u).toFixed(2)}"/></filter><path d="M${p.join("L")}Z" fill="#c9d8d2" opacity=".19" filter="url(#${id}b)"/>`}
  if(d.id=="NGC 6992"){const f=(q,k)=>[[4.5,.16,2.2],[1.3,.3,.6],[.45,.32,.15]].map(([w,o,s],i)=>`<filter id="${id}${k*10}${i}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter><g transform="scale(${u})"><path d="${q}" filter="url(#${id}${k*10}${i})" fill="none" stroke="#bfe0da" stroke-opacity="${o*k}" stroke-width="${w}" stroke-linecap="round"/></g>`).join("");return f("M22 -36Q-14 -18 -13 4T4 38M10 -29Q-20 -8 -8 16M-13 4Q-4 16 -9 28",1)+f("M126 4Q152 30 140 58T146 86",.8)}
  if(d.id=="NGC 7293"||d.id=="NGC 2237")return`<radialGradient id="${id}"><stop offset=".12" stop-color="#bcd8d2" stop-opacity=".07"/><stop offset=".55" stop-color="#bcd8d2" stop-opacity=".27"/><stop offset="1" stop-color="#bcd8d2" stop-opacity="0"/></radialGradient><ellipse rx="${a}" ry="${b}" fill="url(#${id})"/>`+(d.id=="NGC 2237"?dots(12,x=>x**.6*.22,1.5):`<circle r=".8" fill="#fff"/>`);
  if(d.id=="M27")return def("#b9dcd6")+`<g transform="rotate(-60)">${glow(a*1.15,b*1.7,"",.35)}${[-1,1].map(q=>`<g transform="translate(${q*a*.5} 0)">${glow(a*.5,b*1.05,"",.95)}</g>`).join("")}${glow(a*.45,b*.55,"",.8)}</g>`;
  if(d.id=="M8")return def("#cfe0da")+glow(a,b,"",.4)+`<g transform="translate(${-a*.24} ${b*.05})">${glow(a*.36,b*.62,"",.55)}</g><g transform="translate(${a*.2} ${-b*.02})">${glow(a*.34,b*.66,"",.95)}</g>${[6,4.5,3,1.6].map((w,i)=>`<path d="M${-a*.1} ${-b*(.42-i*.02)}Q${a*.05} ${-b*.05} ${-a*.06} ${b*(.4-i*.02)}" fill="none" stroke="#040e14" stroke-opacity=".26" stroke-width="${Math.max(.8,w*u)}" stroke-linecap="round"/>`).join("")}<g transform="translate(${-a*.26} 0)">${dots(16,x=>x**.6*.17,1.1)}</g>`;
  if(d.type=="pn"&&/^NGC (7662|3242|6543|6826|7009|2392)$/.test(d.id))return`<ellipse rx="${a*1.12}" ry="${b*1.12}" fill="#8fdcd6" opacity=".22"/><ellipse rx="${a}" ry="${b}" fill="#9be0da" opacity=".72"/><ellipse rx="${a*.5}" ry="${b*.5}" fill="#c4f0ea" opacity=".4"/>`;
  if(d.type=="pn")return `<ellipse rx="${a}" ry="${b}" fill="#7fc7c4" opacity=".3"/><ellipse rx="${a*.78}" ry="${b*.78}" fill="none" stroke="#a5e4e0" stroke-width="${a*.42}" opacity=".7"/>`;
  if(/^[sei]$/.test(d.type)){const f={"NGC 891":.42,M33:.5,M101:.5,M74:.5,"NGC 4565":.75}[d.id]||1;return def("#dfe6e2")+tilt(glow(a,b,"",.6*f)+glow(a*.45,b*.5,"",.9*f)+(/^NGC (891|4565)$/.test(d.id)?`<path d="M${-a*.6} 0H${a*.6}" stroke="#040e14" stroke-opacity=".75" stroke-width="${Math.max(.5,b*.16)}"/>`:""))+(d.id=="M51"?`<g transform="translate(${-.3*a} ${-4.6*u})">${glow(a*.35,a*.3,"",.8)}</g>`:"")}
  if(d.id=="M42")return def("#cfe6df")+`<g transform="translate(${-.05*a} ${.12*b})">${glow(a*.95,b*.85,"",.45)}</g>${glow(12*u,10*u,"",.95)}<g transform="translate(${-6*u} ${5*u}) rotate(35)">${glow(16*u,5*u,"",.7)}</g><g transform="translate(${7*u} ${4*u}) rotate(-30)">${glow(15*u,5*u,"",.7)}</g><g transform="translate(${-2*u} ${-8*u})">${glow(4*u,3.5*u,"",.8)}</g>`+[[-.18,.02],[.1,.16],[0,-.12],[.17,-.04]].map(q=>`<circle cx="${q[0]*Math.max(u,9)}" cy="${q[1]*Math.max(u,9)}" r="${Math.min(1.4,.6+u*.05)}" fill="#fff"/>`).join("");
  return def("#cfe6df")+tilt(glow(a,b*.8,"",.6)+`<g transform="translate(${a*.25} ${b*.1})">${glow(a*.6,b*.6,"",.7)}</g>`)+dots(7,x=>x**.5,1);
}
const dblR=(id,r)=>{const[a,b]=N.dm[id];return[r,Math.max(r*.24,r*(1-(b-a)*.13))]};
function eyeTarget(){const l=[...BODIES,...deep];let o=l.find(x=>x.id==eyeId);
  if(!o){const c=night.bodies.filter(b=>/Moon|Jup|Sat/.test(b.b)).map(b=>[hor(bodyVec(b.b,T),mat(T)).alt,b]).sort((a,b)=>b[0]-a[0]);o=BODIES.find(b=>b.id==(c.find(x=>x[0]>15&&x[1].b!="Moon")||c[0])[1].id)}return o}
$("target").innerHTML=`<optgroup label="Lune et planètes">${BODIES.map(b=>`<option value="${b.id}">${b.name}</option>`).join("")}</optgroup><optgroup label="Ciel profond">${deep.map(d=>`<option value="${esc(d.id)}">${esc(d.name==d.id?d.id:d.id.match(/^(M|NGC)/)?d.id+", "+d.name:d.name)}</option>`).join("")}</optgroup>`;
const FLIP=[["n","Newton"],["m","Renvoi coudé"],["","À l'endroit"]],KIT=[["bino","Jumelles 10×50"],["tele","Télescope"]];
let eyTr={};
let lp=0,lpR=null,lpT=0;
const lpG=()=>{const g=$("eyL");if(!g)return;const e=lpT*lpT*(3-2*lpT);g.setAttribute("transform",`scale(${((lpR[0]/lpR[1])**(1-e)).toFixed(4)})`);g.style.opacity=lpT?1:0;$("eyG").style.opacity=1-pas01(lpT*2)};
function loupe(on){ // l'astre grandit sur place, puis reprend sa vraie taille
  if(!lpR||document.getElementById("iris")||!$("eyL")&&$("eyG").style.opacity!=="")return;lp=on; // rien pendant la fin de la plongée
  if(on)Sons.joue("clic");drawLoupe();if(calme()){lpT=lp;return drawEye()}
  let n0=performance.now();const go=n=>{const d=(n-n0)/700;n0=n;lpT=Math.max(0,Math.min(1,lpT+(lp?d:-d)));lpG();if(cur=="oculaire"&&lpT!=lp)requestAnimationFrame(go);else drawEye()};if(!$("eyL"))poseLoupe();requestAnimationFrame(go)}
function poseLoupe(){$("eyL")?.remove();if(!lpR)return;const g=document.createElementNS("http://www.w3.org/2000/svg","g");g.id="eyL";g.innerHTML=lpR[2];$("eyG").after(g);lpG()}
function drawLoupe(){const b=$("loupe");b.hidden=!lpR;$("eye").classList.toggle("lpk",!!lpR);b.setAttribute("aria-pressed",!!lp)}
function drawEye(){
  const o=eyeTarget(),bino=gear.kit=="bino",G=bino?10:gear.f/gear.e,dia=bino?50:gear.d,field=bino?6.5:52/G,u=150/(field*30),fl=bino?"":gear.flip,sx=fl?-1:1,sy=fl=="n"?-1:1;
  $("kit").innerHTML=seg(KIT,gear.kit);$("flip").innerHTML=seg(FLIP,gear.flip);$("gear").hidden=$("eyesBox").hidden=bino;$("gearS").textContent=`${gear.d} mm, focale ${gear.f} mm, ${gear.m=="eq"?"équatoriale":"azimutale"}`;
  $("eyes").innerHTML=[32,25,20,15,10,6].map(e=>`<button type="button" data-k="${e}" aria-pressed="${e==gear.e}" aria-label="${e} mm">${e}</button>`).join("");
  for(const[i,k]of[["gd","d"],["gf","f"],["ge","e"]])if(document.activeElement!=$(i))$(i).value=gear[k];
  $("target").value=o.id;$("eyeT").textContent=`${hm(T)}, ${fmt(T,{weekday:"short",day:"numeric",month:"short"})}`;
  const a=o.b?aspect(o.b,T):null,v=o.b?bodyVec(o.b,T):o.v,h=hor(v,mat(T)),ra=Math.atan2(v[1],v[0]),E=[-Math.sin(ra),Math.cos(ra),0],Nn=cross3(v,E),arc=a?a.arc:(o.size||0)*60;
  const rq=(()=>{if(!bino&&gear.m!="az")return 0;const w=v.map((k,i)=>k+Nn[i]*.002),q=hor(w,mat(T));let da=q.az-h.az;da=(da+540)%360-180;return Math.atan2(da*Math.cos(h.alt*RAD),q.alt-h.alt)/RAD})(),mk=(x,y)=>{const c=Math.cos(rq*RAD),n=Math.sin(rq*RAD);return`x="${(163*(x*c-y*n)*sx).toFixed(1)}" y="${(163*(x*n+y*c)*sy+4.5).toFixed(1)}"`};
  $("mount").innerHTML=seg([["az","Azimutale"],["eq","Équatoriale"]],gear.m);
  eyTr={sx,sy,rq,u};let g="",x="";const inF=[],F=window.FIELDS[o.id],sr=m=>Math.max(.7,(10-m)*.42).toFixed(1);
  if(F)for(const f of F){const p=[-f[0]*u,-f[1]*u];if((bino||f[2]>6.7)&&(!bino||f[2]>6.7&&f[2]<9.5)&&Math.hypot(...p)<152)g+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${sr(f[2])}" fill="${starCol(f[3])}"/>`}
  if(!bino&&o.b!="Moon"){let q=[...o.id].reduce((x,c)=>x*31+c.charCodeAt(0)|0,11)&0xffffff||9;const R=()=>(q=q*16807%2147483647)/2147483647,gl=Math.abs(Math.asin(Math.max(-1,Math.min(1,D3(v,vec(192.86,27.13)))))/RAD);for(let i=0,n=Math.min(220,(26+110*Math.exp(-gl/14))*Math.min(4,field*field*2.2+.5));i<n;i++){const a=R()*6.283,d=Math.sqrt(R())*150;g+=`<circle cx="${(d*Math.cos(a)).toFixed(1)}" cy="${(d*Math.sin(a)).toFixed(1)}" r="${(.35+R()**4*.6).toFixed(2)}" fill="#dfe9ff" opacity="${(.35+R()*.45).toFixed(2)}"/>`}}
  if(o.b!="Moon")for(const s of [...stars,...faint]){const z=D3(s.v,v);if(z<.98||o.type=="dbl"&&z>.9999995)continue;const p=[-D3(s.v,E)/z/RAD*60*u,-D3(s.v,Nn)/z/RAD*60*u];if(Math.hypot(...p)<152)g+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${sr(s.mag)}" fill="${starCol(s.bv)}"/>`}
  if(o.b=="Moon"){g+=`<g transform="rotate(${a.rot.toFixed(1)})">${moonSvg(A.MoonPhase(new Date(T)),arc/120*u,A.Libration(new Date(T)),earthShadow(T))}</g>`}
  else if(o.b){const R=Math.max(1.2,arc/120*u);g+=planetArt(o.b,a,R);if(o.b=="Jupiter")for(const m of jupMoons(T,a))if(!m.hid&&!m.ecl&&!m.front)g+=`<circle cx="${(m.x*arc/120*u).toFixed(1)}" cy="${(m.y*arc/120*u).toFixed(1)}" r="1.150" fill="#fff8e6"/>`;if(o.b=="Saturn"){const q=titan(T),r=arc/120*u;if(!(q[2]>0&&Math.hypot(q[0],q[1])<1)){g+=`<circle cx="${(-q[0]*r).toFixed(1)}" cy="${(-q[1]*r).toFixed(1)}" r=".9" fill="#ffd9a0"/>`;inF.push(`Titan, le point orangé à ${num(Math.hypot(q[0],q[1]),0)} rayons de Saturne vers l'${q[0]>0?"est":"ouest"}`)}}}
  else if(o.type=="dbl"){const[s,pa,c1,c2]=N.dbl[o.id],q=s/60*u;const[r1,r2]=dblR(o.id,Math.min(3,Math.max(.6,q*.5))),pq=2.3/60*u,two=(x,y,c,r,w)=>pq>.5?[-1,1].map(k=>`<circle cx="${x+k*pq/2*Math.sin(w)}" cy="${y+k*pq/2*Math.cos(w)}" r="${Math.min(r,pq*.55)}" fill="${c}"/>`).join("")+`<circle cx="${x}" cy="${y}" r="3" fill="${c}" opacity=".22"/>`:`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`,X=-q*Math.sin(pa*RAD),Y=-q*Math.cos(pa*RAD);if(!bino&&o.id!="Epsilon Lyrae")g+=`<circle r="${r1*3}" fill="${c1}" opacity=".22"/>`;g+=o.id=="Epsilon Lyrae"?two(0,0,c1,1.9,-.24)+two(X,Y,c2,1.8,1.33):`<circle r="${r1}" fill="${c1}"/><circle cx="${X}" cy="${Y}" r="${r2}" fill="${c2}"/>`}
  else{for(const n of deep){if(n==o||o.id=="M42"&&n.id=="M43"||n.type=="dbl"||n.type=="pos")continue;const z=D3(n.v,v);if(z<.99)continue;const p=[-D3(n.v,E)/z/RAD*60*u,-D3(n.v,Nn)/z/RAD*60*u];if(Math.hypot(...p)<140){g+=`<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})">${deepArt(n,u,1)}</g>`;inF.push(n.name==n.id?n.id:`${n.name} (${n.id})`)}}g+=deepArt(o,u,1)}
  $("eye").innerHTML=`<defs><clipPath id="ey"><circle r="150"/></clipPath></defs><linearGradient id="em" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4d7480"/><stop offset=".3" stop-color="#12303b"/><stop offset=".65" stop-color="#081a22"/><stop offset="1" stop-color="#3a5f6b"/></linearGradient><radialGradient id="ev"><stop offset=".78" stop-color="#02080c" stop-opacity="0"/><stop offset="1" stop-color="#02080c" stop-opacity=".85"/></radialGradient><circle r="171" fill="url(#em)"/><circle r="168" fill="#07141b"/><circle r="154" fill="url(#em)"/><circle r="151" fill="#040e14"/><g clip-path="url(#ey)"><g id="eyG" transform="scale(${sx} ${sy}) rotate(${rq.toFixed(1)})">${g}</g><circle r="150" fill="url(#ev)"/></g><g font-family="Josefin Sans,sans-serif" font-size="13" font-weight="600" fill="#ff8a6b" text-anchor="middle"><text ${mk(0,-1)}>N</text><text ${mk(-1,0)}>E</text></g>`;
  {const R=o.b&&o.b!="Moon"&&!near(o.b,T)?Math.max(1.2,arc/120*u):0,G=o.b=="Saturn"?56:92;lpR=R&&R<G*.6?[R,G,`<g transform="scale(${sx} ${sy}) rotate(${rq.toFixed(1)})">${planetArt(o.b,a,G)}</g>`]:null;if(!lpR)lp=lpT=0;if(lpR&&(lp||lpT))poseLoupe();drawLoupe()}
  $("eyeH").innerHTML=esc(o.name)+'&nbsp;<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const sz=o.deep&&!o.size&&o.type!="dbl"?"":o.type=="dbl"?`Écart de ${num(N.dbl[o.id][0])} secondes d'arc.`:arc>=60?`${num(arc/60,0)} minute${arc<90?"":"s"} d'arc de large.`:`${num(arc)} secondes d'arc de large.`;
  const fa=(k,v,l)=>`<div title="${l||""}"><b>${v}</b><span>${k}</span></div>`,am=x=>x>=60?num(x/60,0)+"′":num(x)+"″";
  $("eyeP").innerHTML=fa("grossissement",num(G,0)+"×")+fa("champ",field>=1?num(field)+"°":num(field*60,0)+"′")+(sz?fa(o.type=="dbl"?"écart":"taille",o.type=="dbl"?am(N.dbl[o.id][0]):am(arc),sz):"")+(h.alt>0?fa(vers(h.az),Math.round(h.alt)+"°"):fa("l'horizon","sous"));
  const tip=[];
  if(G>2*dia)tip.push(`Grossissement trop fort pour ${dia} mm : au-delà de ${2*dia}×, l'image devient sombre et floue.`);
  if(dia/G>7)tip.push("Pupille de sortie de plus de 7 mm : une partie de la lumière n'entre pas dans l'œil.");
  if(arc/3600>field*1.02)tip.push("L'objet déborde du champ. Prends un oculaire de focale plus longue, ou des jumelles.");
  else if(o.type=="dbl"&&N.dbl[o.id][0]*G<240)tip.push("Trop serré pour être séparé confortablement à ce grossissement.");
  if(lpR)tip.push(lp?`Vu à la loupe, ${num(lpR[1]/lpR[0],0)} fois plus grand que dans l'oculaire. Touche encore pour revenir à la vraie taille.`:"C'est la vraie taille dans l'oculaire. Touche le disque pour le voir à la loupe.");
  else if(o.b&&arc*G<900)tip.push("Le disque reste minuscule : grossis davantage pour voir du détail.");
  if(o.deep&&o.mag>2.7+5*Math.log10(dia)-3.5)tip.push("Objet faible pour ce diamètre, à garder pour une nuit bien noire.");
  if(N.hard.includes(o.id))tip.push("Demande un ciel vraiment noir, loin des villes.");
  if(inF.length)tip.push("Dans le champ : "+list(inF.slice(0,3))+".");
  if(o.deep){const k=bino?N.jum[o.id]:o.tip;if(k)tip.push(k)}
  $("eyeN").textContent=tip.join(" ")+(o.b?"":" Dessin d'ambiance : la taille est juste, les étoiles sont vraies jusqu'à la magnitude 8 environ, les plus faibles sont simulées.");
  // compléments
  if(o.b=="Jupiter")x=corkscrew(a,sx);
  if(o.b=="Moon"){const L=A.Libration(new Date(T)),p=A.MoonPhase(new Date(T)),wax=p<180,tl=(wax?90:270)-p+L.elon,R=138,used=[];
    const c=N.moon.map(m=>({m,d:wax?m[2]-tl:tl-m[2],q:moonSpot(m[1],m[2],L)})).filter(k=>k.d>-1&&k.d<90&&k.q[2]>.2).sort((a,b)=>Math.abs(a.d-8)-Math.abs(b.d-8)).filter(k=>{const y=k.q[1]*R;if(used.length>9||used.some(z=>Math.abs(z-y)<15))return false;used.push(y);return true});
    x=`<div><h2>Se repérer sur la Lune</h2><svg viewBox="-172 -150 344 300" role="img" aria-label="Lune annotée, nord en haut">${moonSvg(p,R,L)}<g font-family="Alegreya Sans,sans-serif" font-size="13" font-weight="700" fill="#fff" stroke="#071820" stroke-width="3.500" paint-order="stroke">${c.map(k=>{const r=k.q[0]>.35;return`<circle cx="${k.q[0]*R}" cy="${k.q[1]*R}" r="2.800" fill="#e2482a" stroke="none"/><text x="${k.q[0]*R+(r?-6:6)}" y="${k.q[1]*R+4}" text-anchor="${r?"end":"start"}">${esc(k.m[0])}</text>`}).join("")}</g></svg></div><div><h2>À regarder</h2>${c.slice(0,6).map(k=>`<p><b>${esc(k.m[0])}</b> : ${esc(k.m[4])}.</p>`).join("")}<p class="note">Nord lunaire en haut.</p></div>`}
  else if(o.b){const dusk=/Ven|Mer/.test(o.b)?A.Elongation(o.b,new Date(T)).visibility=="morning"?"Observe-la avant le lever du Soleil, et range l'instrument dès qu'il va paraître.":"Observe-la au crépuscule, une fois le Soleil couché.":"",R=o.b=="Saturn"?56:92,extra={Saturn:`Les anneaux sont inclinés de ${num(Math.abs(a.tilt))}° vers nous et montrent leur face ${a.tilt>0?"nord":"sud"}. ${Math.abs(a.tilt)<5?"Ils sont presque de profil.":"La division de Cassini demande environ 100 mm et une nuit stable."}`,Mars:`Disque de ${num(arc)} secondes d'arc : ${arc>10?"assez grand pour deviner la calotte et les taches sombres.":"trop petit pour bien voir la surface."}`,Venus:`Phase éclairée à ${num((1+Math.cos(a.ph*RAD))*50,0)} %. ${dusk}`,Mercury:`Phase éclairée à ${num((1+Math.cos(a.ph*RAD))*50,0)} %. ${dusk} Souvent brouillée par la turbulence près de l'horizon.`,Jupiter:"Les deux bandes équatoriales se voient dès 60 mm.",Uranus:"Un petit disque bleu-vert, sans détail.",Neptune:"Un point bleuté, à confirmer en grossissant au-delà de 150×."}[o.b];
    x+=`<div><h2>Gros plan</h2><svg viewBox="-150 -110 300 220" role="img" aria-label="${o.name} en gros plan"><g transform="scale(${sx} ${sy}) rotate(${rq.toFixed(1)})">${planetArt(o.b,a,R)}</g></svg><p style="margin-top:12px">${extra}</p><p class="note">Inclinaison${o.b=="Saturn"||o.b=="Jupiter"?"":" et phase"} calculée${o.b=="Saturn"||o.b=="Jupiter"?"":"s"} pour l'heure choisie, détails de surface schématiques.</p></div>`}
  if(o.type=="dbl"){const[s,pa,c1,c2]=N.dbl[o.id],st=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r*2.4}" fill="${c}" opacity=".12"/><circle cx="${x}" cy="${y}" r="${r*1.6}" fill="none" stroke="${c}" stroke-opacity=".3"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`,W=74,eps=o.id=="Epsilon Lyrae",[r1,r2]=dblR(o.id,eps?6:15),q=(x,y,w)=>[-1,1].map(k=>st(x+k*15*Math.sin(w),y+k*15*Math.cos(w),6,c1)).join("");const X=W*Math.sin(pa*RAD)/2,Y=W*Math.cos(pa*RAD)/2;
    x+=`<div><h2>Gros plan</h2><svg viewBox="-150 -110 300 220" role="img" aria-label="${esc(o.name)}, les composantes séparées"><g transform="scale(${sx} ${sy}) rotate(${rq.toFixed(1)})">${eps?q(X,Y,-.24)+q(-X,-Y,1.33):st(X,Y,r1,c1)+st(-X,-Y,r2,c2)}</g></svg><p style="margin-top:12px">${eps?"Deux paires, à 208 secondes d'arc l'une de l'autre. Dans chacune, les étoiles sont à 2,3 secondes d'arc : il faut environ 150× et un air calme.":`${num(s)} secondes d'arc entre les deux, magnitudes ${N.dm[o.id].map(m=>num(m)).join(" et ")}.`}</p><p class="note">${eps?"Écart des paires réduit, écart dans chaque paire agrandi. ":""}Couleurs un peu accentuées, comme l'œil les perçoit par contraste.</p></div>`}
  if(near(o.b,T)){$("eyeP").textContent=`À ${Math.round(elong(o.b,T))}° du Soleil.`;$("eyeN").innerHTML=`<b>${DANGER}</b>`;$("eye").innerHTML='<circle r="154" fill="#040e14" stroke="#ff8a6b" stroke-width="3"/><text y="-6" text-anchor="middle" fill="#ff8a6b" font-family="Josefin Sans,sans-serif" font-size="26">Trop près</text><text y="26" text-anchor="middle" fill="#ff8a6b" font-family="Josefin Sans,sans-serif" font-size="26">du Soleil</text>';$("close").innerHTML="";return}
  $("close").innerHTML=(o.b=="Moon"?"":altCurve(o))+x+(o.b=="Moon"?altCurve(o):"");
}
function altCurve(o){ // hauteur de la cible au fil de la nuit
  const n=night,W=340,H=170,b=H-24,X=t=>(t-n.a)/(n.z-n.a)*W,Y=a=>b-Math.max(0,a)/90*(b-10),h=n.times.map((t,i)=>hor(o.b?bodyVec(o.b,t):o.v,n.m[i])),id="ac"+uid++,soft=!o.b&&(DIFF.test(o.type)||o.type=="pn"),okT=i=>!soft?n.sun[i]<(o.b?-5:-8):n.times[i]>=n.d0&&n.times[i]<=n.d1;
  let d="",on=0,top=null,w0=null,w1=null;h.forEach((p,i)=>{const t=n.times[i];if(p.alt>0){d+=(on?"L":"M")+X(t).toFixed(1)+" "+Y(p.alt).toFixed(1);on=1}else on=0;if(okT(i)&&p.alt>25){w0??=t;w1=t}if(okT(i)&&(!top||p.alt>top.alt))top={...p,t}});
  const now=hor(o.b?bodyVec(o.b,T):o.v,mat(T)).alt;let g=`<linearGradient id="${id}">${n.sun.map((a,i)=>i%2?"":`<stop offset="${i/(n.times.length-1)}" stop-color="rgb(${skyColor(a)})"/>`).join("")}</linearGradient><rect width="${W}" height="${H}" fill="url(#${id})"/><rect width="${W}" height="${H}" fill="#04111a" opacity=".5"/><rect y="${b}" width="${W}" height="24" fill="#04111a"/><path d="M0 ${Y(25)}H${W}" stroke="#eef3ea" stroke-opacity=".3" stroke-dasharray="3 5"/><text x="8" y="${Y(25)-5}" fill="#eef3ea" opacity=".8">25°</text><path d="${d}" fill="none" stroke="#ff9d82" stroke-width="3" stroke-linecap="round"/><path d="M${X(T)} 0V${b}" stroke="#fbf2d8" stroke-opacity=".5"/>`;
  if(now>0)g+=`<circle cx="${X(T)}" cy="${Y(now)}" r="6" fill="#fbf2d8"/>`;
  for(let t=Math.ceil(n.a/36e5)*36e5;t<n.z;t+=36e5){const k=parseInt(hm(t));if(k%3==0&&X(t)>14&&X(t)<W-14)g+=`<text x="${X(t)}" y="${H-7}" text-anchor="middle" fill="#a9c6c3">${k} h</text>`}
  return`<div><h2>Quand l'observer</h2><svg viewBox="0 0 ${W} ${H}" font-family="Alegreya Sans,sans-serif" font-size="13" role="img" aria-label="Hauteur de ${esc(o.name)} au fil de la nuit">${g}</svg><p style="margin-top:12px">${top&&top.alt>0?`Au plus haut ${soft?"de la nuit noire":"de la nuit"} à ${hm(top.t)}, à ${Math.round(top.alt)}°. ${w0&&w1-w0<20*MIN?`À peine au-dessus de 25° vers ${hm(w0)}.`:w0?`Au-dessus de 25° de ${hm(w0)} à ${hm(w1)}.`:"Toujours sous 25° : l'air épais brouillera l'image."}`:"Sous l'horizon pendant toute la nuit."}</p></div>`;
}
let corkC={};
function moonEvents(){ // passages, occultations, éclipses et ombres pendant que Jupiter est visible
  const n=night,ev=[],st=3*MIN;let prev=null;const K=[["front","passe devant Jupiter","quitte le disque"],["hid","disparaît derrière Jupiter","réapparaît du bord de Jupiter"],["ecl","s'éteint dans l'ombre de Jupiter","ressort de l'ombre de Jupiter"],["shad","projette son ombre sur Jupiter","retire son ombre de Jupiter"]];
  for(let t=n.a;t<=n.z;t+=st){const j=jupMoons(t);if(prev)j.forEach((m,i)=>K.forEach(([k,a,b])=>{const p=prev[i];if(m[k]==p[k]||k=="ecl"&&m.hid&&p.hid||k=="hid"&&m.ecl&&p.ecl)return;const r=mat(t);if(hor(bodyVec("Jupiter",t),r).alt<10||sunAlt(t,r)>-5)return;ev.push([t-st/2,m,m[k]?a:b])}));prev=j}
  return ev;
}
function corkscrew(a,sx){ // ballet des lunes : le temps descend, Jupiter au centre
  const W=340,H=330,X=v=>W/2+v*sx*5.7,n=night,Y=t=>12+(t-n.a)/(n.z-n.a)*(H-24),k=n.a+"/"+sx;
  if(corkC.k!=k){const pts=[];for(let t=n.a;t<=n.z;t+=15*MIN)pts.push([t,jupMoons(t)]);
    let s=`<rect x="${X(0)-5.7}" width="11.400" height="${H}" fill="#f3d3a4" opacity=".35"/>`;MOONS.forEach((m,i)=>{let d="",on=0;pts.forEach(([t,j])=>{const q=j[i];if(q.hid||q.ecl){on=0;return}d+=(on?"L":"M")+X(q.x).toFixed(1)+" "+Y(t).toFixed(1);on=1});s+=`<path d="${d}" fill="none" stroke="${m[2]}" stroke-width="2.500" stroke-linecap="round"/>`});
    for(let t=Math.ceil(n.a/72e5)*72e5;t<n.z;t+=72e5)s+=`<text x="6" y="${Y(t)+4}" fill="#a9c6c3" font-size="13">${parseInt(hm(t))} h</text>`;corkC={k,s,ev:moonEvents()}}
  const j=jupMoons(T,a),y=Y(T),low=y>H-60,vis=j.filter(m=>!m.hid&&!m.ecl).sort((p,q)=>p.x*sx-q.x*sx);let last=-99,row=0;
  const lab=vis.map(m=>{const x=Math.max(30,Math.min(W-30,X(m.x)));row=x-last<60?row+1:0;last=x;return`<circle cx="${X(m.x)}" cy="${y}" r="5" fill="${m.c}" stroke="#071820" stroke-width="1.500"/><text x="${x}" y="${low?y-12-row*15:y+20+row*15}" text-anchor="middle" fill="${m.c}" stroke="#071820" stroke-width="3" paint-order="stroke" font-size="14" font-weight="700">${m.n}</text>`}).join("");
  const st=j.map(m=>m.ecl&&!m.hid?`${m.n} est dans l'ombre de Jupiter.`:m.hid?`${m.n} est cachée derrière Jupiter.`:m.front?`${m.n} passe devant le disque.`:"").filter(Boolean).join(" ");
  return`<div><h2>Le ballet des lunes cette nuit</h2><svg viewBox="0 0 ${W} ${H}" font-family="Alegreya Sans,sans-serif" role="img" aria-label="Positions des quatre lunes de Jupiter au fil de la nuit">${corkC.s}<path d="M0 ${y}H${W}" stroke="#ff8a6b" stroke-width="1.500"/><circle cx="${X(0)}" cy="${y}" r="6" fill="#f3d3a4"/>${lab}</svg><p style="margin-top:12px">${hor(bodyVec("Jupiter",T),mat(T)).alt<3?"Jupiter est couché ou trop bas à cette heure. Déplace le curseur.":st||"Les quatre lunes sont visibles à cette heure, dès les jumelles bien calées."}</p>${corkC.ev.length?`<h3 style="margin:18px 0 6px">Rendez-vous de la nuit</h3>${corkC.ev.map(([t,m,x])=>`<button type="button" class="evm" data-t="${t}"><b>${hm(t)}</b> ${m.n} ${x}</button>`).join("")}<p class="note" style="margin-top:8px">À quelques minutes près. Les ombres demandent environ 100 mm.</p>`:`<p class="note">Aucun passage ni éclipse de lune pendant que Jupiter est observable.</p>`}</div>`;
}
$("close").onclick=e=>{const b=e.target.closest(".evm");if(b){setT(+b.dataset.t);drawEye()}};
const fitEye=()=>{const o=eyeTarget();if(gear.kit=="bino")return;let G;if(o.b=="Moon")G=75;else if(o.b)G=Math.min(1.2*gear.d,220);else if(o.id=="Epsilon Lyrae")G=1.3*gear.d;else if(o.type=="dbl")G=Math.min(1500/N.dbl[o.id][0],1.3*gear.d);else G=Math.min(3120/Math.max(20,(o.size||10)*2.2),1*gear.d);
  gear.e=[32,25,20,15,10,6].sort((a,b)=>Math.abs(Math.log(gear.f/a/G))-Math.abs(Math.log(gear.f/b/G)))[0];save("gear",gear)};
const setGear=o=>{Object.assign(gear,o);save("gear",gear);drawEye()};
$("loupe").onclick=$("eye").onclick=()=>{if(lpR)loupe(lp?0:1)};
$("target").onchange=e=>{lp=lpT=0;eyeId=e.target.value;save("eye",eyeId);fitEye();drawEye()};
$("kit").onclick=e=>{const k=e.target.dataset.k;if(k)setGear({kit:k})};
$("mount").onclick=e=>{const k=e.target.dataset.k;if(k)setGear({m:k})};
$("flip").onclick=e=>{const k=e.target.dataset.k;if(k!=null)setGear({flip:k})};
$("eyes").onclick=e=>{const k=e.target.dataset.k;if(k)setGear({e:+k})};
for(const[i,k]of[["gd","d"],["gf","f"],["ge","e"]]){$(i).oninput=e=>{const v=+e.target.value;if(v>=+e.target.min&&v<=+e.target.max)setGear({[k]:v})};$(i).onblur=()=>drawEye()}

/* ---------- ciel en accéléré ---------- */
let playing=0;const PB=[$("play"),$("play1")];
function playStop(){playing=0;PB.forEach(b=>{b.textContent="Accélérer";b.setAttribute("aria-pressed",false)})}
$("play").onclick=$("play1").onclick=()=>{if(playing)return playStop();playing=1;PB.forEach(b=>{b.textContent="Pause";b.setAttribute("aria-pressed",true)});let p=performance.now(),t=T>=night.z-MIN?night.a:T;
  const f=n=>{if(!playing)return;t+=Math.min(60,n-p)*36e5/2200;p=n;if(t>=night.z){t=night.z;playStop()}setT(t);cur=="soir"?drawCursor():render();if(playing)requestAnimationFrame(f)};requestAnimationFrame(f)};

/* ---------- événements ---------- */
let evCache={};
function events(){
  const k=place.lat+","+place.lon+ymd(Date.now());if(evCache.k==k)return evCache.v;
  const now=Date.now(),lim=now+366*DAY,out=[],add=(t,f,n,x,o={})=>{if(t>=now-6*36e5&&(t<lim||o.far))out.push({t,f,n,x,...o})};
  // phases
  let q=A.SearchMoonQuarter(new Date(now));while(js(q.time)<lim){if(q.quarter%2==0)add(js(q.time),"lune",q.quarter?(A.Libration(q.time).dist_km<360000?"Super pleine lune":"Pleine lune"):"Nouvelle lune",q.quarter?"Idéale pour une balade au clair de lune, pas pour les galaxies.":"Les nuits les plus noires du mois : sors le télescope.",{hour:1});q=A.NextMoonQuarter(q)}
  // éclipses, sur trois ans
  let l=A.SearchLunarEclipse(new Date(now-6*36e5));while(js(l.peak)<now+3*366*DAY){const t=js(l.peak),K={penumbral:"par la pénombre",partial:"partielle",total:"totale"}[l.kind],alt=u=>hor(bodyVec("Moon",u),mat(u)).alt,sd=l.sd_partial||l.sd_penum,b=t-sd*MIN,e=t+sd*MIN;
    let up=-9,ut=t;for(let u=b;u<=e;u+=5*MIN){const a=alt(u);if(a>up){up=a;ut=u}}const a0=alt(b),a1=alt(e),rise=a0<0&&up>0?js(A.SearchRiseSet("Moon",obs,1,new Date(b),1)):0,set=a1<0&&up>0?js(A.SearchRiseSet("Moon",obs,-1,new Date(b),1)):0,T0=t-l.sd_total*MIN,T1=t+l.sd_total*MIN;
    const ph=l.kind=="penumbral"?`Assombrissement très discret, de ${hm(b)} à ${hm(e)}.`:`Dans l'ombre de ${hm(b)} à ${hm(e)}${l.kind=="total"?`, totalité de ${hm(T0)} à ${hm(T1)}`:`, ${Math.max(1,Math.round(l.obscuration*100))} % du disque au plus fort`}.`;
    const vu=up<=0?"Sous l'horizon ici.":rise?`La Lune se lève à ${hm(rise)}, ${l.kind=="total"&&rise>T0&&rise<T1?"déjà cuivrée : un lever à ne pas rater":"éclipse déjà commencée"}.`:set?`La Lune se couche à ${hm(set)}, avant la fin.`:`Visible ici du début à la fin, Lune à ${Math.round(alt(t))}° au maximum.`;
    add(t,"eclipse","Éclipse de Lune "+K,`${vu} ${ph}`,{s:`éclipse ${K} de Lune, ${l.kind=="total"?`totalité de ${hm(T0)} à ${hm(T1)}`:`de ${hm(b)} à ${hm(e)}`}`,far:1,hour:1,good:up>5&&l.kind!="penumbral"&&l.obscuration>.15,map:up>0,at:up>0?Math.max(ut==b||alt(t)<1?ut:t,b):t});l=A.NextLunarEclipse(l.peak)}
  let s=A.SearchLocalSolarEclipse(new Date(now-3*36e5),obs),first=null;for(let i=0;i<6&&s;i++){const t=js(s.peak.time);if(s.peak.altitude>0){const e={t,ob:s.obscuration,kind:s.kind,alt:s.peak.altitude,b:js(s.partial_begin.time),e:js(s.partial_end.time),dn:s.partial_end.altitude<0?js(A.SearchRiseSet("Sun",obs,-1,s.partial_begin.time,1)):0};first??=e;
      if(t<now+3*366*DAY)add(t,"eclipse","Éclipse de Soleil "+{partial:"partielle",total:"totale",annular:"annulaire"}[s.kind],`Ici, ${num(s.obscuration*100,0)} % du Soleil est masqué au maximum, ${s.peak.altitude<2?"au ras de l'horizon":`à ${Math.round(s.peak.altitude)}° de haut`}.${e.dn?` Le Soleil se couche encore éclipsé à ${hm(e.dn)}.`:""} Lunettes d'éclipse à l'œil nu. Jamais de jumelles ni de télescope sans filtre solaire fixé à l'avant.`,{sun:1,b:e.b,e:e.dn||e.e,s:`éclipse de Soleil dès ${hm(e.b)}`,far:1,hour:1,good:1})}s=A.NextLocalSolarEclipse(s.peak.time,obs)}
  // étoiles filantes
  for(const[n,lo,zhr,v,par,ra,de]of N.showers){const L0=(lo+.01397*(new Date(now).getFullYear()-2000))%360,s0=now-DAY,dd=((L0-A.SunPosition(new Date(s0)).elon+360)%360)/.9856,t=js(A.SearchSunLongitude(L0,new Date(s0+Math.max(0,dd-4)*DAY),9));if(!t)continue;
    const nd=nightDate(t),o=nightLite(nd),nx=addDays(nd,1),dn=d=>fmt(noon(d),{day:"numeric"}),wins=[];let run=null,top={a:-90,t:o.a};
    for(let u=o.a;u<=o.z;u+=10*MIN){const r=mat(u),a=hor(vec(ra,de),r).alt,mh=hor(bodyVec("Moon",u),r).alt,fr=A.Illumination("Moon",new Date(u)).phase_fraction,dark=sunAlt(u,r)<-15;
      if(dark&&a>top.a)top={a,t:u,mh,fr};if(dark&&a>20&&(mh<0||fr<.35)){run?run[1]=u:wins.push(run=[u,u,a]);run[2]=Math.max(run[2],a)}else run=null}
    const w=wins.sort((x,y)=>y[1]-y[0]-x[1]+x[0])[0],long=w&&w[1]-w[0]>=80*MIN,rate=Math.round(zhr*Math.sin(Math.max(0,w?w[2]:top.a)*RAD)/(long?2.4:5)/5)*5;
    add(o.a,"meteores",n,`${nuitDu(nd)}. ${top.a<15?"Radiant trop bas ici.":long?`Meilleur moment : de ${hm(w[0])} à ${hm(w[1])}, ciel noir et sans Lune gênante.`:top.mh>0&&top.fr>=.35?`Lune gênante, éclairée à ${Math.round(top.fr*100)} %.`:`Radiant bas, ${Math.round(top.a)}° au mieux : à tenter vers ${hm(top.t)}, juste avant l'aube.`} ${top.a<15?"":`Compte ${rate>=5?`plutôt ${rate} météores par heure`:"quelques météores par heure"} sous un ciel périurbain, pour ${zhr} en théorie.`} ${v} km/s, issus de ${par}. ${top.a<15?"":(()=>{const u=w?(w[0]+w[1])/2:top.t;return`Radiant ${vers(hor(vec(ra,de),mat(u)).az)} vers ${hm(u)} : regarde à une quarantaine de degrés de côté, sans instrument. `})()}Pic le ${dn(ymd(t))} à ${hm(t)}.`,{good:long&&zhr>=50,map:top.a>0,at:w?(w[0]+w[1])/2:top.t,nd,rad:{name:`Radiant des ${n}`,id:"rad",rad:1,ra,dec:de,v:vec(ra,de)},s:long?`${n}, de ${hm(w[0])} à ${hm(w[1])}`:n})}
  // planètes : hauteur réelle quand le ciel est assez sombre
  const seen=(nd,bs)=>{const o=nightLite(nd);let m={a:-90};for(let u=o.a-30*MIN;u<=o.z+30*MIN;u+=5*MIN){const r=mat(u);if(sunAlt(u,r)>-6)continue;const a=Math.min(...bs.map(b=>hor(bodyVec(b,u),r).alt));if(a>m.a)m={a,t:u}}return m};
  const verdict=m=>m.a<5?`Trop bas dans les lueurs pour être vu d'ici (${Math.max(0,Math.round(m.a))}° au mieux).`:m.a<11?`Bas : ${Math.round(m.a)}° à ${hm(m.t)}, avec un horizon bien dégagé.`:`Bien placé : ${Math.round(m.a)}° à ${hm(m.t)}.`;
  for(const b of BODIES.slice(3)){const t=js(A.SearchRelativeLongitude(b.b,0,new Date(now)));add(t,"planetes",b.name+" à l'opposition",`Au plus près et visible toute la nuit, magnitude ${num(A.Illumination(b.b,new Date(t)).mag)}.`,{good:/Mars|Jup|Sat/.test(b.b),map:1})}
  for(const b of["Mercury","Venus"]){let from=now;for(let i=0;i<8;i++){const e=A.SearchMaxElongation(b,new Date(from)),t=js(e.time);if(t>lim)break;const ev=e.visibility=="evening",m=seen(ev?ymd(t):addDays(ymd(t),-1),[b]);add(t,"planetes",`${b=="Venus"?"Vénus":"Mercure"} au plus loin du Soleil`,`À ${Math.round(e.elongation)}° du Soleil, ${ev?"le soir à l'ouest":"le matin à l'est"}. ${verdict(m)}`,m.a>=5?{map:1,at:m.t}:{});from=t+5*DAY}}
  const five=BODIES.slice(1,6),tr=[];for(let i=0;i<=367;i++){const t=now+i*DAY;tr.push(five.map(b=>{const g=A.GeoVector(b.b,new Date(t),true);return g}).concat(A.GeoVector("Sun",new Date(t),true)))}
  for(let a=0;a<5;a++)for(let b=a+1;b<5;b++){const d=tr.map(r=>A.AngleBetween(r[a],r[b]));for(let i=1;i<366;i++)if(d[i]<1.6&&d[i]<=d[i-1]&&d[i]<d[i+1]){const el=A.AngleBetween(tr[i][a],tr[i][5]);if(el>14){
      const am=A.AngleFromSun(five[a].b,new Date(now+i*DAY))&&A.PairLongitude(five[a].b,"Sun",new Date(now+i*DAY))>180;
      const D0=ymd(now+i*DAY),m=seen(am?addDays(D0,-1):D0,[five[a].b,five[b].b]);add(now+i*DAY,"rappr",`${five[a].name} et ${five[b].name} côte à côte`,`Moins de ${num(Math.ceil(d[i]*10)/10+.1)}° entre les deux, ${am?"le matin":"le soir"}. ${verdict(m)}${m.a>=5?" Le couple tient dans le champ des jumelles.":""}`,{good:d[i]<1&&m.a>=9,...(m.a>=5?{map:1,at:m.t}:{})})}}}
  // la Lune près des planètes et des Pléiades, vue d'ici
  const mates=[...["Venus","Mars","Jupiter","Saturn"].map(b=>{const n=five.find(x=>x.b==b).name;return{n,f:t=>bodyVec(b,t)}}),{n:"les Pléiades",f:()=>pl}],pl=deep.find(d=>d.id=="M45").v,H=4*36e5,ang=(a,b)=>Math.acos(Math.min(1,D3(a,b)))/RAD,ser=mates.map(()=>[]);
  for(let t=now-H,i=0;t<lim;t+=H,i++){const m=bodyVec("Moon",t);mates.forEach((p,k)=>{if(i%6==0||!p.v)p.v=p.f(t);ser[k].push([t,ang(m,p.v)])})}
  mates.forEach((p,k)=>{const q=ser[k];for(let i=1;i<q.length-1;i++){if(q[i][1]>5.5||q[i][1]>q[i-1][1]||q[i][1]>=q[i+1][1])continue;let m=null;
    for(let u=q[i][0]-14*36e5;u<q[i][0]+14*36e5;u+=20*MIN){const r=mat(u);if(sunAlt(u,r)>-7)continue;const mv=bodyVec("Moon",u),pv=p.f(u);if(hor(pv,r).alt<10||hor(mv,r).alt<7)continue;const d=ang(mv,pv);if(!m||d<m.d)m={d,t:u}}
    if(!m||m.d>(k==4?3:4)||m.t-p.l<3*DAY)continue;p.l=m.t;const nd=nightDate(m.t),late=m.t>noon(addDays(nd,1))-12*36e5,when=late?`${nuitDu(nd)}, vers ${hm(m.t)}`:`Vers ${hm(m.t)}`,cov=[];
    if(k==4&&m.d<1.4){const st=stars.filter(q=>q.mag<4.4&&ang(q.v,pl)<1);for(let u=m.t-5*36e5;u<m.t+5*36e5;u+=6*MIN){const r=mat(u);if(sunAlt(u,r)>-9)continue;const mv=bodyVec("Moon",u);if(hor(mv,r).alt<6)continue;for(const q of st)if(ang(mv,q.v)<.262)cov.push([u,q])}}
    if(k<4&&m.d<.27)cov.push([m.t]);
    if(cov.length&&k==4){const t0=cov[0][0],t1=cov.at(-1)[0],nm=[...new Set(cov.map(c=>c[1]))].sort((a,b)=>a.mag-b.mag),n0=nightDate(t0),lt=t0>noon(addDays(n0,1))-12*36e5;
      add(t0,"rappr","La Lune passe devant les Pléiades",`${lt?`${nuitDu(n0)}, de`:"De"} ${hm(t0)} à ${hm(t1+6*MIN)} environ : ${nm.length>1?`${nm.length} étoiles brillantes de l'amas disparaissent tour à tour${nm[0].name?`, dont ${nm[0].name},`:""}`:`${nm[0].name||"une étoile de l'amas"} disparaît`} derrière la Lune. À suivre aux jumelles ou au télescope.`,{map:1,at:t0,nd:n0,s:`la Lune passe devant les Pléiades, dès ${hm(t0)}`,good:nm[0].mag<4,moon:1})}
    else add(m.t,"rappr",cov.length?`La Lune passe devant ${p.n}`:`La Lune près ${k==4?"des Pléiades":"de "+p.n}`,cov.length?`${when}. Occultation : la planète disparaît derrière la Lune.`:`${when}, à ${num(m.d)}° l'une de l'autre${m.d<3?", ensemble dans les jumelles":""}.`,{map:1,at:m.t,nd,good:!!cov.length||k<4&&m.d<1.2,moon:1,s:`la Lune près ${k==4?"des Pléiades":"de "+p.n}, vers ${hm(m.t)}`})}});
  const se=y=>A.Seasons(y),Y=new Date(now).getFullYear();for(const y of[Y,Y+1]){const e=se(y),S=place.lat<0;[["mar_equinox","Équinoxe de mars",S?"Début de l'automne.":"Début du printemps."],["jun_solstice","Solstice de juin",S?"Nuit la plus longue de l'année.":"Nuit la plus courte de l'année."],["sep_equinox","Équinoxe de septembre",S?"Début du printemps.":"Début de l'automne."],["dec_solstice","Solstice de décembre",S?"Nuit la plus courte de l'année.":"Nuit la plus longue de l'année."]].forEach(([p,n,x])=>add(js(e[p]),"saisons",n,x,{hour:1}))}
  out.sort((a,b)=>a.t-b.t);
  return(evCache={k,v:{out,first}}).v;
}
function nightLite(d){const n0=noon(d),s=js(A.SearchAltitude("Sun",obs,-1,new Date(n0),1,-10)),e=s&&js(A.SearchAltitude("Sun",obs,1,new Date(s),1,-10));return{a:s||n0+10*36e5,z:e||n0+14*36e5}}
const EVF={tout:"Tout",eclipse:"Éclipses",meteores:"Étoiles filantes",rappr:"Rapprochements",planetes:"Planètes",lune:"Phases",saisons:"Saisons"};
const EVI={eclipse:'<circle cx="24" cy="24" r="13" fill="#ffc37a"/><circle cx="29" cy="21" r="12.5" fill="#1a1118"/>',meteores:'<path d="M9 33 34 12M12 21l11-9M20 38l13-11" stroke="#a9c6c3" stroke-width="1.800" stroke-linecap="round"/><circle cx="35" cy="11" r="2.600" fill="#fff"/><circle cx="24" cy="11" r="1.700" fill="#fff"/><circle cx="34" cy="26" r="1.700" fill="#fff"/>',planetes:'<circle cx="24" cy="24" r="9" fill="#e9cf8b"/><ellipse cx="24" cy="24" rx="18" ry="5" fill="none" stroke="#c9b27a" stroke-width="2" transform="rotate(-20 24 24)"/>',rappr:'<path d="M23 12a12 12 0 1 0 12 17 10 10 0 0 1-12-17z" fill="#f4efdc"/><circle cx="35" cy="17" r="3.200" fill="#ffd9a0"/>',saisons:'<circle cx="24" cy="24" r="7.500" fill="#ffd48f"/><path d="M6 24h7M35 24h7M24 6v7M24 35v7" stroke="#ffd48f" stroke-width="1.800" stroke-linecap="round"/>'};
const lunEcl=n=>{const i="le"+uid++,mer='<path d="M19 17a4 4 0 0 1 6 3 4 4 0 0 1-3 6 5 5 0 0 1-5-3zM28 26a3 3 0 0 1 4 3 3 3 0 0 1-5 1z" fill="#000" opacity=".16"/>';return/totale/.test(n)?`<radialGradient id="${i}" cx=".3" cy=".28" r=".85"><stop stop-color="#ffb27a"/><stop offset=".45" stop-color="#d2603a"/><stop offset="1" stop-color="#6d2116"/></radialGradient><circle cx="24" cy="24" r="18" fill="#e2683c" opacity=".14"/><circle cx="24" cy="24" r="13" fill="url(#${i})"/>${mer}`:/partielle/.test(n)?`<clipPath id="${i}"><circle cx="24" cy="24" r="13"/></clipPath><circle cx="24" cy="24" r="13" fill="#f4efdc"/>${mer}<circle cx="36" cy="15" r="17" fill="#5a2318" opacity=".94" clip-path="url(#${i})"/>`:`<linearGradient id="${i}" x1="0" y1="1" x2="1" y2="0"><stop offset=".35" stop-color="#f4efdc"/><stop offset="1" stop-color="#8d8674"/></linearGradient><circle cx="24" cy="24" r="13" fill="url(#${i})"/>${mer}`};
const evIcon=e=>{const b=e.f=="planetes"&&BODIES.slice(1).find(b=>e.n.includes(b.name));return b?`<svg class="ico" viewBox="-34 -34 68 68" aria-hidden="true">${planetArt(b.b,aspect(b.b,e.t),{Jupiter:23,Saturn:13}[b.b]||18)}</svg>`:`<svg class="ico" viewBox="0 0 48 48" fill="none" aria-hidden="true">${e.f=="eclipse"&&/Lune/.test(e.n)?lunEcl(e.n):e.f=="lune"?/ouvelle/.test(e.n)?'<circle cx="24" cy="24" r="12" fill="#0a1f29" stroke="#4d7480" stroke-width="1.500"/>':'<circle cx="24" cy="24" r="13" fill="#f4efdc"/><path d="M19 17a4 4 0 0 1 6 3 5 5 0 0 1-7 4zM28 27a3 3 0 1 1-1 5z" fill="#cfc8ae"/>':EVI[e.f]||""}</svg>`};
// un événement s'annonce en deux phrases ; le reste se déplie
function enBref(e){const h=e.hour?` ${e.f=="meteores"?"Pic":e.f=="eclipse"?"Maximum":"Instant exact"} à ${hm(e.t)}.`:"",x=(e.x+h).replace(/ (à|de) (?=\d)/g," $1\u00a0");if(x.length<190||/</.test(e.x))return[x,""];const p=x.match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]+(?:\s|$)/g)||[x];let a="";while(p.length>1&&a.length<70)a+=p.shift();return p.join("").length<60?[x,""]:[a.trim(),p.join("").trim()]}
function drawEvents(){
  const{out,first}=events();
  $("evf").innerHTML=Object.entries(EVF).map(([k,n])=>`<button type="button" data-k="${k}" aria-pressed="${k==evFilter}">${n}</button>`).join("");
  if(first){const d=Math.round((noon(ymd(first.t))-noon(ymd(Date.now())))/DAY);
    $("hero").innerHTML=`<span class="big">${d?`${d.toLocaleString("fr-FR")} jour${d>1?"s":""}`:"Aujourd'hui"}</span><h1>${d?"avant la prochaine éclipse de Soleil visible ici":"Éclipse de Soleil visible ici"}</h1><p>${fmt(first.t,{weekday:"long",day:"numeric",month:"long",year:"numeric"}).replace(/^./,c=>c.toUpperCase())}, de ${hm(first.b)} à ${hm(first.dn||first.e)}, maximum à ${hm(first.t)} avec ${num(first.ob*100,0)} % du Soleil masqué (${esc(place.n)}).${first.dn?` Le Soleil se couche encore éclipsé à ${hm(first.dn)} : il faut un horizon ouest parfaitement dégagé.`:""} Lunettes d'éclipse à l'œil nu. Jamais de jumelles ni de télescope sans filtre solaire fixé à l'avant.</p>`;
    let a=0,b=2;for(let i=0;i<30;i++){const m=(a+b)/2,ov=(2*Math.acos(m/2)-m*Math.sqrt(4-m*m)/2)/Math.PI;ov>first.ob?a=m:b=m}
    const k=a*62,sr=hor(bodyVec("Sun",first.t),mat(first.t)),mr=hor(bodyVec("Moon",first.t),mat(first.t)),ex=(mr.az-sr.az)*Math.cos(sr.alt*RAD),ey=sr.alt-mr.alt,el=Math.hypot(ex,ey)||1,dx=ex/el,dy=ey/el;$("heroPic").innerHTML=`<svg viewBox="-110 -100 220 200" role="img" aria-label="Soleil masqué à ${num(first.ob*100,0)} % au maximum"><radialGradient id="eg"><stop offset=".5" stop-color="#ffb27a"/><stop offset=".62" stop-color="#ff8a5c" stop-opacity=".55"/><stop offset="1" stop-color="#ff6a4d" stop-opacity="0"/></radialGradient><radialGradient id="es"><stop stop-color="#fffbe6"/><stop offset=".7" stop-color="#ffe39a"/><stop offset="1" stop-color="#ffb35c"/></radialGradient><circle r="108" fill="url(#eg)"/><circle r="62" fill="url(#es)"/><clipPath id="ec"><circle r="62"/></clipPath><circle clip-path="url(#ec)" cx="${k*dx}" cy="${k*dy}" r="${first.kind=="total"?65:62}" fill="#1c0c12"/></svg>`}
  // la liste complète va loin : on l'ouvre par tranches de six mois
  const mois=e=>{const d=new Date(e.nd?noon(e.nd):e.t);return d.getFullYear()*12+d.getMonth()},tous=out.filter(e=>evFilter=="tout"||e.f==evFilter),m0=tous.length?mois(tous[0]):0,vus=evFilter=="tout"?tous.filter(e=>mois(e)<m0+evMois):tous,reste=tous.length-vus.length;
  let mth="";$("events").innerHTML=vus.map(e=>{const dt=e.nd?noon(e.nd):e.t,m=fmt(dt,{month:"long",year:"numeric"}),h=m!=mth?`${mth?"</section>":""}<section><h2>${m[0].toUpperCase()+m.slice(1)}</h2>`:"";mth=m;
    return h+`<div class="ev" data-t="${e.t}"><time>${fmt(dt,{day:"numeric"})}<small>${fmt(dt,{weekday:"short"})}</small></time><div>${evIcon(e)}<h3>${e.n}</h3><p>${e.good?"<strong>À ne pas manquer.</strong> ":""}${enBref(e)[0]}${mtoEv(e)}</p>${enBref(e)[1]?`<details class="plus"><summary>En savoir plus</summary><p>${enBref(e)[1]}</p></details>`:""}${e.map||rapOk(e)?'<div class="act">':""}${e.map?`<button type="button" data-at="${e.at||e.t}" data-d="${nightDate(e.at||e.t)}" ${e.at||e.f=="eclipse"?"":'data-mid="1"'}>Voir le ciel<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5"/></svg></button>`:""}${rapOk(e)?`<button type="button" data-rap="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7M10 20.500h4"/></svg>Me le rappeler</button>`:""}${e.map||rapOk(e)?"</div>":""}</div></div>`}).join("")+(mth?"</section>":"")||"<p>Rien de ce type dans l'année qui vient.</p>";
  $("evPlus").hidden=!reste;if(reste){evSuite=mois(tous[vus.length])-m0+6;if(tous.filter(e=>mois(e)>=m0+evSuite).length<7)evSuite=999} // les dernières éclipses lointaines viennent ensemble
  if(reste)$("evPlus").textContent=`Voir la suite, à partir de ${fmt((e=>e.nd?noon(e.nd):e.t)(tous[vus.length]),{month:"long",year:"numeric"})}`.replace(/de (?=[ao])/,"d'");
}
$("must").onclick=e=>{const b=e.target.closest(".evm");if(!b)return;setT(+b.dataset.t);eyeId="Jupiter";save("eye",eyeId);gear.kit="tele";fitEye();location.hash="oculaire"};
$("evNow").onclick=()=>{evFilter=evSee.f;location.hash="agenda";setTimeout(()=>$("events").querySelector(`[data-t="${evSee.t}"]`)?.scrollIntoView({block:"center"}),120)};
$("evf").onclick=e=>{const k=e.target.dataset.k;if(k){evFilter=k;evMois=6;drawEvents()}};
$("evPlus").onclick=()=>{const n=$("events").querySelectorAll("section").length;evMois=evSuite;drawEvents();const h=$("events").querySelectorAll("section h2")[n];if(h){h.tabIndex=-1;h.focus({preventScroll:true})}};
$("events").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.rap){const t=b.closest(".ev"),v=events().out.find(x=>x.t==t.dataset.t&&brut(x.n)==t.querySelector("h3").textContent);return v&&openRap(v)}setNight(b.dataset.d,b.dataset.mid?null:+b.dataset.at);if(b.dataset.mid)setT((night.d0+night.d1)/2);const ev=events().out.find(x=>x.t==b.closest(".ev").dataset.t);sel=ev?.rad||(ev?.moon||ev?.f=="eclipse"?BODIES[0]:null);view.z=1;view.x=view.y=0;location.hash="carte"};

/* ---------- quiz ---------- */
const QZ=window.QUIZ;let rnd=Math.random;
const graine=t=>{let h=1779033703;for(const c of t)h=Math.imul(h^c.charCodeAt(0),3432918353),h=h<<13|h>>>19;return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}};
const mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=rnd()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const some=(arr,not,n=3)=>mix([...new Set(arr)].filter(x=>x!=not)).slice(0,n);
const typo=t=>esc(t.replace(/ ([?!:;»%×°])/g,"\u00a0$1").replace(/« /g,"«\u00a0").replace(/(\d) (?=\d{3}(?!\d))/g,"$1\u202f").replace(/([A-Z][\wéèêëïô-]*) (?=\d{1,4}(?!\d))/g,"$1\u00a0").replace(/(\d) (?=(km|m|mm|cm|ans|an|jours|jour|minutes|heures|h|millions|milliards|kg)(?![\wé]))/g,"$1\u00a0"));
const hach=t=>{let h=5381;for(const c of t)h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
const loadQz=()=>({ok:{},miss:{},xp:0,...load("qz",{})});let qz=loadQz();
/* Onze collections. items(lat) : [identifiant, niveau] ; make(id, lat) : une question. */
const vu=(dec,lat)=>90-Math.abs(lat-dec)>10,parLat=f=>{const m={};return lat=>m[Math.round(lat)]??=f(lat)};
const figs=parLat(lat=>cons.filter(c=>C.lines[c.id]?.flat().length>4&&vu(c.dec,lat)&&!/^Ser/.test(c.id)));
const consDe=s=>cons.find(c=>c.name==consOf(s.ra,s.dec)&&C.lines[c.id]);
const RARES=/^(Paikauhale|Fang|Athebyne|Saik|Larawag|Hassaleh|Fawaris|Tureis|Albaldah|Aljanah|Kraz|Mahasim|Tejat|Hatysa)$/;
const etoiles=parLat(lat=>stars.filter((s,i,a)=>s.name&&!RARES.test(s.name)&&s.mag<2.9&&vu(s.dec,lat)&&a.findIndex(t=>t.name==s.name)==i).filter(s=>{const c=consDe(s);if(!c)return 0;const p=figGeo(c.id).X(s.v);return p.every(v=>v>16&&v<284)}));
const messiers=deep.filter(d=>/^M\d/.test(d.id)&&d.type!="pos");
const banque=k=>{const L=QZ[k].map(q=>[hach(q[1]),q]),m=new Map(L);return{items:()=>L.map(([h,q])=>[h,q[0]]),make:h=>{const q=m.get(h);return q&&{q:q[1],a:q[2],o:q[3],x:q[4]}}}};
const DECK={
 const:{n:"Constellations",p:"Reconnais les figures, sans leur nom.",ic:{type:"eye",id:"UMa"},items:lat=>figs(lat).map(c=>[c.id,c.rank]),make(id,lat){const c=cons.find(x=>x.id==id),P=figs(lat),near=P.filter(x=>x.rank<=Math.max(2,c.rank)),x=`${c.name}, en latin ${c.la}.`;
   if(rnd()<.35){const o=some(near.map(x=>x.id),id);return{q:`Laquelle de ces figures est ${/^(Le|La|L'|Les) /.test(c.name)?"":"la constellation « "}${c.name}${/^(Le|La|L'|Les) /.test(c.name)?"":" »"} ?`,a:id,o,figs:1,an:c.name,x}}
   return{q:"Quelle est cette constellation ?",pic:{t:"fig",id},a:c.name,o:some(near.map(p=>p.name),c.name),x}}},
 star:{n:"Étoiles",p:"Pointe-les, nomme-les, range-les.",ic:{type:"eye",id:"Cyg"},items:lat=>etoiles(lat).map(s=>[s.name,s.mag<1.4?1:s.mag<2.1?2:3]),make(id,lat){const S=etoiles(lat),s=S.find(x=>x.name==id);if(!s)return;const c=consDe(s),X=figGeo(c.id).X,x=`${s.name}, ${c.name}, magnitude ${num(s.mag)}.`,k=rnd();
   if(k<.5){const near=[s];for(const t of stars){if(t.mag>4.4||near.length>4)break;const p=X(t.v);if(t!=s&&consOf(t.ra,t.dec)==c.name&&p.every(v=>v>16&&v<284)&&near.every(q=>{const z=X(q.v);return Math.hypot(z[0]-p[0],z[1]-p[1])>44}))near.push(t)}
     if(near.length>2){const l=mix(near);return{q:`Touche ${s.name}.`,pic:{t:"tap",id:c.id,c:l.map(t=>[t.ra,t.dec])},a:String(l.indexOf(s)),o:l.map((_,i)=>String(i)).filter(i=>i!=l.indexOf(s)),nomix:1,an:s.name,x}}}
   if(k<.8)return{q:"Quelle est l'étoile entourée ?",pic:{t:"fig",id:c.id,m:[s.ra,s.dec]},a:s.name,o:some(S.filter(t=>t.mag<Math.max(2.2,s.mag+.4)).map(t=>t.name),s.name),x};
   return{q:`Dans quelle constellation brille ${s.name} ?`,a:c.name,o:some(S.map(t=>consDe(t).name),c.name),x}}},
 eye:{n:"À l'oculaire",p:"Devine ce que montre le télescope.",ic:deep.find(d=>d.id=="M42"),items:()=>[...QZ.vue.map(v=>[v[0],v[2]]),...QZ.genre.map(g=>["t/"+g,2])],make(id){
   if(id.startsWith("t/")){const d=deep.find(x=>x.id==id.slice(2)),T4=["Amas globulaire","Amas ouvert","Galaxie","Nébuleuse planétaire"],a={gc:T4[0],oc:T4[1],pn:T4[3]}[d.type]||T4[2];return{q:"Quel type d'objet vois-tu ?",pic:{t:"eye",id:d.id},a,o:T4.filter(t=>t!=a),x:`C'est ${d.name==d.id?d.id:`${d.id}, ${d.name}`}. ${d.tip}`.trim()}}
   const v=QZ.vue.find(x=>x[0]==id),nm=i=>{const d=index.find(x=>x.id==i&&!x.star);return d.name},used=new Set([v[1]]),o=[];for(const w of mix(QZ.vue))if(o.length<3&&!used.has(w[1])&&(/^(sat|jup|mars|ven)$/.test(v[1])||w[2]<3||rnd()<.5)){used.add(w[1]);o.push(nm(w[0]))}
   const d=index.find(x=>x.id==id&&!x.star);return{q:"Que vois-tu à l'oculaire ?",pic:{t:"eye",id},a:nm(id),o,x:d.planet?`${d.name}, avec un bon grossissement.`:`${d.id==d.name?"":d.id+". "}${d.tip||""}`}}},
 moon:{n:"La Lune",p:"Mers, cratères et reliefs.",ic:BODIES[0],items:()=>[...QZ.mers.map(m=>[m[0],m[3]]),...N.moon.map(m=>[m[0],m[3]>=80&&/Tycho|Copernic|Platon|Clavius/.test(m[0])?1:3])],make(id){
   const s=QZ.mers.find(m=>m[0]==id);if(s)return{q:"Quelle est cette grande plaine sombre ?",pic:{t:"moon",p:180,m:[s[1],s[2]]},a:id,o:some(QZ.mers.map(m=>m[0]),id),x:s[4]};
   const m=N.moon.find(x=>x[0]==id);return m&&{q:"Quel est ce relief ?",pic:{t:"moon",p:Math.max(40,Math.min(320,98-m[2])),m:[m[1],m[2]]},a:id,o:some(N.moon.filter(x=>ang(vec(x[2],x[1]),vec(m[2],m[1]))>12).map(x=>x[0]),id),x:`${id}, ${m[3]} km : ${m[4]}.`}}},
 messier:{n:"Catalogue de Messier",p:"Type, constellation et surnom.",ic:deep.find(d=>d.id=="M13"),items:()=>messiers.map(d=>[d.id,N.fr[d.id]?d.mag<6.5?1:2:3]),make(id){const d=messiers.find(x=>x.id==id);if(!d)return;const gal=/^[sei]$/.test(d.type),ty=gal?"Galaxie":N.types[d.type],x=`${d.id}${d.name!=d.id?", "+d.name:""} : ${N.types[d.type].toLowerCase()}, constellation ${d.cons}, magnitude ${num(d.mag)}.`,k=rnd();
   if(N.fr[id]&&k<.4)return{q:`Quel est le numéro Messier de l'objet « ${d.name} » ?`,a:id,o:some(messiers.filter(v=>N.fr[v.id]).map(v=>v.id),id),x};
   if(k<.7&&!N.fr[id]?.match(/Nébuleuse|Amas|Galaxie/))return{q:`Qu'est-ce que ${id} ?`,a:ty,o:some(["Amas globulaire","Amas ouvert","Nébuleuse en émission","Nébuleuse planétaire","Galaxie"],ty),x};
   return{q:`Dans quelle constellation se trouve ${d.name!=id&&!/ A$/.test(d.name)&&!key(d.name).includes(key(d.cons).slice(0,6))?`${id} (${d.name})`:id} ?`,a:d.cons,o:some(messiers.map(v=>v.cons),d.cons),x}}},
 sys:{n:"Système solaire",p:"Planètes, lunes, comètes, éclipses.",ic:BODIES[5],...banque("sys")},
 uni:{n:"Étoiles et galaxies",p:"De la naine blanche au trou noir.",ic:deep.find(d=>d.id=="M51"),...banque("uni")},
 mat:{n:"Matériel et observation",p:"Optique, réglages, bons réflexes.",ic:{ico:"M-20 6 14-12 18-3-16 15zM-6 4-12 22M0 2 6 22M-3 3V22"},...banque("mat")},
 his:{n:"Histoire et exploration",p:"De Galilée au télescope Webb.",ic:{ico:"M0-22C9-13 9 0 6 10H-6C-9 0-9-13 0-22ZM-6 2-13 12-6 10M6 2 13 12 6 10M-3 15 0 23 3 15"},...banque("his")},
 myt:{n:"Mythes et repères",p:"Légendes, pluies d'étoiles, saisons.",ic:{type:"eye",id:"Ori"},...banque("myt")},
 vf:{n:"Vrai ou faux",p:"Les idées reçues à l'épreuve.",ic:{ico:"M-20 0-12 8 2-8M6-8 20 8M20-8 6 8"},...(()=>{const L=QZ.vf.map(q=>[hach(q[1]),q]),m=new Map(L);return{items:()=>L.map(([h,q])=>[h,q[0]]),make:h=>{const q=m.get(h);return q&&{q:q[1],vf:1,a:q[2]?"Vrai":"Faux",o:[q[2]?"Faux":"Vrai"],nomix:1,x:q[3]}}}})()}
};
const KIND={mixte:["Grand mélange","Dix questions, dix thèmes."],vies:["Trois vies","Sans fin, jusqu'à la troisième erreur."],chrono:["Contre la montre","Un maximum de réponses en 90 secondes."],err:["Mes erreurs",""],jour:["Défi du jour",""]};
const titre=m=>DECK[m]?.n||KIND[m]?.[0]||"Quiz";
function ask1(key,lat=place.lat){const i=key.indexOf(":"),k=key.slice(0,i),id=key.slice(i+1),it=DECK[k]?.items(lat).find(x=>x[0]==id),q=it&&DECK[k].make(id,lat);if(!q)return null;
  const o=q.nomix?(q.vf?["Vrai","Faux"]:[q.a,...q.o].sort()):mix([q.a,...q.o]);return{...q,o,key,l:it[1]}}
function tire(k,n,not=new Set,lat=place.lat,neuf=1){ // d'abord le neuf et le facile, les erreurs reviennent, l'acquis passe après
  const ok=qz.ok[k]||{};return DECK[k].items(lat).filter(([id])=>!not.has(k+":"+id)).map(([id,l])=>[id,rnd()*1.3+(neuf?l*.45+(ok[id]?1.7:0)-(qz.miss[k+":"+id]?.6:0):0)]).sort((a,b)=>a[1]-b[1]).slice(0,n).map(x=>k+":"+x[0])}
function makeQ(m){
  if(m=="jour"){const a=rnd;rnd=graine("ciel"+ymd(Date.now()));try{return mix(Object.keys(DECK)).slice(0,10).map(k=>ask1(tire(k,1,new Set,45,0)[0],45))}finally{rnd=a}}
  if(m=="err")return mix(Object.keys(qz.miss)).map(k=>ask1(k)).filter(Boolean).slice(0,10);
  if(DECK[m])return mix(tire(m,10)).map(k=>ask1(k)).filter(Boolean);
  return mix(Object.keys(DECK)).slice(0,m=="mixte"?10:3).map(k=>ask1(tire(k,1)[0])).filter(Boolean)}
function encore(Q){ // modes sans fin : trois questions d'avance, jamais deux fois la même
  while(Q.qs.length<Q.i+3){const not=new Set(Q.qs.map(q=>q.key)),last=Q.qs.slice(-6).map(q=>q.key.split(":")[0]),k=mix(Object.keys(DECK).filter(k=>!last.includes(k)))[0],t=tire(k,1,not)[0],q=t&&ask1(t);if(q)Q.qs.push(q);else if(not.size>500)break}}
function figGeo(id){ // projection gnomonique centrée sur la figure, nord en haut
  const L=C.lines[id],all=L.flat().map(p=>vec(p[0],p[1])),m=[0,1,2].map(i=>all.reduce((s,v)=>s+v[i],0)),n=Math.hypot(...m),c=m.map(v=>v/n),e0=Math.hypot(c[0],c[1]),E=[-c[1]/e0,c[0]/e0,0],U=[c[1]*E[2]-c[2]*E[1],c[2]*E[0]-c[0]*E[2],c[0]*E[1]-c[1]*E[0]];
  const D=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],P=v=>{const k=1+D(v,c);return[-D(v,E)/k,-D(v,U)/k]},pr=all.map(P),x0=Math.min(...pr.map(p=>p[0])),x1=Math.max(...pr.map(p=>p[0])),y0=Math.min(...pr.map(p=>p[1])),y1=Math.max(...pr.map(p=>p[1])),s=230/Math.max(x1-x0,y1-y0,.08),X=v=>{const p=P(v);return[150+(p[0]-(x0+x1)/2)*s,150+(p[1]-(y0+y1)/2)*s]};return{L,X,c,D}}
function figure(id,ex){const{L,X,c,D}=figGeo(id);
  let g=L.map(l=>`<polyline points="${l.map(p=>X(vec(p[0],p[1])).map(v=>v.toFixed(1)).join()).join(" ")}" fill="none" stroke="#a9c6c3" stroke-opacity=".6" stroke-width="1.500"/>`).join("");
  for(const t of stars){if(t.mag>5||D(t.v,c)<.3)continue;const p=X(t.v);if(p[0]>2&&p[0]<298&&p[1]>2&&p[1]<298)g+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${Math.max(.8,(5.2-t.mag)*1.05).toFixed(1)}" fill="${starCol(t.bv)}"/>`}
  return`<svg viewBox="0 0 300 300" role="img" aria-label="Figure d'une constellation, nord en haut">${g}${ex?ex(X):""}</svg>`;
}
const rond=g=>`<svg viewBox="-34 -34 68 68" aria-hidden="true"><circle r="33" fill="#030b10" stroke="#356674"/>${g}</svg>`,trait=d=>rond(`<path d="${d}" fill="none" stroke="#ffb39b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
const ETO="M0-9 2.600-3 9-2.600 4 1.600 5.600 8 0 4.600-5.600 8-4 1.600-9-2.600-2.600-3Z";
function eyeArt(id){const b=BODIES.find(x=>x.id==id),d=!b&&deep.find(x=>x.id==id);let g;
  if(b)g=planetArt(b.b,aspect(b.b,T),{Jupiter:74,Saturn:46}[b.b]||62);
  else if(d.type=="dbl"){const[,pa,c1,c2]=N.dbl[id],x=32*Math.sin(pa*RAD),y=32*Math.cos(pa*RAD);g=[[x,y,10,c1],[-x,-y,7,c2]].map(([x,y,r,c])=>`<circle cx="${x}" cy="${y}" r="${r*2.6}" fill="${c}" opacity=".14"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("")}
  else if(/^(Cr 399|NGC 2264)$/.test(id))g=`<g transform="scale(3.6)">${deepArt(d,1)}</g>`;
  else if(d.id=="M45"||d.id=="M44")g=`<g transform="scale(${d.id=="M45"?3.1:2})">${deepArt(d,110/d.size)}</g>`;
  else g=deepArt(d,(d.type=="pn"?120:215)/Math.max(1,d.size||30));
  const i="ea"+uid++;return`<svg viewBox="-150 -150 300 300" role="img" aria-label="Vue à l'oculaire à reconnaître"><clipPath id="${i}"><circle r="140"/></clipPath><circle r="143" fill="#030b10" stroke="#356674" stroke-width="2"/><g clip-path="url(#${i})">${g}</g></svg>`}
function image(q,done,pick){const p=q.pic;if(!p)return"";
  if(p.t=="fig")return figure(p.id,p.m&&(X=>{const[x,y]=X(vec(...p.m));return`<circle class="mk" cx="${x}" cy="${y}" r="15"/>`}));
  if(p.t=="tap")return figure(p.id,X=>p.c.map((v,i)=>{const[x,y]=X(vec(...v)),st=done?String(i)==q.a?"ok":i==pick?"ko":"":"";return`<g ${done?"":`data-o="${i}" role="button" tabindex="0" aria-label="Étoile ${"ABCDE"[i]}"`} class="hit ${st}"><circle cx="${x}" cy="${y}" r="22" fill="transparent"/><circle class="rg" cx="${x}" cy="${y}" r="13"/></g>`}).join("")).replace('role="img"','role="group"');
  if(p.t=="moon"){const s=moonSpot(...p.m,{elon:0,elat:0});return`<svg viewBox="-150 -150 300 300" role="img" aria-label="La Lune, nord en haut, un relief est entouré">${moonSvg(p.p,142)}<circle class="mk" cx="${s[0]*142}" cy="${s[1]*142}" r="${p.p==180?17:12}"/></svg>`}
  return eyeArt(p.id)}
const total=()=>Object.values(DECK).reduce((s,d)=>s+d.items(place.lat).length,0),acquis=k=>{const ok=qz.ok[k]||{};return DECK[k].items(place.lat).filter(x=>ok[x[0]]).length};
/* duel : les profils de l'appareil se mesurent, toujours dans le même ordre */
const lundi=()=>{const d=ymd(Date.now());return addDays(d,-((new Date(d+"T12:00Z").getUTCDay()+6)%7))},nb=v=>v.toLocaleString("fr-FR"),ptsM=n=>`${nb(n)} point${n>1?"s":""}`;
const scoreDe=p=>{const z=p==prof?qz:load("qz",{},p),h={...z.h};if(z.jour)h[z.jour.d]=z.jour.n;return{p,xp:z.xp||0,h,auj:h[ymd(Date.now())],sem:z.sem?.w==lundi()?z.sem.x:0,best:load("best",{},p)}};
const avat=p=>`<i class="av a${profs.indexOf(p)%4}" aria-hidden="true">${esc([...p.n][0]||"?")}</i>`;
const gagnes=(a,b)=>Object.keys(a.h).filter(d=>b.h[d]!=null&&a.h[d]>b.h[d]).length;
function duel(){
  if(profs.length<2)return"";const S=profs.map(scoreDe);
  if(S.length>2){const L=[...S].sort((a,b)=>b.xp-a.xp);return`<section class="duel"><h2>Classement</h2><ol>${L.map(s=>`<li>${avat(s.p)}<span><b>${esc(s.p.n)}</b><small>${s.auj!=null?`Défi du jour : ${s.auj} sur 10`:"Défi du jour à jouer"}</small></span><b class="pt">${nb(s.xp)}<small> pt${s.xp>1?"s":""}</small></b></li>`).join("")}</ol>${window.WEB?.pied?.()??""}</section>`}
  const[a,b]=S,e=a.xp-b.xp,na=esc(a.p.n),nz=esc(b.p.n),t=!a.xp&&!b.xp?"Qui marquera les premiers points\u00a0?":e?`${e>0?na:nz} mène de ${ptsM(Math.abs(e))}`:"Égalité parfaite",ga=gagnes(a,b),gb=gagnes(b,a);
  const ligne=(n,x,y,f=nb)=>x==null&&y==null?"":`<div role="row"><span role="cell" class="${x!=null&&(y==null||x>y)?"g":""}">${x==null?"à jouer":f(x)}</span><span role="rowheader">${n}</span><span role="cell" class="${y!=null&&(x==null||y>x)?"g":""}">${y==null?"à jouer":f(y)}</span></div>`;
  const lignes=ligne("Défi du jour",a.auj??null,b.auj??null,v=>v+" sur 10")+(ga+gb?ligne("Défis gagnés",ga,gb):"")+(a.sem+b.sem?ligne("Points de la semaine",a.sem,b.sem):"")+["vies","chrono","mixte"].map(k=>ligne(KIND[k][0],a.best[k]??null,b.best[k]??null)).join("");
  return`<section class="duel"><h2>${t}</h2><div class="face"><span>${avat(a.p)}<span><b>${na}</b><em>${nb(a.xp)}</em></span></span><span>${avat(b.p)}<span><b>${nz}</b><em>${nb(b.xp)}</em></span></span></div><i class="corde" aria-hidden="true"><i style="width:${a.xp+b.xp?Math.max(4,Math.min(96,Math.round(a.xp/(a.xp+b.xp)*100))):50}%"></i></i>${lignes?`<div class="lignes" role="table" aria-label="Scores de ${na} et de ${nz}">${lignes}</div>`:""}${window.WEB?.pied?.()??'<p class="note">Scores des parties jouées sur cet appareil.</p>'}</section>`}
// le meilleur score des autres dans un mode, à battre pendant la partie
const aBattre=m=>profs.filter(p=>p!=prof).map(p=>[p.n,load("best",{},p)[m]]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1])[0];
function verdict(Q,n){const L=[],av=qz.xp-Q.xp;
  if(Q.m=="jour"){for(const p of profs)if(p!=prof){const s=scoreDe(p),m=s.auj,moi=scoreDe(prof),x=esc(p.n);if(m!=null){const g=gagnes(moi,s),q=gagnes(s,moi);L.push((n>m?`Défi gagné contre ${x}, ${n} à ${m}.`:n<m?`${x} remporte le défi, ${m} à ${n}.`:`Égalité avec ${x}, ${n} partout.`)+(g+q>1?` En tout : ${g} défi${g>1?"s":""} gagné${g>1?"s":""} contre ${q}.`:""))}}}
  else{const r=aBattre(Q.m);if(r)L.push(n>r[1]?`Mieux que ${esc(r[0])}, qui a fait ${r[1]}.`:n==r[1]?`Même score que le record de ${esc(r[0])}.`:`Record de ${esc(r[0])} : ${r[1]}. Il en faut ${r[1]-n+1} de plus pour passer devant.`)}
  if(Q.xp)for(const p of profs)if(p!=prof){const o=ptsQ(p);if(o&&av<=o&&qz.xp>o)L.push(`Tu passes devant ${esc(p.n)} aux points\u00a0!`)}
  return L.length?`<p class="verdict">${L.join(" ")}</p>`:""}
function accueilQuiz(){const best=load("best",{}),J=qz.jour||{},auj=ymd(Date.now()),fait=J.d==auj,mi=!fait&&qz.cours?.d==auj?qz.cours.r.length:0,hier=J.d==addDays(auj,-1),[seuil,nom]=rang(qz.xp),sui=QZ.rangs.find(r=>r[0]>qz.xp),mk=Object.keys(qz.miss).filter(k=>DECK[k.split(":")[0]]),ac=Object.fromEntries(Object.keys(DECK).map(k=>[k,acquis(k)])),tot=total(),got=Object.values(ac).reduce((a,b)=>a+b,0);
  const rec=k=>best[k]!=null?` <b>Record\u00a0:\u00a0${best[k]}${k=="mixte"?" sur 10":""}.</b>`:"";
  return`<h1>Jusqu'où <span style="white-space:nowrap">connais-tu</span> ton ciel ?</h1>
  <button type="button" class="mix" data-m="jour" ${fait?J.r?"data-vu=1":"disabled":""}>${figure("Ori").replace("<svg",'<svg preserveAspectRatio="xMidYMid slice"')}<h2>Défi du jour</h2><p>${fait?`${J.n} sur 10 aujourd'hui${J.r?"":", sur un autre appareil"}. Le prochain arrive demain.`:mi?`${mi} question${mi>1?"s":""} sur 10 déjà jouée${mi>1?"s":""}.`:"Dix questions, les mêmes pour tout le monde."}${J.s>1&&(fait||hier)?` Série en cours : ${J.s} jours.`:""}</p>${fait&&!J.r?"":`<span class="go">${fait?"Revoir":mi?"Reprendre":"Relever le défi"}</span>`}</button>
  <button type="button" class="rank" data-who="1"><i class="av a${profs.indexOf(prof)%4}">${esc([...prof.n][0]||"?")}</i><span><b>${nom}</b><i class="jauge"><i style="width:${sui?Math.round((qz.xp-seuil)/(sui[0]-seuil)*100):100}%"></i></i><small>${esc(prof.n)}, ${qz.xp.toLocaleString("fr-FR")} point${qz.xp>1?"s":""}${sui?`. Encore ${(sui[0]-qz.xp).toLocaleString("fr-FR")} avant «\u00a0${sui[1]}\u00a0»`:""}.</small></span></button>
  ${duel()}
  <h2>Parties</h2><div class="modes">${[["mixte",trait("M-16-10H-8L8 10H16M10 4 16 10 10 16M-16 10H-8L-4 5M4-5 8-10H16M10-16 16-10 10-4")],["vies",rond([[-15,3],[0,-5],[15,3]].map(p=>`<path d="${ETO}" transform="translate(${p})" fill="#ffb39b"/>`).join(""))],["chrono",trait("M0-14A15 15 0 1 1-.1-14M0-6V1L6 5M-4-20H4M0-20V-14")],...(mk.length?[["err",trait("M-14 2A14 14 0 1 0-9-9M-16-14-9-9-14-2")]]:[])].map(([k,g])=>`<button type="button" data-m="${k}">${g}<h3>${KIND[k][0]}</h3><p>${k=="err"?`${mk.length} question${mk.length>1?"s":""} à reprendre.`:KIND[k][1]+rec(k)}</p></button>`).join("")}</div>
  <h2>Tes collections</h2><p class="note">${got} réponse${got>1?"s":""} trouvée${got>1?"s":""} sur ${tot}. Chaque partie propose dix questions, d'abord celles que tu n'as pas encore réussies.</p>
  <div class="modes decks">${Object.entries(DECK).map(([k,d])=>{const n=d.items(place.lat).length;return`<button type="button" data-m="${k}">${d.ic.ico?trait(d.ic.ico):lens(d.ic,T)}<h3>${d.n}<small>${ac[k]} sur ${n}</small></h3><p>${d.p}</p><i class="jauge"><i style="width:${ac[k]/n*100}%"></i></i></button>`}).join("")}</div>
  <h2>À reconnaître ce soir</h2>${(()=>{const m=mat(Math.min((night.d0+night.d1)/2,night.d0+9e6)),sai=Math.floor(+date.slice(5,7)%12/3),[id,h,p]=N.season.map((q,i)=>[q,(v=>{const h=hor(v,m).alt,k=Math.abs(place.lat-Math.asin(v[2])/RAD);return h/(90-k)-(k<25?.12:0)-(h<22?1:0)})(cons.find(c=>c.id==q[0]).v)+(i==sai?.35:0)]).sort((a,b)=>b[1]-a[1])[0][0];return`<div class="q">${figure(id)}<div><h3>${h}</h3><p>${p}</p></div></div>`})()}`}
function bilan(Q){const n=Q.r.filter(Boolean).length,k=Q.r.length,sans=Q.m=="vies"||Q.m=="chrono",suite=Q.m=="jour"?profs.filter(p=>p!=prof&&scoreDe(p).auj==null).slice(0,2):[],rev=Q.qs.slice(0,k).map((q,i)=>[q,i]).filter(x=>!sans||!Q.r[x[1]]),ok=k?n/k:0;
  const mot=sans?`${n} bonne${n>1?"s":""} réponse${n>1?"s":""}`:`${n} sur ${k}`,fin=Q.rec?"nouveau record":ok>.85?"œil de lynx":ok>.55?"bien joué":"le ciel t'attend pour réviser",plus=[Q.xp?`+${Q.xp} points`:"",Q.neuf?`${Q.neuf} nouvelle${Q.neuf>1?"s":""} réponse${Q.neuf>1?"s":""} dans tes collections`:"",Q.haut?`Nouveau rang : ${Q.haut}`:"",Q.m=="jour"&&qz.jour?.s>1?`Série de ${qz.jour.s} jours`:""].filter(Boolean).join(". ");
  return`<h1>${mot}\u00a0: ${fin}, ${esc(prof.n)}</h1>${sans?"":barre(Q)}${verdict(Q,n)}${plus?`<p class="lead">${plus}.</p>`:""}<div class="row fin">${Q.m=="jour"?suite.map(p=>`<button type="button" class="go" data-tour="${profs.indexOf(p)}">À ${esc(p.n)} de jouer</button>`).join("")+(navigator.share||navigator.clipboard?`<button type="button" ${suite.length?"":'class="go"'} data-share="1">Lancer le défi à quelqu'un</button>`:""):Q.m=="err"&&!Object.keys(qz.miss).length?"":`<button type="button" class="go" data-m="${Q.m}">Rejouer</button>`}<button type="button" data-m="">Retour au quiz</button></div>${rev.length?`<h2>${sans?"À retenir":"Les réponses"}</h2>`:""}${rev.map(([q,i])=>`<div class="ev"><time>${i+1}<small>${Q.r[i]?"juste":"raté"}</small></time><div>${q.pic&&q.pic.t!="tap"?image(q,1).replace("<svg","<svg data-v"):""}<h3>${typo(q.an||q.a)}</h3><p>${typo((q.vf?"« "+q.q.replace(/\.$/,"")+" ». ":q.q+" ")+q.x)}${Q.p?.[i]&&!q.vf?` Tu avais répondu «\u00a0${typo(Q.p[i])}\u00a0».`:""}</p></div></div>`).join("")}`}
const barre=Q=>`<div class="bar" style="grid-template-columns:repeat(${Q.qs.length},1fr)" aria-hidden="true">${Q.qs.map((_,i)=>`<i class="${i<Q.r.length?(Q.r[i]?"g":"b"):""}"></i>`).join("")}</div>`;
const jeu=()=>document.documentElement.classList.toggle("jeu",cur=="quiz"&&!!quiz&&!quiz.fin);
function drawQuiz(){
  jeu();
  const e=$("quiz"),Q=quiz;if(!Q){e.innerHTML=accueilQuiz();return}if(Q.fin){e.innerHTML=bilan(Q);return}
  const q=Q.qs[Q.i],done=Q.pick!=null,sans=Q.m=="vies"||Q.m=="chrono",n=Q.r.filter(Boolean).length,rate=Q.r.length-n,bon=done&&q.o[Q.pick]==q.a,tap=q.pic?.t=="tap",court=!q.figs&&q.o.every(o=>o.length<15);
  const bt=sans&&aBattre(Q.m),cible_=bt?`<small class="abat">${n>bt[1]?"Devant":"À battre :"} ${esc(bt[0])}${n>bt[1]?"":", "+bt[1]}</small>`:"";
  const tete=Q.m=="vies"?`<svg class="coeurs" viewBox="-12 -10 72 20" role="img" aria-label="${3-rate} vie${3-rate>1?"s":""} restante${3-rate>1?"s":""}">${[0,1,2].map(i=>`<path d="${ETO}" transform="translate(${i*24})" fill="${i<3-rate?"#ffb39b":"none"}" stroke="#ffb39b" stroke-opacity="${i<3-rate?1:.45}"/>`).join("")}</svg><span class="score">${n}</span>${cible_}`:Q.m=="chrono"?`<b id="qs" class="clock">${Math.ceil(Q.left/1000)} s</b><span class="score">${n}</span>${cible_}`:`<span>${titre(Q.m)}, ${Q.i+1} sur ${Q.qs.length}</span>`;
  const rep=done?`<p role="status" class="rep"><b>${bon?"Exact.":q.an&&!tap?`Raté, la bonne figure est cochée.`:tap?"Raté, la bonne est entourée d'un trait plein.":"Raté."}</b> ${typo(q.x)}</p>${Q.m=="chrono"?"":`<button type="button" class="go suite" data-n="1">${Q.i+1<Q.qs.length&&!(Q.m=="vies"&&rate>2)?"Question suivante":"Voir le résultat"}</button>`}`:"";
  e.innerHTML=`<div class="row tete"><div>${tete}</div><button type="button" data-m="">${Q.m=="jour"?"Pause":"Arrêter"}</button></div>${sans?Q.m=="chrono"?`<div class="jauge temps"><i id="qt" style="width:${Q.left/900}%"></i></div>`:"":barre(Q)}<div class="q ${q.pic?"":"solo"}">${image(q,done,Q.pick)}<div><h2>${typo(q.q)}</h2>${tap?"":`<div class="opts ${q.figs||q.vf||court?"duo2":""}">${q.o.map((o,i)=>`<button type="button" data-o="${i}" ${done?"disabled":""} ${q.figs?`aria-label="Figure ${"ABCD"[i]}"`:""} class="${q.figs?"fig4 ":""}${done?(o==q.a?"ok":i==Q.pick?"ko":""):""}">${q.figs?figure(o).replace(/role="img" aria-label="[^"]*"/,'aria-hidden="true"'):typo(o)}</button>`).join("")}</div>`}${rep}</div></div>`;
  if(Q.m=="chrono")tic(Q)}
let ticT=0;function tic(Q){if(ticT)return;let p=performance.now();ticT=setInterval(()=>{const n=performance.now(),d=n-p;p=n;if(quiz!=Q||Q.fin){clearInterval(ticT);ticT=0;return}if(cur!="quiz"||document.hidden||who.open||dlg.open)return;Q.left-=Math.min(1000,d);if(Q.left<=0){finir();snap();return drawQuiz()}const s=$("qs"),b=$("qt");if(s)s.textContent=Math.ceil(Q.left/1000)+" s";if(b)b.style.width=Q.left/900+"%"},200)}
function repondre(i){const Q=quiz,q=Q.qs[Q.i],[k]=q.key.split(":"),id=q.key.slice(k.length+1),bon=q.o[i]==q.a;Q.pick=i;Q.r.push(bon);(Q.p??=[]).push(bon||q.figs||q.pic?.t=="tap"?0:q.o[i]);Sons.joue(bon?"juste":"faux");try{navigator.vibrate?.(bon?12:[25,60,25])}catch{}
  const ok=qz.ok[k]??={},r0=rang(qz.xp)[1];if(bon){const g=ok[id]?3:q.l*10;Q.xp+=g;qz.xp+=g;if(qz.sem?.w!=lundi())qz.sem={w:lundi(),x:0};qz.sem.x+=g;if(!ok[id]){ok[id]=1;Q.neuf++}delete qz.miss[q.key]}else qz.miss[q.key]=1;if(rang(qz.xp)[1]!=r0)Q.haut=rang(qz.xp)[1];save("qz",qz);
  if(Q.m=="chrono")setTimeout(()=>{if(quiz==Q&&!Q.fin){suivant();drawQuiz()}},bon?550:1700)}
function suivant(){const Q=quiz;Q.i++;Q.pick=null;if(Q.m=="vies"||Q.m=="chrono")encore(Q);if(Q.i>=Q.qs.length||Q.m=="vies"&&Q.r.filter(x=>!x).length>2)finir()}
function finir(){const Q=quiz,n=Q.r.filter(Boolean).length;Q.fin=1;if(Q.m=="err"||!Q.r.length)return;const s=load("best",{});if((Q.m=="vies"||Q.m=="chrono")&&n>(s[Q.m]||0)&&s[Q.m]!=null)Q.rec=1;s[Q.m]=Math.max(s[Q.m]||0,n);save("best",s);
  if(Q.m=="jour"&&qz.jour?.d!=Q.d){qz.h={...qz.h,...(qz.jour?{[qz.jour.d]:qz.jour.n}:{}),[Q.d]:n};qz.jour={d:Q.d,n,s:qz.jour?.d==addDays(Q.d,-1)?qz.jour.s+1:1,r:Q.r,p:Q.p};delete qz.cours;save("qz",qz)}}
function noter(){const Q=quiz;if(Q?.m=="jour"&&Q.d&&!Q.fin&&Q.r.length&&qz.jour?.d!=Q.d){qz.cours={d:Q.d,r:Q.r,xp:Q.xp,neuf:Q.neuf,p:Q.p};save("qz",qz)}}
async function defi(b){const J=qz.jour,t=`Ciel ouvert, défi du ${fmt(noon(J.d),{day:"numeric",month:"long"})} : ${J.n} sur 10. ${J.r.map(x=>x?"🌟":"🌑").join("")} Tu fais mieux ?`,url=window.WEB?location.origin+location.pathname+"#quiz":"";
  try{let p=!!navigator.share;if(p)try{await navigator.share(url?{text:t,url}:{text:t})}catch(e){if(e.name=="AbortError")return;p=false}if(!p){await navigator.clipboard.writeText(url?t+" "+url:t);b.textContent="Copié, colle-le dans un message"}}catch(e){if(e.name!="AbortError")b.textContent="Partage impossible ici"}}
$("quiz").onclick=e=>{const b=e.target.closest("button,[data-o]");if(!b)return;const d=b.dataset;
  if(d.who)return openWho();if(d.lien)return window.WEB.lien();if(d.share)return void defi(b);
  if(d.tour!=null){setProf(profs[d.tour]);$("quiz").querySelector('[data-m="jour"]')?.click();return}
  if(d.m!=null){const Q=quiz;quiz=null;if(!d.m&&Q&&!Q.fin&&Q.m!="jour"&&Q.r.length){quiz=Q;finir()}else if(d.m){const J=qz.jour;if(d.vu){const qs=makeQ("jour");quiz={m:"jour",qs,i:10,r:J.r,p:J.p,fin:1,xp:0,neuf:0}}else{quiz={m:d.m,qs:makeQ(d.m),i:0,r:[],pick:null,xp:0,neuf:0,left:9e4,d:ymd(Date.now())};const C=qz.cours;if(d.m=="jour"&&C?.d==quiz.d){Object.assign(quiz,{r:C.r,i:C.r.length,xp:C.xp,neuf:C.neuf,p:C.p});if(quiz.i>=quiz.qs.length)finir()}if(!quiz.qs.length)quiz=null}}}
  else if(d.o!=null){if(!quiz||quiz.fin||quiz.pick!=null)return;repondre(+d.o)}
  else if(d.n)suivant();
  noter();snap();drawQuiz();const s=$("quiz").querySelector("[data-n]");if(s){s.focus({preventScroll:true});s.scrollIntoView({block:"nearest"})}if(d.o==null)document.querySelector("main").scrollTop=0};
$("quiz").onkeydown=e=>{if((e.key=="Enter"||e.key==" ")&&e.target.matches?.("g[data-o]")){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))}};

/* ---------- navigation et réglages ---------- */
const VIEWS=["soir","carte","oculaire","agenda","quiz"];let cur="soir";
function show(){$("v-oculaire").style.animation="";playStop();if(aim.want&&location.hash!="#carte")aimStop();cur=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):"soir";if(cur!="soir")zRaz();VIEWS.forEach(v=>$("v-"+v).hidden=v!=cur);jeu();
  document.querySelectorAll("nav a").forEach(a=>a.getAttribute("href")=="#"+cur?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));document.querySelector("main").scrollTop=0;pilule();render();ambi();Paysage.reveil()}
// la pastille de la barre glisse d'un onglet à l'autre
function pilule(){const n=document.querySelector("nav"),a=n.querySelector("[aria-current]");if(!a)return;for(const[k,v]of[["x",a.offsetLeft],["y",a.offsetTop],["w",a.offsetWidth],["h",a.offsetHeight]])n.style.setProperty("--n"+k,v+"px");if(!n.classList.contains("pret"))requestAnimationFrame(()=>requestAnimationFrame(()=>n.classList.add("pret")))}
addEventListener("resize",()=>{document.querySelector("nav").classList.remove("pret");pilule()});document.fonts?.ready.then(pilule);
function render(){if(cur=="soir")drawTonight();else if(cur=="carte"){$("mapT").textContent=`${hm(T)}, ${fmt(T,{day:"numeric",month:"short"})}`;ask()}else if(cur=="oculaire"){if(!load("gear",null))fitEye();drawEye()}else if(cur=="agenda")drawEvents();else drawQuiz()}
function setT(t){T=Math.max(night.a,Math.min(night.z,t));for(const i of["t1","t2","t3"]){const e=$(i);e.min=night.a;e.max=night.z;e.value=T;e.setAttribute("aria-valuetext",hm(T))}snap()}
function setNight(d,t){date=d;night=makeNight(d);const n=Date.now();setT(t||(n>night.a&&n<night.z?n:Math.min(night.d0+36e5,night.d1)))}
const PIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c-4-5-6.500-8-6.500-11.500a6.500 6.500 0 0 1 13 0C18.500 13 16 16 12 21z"/><circle cx="12" cy="9.500" r="2.200"/></svg>';
function setPlace(p,keep){place=p;obs=new A.Observer(p.lat,p.lon,0);if(!keep)save("place",p);$("placeBtn").innerHTML=(p.gps?PIN:"")+`<span>${esc(p.gps?p.n.replace(/^Près (de |du |d')/,""):p.n)}</span>`;$("placeBtn").title=p.n;setNight(keep||curNight())}
const onT=e=>{aim.now=0;playStop();setT(+e.target.value);if(cur=="soir")drawCursor();else render()};$("t1").oninput=onT;$("t2").oninput=onT;$("t3").oninput=onT;
$("chart").onpointerdown=$("chart").onpointermove=e=>{if(e.type=="pointermove"&&e.pointerType!="mouse"&&!e.buttons)return;const r=$("chart").getBoundingClientRect();setT(night.a+(e.clientX-r.left)/r.width*(night.z-night.a));drawCursor()};
const go=d=>{if(/^\d{4}-\d\d-\d\d$/.test(d)&&d>"1900"&&d<"2100"){setNight(d);render()}};
$("prev").onclick=()=>go(addDays(date,-1));$("next").onclick=()=>go(addDays(date,1));$("tonight").onclick=()=>go(curNight());$("date").onchange=e=>go(e.target.value);
$("inst").onclick=e=>{const k=e.target.dataset.k;if(k){inst=k;save("inst",k);drawTargets()}};
$("skyq").onclick=e=>{const k=e.target.dataset.k;if(k){skyq=k;save("skyq",k);drawTargets();askScene()}};$("span").onclick=e=>{const k=e.target.dataset.k;if(k){span=k;save("span",k);drawTargets()}};
$("targets").onclick=e=>{const b=e.target.closest("button");if(!b)return;gear.kit=inst=="telescope"?"tele":"bino";save("gear",gear);setT(+b.dataset.t);location.hash="carte";setTimeout(()=>focusOn(index.find(d=>d.id==b.dataset.id&&!d.star),4.5),60)};
const vil=t=>key(t.replace(/[-']/g," ").replace(/\b(st|ste) /gi,m=>/e/i.test(m)?"sainte ":"saint "));
const dlg=$("dlg"),drawCities=()=>{const q=vil($("city").value),ck='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';$("cities").innerHTML=cities.map((c,i)=>[c,i]).filter(([c])=>!q||vil(c.n).includes(q)||vil(c.c).includes(q)).sort(([a],[b])=>q?vil(b.n).startsWith(q)-vil(a.n).startsWith(q):0).map(([c,i])=>`<button type="button" data-i="${i}" aria-current="${!place.gps&&c.n==place.n}"><span>${esc(c.n)} <span class="note">${esc(c.c)}</span></span>${!place.gps&&c.n==place.n?ck:""}</button>`).join("")||"<p>Pas dans la liste. Entre les coordonnées ci-dessous.</p>"};
const chosen=p=>{save("choisi",1);setPlace(p);dlg.close();render()};
$("placeBtn").onclick=()=>{$("city").value="";$("placeErr").textContent="";$("lat").value=num(place.lat,2).replace("−","-");$("lon").value=num(place.lon,2).replace("−","-");drawCities();dlg.showModal()};
$("city").oninput=drawCities;$("city").onkeydown=e=>{if(e.key=="Enter"){e.preventDefault();if($("city").value.trim())$("cities").querySelector("button")?.click()}};$("whoN").onkeydown=e=>{if(e.key=="Enter"){e.preventDefault();$("whoR").click()}};$("cities").onclick=e=>{const b=e.target.closest("button");if(b)chosen(cities[b.dataset.i])};$("dlgX").onclick=()=>dlg.close();
$("placeForm").onsubmit=e=>{e.preventDefault();const f=i=>{const s=$(i).value.trim().replace(/,/g,".").replace("−","-"),m=s.match(/^(-?)(\d+(?:\.\d+)?)(?:\s*°)?(?:\s*(\d+(?:\.\d+)?)\s*['′’]?)?(?:\s*(\d+(?:\.\d+)?)\s*(?:"|″|”|'')?)?\s*([NSEOW]?)$/i);return m?(m[1]||/[SOW]/i.test(m[5])?-1:1)*(+m[2]+(+m[3]||0)/60+(+m[4]||0)/3600):NaN},a=f("lat"),o=f("lon");
  if(!(Math.abs(a)<=89&&Math.abs(o)<=180)){$("placeErr").textContent="Entre une latitude de −89 à 89 et une longitude de −180 à 180, par exemple 43,47 ou 43°28'.";return}
  chosen({n:`${num(a,2)}° / ${num(o,2)}°`,c:"",lat:a,lon:o,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"})};
/* ---------- rappels dans l'agenda du téléphone (version hébergée) ---------- */
const rapQuand=e=>{ // début et fin utiles de l'événement
  if(e.sun)return[e.b,e.e];if(e.at)return[e.at-(e.f=="eclipse"?36e5:0),e.at+36e5];
  const n=makeNight(e.nd||nightDate(e.t));return[n.d0,Math.min(n.d1,n.d0+2*36e5)]};
const rapOk=e=>window.WEB&&e.f!="saisons"&&(e.sun||e.f!="eclipse"||e.map)&&(e.sun?e.b:e.at||e.t+6*36e5)>Date.now();
const rap=$("rap");let rapE=null,rapA="heure";
const RAPA={veille:"La veille à 19 h",heure:"1 h avant",quart:"15 min avant"};
const utc=t=>new Date(t).toISOString().replace(/[-:]|\.\d+/g,""),brut=h=>{const d=document.createElement("div");d.innerHTML=h;return d.textContent};
const pli=l=>{let o="",n=0;for(const c of l){const k=new TextEncoder().encode(c).length;if(n+k>73){o+="\r\n ";n=1}o+=c;n+=k}return o},ech=t=>t.replace(/[\\;,]/g,"\\$&").replace(/\n/g,"\\n");
const rapTxt=e=>`${brut(e.x)}\n\n${location.origin+location.pathname}#agenda`;
function ics(e){const[a,b]=rapQuand(e),dv=addDays(ymd(a),-1),m=rapA=="veille"?Math.max(60,Math.round((a-noon(dv)-7*36e5)/MIN)):rapA=="heure"?60:15;
  return["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Ciel ouvert//FR","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT",`UID:${a}-${key(e.n).replace(/\W/g,"")}@ciel-ouvert`,`DTSTAMP:${utc(Date.now())}`,`DTSTART:${utc(a)}`,`DTEND:${utc(b)}`,`SUMMARY:${ech(brut(e.n))}`,`LOCATION:${ech(place.n)}`,`DESCRIPTION:${ech(rapTxt(e))}`,"BEGIN:VALARM","ACTION:DISPLAY",`DESCRIPTION:${ech(brut(e.n))}`,`TRIGGER:-PT${m}M`,"END:VALARM","END:VEVENT","END:VCALENDAR",""].map(pli).join("\r\n")}
function openRap(e){rapE=e;const[a,b]=rapQuand(e);$("rapT").textContent=brut(e.n);$("rapP").textContent=`${fmt(a,{weekday:"long",day:"numeric",month:"long",year:"numeric"}).replace(/^./,c=>c.toUpperCase())}, de ${hm(a)} à ${hm(b)}.`;
  $("rapM").textContent="";$("rapS").innerHTML=Object.entries(RAPA).map(([k,n])=>`<button type="button" data-k="${k}" aria-pressed="${k==rapA}">${n}</button>`).join("");
  $("rapG").href="https://calendar.google.com/calendar/render?"+new URLSearchParams({action:"TEMPLATE",text:brut(e.n),dates:`${utc(a)}/${utc(b)}`,details:rapTxt(e),location:place.n});rap.showModal()}
$("rapS").onclick=e=>{const k=e.target.dataset.k;if(k){rapA=k;for(const b of $("rapS").children)b.setAttribute("aria-pressed",b.dataset.k==k)}};
$("rapX").onclick=()=>rap.close();
$("rapB").onclick=()=>{const u=URL.createObjectURL(new Blob([ics(rapE)],{type:"text/calendar;charset=utf-8"})),a=Object.assign(document.createElement("a"),{href:u,download:key(brut(rapE.n)).replace(/[^a-z0-9]+/g,"-")+".ics"});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);
  $("rapM").textContent="Ouvre le fichier qui vient d'arriver, puis confirme l'ajout dans ton agenda. Rien ne s'ouvre ? Passe par Google Agenda."};

/* ---------- météo des nuages (version hébergée) : position arrondie à 0,1 degré, soit une dizaine de km ---------- */
let mto=null,mtoBusy=0,mtoTry={};const mtoOn=()=>window.WEB&&!load("meteoOff",0),mtoK=()=>[place.lat,place.lon].map(v=>(Math.round(v*10)/10).toFixed(1)).join(",");
async function meteo(){
  if(!mtoOn()){mto=null;return drawMeteo()}
  const k=mtoK();if(mto?.k!=k){mto=load("meteo",null);if(mto?.k!=k)mto=null}drawMeteo();
  if(mtoBusy||mto?.te&&Date.now()-mto.t<36e5||mtoTry.k==k&&performance.now()-mtoTry.t<6e5)return;
  mtoBusy=1;mtoTry={k,t:performance.now()};const[la,lo]=k.split(",");
  try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation_probability,wind_speed_10m,relative_humidity_2m,temperature_2m,precipitation,snowfall&timeformat=unixtime&past_days=1&forecast_days=7`,{signal:AbortSignal.timeout?.(12000),credentials:"omit",referrerPolicy:"no-referrer"});
    if(!r.ok)throw 0;const h=(await r.json()).hourly,m={k,t:Date.now(),h:h.time.map(t=>t*1000),c:h.cloud_cover,lo:h.cloud_cover_low,mi:h.cloud_cover_mid,r:h.precipitation_probability,v:h.wind_speed_10m,u:h.relative_humidity_2m,ha:h.cloud_cover_high,te:h.temperature_2m,pl:h.precipitation,ne:h.snowfall};
    if(mtoOn()&&mtoK()==k){mto=m;save("meteo",m);mtoTry={}}}catch{}
  mtoBusy=0;if(mtoK()!=k)return void meteo();drawMeteo();if(cur=="soir"){drawMonth();askScene()}else if(cur=="agenda"){const y=document.querySelector("main").scrollTop;drawEvents();document.querySelector("main").scrollTop=y}
}
// le temps prévu à un instant donné, ou rien si la prévision ne va pas jusque-là
const mtoA=t=>{if(!mto?.te||!mtoOn())return null;const i=mto.h.findIndex(x=>Math.abs(x-t)<=18e5);if(i<0||mto.c[i]==null)return null;const v=k=>mto[k]?.[i]??0,s=t<mto.h[i]?i-1:i+1,f=Math.abs(t-mto.h[i])/36e5,m=k=>v(k)*(1-f)+(mto[k]?.[s]??v(k))*f;let nj=0;for(let j=Math.max(0,i-24);j<=i;j++)nj+=mto.ne?.[j]||0;return{lo:m("lo"),mi:m("mi"),ha:m("ha"),v:v("v"),te:mto.te[i]??99,pl:v("pl"),ne:v("ne"),nj}};
// vent moyen de la nuit : les nuages gardent une allure constante
let mtoVc=[];const mtoV=()=>{const k=mto?.t+night.d;if(mtoVc[0]!=k){const p=ciel(night.d0,night.d1);mtoVc=[k,p?p.I.reduce((s,i)=>s+(mto.v[i]||0),0)/p.I.length:8]}return mtoVc[1]};
const hh=t=>hm(t).replace(/\D00$/,"");
function ciel(a,b){ // résumé des nuages entre deux instants
  if(!mto||!a||!b)return null;const I=mto.h.map((t,i)=>i).filter(i=>mto.h[i]>=a-20*MIN&&mto.h[i]<=b+20*MIN&&mto.c[i]!=null);if(!I.length||(b-a)/36e5-I.length>1.5)return null;
  const run=(q,m)=>{let best=[],r=[];for(const i of I){r=q(i)<=m?[...r,i]:[];if(r.length>best.length)best=r}return best},R=run(i=>mto.c[i],30),moy=I.reduce((s,i)=>s+mto.c[i],0)/I.length;return{I,R,moy,min:Math.min(...I.map(i=>mto.c[i]))}}
function prevision(o){const p=ciel(o.d0,o.d1);if(!p)return null;const{I,R,moy,min}=p,f=I[0],l=I.at(-1),mx=(k,J)=>Math.max(...J.map(i=>mto[k][i]??0));let t;
  if(R.length>=I.length*.9)t="Ciel dégagé toute la nuit";
  else if(R.length>1)t=R[0]==f?`Dégagé jusqu'à ${hh(mto.h[R.at(-1)])}`:R.at(-1)==l?`Dégagé à partir de ${hh(mto.h[R[0]])}`:`Dégagé de ${hh(mto.h[R[0]])} à ${hh(mto.h[R.at(-1)])}`;
  else if(min<=60)t=`Éclaircies possibles, surtout vers ${hh(mto.h[I.find(i=>mto.c[i]==min)])}`;
  else if(I.filter(i=>mto.lo[i]<30&&mto.mi[i]<30).length>I.length*.6)t="Voile de nuages élevés";
  else t="Ciel couvert";
  const J=R.length>1?R:I,x=[];if(t[0]=="V")x.push("La Lune et les planètes brillantes percent souvent au travers.");
  const r=mx("r",J),v=Math.round(mx("v",J));if(r>=40)x.push(`Risque de pluie : ${Math.round(r)} %.`);if(v>=30)x.push(`Vent jusqu'à ${v} km/h : l'image va trembler.`);if(R.length>1&&mx("u",R)>=92)x.push("Air très humide : gare à la buée sur l'optique.");
  if(o.d>addDays(ymd(mto.t),3))x.push("Tendance à confirmer.");return{t,x:x.join(" "),moy}}
const CIEL={n:'<path d="M7 18.500h10a4 4 0 0 0 .6-7.950A5.800 5.800 0 0 0 6.300 11.900 3.350 3.350 0 0 0 7 18.500Z"/>',c:'<path d="M19 15A8 8 0 1 1 10 4a6.500 6.500 0 0 0 9 11z"/>'};
function drawMeteo(){const e=$("meteo"),o=night,p=o&&prevision(o),bc=$("cielB");e.hidden=bc.hidden=!p;askScene();if(!p)return;
  bc.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${CIEL[/^C.*couvert|^Voile|^Écl/.test(p.t)?"n":"c"]}</svg><span>${p.t}</span>`;
  const a=o.set||o.a,b=o.rise||o.z,I=mto.h.map((_,i)=>i).filter(i=>mto.h[i]>=a-30*MIN&&mto.h[i]<=b+30*MIN),n=I.length>16?4:3;
  e.innerHTML=`<h2>${p.t}</h2>${p.x?`<p>${p.x}</p>`:""}<div class="nues" role="img" aria-label="Couverture nuageuse heure par heure : ${I.filter((_,j)=>j%2==0).map(i=>`${hh(mto.h[i])}, ${mto.c[i]} %`).join(" ; ")}">${I.map((i,j)=>`<span class="${mto.h[i]<o.d0-30*MIN||mto.h[i]>o.d1+30*MIN?"jour":""}"><i style="height:${Math.round(mto.c[i])}%"></i>${j%n==0?`<b>${hh(mto.h[i])}</b>`:""}</span>`).join("")}</div><p class="note">Barre claire : part du ciel cachée par les nuages. Prévision <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, reçue ${ymd(mto.t)==ymd(Date.now())?"":`${fmt(mto.t,{weekday:"long"})} `}à ${hm(mto.t)}.</p>`}
const mtoMot=m=>m<=30?"dégagé":m<=65?"partagé":"couvert";
function mtoEv(e){if(!mtoOn()||e.f=="saisons"||e.f=="eclipse"&&!e.sun&&!e.map)return"";const a=e.sun?[e.b,e.e]:e.at?[e.at-36e5,e.at+36e5]:null;if(!a||a[0]>Date.now()+7*DAY)return"";const p=ciel(...a);return p?` <b class="mt">Prévision à cette heure : ciel ${mtoMot(p.moy)}, ${Math.round(p.moy)} % de nuages.</b>`:""}
if(window.WEB){$("mtoBox").hidden=false;$("mtoC").checked=mtoOn();$("mtoC").onchange=e=>{save("meteoOff",e.target.checked?0:1);if(!e.target.checked)try{localStorage.removeItem(clef("meteo"))}catch{}mtoTry={};meteo();render()};
  addEventListener("online",()=>{mtoTry={};meteo()});document.addEventListener("visibilitychange",()=>{if(!document.hidden)meteo()})}

/* ---------- guidage vocal pendant la visée ---------- */
const VX=window.speechSynthesis&&window.SpeechSynthesisUtterance?speechSynthesis:null,gd={next:0,ok:0,sel:null,last:null,c:null,ct:0,ut:0};let voix=0;
const pron=t=>t.replace(/\bNGC ?/g,"N G C ").replace(/\bIC ?(?=\d)/g,"I C ").replace(/\bM(?=\d)/g,"M ");
function dire(t){if(!VX)return;try{const u=new SpeechSynthesisUtterance(pron(t)),L=VX.getVoices().filter(v=>/^fr/i.test(v.lang));u.lang="fr-FR";const v=L.find(v=>v.localService&&/fr.FR/i.test(v.lang))||L.find(v=>v.localService)||L[0];if(v)u.voice=v;gd.ut=performance.now();VX.speak(u)}catch{}}
const pas=(v,a,b)=>{const m=Math.abs(v);return m<4?"":m<12?`un peu ${v>0?a:b}`:v>0?a:b};
function guide(h,w,d,alt,az,best){ // h : cible, w : cible vue de l'écran, d : écart en degrés
  if(!voix||!VX||!aim.live)return;const n=performance.now();if(VX.speaking&&n-gd.ut<9000)return;if(VX.speaking){VX.cancel();return}if(gd.sel!=sel){gd.sel=sel;gd.ok=0;gd.next=0;gd.neuf=1}
  if(h){if(d<=6){if(!gd.ok){gd.ok=1;dire(`${sel.name}, tu y es.${sel.tip?" "+sel.tip.split(/(?<=[.!?]) /)[0]:""}`)}gd.next=n+1500;return}if(d>9)gd.ok=0;if(gd.ok||n<gd.next)return;
    const daz=wrap(h.az-az),haut=alt>72||h.alt>75,x=haut?Math.asin(w[0])/RAD:daz*Math.cos(h.alt*RAD),y=haut?Math.asin(w[1])/RAD:h.alt-alt,m=[];
    if(!haut&&Math.abs(daz)>110)m.push(`retourne-toi, c'est ${vers(h.az)}`);else{const X=pas(x,"à droite","à gauche"),Y=pas(y,"plus haut","plus bas");if(X)m.push(Math.abs(x)>35?"tourne "+X:X);if(Y)m.push(Y)}
    if(!m.length)m.push("tout près");dire((gd.neuf?sel.name+" : ":"")+m.join(", "));gd.neuf=0;gd.next=n+2800;return}
  const b=alt>-3&&best?best[1].name:null;if(b!=gd.c){gd.c=b;gd.ct=n}else if(b&&b!=gd.last&&n-gd.ct>900){gd.last=b;dire(b)}
}
function drawVoix(){$("voix").hidden=!VX;$("voix").setAttribute("aria-pressed",!!voix)}
$("voix").onclick=()=>{voix=voix?0:1;save("voix",voix);drawVoix();VX.cancel();if(voix){gd.sel=0;gd.last=null;dire(sel?"Guidage vocal.":"Guidage vocal. Pointe le ciel, je te dis ce que tu vises.")}};
VX?.getVoices();voix=load("voix",0);drawVoix();

/* position GPS : seulement dans la version hébergée, la position reste sur le téléphone */
const lieuGps=(a,o)=>{const u=vec(o,a),[c,k]=cities.map(c=>[c,ang(u,vec(c.lon,c.lat))*111.2]).sort((x,y)=>x[1]-y[1])[0];
  return{n:k<4?c.n:k<45?`Près ${/^Le /.test(c.n)?"du "+c.n.slice(3):/^[AEIOUÉÎ]/.test(c.n)?"d'"+c.n:"de "+c.n}`:"Ma position",c:"",lat:+a.toFixed(3),lon:+o.toFixed(3),tz:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",gps:1}};
const ouSuisJe=o=>new Promise((y,n)=>navigator.geolocation.getCurrentPosition(p=>y(p.coords),n,o));
const GPS=window.WEB&&"geolocation"in navigator;
if(GPS){
  $("gpsBox").hidden=false;const lbl=()=>$("gps").innerHTML=PIN+(place.gps?"Actualiser ma position":"Me localiser"),say=t=>$("gpsMsg").textContent=t;let busy=0;
  $("placeBtn").addEventListener("click",()=>{lbl();say(place.gps?`Position actuelle : ${num(place.lat,2)}°, ${num(place.lon,2)}°. Ta position exacte reste sur cet appareil.`:"Ta position exacte reste sur cet appareil.")});
  $("gps").onclick=async()=>{if(busy)return;busy=1;$("gps").setAttribute("aria-busy",true);say("Je te cherche…");
    try{let c;try{c=await ouSuisJe({timeout:9000,maximumAge:6e5})}catch(e){if(e.code==1)throw e;say("Recherche des satellites, ça peut prendre une demi-minute dehors…");c=await ouSuisJe({enableHighAccuracy:true,timeout:35000,maximumAge:6e5})}
      if(dlg.open)chosen(lieuGps(c.latitude,c.longitude))}
    catch(e){say(e.code==1?"Accès à la position refusé. Autorise-le pour ce site dans les réglages du navigateur, ou choisis ta ville.":"Position introuvable pour l'instant. Réessaie dehors, ou choisis ta ville.")}
    busy=0;$("gps").removeAttribute("aria-busy")};
}
async function suivreGps(){ // à l'ouverture, si la position avait été choisie et reste autorisée
  if(!GPS||!place.gps)return;try{if((await navigator.permissions.query({name:"geolocation"})).state!="granted")return;const c=await ouSuisJe({timeout:15000,maximumAge:6e5});
    if(place.gps&&ang(vec(c.longitude,c.latitude),vec(place.lon,place.lat))*111.2>3){const p=lieuGps(c.latitude,c.longitude);setPlace(p);render();window.WEB.toast(`Position mise à jour : ${p.n.replace(/^(Près|Ma) /,m=>m.toLowerCase())}.`)}}catch{}}
/* profils */
const who=$("who"),ptsQ=p=>load("qz",{},p).xp||0,rang=x=>QZ.rangs.filter(r=>r[0]<=x).at(-1);
function drawWho(){$("whoL").innerHTML=profs.map((p,i)=>`<button type="button" data-p="${i}" aria-current="${p==prof&&load("actif",null)!=null}"><i class="av a${i%4}">${esc([...p.n][0]||"?")}</i><span>${esc(p.n)}<small>${rang(ptsQ(p))[1]}, ${ptsQ(p).toLocaleString("fr-FR")} point${ptsQ(p)>1?"s":""} au quiz</small></span></button>`).join("");
  $("whoN").value=prof.n;$("whoD").hidden=profs.length<2;$("whoD").textContent=`Supprimer le profil de ${prof.n}`;$("whoD").dataset.sure="";$("whoE").textContent=""}
function setProf(p){prof=p;save("actif",p.id);save("profils",profs);
  inst=load("inst","jumelles");layers=load("layers",{lines:1,names:1,deep:1,milky:1});skyq=load("skyq","peri");span=load("span","soir");Object.assign(gear,GEAR0,load("gear",{}));eyeId=load("eye",null);voix=load("voix",0);drawVoix();vide=load("vide",0);drawVide();son=load("son",0);drawSon();qz=loadQz();quiz=null;allT=0;drawLayers();render();snap()}
const openWho=()=>{const neuf=load("actif",null)==null;who.classList.toggle("prem",neuf);$("whoT").textContent=neuf?"Bienvenue\u00a0! Qui\u00a0observe\u00a0?":"Qui observe\u00a0?";$("whoV").hidden=neuf||!noelSaison();$("whoM").open=false;drawWho();who.showModal()};
$("hello").onclick=openWho;$("whoX").onclick=()=>who.close();who.addEventListener("close",()=>{if(load("actif",null)==null){setProf(prof);sceneIntro()}}); // fermer sans choisir garde le premier profil : la question n'est posée qu'une fois
$("whoL").onclick=e=>{const b=e.target.closest("button");if(b){const first=load("actif",null)==null;setProf(profs[b.dataset.p]);who.close();if(first)sceneIntro()}};
const nom=v=>v.trim().replace(/\s+/g," ").slice(0,20),pris=(n,p)=>profs.some(q=>q!=p&&q.n.toLowerCase()==n.toLowerCase());
$("whoF").onsubmit=e=>{e.preventDefault();const n=nom($("whoA").value);if(!n||pris(n))return void($("whoE").textContent=n?"Ce prénom existe déjà.":"Écris un prénom.");const p={id:"p"+Date.now().toString(36)+".",n};profs.push(p);$("whoA").value="";setProf(p);drawWho();$("whoE").textContent=`Profil de ${n} créé et actif.`};
$("whoR").onclick=()=>{const n=nom($("whoN").value);if(!n||pris(n,prof))return void($("whoE").textContent=n?"Ce prénom existe déjà.":"Écris un prénom.");prof.n=n;setProf(prof);drawWho();$("whoE").textContent="Prénom modifié."};
$("whoD").onclick=()=>{const b=$("whoD");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Toucher encore pour tout effacer";$("whoE").textContent="Ses réglages et sa progression au quiz seront effacés de cet appareil.";return}
  try{for(const k of["inst","layers","skyq","span","gear","eye","best","qz","voix","vide","son","plonge","aut"])localStorage.removeItem(clef(k))}catch{}
  const n=prof.n;window.WEB?.oublie?.(n);profs=profs.filter(p=>p!=prof);setProf(profs[0]);drawWho();$("whoE").textContent=`Profil de ${n} supprimé.`};
const setRed=r=>{$("red").hidden=!r;document.body.classList.toggle("r",!!r);$("redBtn").setAttribute("aria-pressed",r);save("red",r)};
$("redBtn").onclick=()=>setRed($("red").hidden);
addEventListener("hashchange",show);
document.querySelector("main").addEventListener("scroll",e=>document.body.classList.toggle("scrolled",e.target.scrollTop>12),{passive:true});
const ro=new ResizeObserver(()=>{if(cur=="soir"){drawChart();askScene()}else if(cur=="carte")ask()});ro.observe($("scene"));ro.observe($("chart"));ro.observe(cv);

/* ---------- version hébergée : scores partagés et notifications (web/nuage.js) ---------- */
async function programme(vivant){ // les nuits et les rendez-vous à venir, calculés ici pour que le service n'ait rien à calculer
  const n={},e=[],auj=ymd(Date.now()),pause=()=>new Promise(r=>setTimeout(r,16));
  for(let i=0;i<45;i++){if(!vivant())return null;const d=addDays(auj,i),o=makeNight(d);n[d]=[Math.round(o.d0),Math.round(o.d1),vedettes(o).titre];await pause()}
  if(!vivant())return null;const L=events().out.filter(x=>x.t>Date.now()&&(x.good||x.f=="meteores"&&!/[Rr]adiant (trop )?bas|quelques météores|plutôt 5 météores/.test(x.x)||/^Super/.test(x.n))).sort((a,b)=>(b.f=="eclipse")-(a.f=="eclipse")||(b.good|0)-(a.good|0));
  for(const x of L){const t=x.sun?x.b:x.at||x.t,nd=x.nd||nightDate(t),dem=x.sun||x.at&&ymd(t)==nd&&t-(x.f=="eclipse"?75*MIN:0)<noon(nd)+5.75*36e5,j=dem?addDays(ymd(t),-1):nd,s=brut(x.s||x.n);
    if(!e.some(q=>q.j==j))e.push({j,t:`${dem?"Demain":t<noon(nd)+12*36e5&&x.f!="meteores"||!x.at&&x.f!="meteores"?"Ce soir":"Cette nuit"} : ${s}`,x:x.sun?brut(x.x).split(" Lunettes")[0]+" Lunettes d'éclipse obligatoires, et jamais d'instrument sans filtre solaire.":x.f=="lune"?"Regarde-la dès son lever : près de l'horizon, elle paraît énorme.":brut(enBref(x)[0]),...(dem?{dem:1}:{})})}
  return{n,e:e.sort((a,b)=>a.j<b.j?-1:1)}}
window.WEB?.relier?.({load,poser,profs:()=>profs,prof:()=>prof,qz:()=>qz,place:()=>place,coin:mtoK,hm,ymd,addDays,esc,rouge:()=>!$("red").hidden,programme,
  ajoute(n){const p={id:"p"+Date.now().toString(36)+(profs.length)+".",n};profs.push(p);poser("profils",profs);return p},renomme(p,n){p.n=n;poser("profils",profs)},
  redessine(){if(who.open)drawWho();$("helloT").textContent=$("helloT").textContent.split(" ")[0]+" "+prof.n;if(cur=="quiz"&&(!quiz||quiz.fin)){const m=document.querySelector("main"),y=m.scrollTop;drawQuiz();m.scrollTop=y}}});

const hot=window.claude?.hot;
function snap(){hot?.snapshot?.(()=>({date,T,quiz}))}
function start(d={}){setRed(load("red",false));drawFace();drawLayers();setPlace(place,d.date);if(d.T)setT(d.T);quiz=d.quiz||null;show();drawVide();drawSon();if(!d.date&&cur=="soir"&&noelDu()){$("ouv")?.remove();motNoel(()=>load("actif",null)==null?setTimeout(openWho,1500):sceneIntro())}else ouverture(()=>load("actif",null)==null?openWho():sceneIntro(),d.date);suivreGps();document.fonts?.ready.then(()=>cur=="carte"?ask():askScene())}
hot?.ready?hot.ready(start):start(hot?.data??{});
}
