// Envoi d'une notification web : contenu chiffré (RFC 8291, aes128gcm) et signature VAPID (RFC 8292).
const T=new TextEncoder(),S=crypto.subtle;
export const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
export const deb64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const colle=(...l)=>{const o=new Uint8Array(l.reduce((s,a)=>s+a.length,0));let i=0;for(const a of l){o.set(a,i);i+=a.length}return o};
const EC={name:"ECDH",namedCurve:"P-256"},ES={name:"ECDSA",namedCurve:"P-256"};
// seuls les vrais services de notification des navigateurs sont appelés
export const service=(u,plus)=>{try{const x=new URL(u);if(plus&&x.origin==plus)return true;return x.protocol=="https:"&&!x.port&&!x.username&&/^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)+notify\.windows\.com)$/.test(x.hostname)}catch{return false}};

export async function nouvellesCles(){
  const k=await S.generateKey(ES,true,["sign","verify"]);
  return{pub:b64(await S.exportKey("raw",k.publicKey)),jwk:await S.exportKey("jwk",k.privateKey)}}

async function derive(sel,secret,info,n){
  const k=await S.importKey("raw",secret,"HKDF",false,["deriveBits"]);
  return new Uint8Array(await S.deriveBits({name:"HKDF",hash:"SHA-256",salt:sel,info},k,n*8))}
export async function chiffre(sub,texte){
  const eux=deb64(sub.p),k=await S.generateKey(EC,true,["deriveBits"]),nous=new Uint8Array(await S.exportKey("raw",k.publicKey));
  const commun=new Uint8Array(await S.deriveBits({name:"ECDH",public:await S.importKey("raw",eux,EC,false,[])},k.privateKey,256));
  const ikm=await derive(deb64(sub.a),commun,colle(T.encode("WebPush: info\0"),eux,nous),32),sel=crypto.getRandomValues(new Uint8Array(16));
  const cek=await derive(sel,ikm,T.encode("Content-Encoding: aes128gcm\0"),16),iv=await derive(sel,ikm,T.encode("Content-Encoding: nonce\0"),12);
  const c=new Uint8Array(await S.encrypt({name:"AES-GCM",iv},await S.importKey("raw",cek,"AES-GCM",false,["encrypt"]),colle(T.encode(texte),new Uint8Array([2]))));
  return colle(sel,new Uint8Array([0,0,16,0,nous.length]),nous,c)}

async function signe(aud,origine,cles){
  const o=x=>b64(T.encode(JSON.stringify(x))),t=o({typ:"JWT",alg:"ES256"})+"."+o({aud,exp:Math.floor(Date.now()/1000)+12*3600,sub:origine});
  const k=await S.importKey("jwk",cles.jwk,ES,false,["sign"]);
  return t+"."+b64(await S.sign({name:"ECDSA",hash:"SHA-256"},k,T.encode(t)))}

// renvoie le code HTTP du service de notification, 0 si rien n'a répondu
export async function pousse(sub,message,cles,origine){
  try{const r=await fetch(sub.e,{method:"POST",redirect:"manual",signal:AbortSignal.timeout(10000),body:await chiffre(sub,JSON.stringify(message)),headers:{
    Authorization:`vapid t=${await signe(new URL(sub.e).origin,origine,cles)}, k=${cles.pub}`,"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",TTL:"14400",Urgency:"normal",Topic:"ciel"}});
    await r.body?.cancel();return r.status}catch{return 0}}
