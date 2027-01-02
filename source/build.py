import re,os,shutil,json,glob
from PIL import Image,ImageDraw
G='game' if os.path.isdir('game') else '/home/claude/cozy-nook'
s=open(G+'/index.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
s=re.sub(r'<meta name="claude:[^>]*>\n','',s);s=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>\n','',s);s=re.sub(r'<script type="application/json" id="claude-artifacts-manifest">.*?</script>\n','',s)
r('<claude-header></claude-header>','');s=re.sub(r'claude-header\{[^}]*\}','',s)
s=s.replace("'/_blob/'+encodeURIComponent(b.cover)","esc(b.cover)");assert '_blob' not in s
r('On your phone, open this same page while signed in to your Claude account. Books you photograph there show up here straight away.','Your library is kept on this device. To have it on your phone and your computer, link them in Settings.')
r('This view can’t save. Open the game signed in to your Claude account.','This view can’t save. Try another browser.')
r('Your game is already kept in your account. You can also keep a file of it on this device.','Your game is already kept in this browser. Keep a file of it too, in case the browser’s data is ever cleared.')
r('Your game is kept in your account. This app can’t put files on this device.','Your game is kept on this device.')
r('This app can’t save files here. Your game is still kept in your account.','The file couldn’t be saved. Your game is still kept on this device.')
r('Open this page signed in to your Claude account to keep your books.','This browser is blocking storage. Try another browser, or leave private mode.')
i=s.index("`:'Claude listed these. Photos");j=s.index("';",i);s=s[:i]+"`:'Here are some matches.'"+s[j+1:]
i=s.index("async function guess(q){");j=s.index("\nconst owned=",i);s=s[:i]+"async function guess(){throw new Error('offline')}"+s[j:]
r('The search didn’t work just now. Try again, or add the book yourself.','The search needs the internet. Check your connection and try again, or add the book yourself.')
r('<script src="three.slim.js"></script>','<script src="local.js"></script>\n<script src="online.js"></script>\n<script src="link.js" defer></script>\n<script src="update.js" defer></script>\n<script src="three.slim.js"></script>')
print('claude left:',[s[max(0,m.start()-50):m.end()+30] for m in re.finditer('claude',s,re.I)])
csp="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob: https://covers.openlibrary.org https://*.archive.org https://archive.org https://books.google.com; connect-src 'self' blob: data: wss: https://openlibrary.org https://covers.openlibrary.org https://*.archive.org https://archive.org https://www.googleapis.com https://books.google.com; media-src blob: data:"
head='<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><meta name="theme-color" content="#bfe3f2"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><style>@font-face{font-family:Fredoka;src:url(fredoka.woff2) format("woff2");font-weight:300 700;font-display:swap}body{margin:0}[hidden]{display:none!important}img,canvas,svg{max-width:100%}</style>\n'
k=s.index('</style>')+8;out=head+s[:k]+'</head><body>'+s[k:]+'</body></html>'
W='web';shutil.rmtree(W,ignore_errors=True);os.makedirs(W);open(W+'/index.html','w').write(out)
shutil.copy('src/local.js',W);shutil.copy('src/link.js',W);shutil.copy('src/update.js',W);open(W+'/online.js','w').write(open('src/online.js').read()+'\n'+open('src/meet.js').read());shutil.copy('BUILD',W+'/version.txt');shutil.copy(G+'/three.slim.js',W)
shutil.copy([f for f in glob.glob('node_modules/@fontsource-variable/fredoka/files/*latin-wght-normal.woff2') if 'ext' not in f][0],W+'/fredoka.woff2')
S=1024;im=Image.new('RGB',(S,S),'#ffd3c4');d=ImageDraw.Draw(im);q=S/256
for c,x,y in [('#c81e56',56,70),('#2b8c93',96,46),('#7456b5',136,62),('#e8834a',172,86)]:d.rectangle((x*q,y*q,(x+34)*q,196*q),fill=c)
d.rectangle((40*q,196*q,216*q,212*q),fill='#8a3f2a')
for n in(192,512):im.resize((n,n),Image.LANCZOS).save(f'{W}/icon-{n}.png')
im.save('icon.ico',sizes=[(16,16),(32,32),(48,48),(256,256)])
json.dump({"name":"The Cozy Nook","short_name":"Cozy Nook","id":"./","start_url":"./","scope":"./","display":"standalone","background_color":"#ffe9d8","theme_color":"#bfe3f2","icons":[{"src":f"icon-{n}.png","sizes":f"{n}x{n}","type":"image/png","purpose":p} for n in(192,512) for p in("any","maskable")]},open(W+'/manifest.webmanifest','w'),indent=1)
import hashlib;v=hashlib.sha1(out.encode()+open('src/local.js','rb').read()).hexdigest()[:8]
open(W+'/sw.js','w').write("const V='cozy-%s',F=['./','index.html','local.js','link.js','update.js','online.js','version.txt','three.slim.js','fredoka.woff2','icon-192.png','icon-512.png','manifest.webmanifest'];self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(F)))});self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('cozy-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});"%v)
A='app';shutil.rmtree(A,ignore_errors=True);os.makedirs(A);shutil.copytree(W,A+'/game')
for f in('main.js','preload.js','updater.js'):shutil.copy('src/'+f,A)
json.dump({"name":"the-cozy-nook","productName":"The Cozy Nook","version":"1.0.0","main":"main.js"},open(A+'/package.json','w'))
