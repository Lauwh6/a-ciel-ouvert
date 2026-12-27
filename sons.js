// Sons fabriqués à la volée (aucun fichier) : ambiance de nuit, gestes, notes du quiz, berceuse de Noël.
window.Sons=(()=>{
let c=null,sortie,salle,on=0,amb=null,ambG=null,hib=0,souff=null;const AC=window.AudioContext||window.webkitAudioContext,R=(a,b)=>a+Math.random()*(b-a);
function pret(){if(!AC)return null;if(!c){try{c=new AC()}catch{return null}sortie=c.createGain();sortie.gain.value=.55;const k=c.createDynamicsCompressor();sortie.connect(k);k.connect(c.destination);
    // petite salle : une réverbération douce, calculée
    const n=c.sampleRate*2.2|0,b=c.createBuffer(2,n,c.sampleRate);for(let j=0;j<2;j++){const d=b.getChannelData(j);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}salle=c.createConvolver();salle.buffer=b;const g=c.createGain();g.gain.value=.32;salle.connect(g);g.connect(sortie);
    const m=c.sampleRate*4|0;souff=c.createBuffer(1,m,c.sampleRate);const d=souff.getChannelData(0);let q=0;for(let i=0;i<m;i++){q=.97*q+.03*(Math.random()*2-1);d[i]=q*6}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[m-4000+i]*(1-k)}}
  if(c.state!="running"&&!document.hidden)c.resume?.().catch(()=>{});return c}
const env=(g,t,a,v,d)=>{g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
function note(f,t,v=.2,d=1.2,type="sine",a=.006,salon=1){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;env(g,t,a,v,d);o.connect(g);g.connect(sortie);if(salon)g.connect(salle);o.start(t);o.stop(t+a+d+.05);return o}
const cloche=(f,t,v=.16,d=1.8)=>{note(f,t,v,d);note(f*2,t,v*.35,d*.6);note(f*3.01,t,v*.16,d*.35);note(f*5.2,t,v*.06,.18)};
function bruit(t,d,v,f0,f1,q=1,type="bandpass"){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=souff;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);env(g,t,Math.min(.4*d,.35),v,d*.75);s.connect(f);f.connect(g);g.connect(sortie);s.start(t,R(0,3));s.stop(t+d+.4)}
const L={
  etoile(t){cloche(1318.5,t,.1,1.4);cloche(1975.5,t+.07,.06,1.2)},
  plonge(t){bruit(t,1.35,.85,160,1500,.8);const o=note(70,t,.2,1.3,"sine",.3,0);o.frequency.exponentialRampToValueAtTime(210,t+1.3)},
  arrive(t){[523.25,783.99,1174.7].forEach((f,i)=>cloche(f,t+i*.085,.085,1.8))},
  juste(t){cloche(783.99,t,.1,.7);cloche(1174.7,t+.09,.1,1)},
  faux(t){note(246.9,t,.13,.4,"triangle");note(207.7,t+.13,.12,.55,"triangle")},
  pas(t,neige){bruit(t,.13,neige?.8:.5,neige?1900:420,neige?900:260,.9)},
  clic(t){bruit(t,.05,1,2600,1500,2);note(180,t,.09,.07,"triangle",.002,0)},
  noel(t){const N={sol:392,la:440,mi:329.63,re:587.33,si:493.88,do:523.25},b=.43;let x=t;const s=[["sol",1.5],["la",.5],["sol",1],["mi",3],["sol",1.5],["la",.5],["sol",1],["mi",3],["re",2],["re",1],["si",3],["do",2],["do",1],["sol",3.5]];for(const[n,d]of s){cloche(N[n]*2,x,.12,2.2);x+=d*b}
    [[261.63,392],[261.63,392],[261.63,392],[261.63,392],[196,293.66],[196,293.66],[261.63,329.63],[261.63,392]].forEach((a,i)=>a.forEach(f=>note(f,t+i*3*b,.045,3.2*b,"sine",.35)))},
  eclat(t){[1046.5,1318.5,1568,2093,2637].forEach((f,i)=>cloche(f,t+i*.055,.06,1.6))}};
function joue(n,x,force){if(!on&&!force||!pret()||document.hidden)return;try{L[n](c.currentTime+.02,x)}catch{}}
// ambiance : vent, et selon la saison une chouette au loin ou des grillons
function chouette(){if(!amb||!c)return;const t=c.currentTime+.05,v=R(.02,.04),h=(x,d,f)=>{const o=note(f,t+x,v,d,"sine",.09);o.frequency.linearRampToValueAtTime(f*.96,t+x+d)};h(0,.75,R(372,392));if(Math.random()<.75){h(3.4,.16,380);h(3.75,.16,384);h(4.05,1.05,388)}hib=setTimeout(chouette,R(26e3,6e4))}
function grillons(){if(!amb||!c)return;let t=c.currentTime+.05;for(let j=0;j<7;j++){const f=R(4150,4350);for(let k=0;k<3;k++){note(f,t,.011,.028,"sine",.006,0);t+=.042}t+=R(.38,.75)}hib=setTimeout(grillons,Math.max(300,(t-c.currentTime)*1e3+R(200,1500)))}
function ambiance(quoi){if(!on||!quoi||!pret()){if(amb){const a=amb,g=ambG;amb=null;clearTimeout(hib);try{g.gain.cancelScheduledValues(c.currentTime);g.gain.setTargetAtTime(0,c.currentTime,.5);setTimeout(()=>{a.forEach(s=>{try{s.stop()}catch{}});g.disconnect()},2500)}catch{}}return}
  if(amb&&amb.quoi==quoi)return;if(amb){ambiance(null);on=1}
  const g=ambG=c.createGain();g.gain.value=0;g.gain.setTargetAtTime(1,c.currentTime,1.6);g.connect(sortie);amb=[];amb.quoi=quoi;const e=quoi=="ete"?.35:1;
  for(const[f,q,v,per]of[[230,.6,.5*e,13],[620,1.6,.16*e,7.3]]){const s=c.createBufferSource(),b=c.createBiquadFilter(),k=c.createGain(),l=c.createOscillator(),lg=c.createGain(),lf=c.createGain();s.buffer=souff;s.loop=true;b.type="bandpass";b.frequency.value=f;b.Q.value=q;k.gain.value=v*.6;l.frequency.value=1/per;lg.gain.value=v*.38;lf.gain.value=f*.22;l.connect(lg);lg.connect(k.gain);l.connect(lf);lf.connect(b.frequency);s.connect(b);b.connect(k);k.connect(g);s.start(0,R(0,3));l.start();amb.push(s,l)}
  hib=setTimeout(quoi=="ete"?grillons:chouette,quoi=="ete"?1500:R(6e3,14e3))}
document.addEventListener("visibilitychange",()=>{if(c)document.hidden?c.suspend?.():(on||amb)&&c.resume?.()});
return{dispo:!!AC,regle(v){on=v?1:0;if(!on)ambiance(null)},joue,ambiance,pret,coupe(){if(c){sortie.gain.setTargetAtTime(0,c.currentTime,.25);setTimeout(()=>{c.close?.();c=null;amb=null},900)}},get etat(){return{on,amb:amb?.quoi||null,ctx:c?.state||null}}}})();
