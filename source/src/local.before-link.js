/* Keeps the whole game on this device: no account and no server. */
(()=>{
const AN=window.cozyAndroid,SHELL=window.cozyShell||(AN?{save:async(n,t)=>{const e=AN.save(n,t);if(e)throw new Error(e)}}:null);window.COZY_SOLO=true;
const open=new Promise((ok,no)=>{let r;try{r=indexedDB.open('the-cozy-nook',1)}catch(e){return no(e)}r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const M=new Map(),subs=new Set(),copy=x=>JSON.parse(JSON.stringify(x));
const ready=open.then(d=>new Promise((ok,no)=>{const q=d.transaction('docs').objectStore('docs').openCursor();q.onsuccess=()=>{const c=q.result;if(c){M.set(c.key,c.value);c.continue()}else ok()};q.onerror=()=>no(q.error)}));
const write=async(k,v)=>{const d=await open;await new Promise((ok,no)=>{const t=d.transaction('docs','readwrite'),s=t.objectStore('docs');if(v===undefined)s.delete(k);else s.put(v,k);const bad=()=>{const e=t.error||new Error('write');no(Object.assign(new Error(String(e)),{code:e.name==='QuotaExceededError'?'quota_exceeded':'unavailable'}))};t.oncomplete=ok;t.onerror=bad;t.onabort=bad});if(v===undefined)M.delete(k);else M.set(k,v);for(const s of subs)if(k===s.p||s.col&&k.startsWith(s.p+'/'))s.go()};
const snap=k=>({id:k.split('/').pop(),exists:M.has(k),data:()=>M.has(k)?copy(M.get(k)):undefined,metadata:{fromCache:false}});
const watch=(p,col,f,bad)=>{const s={p,col,go:()=>f(col?{docs:[...M.keys()].filter(k=>k.startsWith(p+'/')).map(snap),metadata:{fromCache:false}}:snap(p))};ready.then(()=>{subs.add(s);s.go()},bad||(()=>{}));return()=>subs.delete(s)};
const db={doc:p=>({get:async()=>{await ready;return snap(p)},set:async v=>{await ready;return write(p,copy(v))},update:async v=>{await ready;if(!M.has(p))throw new Error('missing');return write(p,{...M.get(p),...copy(v)})},delete:async()=>{await ready;return write(p)},onSnapshot:(f,b)=>watch(p,false,f,b)}),collection:p=>({onSnapshot:(f,b)=>watch(p,true,f,b)})};
const assets={upload:b=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok({id:r.result});r.onerror=no;r.readAsDataURL(b)}),delete:async()=>{}};
const downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}};
let ask=null;const asked=new Promise(ok=>addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;ok('available')}));
const desktop=SHELL?{fs:{mkdir:async()=>{},writeFile:(f,t)=>SHELL.save(f.split('/').pop(),t)},window:SHELL.minimize?{hide:()=>SHELL.minimize()}:null}:{install:{state:()=>asked,request:async()=>{ask.prompt();return(await ask.userChoice).outcome==='accepted'?'installed':'cancelled'}}};
window.claude={use:async n=>{if(n==='db'){await ready;return db}return({assets,desktop,downloads:SHELL?null:downloads})[n]||null}};
navigator.storage?.persist?.().catch(()=>{});
if(!SHELL&&'serviceWorker'in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
