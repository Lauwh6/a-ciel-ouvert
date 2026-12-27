"""Fabrique la version hébergeable : python3 web/fabrique.py  ->  web/site/ et web/ciel-ouvert.zip"""
import hashlib,json,os,re,shutil,zipfile
W=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(W);S=W+'/site'
shutil.rmtree(S,ignore_errors=True);os.makedirs(S+'/fonts');os.makedirs(S+'/icones')
JS=['astronomy.js','catalog.js','fields.js','moon.js','notes.js','quiz.js','nord.js','sons.js','noel.js','paysage.js','bonhomme.js','app.js']
for f in JS+['style.css']:shutil.copy(f'{R}/{f}',f'{S}/{f}')
for f in('web.js','web.css','licences.txt'):shutil.copy(f'{W}/{f}',f'{S}/{f}')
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
''')
r('<script src="astronomy.js">','<div id="toast" role="status" hidden></div>\n<script src="web.js"></script>\n<script src="astronomy.js">')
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
