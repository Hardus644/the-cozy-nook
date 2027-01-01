const{app,BrowserWindow,protocol,net,ipcMain,session,Menu}=require('electron');const path=require('path'),fs=require('fs/promises'),{pathToFileURL}=require('url');
const http=require('http'),dgram=require('dgram'),crypto=require('crypto');
const BUILT=path.join(__dirname,'game'),BASE=!app.isPackaged&&process.env.COZY_UPDATES||'https://raw.githubusercontent.com/Hardus644/the-cozy-nook/main/update/',PAGE='https://github.com/Hardus644/the-cozy-nook/releases/latest';let ROOT=BUILT,up=null;const HOSTS=['https://openlibrary.org/*','https://*.openlibrary.org/*','https://*.archive.org/*','https://archive.org/*','https://www.googleapis.com/*','https://books.google.com/*'];
protocol.registerSchemesAsPrivileged([{scheme:'cozy',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
app.setName('The Cozy Nook');let win;
if(!app.requestSingleInstanceLock())app.quit();else{app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(()=>{
 const get=async(u,max)=>{const r=await net.fetch(u,{cache:'no-store',signal:AbortSignal.timeout(60000)});if(!r.ok)throw new Error('http '+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length>max)throw new Error('big');return b};
 try{up=require('./updater.js')(BUILT,path.join(app.getPath('userData'),'updates'),get,BASE);ROOT=up.choose()}catch(e){up=null;ROOT=BUILT}
 const look=async()=>{if(!up||!win)return;try{const r=await up.check();win.webContents.send('update-ready',r.shell?-1:r.ready||0)}catch(e){if(!app.isPackaged)console.log('update:',e.message)}};setInterval(look,6*36e5);
 protocol.handle('cozy',r=>{const f=path.normalize(path.join(ROOT,decodeURIComponent(new URL(r.url).pathname)));return f.startsWith(ROOT+path.sep)?net.fetch(pathToFileURL(f).href):new Response('',{status:404})});
 session.defaultSession.webRequest.onHeadersReceived({urls:HOSTS},(d,cb)=>{const h=Object.fromEntries(Object.entries(d.responseHeaders||{}).filter(([k])=>k.toLowerCase()!=='access-control-allow-origin'));h['Access-Control-Allow-Origin']=['*'];cb({responseHeaders:h})});
 session.defaultSession.setPermissionRequestHandler((w,p,cb)=>cb(p==='fullscreen'||p==='persistent-storage'));
 const mine=e=>e.senderFrame?.url.startsWith('cozy://game/');
 ipcMain.handle('save',async(e,name,text)=>{if(!mine(e)||typeof text!=='string'||!/^Cozy Nook [0-9 .-]+\.json$/.test(name))throw new Error('refused');const d=path.join(app.getPath('documents'),'The Cozy Nook','Save games');await fs.mkdir(d,{recursive:true});await fs.writeFile(path.join(d,name),text,'utf8')});
 ipcMain.on('update-alive',e=>{if(mine(e)){try{up?.alive()}catch{}setTimeout(look,1500)}});ipcMain.on('update-restart',e=>{if(!mine(e)||!up)return;try{ROOT=up.choose()}catch{}win.webContents.session.clearCache().finally(()=>win.loadURL('cozy://game/index.html'))});ipcMain.on('update-shop',e=>{if(mine(e))require('electron').shell.openExternal(PAGE)});
 ipcMain.handle('minimize',e=>{if(mine(e))win.minimize()});
 /* the link to a phone: off until the player turns it on. What arrives is locked; only the game, which holds the key, can read it */
 const PORT=47811;let srv=null,udp=null;const asks=new Map(),shut=()=>{srv?.close();srv?.closeAllConnections?.();srv=null;try{udp?.close()}catch{}udp=null};
 ipcMain.handle('link-start',async(e,id)=>{if(!mine(e)||!/^[a-f0-9]{8}$/.test(id))throw new Error('refused');shut();srv=http.createServer((q,a)=>{const no=c=>{a.writeHead(c);a.end()};if(q.method!=='POST'||q.url!=='/cozy'||asks.size>20)return no(404);let n=0;const L=[];q.on('data',d=>{n+=d.length;if(n>12e6){q.destroy();return}L.push(d)});q.on('end',()=>{const k=crypto.randomUUID(),t=setTimeout(()=>{asks.delete(k);no(504)},24000);asks.set(k,r=>{clearTimeout(t);asks.delete(k);if(r===null)return setTimeout(()=>no(403),400);a.writeHead(200,{'content-type':'text/plain'});a.end(r)});win.webContents.send('link-ask',k,Buffer.concat(L).toString('utf8'))})});
  await new Promise((ok,bad)=>{srv.once('error',bad);srv.listen(PORT,'0.0.0.0',ok)});udp=dgram.createSocket({type:'udp4',reuseAddr:true});udp.on('error',()=>{});udp.on('message',(m,f)=>{if(m.toString()==='COZY?1')udp?.send('COZY!1 '+PORT+' '+id,f.port,f.address)});udp.bind(PORT,'0.0.0.0')});
 ipcMain.handle('link-stop',e=>{if(mine(e))shut()});ipcMain.on('link-say',(e,k,r)=>{if(mine(e))asks.get(k)?.(typeof r==='string'?r:null)});app.on('before-quit',shut);
 Menu.setApplicationMenu(null);
 win=new BrowserWindow({width:1280,height:800,minWidth:400,minHeight:500,backgroundColor:'#bfe3f2',title:'The Cozy Nook',icon:path.join(BUILT,'icon-512.png'),webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false}});
 win.maximize();win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',(e,u)=>{if(u!=='cozy://game/index.html')e.preventDefault()});
 win.webContents.on('before-input-event',(e,i)=>{if(i.type==='keyDown'&&i.key==='F11'){win.setFullScreen(!win.isFullScreen());e.preventDefault()}});
 win.loadURL('cozy://game/index.html')});
app.on('window-all-closed',()=>app.quit())}
