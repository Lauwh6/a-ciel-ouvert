// L'observateur et son télescope, dessinés et animés à part du ciel.
// Repère : il regarde vers la droite, sol à y = 0, 100 unités = sa taille. La scène le retourne à l'affichage.
// Son état tient en trois nombres : p (0 à PLI, il range son matériel), phi (0 à 1, il se retourne), d (distance parcourue).
window.Bonhomme=(()=>{
const PLI=1.95,TOUR=.46,VIT=66,CYCLE=44,{sin,cos,PI,max,min,abs,hypot,atan2,sqrt,acos}=Math;
const b1=v=>max(0,min(1,v)),E=(v,a,b)=>{v=b1((v-a)/(b-a));return v<.5?4*v*v*v:1-(2-2*v)**3/2},mix=(a,b,k)=>a+(b-a)*k,mx=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k)];
const N="#040f16",N2="#02090e",FORME={};
const f=(id,s)=>FORME[id]=new Path2D(s);
f("tube","M-30 -5.6H34V5.6H-30Z");f("buee","M32 -7.4Q32 -8 33 -8H53Q54 -8 54 -7.400V7.400Q54 8 53 8H33Q32 8 32 7.400Z");f("ocu","M-39 -3.400H-29V3.400H-39Z");f("col1","M-6 -7H-1V7H-6Z");f("col2","M8 -7H13V7H8Z");f("cher","M-22 -12.500H3V-9H-1V-5H-3V-9H-15V-5H-17V-9H-22Z");
f("tetep","M57.500 -98H66.500L67.500 -87Q62 -84 56.500 -87Z");f("plat","M50 -40H77L75.500 -37.500H51.500Z");
f("manteau","M-1 -77C-10 -77 -16 -70 -18 -60C-20 -50 -21.500 -36 -23 -25Q-8 -21 9 -25C8.500 -36 9.500 -44 10.500 -52C12 -60 13 -68 9 -75Z");f("ceint","M-19.800 -49Q-5 -45.500 10 -49L9.700 -45.500Q-5 -42 -20.200 -45.500Z");
f("tete","M3 -84C2 -92 8 -97 14 -96C19 -95 21 -91 20.800 -88L23 -84.500L20.700 -83.500C21 -80 20 -77.500 16.500 -77.500L14 -73H4Z");f("bonnet","M1.500 -87.500C1 -97 7.500 -102.500 14 -101C20 -99.500 22 -94 21.500 -89.500Q12 -92 1.500 -87.500Z");f("revers","M.8 -85.500Q11 -91 22.200 -88L21.800 -91.500Q11 -94.500 .5 -89.300Z");f("pompon","M9 -104.500A3.600 3.600 0 1 0 16.200 -104.500A3.600 3.600 0 1 0 9 -104.500Z");
f("echarpe","M0 -79.500Q8 -74.500 17.500 -78Q19.500 -75 17.500 -72Q8 -68 -1 -72.500Q-2.500 -76 0 -79.500Z");f("botte","M-5.200 -7H4.600C5.600 -4.600 11.800 -4.400 12.400 0H-5.200Z");
// une pièce : sa couleur, puis un filet de lumière venu du ciel sur le bord haut
let c,rim=.6,cote=1;
function piece(h,col,k=.8,lum="#8fc4cc",dx=-.45,dy=.55){c.fillStyle=col;c.fill(h);if(!k)return;c.save();c.clip(h);const a=c.globalAlpha;c.globalAlpha=a*rim*k;c.fillStyle=lum;c.fill(h);c.globalAlpha=a;c.translate(dx*cote,dy);c.fillStyle=col;c.fill(h);c.restore()}
// membre en deux segments, effilé, aux articulations rondes
function membre(a,b,d,ra,rb,rd){const h=new Path2D,seg=(p,q,r,s)=>{const t=atan2(q[1]-p[1],q[0]-p[0]),x=-sin(t),y=cos(t);h.moveTo(p[0]+x*r,p[1]+y*r);h.lineTo(p[0]-x*r,p[1]-y*r);h.lineTo(q[0]-x*s,q[1]-y*s);h.lineTo(q[0]+x*s,q[1]+y*s);h.closePath()},rond=(p,r)=>{h.moveTo(p[0]+r,p[1]);h.arc(p[0],p[1],r,0,2*PI);h.closePath()};
  seg(a,b,ra,rb);seg(b,d,rb,rd);rond(a,ra);rond(b,rb);rond(d,rd);return h}
function coude(s,m,l1,l2,sens){let x=m[0]-s[0],y=m[1]-s[1],d=hypot(x,y)||.01;const D=min(d,l1+l2-.05);if(d>D){x*=D/d;y*=D/d;d=D}const a=atan2(y,x)+sens*acos(max(-1,min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))));return[[s[0]+l1*cos(a),s[1]+l1*sin(a)],[s[0]+x,s[1]+y]]}
// pan de l'écharpe : une vraie petite chaîne qui pend, flotte et suit ses mouvements
const NB=7,LG=5.6;let ch=null,tc=0;
function echarpe(ax,ay,t,vent=-430){const ancre=[ax,ay];if(!ch||hypot(ch[0].x-ax,ch[0].y-ay)>60||t-tc>.5||t<tc){ch=Array.from({length:NB},(_,i)=>({x:ax-i*LG,y:ay+i*.8,px:ax-i*LG,py:ay+i*.8}));tc=t-.6}
  let n=0;while(tc<t&&n++<60){tc+=1/90;const s=1/90,g=.62+.38*sin(tc*.9)*sin(tc*.37+1);ch.forEach((q,i)=>{if(!i)return;const vx=(q.x-q.px)*.955,vy=(q.y-q.py)*.955;q.px=q.x;q.py=q.y;const w=sin(tc*5.2-i*.95)*(.35+i*.16);q.x+=vx+vent*g*s*s;q.y+=vy+(118+w*330*g)*s*s});
    for(let k=0;k<7;k++){ch[0].x=ancre[0];ch[0].y=ancre[1];for(let i=1;i<NB;i++){const a=ch[i-1],b=ch[i],x=b.x-a.x,y=b.y-a.y,d=hypot(x,y)||.01,e=(d-LG)/d;if(i>1){a.x+=x*e/2;a.y+=y*e/2;b.x-=x*e/2;b.y-=y*e/2}else{b.x-=x*e;b.y-=y*e}}}}
  const L=[],R=[];ch.forEach((q,i)=>{const a=ch[max(0,i-1)],b=ch[min(NB-1,i+1)],t=atan2(b.y-a.y,b.x-a.x),w=2.7+i*.2;L.push([q.x-sin(t)*w,q.y+cos(t)*w]);R.push([q.x+sin(t)*w,q.y-cos(t)*w])});
  const h=new Path2D,lisse=P=>{for(let i=1;i<P.length-1;i++)h.quadraticCurveTo(P[i][0],P[i][1],(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2);h.lineTo(...P.at(-1))};h.moveTo(...L[0]);lisse(L);R.reverse();h.lineTo(...R[0]);lisse(R);h.closePath();return h}
function dessine(ctx,e,t,o={}){c=ctx;rim=o.rim??.55;const{p,phi,d}=e,vie=o.vie??1;
  // rangement : il se redresse, avance d'un pas, relève le tube, ferme le trépied, rentre les jambes, épaule
  const pas1=E(p,.1,.36),pas2=E(p,.3,.56),bx=24*(pas1+pas2)/2,leve=E(p,.46,1.02),gliss=E(p,.72,1.12),ferme=E(p,.82,1.18),rentre=E(p,1.02,1.34),l=E(p,1.32,1.9),pli=sin(PI*b1((p-1.16)/.52))**2;
  const X=bx-d,am=b1(d/9)*b1((e.reste??99)/1+1),th=2*PI*d/CYCLE,souffle=vie*sin(t*1.7)*(1-b1(p*3)),bob=am*(1.4*cos(2*th)+1.1),dy=5.5*pli+bob-.35*souffle,pench=-.035*E(p,0,.3)*(1-E(p,.4,.7))-.07*sin(PI*l)+.055*am;
  const fB=E(phi,.12,1),fT=E(phi,0,.8),cc=cos(PI*fB),sB=(cc<0?-1:1)*max(.52,abs(cc)),cT=cos(PI*fT),sT=(cT<0?-1:1)*max(.6,abs(cT)),axe=-3;cote=sB<0?-1:1;
  const rot=(q,a,x,y)=>{const s=sin(a),k=cos(a),u=q[0]-x,v=q[1]-y;return[x+u*k-v*s,y+u*s+v*k]},monde=q=>[X+axe+(q[0]-axe)*sB,q[1]],buste=q=>{const r=rot(q,pench,-5,-30);return[r[0],r[1]+dy]};
  // lunette pliée : du sol à l'épaule, puis elle tourne avec lui
  const C0=[62,-60],port=buste([-9,-80.500]),pw=[X+axe+(port[0]-axe)*cc,port[1]],depart=[62,-60+9*rentre],C=mx(depart,pw,l);C[1]-=11*sin(PI*l)*(1-.3*l);C[0]-=5*sin(PI*l);
  const a0=-1.17*l+(am?.02*sin(2*th+.6)*am:0),ux=sin(a0)*(l>=1?cc:1),uy=cos(a0),ang=atan2(ux,uy),lg=hypot(ux,uy);
  const pt=(x,y)=>{const u=x-C0[0],v=(y-C0[1])*lg,q=[C[0]+u*cos(ang)-v*sin(ang),C[1]+u*sin(ang)+v*cos(ang)];return q};
  const ta=mix(-.66,-PI/2,leve)+.05*sin(PI*b1((p-.98)/.3))*(p<1.28?1:0),tx=62,ty=-97+31*gliss;
  const tubeP=x=>pt(tx+x*cos(ta),ty+x*sin(ta));
  const lunette=()=>{c.save();c.translate(C[0],C[1]);c.rotate(ang);c.scale(1,lg);c.translate(-C0[0],-C0[1]);
    const jambe=(x,col,fin)=>{const k=1-.36*rentre,fx=mix(x,62+(x-62)*.13,ferme),X2=62+(fx-62)*k,Y2=-91+90*k,mxx=62+(fx-62)*.56,my=-91+90*.56,h=new Path2D,q=(a,b,w,v)=>{h.moveTo(a[0]-w,a[1]);h.lineTo(a[0]+w,a[1]);h.lineTo(b[0]+v,b[1]);h.lineTo(b[0]-v,b[1]);h.closePath()};q([62+(x-62)*.06,-91],[mxx,my],2.1,1.9);piece(h,col);const g=new Path2D;g.moveTo(mxx-1.35,my-1);g.lineTo(mxx+1.35,my-1);g.lineTo(X2+1.2,Y2);g.lineTo(X2-1.2,Y2);g.closePath();piece(g,col,.6)};
    jambe(66.500,N2);jambe(42,N);jambe(86,N);
    if(ferme<.98){c.save();c.translate(63,-39);c.scale(1-ferme,1);c.translate(-63,39);piece(FORME.plat,N);c.restore()}
    piece(FORME.tetep,N);c.save();c.translate(tx,ty);c.rotate(ta);const co=cote;cote=1;for(const k of["tube","buee","ocu","col1","col2","cher"])piece(FORME[k],N,.8,"#8fc4cc",.2,.5);cote=co;c.restore();
    const feu=(o.lampe??1)*(1-E(p,.62,.86));if(feu>.01){const v=.88+.12*sin(t*2.300)*vie,r=11,g=c.createRadialGradient(56,-43,0,56,-43,r);c.globalAlpha=feu*v;g.addColorStop(0,"rgba(255,70,48,.5)");g.addColorStop(1,"rgba(255,70,48,0)");c.fillStyle=g;c.fillRect(56-r,-43-r,2*r,2*r);c.fillStyle="#ff6a50";c.beginPath();c.arc(56,-42,1.5,0,7);c.fill()}c.restore()};
  // pieds : posés au sol pendant l'appui, sans glisser
  const pied=(x0,ph,ps)=>{const w=((th/(2*PI)+ph)%1+1)%1,A=CYCLE/4;let gx,gy=0,r=0;if(w<.5)gx=mix(A,-A,w*2);else{const k=(w-.5)*2,z=k*k*(3-2*k);gx=mix(-A,A,z);gy=-7*sin(PI*k)**1.2;r=mix(.55,-.28,k)*sin(PI*k)}
      const fixe=x0-bx+24*ps;return{x:mix(fixe,-4+gx,am),y:-sin(PI*ps)*3.2+gy*am,r:r*am+.3*sin(PI*ps)*(1-ps)}};
  const jambes=(q,hx,col)=>{c.save();c.translate(X+axe,0);c.scale(sB,1);c.translate(-axe,0);const H=[hx,-32+dy],P=[q.x,q.y-6.500],[g]=coude(H,P,13.500,13.300,-1);piece(membre(H,g,P,6.200,5.200,4.700),col,.7);c.save();c.translate(q.x,q.y-3);c.rotate(q.r);c.translate(0,3);piece(FORME.botte,col,.9);c.restore();c.restore()};
  const local=w=>[axe+(w[0]-X-axe)/sB,w[1]];
  // mains
  const prise=mx(tubeP(-21),pt(62,-34),E(p,1.12,1.4)),m1=mx([29.500,-69+.5*sin(t*.8)*vie*(1-b1(p*4))],local(prise),E(p,.2,.5)),libre=[8+12*sin(th)*am,-43+3*cos(th)*am+dy],m2=mx(mx([27.500,-76],local(pt(61,-60)),E(p,.3,.6)),libre,E(p,1.16,1.42));
  const bras=(ep,m,col,mc,s)=>{c.save();c.translate(X+axe,0);c.scale(sB,1);c.translate(-axe,0);const S=buste(ep),[g,w]=coude(S,m,20.500,21.500,s);c.fillStyle="#020a10";c.globalAlpha=.55;c.fill(membre(S,g,w,7.300,6.500,5));c.globalAlpha=1;piece(membre(S,g,w,6.300,5.300,3.900),col,1);const a=atan2(w[1]-g[1],w[0]-g[0]);c.translate(w[0],w[1]);c.rotate(a);const h=new Path2D;h.ellipse(1.800,0,4.700,3.900,0,0,2*PI);piece(h,mc,1);c.restore()};
  const corps=(q,g)=>{c.save();c.translate(X+axe,dy);c.scale(q,1);c.translate(-axe,0);c.translate(-5,-30);c.rotate(pench);c.translate(5,30);g();c.restore()};
  if(p<.62)lunette();else if(l<=0)lunette();
  bras([5,-68],m2,N2,"#0a222c",1);
  jambes(pied(6,.5,pas2),1,N2);jambes(pied(-15,0,pas1),-9,N);
  corps(sB,()=>{c.save();c.transform(1,0,-.055*sin(th)*am,1,-.055*sin(th)*am*60,0);piece(FORME.manteau,"#071a23",1);piece(FORME.ceint,"#020a0f",.6);c.restore()});
  const hoche=-.17*E(p,0,.26)*(1-.65*E(p,.4,.7))-.05*sin(PI*l)+.03*cos(2*th+.8)*am+.012*sin(t*.6)*vie;
  corps(sT,()=>{c.save();c.translate(8,-76);c.rotate(hoche);c.translate(-8,76);piece(FORME.tete,N);piece(FORME.bonnet,"#0b2630",1);piece(FORME.revers,"#123845",1);piece(FORME.pompon,"#123845",1);c.restore()});
  const nuque=monde(buste([-1,-75]));if(vie)piece(echarpe(nuque[0],nuque[1],t,mix(-430,470,E(phi,.1,.9))),"#a8503f",.55,"#ffc0a4");else{ch=null;piece(echarpe(nuque[0],nuque[1],1),"#a8503f",.55,"#ffc0a4");ch=null}
  corps(sT,()=>piece(FORME.echarpe,"#c7614b",.55,"#ffc0a4"));
  if(o.froid&&vie&&p<.05){const u=(t%4.2)/1.7;if(u<1){const q=monde(buste([24,-81]));c.globalAlpha=.2*sin(PI*min(1,u*1.25)**.6)*(1-u);c.fillStyle='#dcebed';for(const[a,b,r]of[[0,0,1],[3.5,-1.5,.8],[1.5,-4,.7]]){c.beginPath();c.arc(q[0]+4+u*9+a*(1+u),q[1]-u*9+b*(1+u),(1.6+5*u)*r,0,2*PI);c.fill()}c.globalAlpha=1}}
  if(l>0)lunette();
  bras([-6,-67],m1,"#0a222c","#143c49",1);cote=1}
// fait avancer l'état vers « parti » ou « là » ; chaque étape est réversible, on peut changer d'avis en route
function avance(e,s,loin){const V=VIT*max(1,min(1.35,loin/170));if(e.but){if(e.p<PLI)e.p=min(PLI,e.p+s);else{e.phi=min(1,e.phi+s/TOUR);if(e.phi>.72)e.d=min(loin,e.d+s*V*b1(.35+e.d/14))}return e.d>=loin}
  if(e.d>0){e.phi=max(0,e.phi-s/TOUR);if(e.phi<.28)e.d=max(0,e.d-s*V*b1(.35+e.d/14))}else if(e.phi>0)e.phi=max(0,e.phi-s/TOUR);else e.p=max(0,e.p-s);return e.p<=0}
return{dessine,avance,PLI,neuf:()=>({p:0,phi:0,d:0,but:0})}})();
