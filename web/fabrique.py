"""Fabrique la version hébergeable : python3 web/fabrique.py  ->  web/site/ et web/ciel-ouvert.zip"""
import hashlib,json,os,re,shutil,zipfile
W=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(W);S=W+'/site'
shutil.rmtree(S,ignore_errors=True);os.makedirs(S+'/fonts');os.makedirs(S+'/icones')
JS=['astronomy.js','catalog.js','fields.js','moon.js','notes.js','quiz.js','nord.js','sons.js','noel.js','paysage.js','bonhomme.js','app.js']
for f in JS+['style.css']:shutil.copy(f'{R}/{f}',f'{S}/{f}')
for f in('web.js','nuage.js','web.css','licences.txt'):shutil.copy(f'{W}/{f}',f'{S}/{f}')
for d in('fonts','icones'):
    for f in sorted(os.listdir(f'{W}/{d}')):shutil.copy(f'{W}/{d}/{f}',f'{S}/{d}/{f}')
h=open(R+'/index.html').read()
def r(a,b):
    global h
    assert h.count(a)==1,(a,h.count(a));h=h.replace(a,b)
h,n=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>\n','<link rel="stylesheet" href="web.css">\n',h);assert n==1
h,n=re.subn(r'<meta name="claude:search"[^>]*>',"""<meta name="description" content="Le ciel de ce soir : planètes, Lune, objets à pointer, carte qui suit le téléphone, agenda et quiz.">
<meta name="robots" content="noindex">
<meta property="og:title" content="Ciel ouvert">
<meta property="og:description" content="Le ciel de ce soir, depuis chez toi.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icones/icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icones/icone-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Ciel ouvert">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">""",h);assert n==1
r('width=device-width,initial-scale=1','width=device-width,initial-scale=1,viewport-fit=cover')
r('      <div id="planets" class="planets"></div>\n','''      <div id="planets" class="planets"></div>
      <div id="garde" hidden><img src="icones/icone-192.png" alt="" width="72" height="72"><div><h2>Garde-la sous la main</h2><p id="gardeP"></p><button id="gardeB" type="button" class="go" hidden>Installer</button></div></div>
      <div id="cloche" hidden><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="35" fill="#030b10" stroke="#356674" stroke-width="2"/><path d="M22 47h28c-4-4-4.500-8-4.500-14a9.500 9.500 0 0 0-19 0c0 6-.5 10-4.500 14ZM32 52a4 4 0 0 0 8 0" fill="none" stroke="#ffb39b" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M53 14l1.700 4.300L59 20l-4.300 1.700L53 26l-1.700-4.300L47 20l4.300-1.700Z" fill="#ffe9b8"/></svg><div><h2>Un signe quand le ciel se dégage</h2><p>Et la veille ou le jour des grands rendez-vous. Une notification par jour au plus.</p><div class="row"><button id="clB" type="button" class="go">Me prévenir</button><button id="clN" type="button">Non merci</button></div></div></div>
''')
r('<button type="button" id="whoV"','<div class="deux"><button type="button" id="whoB">Notifications</button><button type="button" id="whoK">Relier des appareils</button></div>\n    <button type="button" id="whoV"')
r('et sa progression au quiz, sur cet appareil.','et sa progression au quiz.')
r('<div id="red" hidden></div>','''<dialog id="notif" aria-labelledby="noH">
  <div>
    <h2 id="noH" tabindex="-1" autofocus>Notifications</h2>
    <p id="noNon" hidden></p>
    <div id="noF">
      <div id="noQ"><span class="lbl">Cet appareil est celui de</span><div class="seg" id="noS" role="group" aria-label="À qui est cet appareil"></div></div>
      <label class="chk"><input type="checkbox" id="no_ciel"><span>Le ciel se dégage<small>Quand la soirée s'annonce claire chez toi, deux ou trois fois par semaine au plus.</small></span></label>
      <label class="chk"><input type="checkbox" id="no_rdv"><span>Les grands rendez-vous<small>Éclipses, étoiles filantes, rapprochements : le jour même, ou la veille si c'est en journée.</small></span></label>
      <label class="chk"><input type="checkbox" id="no_duel"><span>Le duel du quiz<small>Quand l'autre a joué le défi du jour, sur cet appareil ou sur le sien.</small></span></label>
      <p class="note">Une seule par jour au plus, vers 17\u00a0h\u00a030, ou en soirée pour le duel. Jamais la nuit.</p>
      <button type="button" id="noB" class="go wide">Activer les notifications</button>
      <button type="button" id="noT" class="wide" hidden>Envoyer un essai</button>
      <button type="button" id="noA" class="wide" hidden>Arrêter les notifications</button>
      <p id="noM" class="note" role="status"></p>
      <p class="note">Pour t'écrire, le service de l'appli garde les prénoms, les scores du quiz, ta ville et sa position à une dizaine de km près.</p>
    </div>
    <button type="button" id="noX" class="wide">Fermer</button>
  </div>
</dialog>
<dialog id="lien" aria-labelledby="liH">
  <div>
    <h2 id="liH" tabindex="-1" autofocus>Relier des appareils</h2>
    <div id="liNon">
      <p>Chacun joue sur son appareil, et le duel réunit tous les scores.</p>
      <button type="button" id="liN" class="go wide">Créer un code</button>
      <form id="liF"><label for="liI">Un code existe déjà sur l'autre appareil\u00a0?</label><div class="row"><input id="liI" placeholder="Huit caractères" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false"><button id="liR">Relier</button></div></form>
    </div>
    <div id="liOui" hidden>
      <p>Sur l'autre appareil, ouvre le quiz, touche «\u00a0Relier un autre appareil\u00a0», puis entre ce code.</p>
      <output id="liC"></output>
      <button type="button" id="liP" class="go wide">Envoyer le code</button>
      <p id="liE" class="note"></p>
      <button type="button" id="liQ" class="wide">Ne plus relier cet appareil</button>
    </div>
    <p id="liM" class="note" role="status"></p>
    <p class="note">Les prénoms et les scores passent par le service de l'appli. Qui a le code peut les voir\u00a0: garde-le entre vous.</p>
    <button type="button" id="liX" class="wide">Fermer</button>
  </div>
</dialog>
<div id="red" hidden></div>''')
r('<script src="astronomy.js">','<div id="toast" role="status" hidden></div>\n<script src="web.js"></script>\n<script src="nuage.js"></script>\n<script src="astronomy.js">')
open(S+'/index.html','w').write(h)
json.dump({"id":"./","name":"Ciel ouvert","short_name":"Ciel ouvert","description":"Le ciel de ce soir, depuis chez toi.","lang":"fr","start_url":"./","scope":"./","display":"standalone","background_color":"#050f17","theme_color":"#050f17","icons":[{"src":f"icones/icone-{n}.png","sizes":f"{n}x{n}","type":"image/png","purpose":p}for n,p in((192,"any"),(512,"any"),(512,"maskable"))],"shortcuts":[{"name":n,"url":"./#"+u}for n,u in(("Carte du ciel","carte"),("Oculaire","oculaire"),("Quiz","quiz"))]},open(S+'/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
open(S+'/_headers','w').write("""/*
  X-Robots-Tag: noindex
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: geolocation=(self), accelerometer=(self), gyroscope=(self), magnetometer=(self), screen-wake-lock=(self), camera=(), microphone=()
  Content-Security-Policy: default-src 'self'; connect-src 'self' https://api.open-meteo.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'

/sw.js
  Cache-Control: no-cache
""")
L=sorted(os.path.relpath(os.path.join(d,f),S)for d,_,fs in os.walk(S)for f in fs if f not in('_headers','licences.txt','index.html'))
k=hashlib.sha256()
for f in['index.html']+L:k.update(open(f'{S}/{f}','rb').read())
k.update(open(W+'/sw.js','rb').read())
s=open(W+'/sw.js').read().replace('@@VERSION@@','ciel-'+k.hexdigest()[:12]).replace('@@FICHIERS@@',json.dumps(['./']+L));open(S+'/sw.js','w').write(s)
Z=W+'/ciel-ouvert.zip'
with zipfile.ZipFile(Z,'w',zipfile.ZIP_DEFLATED,compresslevel=9)as z:
    for d,_,fs in os.walk(S):
        for f in sorted(fs):p=os.path.join(d,f);z.write(p,os.path.relpath(p,S))
print(len(L)+4,'fichiers,',os.path.getsize(Z)//1024,'Ko, version',re.search(r'ciel-\w+',s)[0])
