// Le mot de Noël : on touche une étoile, elle éclate en un sapin de lumière, puis « Joyeux Noël » s'écrit dans le ciel.
window.Noel=(()=>{
const b1=v=>Math.max(0,Math.min(1,v)),E=v=>{v=b1(v);return 1-(1-v)**3},IO=v=>{v=b1(v);return v*v*(3-2*v)},TAU=6.28318;
const COUL=["#fff3d8","#ffd9a0","#ffb39b","#ff8a6b","#a9e0dc"];
const grain=col=>{const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d"),r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,"#ffffff");r.addColorStop(.16,col);r.addColorStop(.4,col+"55");r.addColorStop(1,col+"00");g.fillStyle=r;g.fillRect(0,0,32,32);return c};
async function joue({nom,calme,son,fini,rouge}){
  const el=document.createElement("div");el.id="noel";if(rouge)el.className="rouge";el.innerHTML='<canvas aria-hidden="true"></canvas><button type="button"><span></span></button><p class="lu" role="status"></p>';document.body.append(el);const cv=el.firstChild,bt=el.children[1],inv=bt.firstChild,lu=el.children[2];inv.textContent="Touche l'étoile";bt.setAttribute("aria-label","Touche l'étoile pour ouvrir ton mot de Noël");
  try{await Promise.race([Promise.all([document.fonts.load('300 60px "Josefin Sans"',"Joyeux Noël"),document.fonts.load('600 40px "Josefin Sans"',nom)]),new Promise(r=>setTimeout(r,1500))])}catch{}
  const G=COUL.map(grain),c=cv.getContext("2d");let W,H,d,L,P=[],ec=null,t0=0,ph=0,tf=0,fin=0;const neige=Array.from({length:64},()=>[Math.random(),Math.random(),.35+Math.random()*.65,Math.random()*7]),fond=Array.from({length:110},()=>[Math.random(),Math.random(),Math.random()*1.1+.3,Math.random()*7]);
  function pose(){d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;const l=W>H*1.15,h=Math.min(l?H*.6:H*.4,430),px=l?W*.27:W/2,py=l?H*.2:H*.13;
    // une taille de texte qui tient toujours dans l'écran
    const m=document.createElement("canvas").getContext("2d");let F=Math.min(l?W*.095:W*.17,112);m.font=`300 ${F}px "Josefin Sans",sans-serif`;const lt=l?W*.5:W-44;F*=Math.min(1,lt/m.measureText("Joyeux Noël").width);let f2=F*.62;m.font=`600 ${f2}px "Josefin Sans",sans-serif`;f2*=Math.min(1,lt/m.measureText(nom).width);
    L={h,px,py,r:h*.34,F,f2,tx:l?W*.7:W/2,ty:l?H*.47:py+h+Math.min(H*.13,F*1.55),l};L.ty2=L.ty+f2*1.35+8}
  function points(){ // sapin en spirale + lettres échantillonnées
    P=[];const n=Math.min(330,Math.round(L.h*.95));for(let i=0;i<n;i++){const k=Math.sqrt(i/n),a=k*TAU*7.5;P.push({s:0,k,a,rr:1,g:i%9==0?3:i%4==0?4:i%3==0?1:0,z:i%9==0?3.4:1.9})}for(let i=0;i<n*.55;i++){const k=Math.sqrt(Math.random());P.push({s:0,k,a:Math.random()*TAU,rr:Math.random()**.5,g:4,z:1.1})}
    const o=document.createElement("canvas");o.width=W;o.height=H;const g=o.getContext("2d",{willReadFrequently:true});g.fillStyle="#fff";g.textAlign="center";g.font=`300 ${L.F}px "Josefin Sans",sans-serif`;g.fillText("Joyeux Noël",L.tx,L.ty);g.font=`600 ${L.f2}px "Josefin Sans",sans-serif`;g.fillText(nom,L.tx,L.ty2);const q=g.getImageData(0,0,o.width,o.height).data,C=[],pas=2;for(let y=0;y<H;y+=pas)for(let x=0;x<W;x+=pas)if(q[(y*o.width+x)*4+3]>120)C.push([x,y]);
    for(let i=C.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[C[i],C[j]]=[C[j],C[i]]}for(const[x,y]of C.slice(0,Math.min(620,C.length)))P.push({s:1,x,y,g:y>L.ty+L.F*.2?2+(Math.random()<.4):Math.random()<.7?0:1,z:1.25,del:(x-L.tx+W/2)/W});
    for(const p of P){p.an=Math.random()*TAU;p.v=.4+Math.random();p.tw=Math.random()*7;p.l=.8+Math.random()*.5}}
  const but=(p,t)=>{if(p.s)return[p.x,p.y,1];const a=p.a+t*.55,r=L.r*p.k*p.rr,z=Math.sin(a);return[L.px+Math.cos(a)*r,L.py+14+p.k*L.h*.94+z*r*.13,.62+.38*z]};
  const etoile=(x,y,r,o)=>{c.save();c.translate(x,y);c.globalAlpha=o;c.drawImage(G[1],-r*2.6,-r*2.6,r*5.2,r*5.2);c.fillStyle="#fffaf0";c.beginPath();for(let i=0;i<8;i++){const a=i*TAU/8-TAU/4,q=i%2?r*.16:r*(i%4?.72:1);c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}c.closePath();c.fill();c.restore()};
  function image(n){const t=n/1000;c.setTransform(d,0,0,d,0,0);c.globalAlpha=1;const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,"#040d14");g.addColorStop(.6,"#08212c");g.addColorStop(1,"#134252");c.fillStyle=g;c.fillRect(0,0,W,H);
    c.fillStyle="#dfeceb";for(const[x,y,r,w]of fond){c.globalAlpha=.25+.3*Math.sin(t*1.3+w);c.fillRect(x*W,y*H,r,r)}
    for(const q of neige){if(!calme){q[1]+=.00085*q[2];q[0]+=.00022*Math.sin(t*.8+q[3])}if(q[1]>1){q[1]=-.02;q[0]=Math.random()}c.globalAlpha=.2+.45*q[2];c.fillStyle="#eef6f7";c.beginPath();c.arc(q[0]*W,q[1]*H,.6+1.5*q[2],0,7);c.fill()}
    const x0=W/2,y0=H*.42;if(ph==0){const k=1+.12*Math.sin(t*2.4);etoile(x0,y0,19*k,1);return}
    const s=calme?99:t-t0,f=tf?t-tf:0;c.globalCompositeOperation="lighter";
    for(const p of P){const dl=p.s?2.1+p.del*1.5:p.k*1.35,k=IO((s-dl)/(p.s?1.5:1.35)/p.l*1.05),e=E(s/1.1/p.l),[bx,by,pf]=but(p,t),R0=(p.s?.55:.42)*Math.max(W,H)*p.v*.55,sx=x0+Math.cos(p.an+e*.8)*R0*e,sy=y0+Math.sin(p.an+e*.8)*R0*e+18*s*(1-k);let x=sx+(bx-sx)*k,y=sy+(by-sy)*k,o=(.35+.65*k)*(p.s?.95:pf)*(.72+.28*Math.sin(t*3.1+p.tw));
      if(p.s&&!f)o*=1-.7*IO((s-4.1)/1.3);
      if(f){const q=b1(f/1.5),u=q*q*(1.2+p.v);x+=Math.cos(p.an)*u*W*.5;y-=u*H*.45*(.4+p.v*.6);o*=1-q*q}
      const z=p.z*(p.s?2.6:2.9)*(p.s?1:.75+.4*pf);c.globalAlpha=b1(o);c.drawImage(G[p.g],x-z,y-z,2*z,2*z)}
    c.globalCompositeOperation="source-over";
    // l'étoile monte au sommet du sapin
    const k=IO((s-.15)/1.5),xs=x0+(L.px-x0)*k,ys=y0+(L.py-y0)*k-40*Math.sin(Math.PI*k),pl=Math.exp(-(((s-.12)/.16)**2));etoile(xs,ys,(19-3*k)*(1+.08*Math.sin(t*2.4))+60*pl,(f?1-b1(f/1.2):1));
    // les vraies lettres prennent le relais des points
    const q=IO((s-4.1)/1.3)*(f?1-b1(f/.6):1);if(q>0){c.textAlign="center";c.globalAlpha=q*.94;c.fillStyle="#fdf6e8";c.font=`300 ${L.F}px "Josefin Sans",sans-serif`;c.fillText("Joyeux Noël",L.tx,L.ty);c.fillStyle="#ffb39b";c.font=`600 ${L.f2}px "Josefin Sans",sans-serif`;c.fillText(nom,L.tx,L.ty2)}c.globalAlpha=1}
  pose();el.classList.add("la");inv.style.top=`calc(42% + 58px)`;
  let raf=0;const tour=n=>{if(fin)return;image(n);const s=n/1000-t0;if(ph==1&&s>5.6&&!inv.dataset.v){inv.dataset.v=1;inv.textContent="Toucher pour entrer";inv.style.top="auto";inv.style.bottom="calc(26px + env(safe-area-inset-bottom,0px))";inv.classList.add("vu");bt.setAttribute("aria-label","Entrer dans l'appli")}if(ph==1&&s>(calme?1e9:16))sortir();if(!calme||ph!=1)raf=requestAnimationFrame(tour)};
  function sortir(){if(tf||fin)return;tf=performance.now()/1000;inv.classList.remove("vu");inv.style.opacity=0;son?.fin?.();const m=calme?50:950;setTimeout(()=>{el.classList.add("part");fini?.()},m);setTimeout(()=>{fin=1;cancelAnimationFrame(raf);removeEventListener("resize",re);el.remove()},m+1500)}
  const re=()=>{pose();if(ph)points();if(calme)image(performance.now())};addEventListener("resize",re);
  bt.onclick=()=>{if(ph==0){points();ph=1;t0=performance.now()/1000;inv.style.opacity="";inv.classList.add("cache");lu.textContent=`Joyeux Noël ${nom}`;son?.debut?.();try{navigator.vibrate?.([12,40,20])}catch{}if(calme){image(performance.now());inv.classList.remove("cache");inv.textContent="Toucher pour entrer";inv.style.top="auto";inv.style.bottom="26px";inv.classList.add("vu")}}else if(performance.now()/1000-t0>1.2||calme)sortir()};
  raf=requestAnimationFrame(tour);setTimeout(()=>bt.focus({preventScroll:true}),50)}
return{joue}})();
