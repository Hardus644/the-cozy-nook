/* Keeps the whole game on this device: no account and no server. */
(()=>{
const AN=window.cozyAndroid,SHELL=window.cozyShell||(AN?{save:async(n,t)=>{const e=AN.save(n,t);if(e)throw new Error(e)}}:null);window.COZY_SOLO=true;
const open=new Promise((ok,no)=>{let r;try{r=indexedDB.open('the-cozy-nook',2)}catch(e){return no(e)}r.onupgradeneeded=()=>{const d=r.result;for(const n of['docs','meta'])if(!d.objectStoreNames.contains(n))d.createObjectStore(n)};r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result)};r.onerror=()=>no(r.error)});
const M=new Map(),subs=new Set(),copy=x=>JSON.parse(JSON.stringify(x));
/* every change is stamped, field by field, so two devices can be joined and the newest change wins */
const META=new Map();let seq=0,stamp=0,inst='';const SHARED=k=>/^(books|room|reading)\//.test(k),tick=()=>stamp=Math.max(Date.now(),stamp+1),heard=new Set();
const load=(d,name,to)=>new Promise((ok,no)=>{const q=d.transaction(name).objectStore(name).openCursor();q.onsuccess=()=>{const c=q.result;if(c){to.set(c.key,c.value);c.continue()}else ok()};q.onerror=()=>no(q.error)});
const ready=open.then(async d=>{await load(d,'docs',M);await load(d,'meta',META);const me=META.get('#');META.delete('#');inst=me?.inst||crypto.randomUUID();if(!me)await keep([['#',{inst}]]);const old=[];for(const k of M.keys())if(SHARED(k)&&!META.has(k))old.push([k,{t:1,f:{},s:++seq}]);for(const m of META.values()){seq=Math.max(seq,m.s||0);stamp=Math.max(stamp,m.t||0,m.d||0,...Object.values(m.f||{}))}for(const o of old)o[1].s=++seq;if(old.length)await keep(old);for(const[k,m]of old)META.set(k,m)});
async function keep(L,docs=[]){const d=await open;await new Promise((ok,no)=>{const t=d.transaction(['docs','meta'],'readwrite'),a=t.objectStore('docs'),b=t.objectStore('meta');for(const[k,v]of docs)if(v===undefined)a.delete(k);else a.put(v,k);for(const[k,v]of L)b.put(v,k);const bad=()=>{const e=t.error||new Error('write');no(Object.assign(new Error(String(e)),{code:e.name==='QuotaExceededError'?'quota_exceeded':'unavailable'}))};t.oncomplete=ok;t.onerror=bad;t.onabort=bad})}
const tell=k=>{for(const s of subs)if(k===s.p||s.col&&k.startsWith(s.p+'/'))s.go()};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const write=async(k,v)=>{const ms=[];let m;if(SHARED(k)){const t=tick(),o=META.get(k),was=M.get(k);if(v===undefined)m={d:t,s:++seq};else if(!o||o.d||!was)m={t,f:{},s:++seq};else{m={t:o.t,f:{...o.f},s:0};let ch=false;for(const q of new Set([...Object.keys(was),...Object.keys(v)]))if(!same(was[q],v[q])){m.f[q]=t;ch=true}m.s=ch?++seq:o.s}ms.push([k,m])}await keep(ms,[[k,v]]);if(v===undefined)M.delete(k);else M.set(k,v);if(m)META.set(k,m);tell(k);if(m)for(const f of heard)f()};
/* joining one document from the other device */
const top=m=>Math.max(m.d||0,m.t||0,...Object.values(m.f||{}));
async function join(L,by){const ms=[],ds=[];for(const{k,v,m}of L){if(!SHARED(k)||!/^[a-z]+\/[A-Za-z0-9_-]{1,80}$/.test(k)||!m||typeof m!=='object'||!m.d&&(!v||typeof v!=='object'))continue;stamp=Math.max(stamp,Math.min(top(m),Date.now()+864e5));const o=META.get(k),mine=M.get(k);let nm,nv,all=true;
  if(!o){nm={...m};nv=v}else if(m.d){if(m.d<=top(o))continue;nm={d:m.d};nv=undefined}else if(o.d){if(top(m)<=o.d)continue;nm={t:m.t,f:m.f||{}};nv=v}
  else{nv={};nm={t:Math.max(o.t,m.t),f:{}};let ch=false;for(const q of new Set([...Object.keys(mine),...Object.keys(v),...Object.keys(o.f||{}),...Object.keys(m.f||{})])){const a=o.f?.[q]??o.t,b=m.f?.[q]??m.t,theirs=b>a||b===a&&JSON.stringify(v[q]??null)>JSON.stringify(mine[q]??null),w=theirs?v:mine,t=Math.max(a,b);if(!theirs&&a!==b)all=false;if(q in w)nv[q]=w[q];if(t!==nm.t)nm.f[q]=t;if(theirs&&!same(mine[q],v[q])||b>a)ch=true}if(!ch)continue}
  nm.s=++seq;if(all)nm.by=by;ms.push([k,nm]);ds.push([k,nv])}
 if(!ms.length)return 0;await keep(ms,ds);for(const[k,v]of ds)if(v===undefined)M.delete(k);else M.set(k,v);for(const[k,m]of ms)META.set(k,m);for(const[k]of ds)tell(k);return ms.length}
/* what changed here since a given point, in pieces of about a megabyte */
const since=(n,by)=>{const L=[...META].filter(([,m])=>m.s>n&&!(by&&m.by===by)).sort((a,b)=>a[1].s-b[1].s),out=[];let size=0,to=n,more=false;for(const[k,m]of L){const e={k,v:M.get(k),m:{t:m.t,f:m.f,d:m.d}},z=JSON.stringify(e).length;if(out.length&&size+z>9e5){more=true;break}out.push(e);size+=z;to=m.s}return{list:out,to:more?to:Math.max(to,seq),more}};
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
window.cozyLinkKit={ready,join,since,heard,inst:()=>inst,seq:()=>seq,favour:async mine=>{await ready;const k='room/state',m=META.get(k);if(!m)return;const n=mine?{t:tick(),f:{},s:++seq}:{t:0,f:{},s:++seq};await keep([[k,n]]);META.set(k,n)}};
})();
