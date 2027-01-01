"""Makes the signed update the installed apps look for. Usage: release.py <repo folder> <private key pem> [needed app level]"""
import sys,os,hashlib,subprocess,base64,shutil
repo,key=sys.argv[1:3];needs=sys.argv[3] if len(sys.argv)>3 else '1';o=os.path.join(repo,'update');os.makedirs(o,exist_ok=True)
F=['index.html','local.js','link.js','update.js','online.js','three.slim.js','fredoka.woff2','icon-192.png','icon-512.png','manifest.webmanifest','version.txt']
L=['version '+open('web/version.txt').read().strip(),'needs '+needs]
for f in F:
    b=open('web/'+f,'rb').read();open(os.path.join(o,f),'wb').write(b);L.append(f'file {f} {hashlib.sha256(b).hexdigest()} {len(b)}')
m=('\n'.join(L)+'\n').encode();open(o+'/manifest.txt','wb').write(m)
open(o+'/manifest.sig','w').write(base64.b64encode(subprocess.run(['openssl','dgst','-sha256','-sign',key],input=m,capture_output=True,check=True).stdout).decode()+'\n')
open(o+'/.gitattributes','w').write('* -text\n');print('\n'.join(L[:3]))
