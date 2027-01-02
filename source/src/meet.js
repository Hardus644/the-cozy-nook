/* Two ways for friends to meet. Straight from device to device when the networks allow it; if they don't (phones and home routers often block it),
   through public message servers. What goes that way is locked with a key made from the invite code, so the servers only see scrambled data. */
(()=>{const direct=window.cozyJoin,S=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt'],TE=new TextEncoder,TD=new TextDecoder,hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),rid=()=>hex(crypto.getRandomValues(new Uint8Array(8)));
/* the smallest useful MQTT 3.1.1 client */
const str=s=>{const b=TE.encode(s);return[b.length>>8,b.length&255,...b]},pack=(h,...parts)=>{let n=0;for(const p of parts)n+=p.length;const L=[];let x=n;do{let d=x%128;x=x>>7;if(x)d|=128;L.push(d)}while(x);const o=new Uint8Array(1+L.length+n);o[0]=h;o.set(L,1);let i=1+L.length;for(const p of parts){o.set(p,i);i+=p.length}return o};
function wire(url,topics,will,onmsg,onstate){let ws=null,up=false,dead=false,wait=1500,ping=0,guard=0,buf=new Uint8Array(0);
 const shut=()=>{clearInterval(ping);clearTimeout(guard);if(up){up=false;onstate()}ws=null;if(!dead){setTimeout(open,wait);wait=Math.min(30000,wait*1.7)}};
 const eat=d=>{const a=new Uint8Array(buf.length+d.length);a.set(buf);a.set(d,buf.length);buf=a;for(;;){if(buf.length<2)return;let n=0,m=1,i=1,c;do{if(i>=buf.length)return;c=buf[i++];n+=(c&127)*m;m*=128}while(c&128);if(buf.length<i+n)return;const h=buf[0],b=buf.slice(i,i+n);buf=buf.slice(i+n);
  if(h>>4===2){if(b[1]){ws?.close();return}let k=1;ws.send(pack(0x82,[0,k],...topics.map(t=>[...str(t),0])))}else if(h>>4===9){up=true;wait=1500;clearTimeout(guard);onstate();clearInterval(ping);ping=setInterval(()=>{try{ws.send(new Uint8Array([0xC0,0]))}catch{}},25000)}else if(h>>4===3){const l=b[0]<<8|b[1],t=TD.decode(b.slice(2,2+l));let o=2+l;if(h&6)o+=2;onmsg(t,b.slice(o))}}};
 function open(){if(dead)return;buf=new Uint8Array(0);let w;try{w=new WebSocket(url,['mqtt'])}catch{return shut()}ws=w;w.binaryType='arraybuffer';guard=setTimeout(()=>{if(!up)w.close()},12000);
  w.onopen=()=>w.send(pack(0x10,str('MQTT'),[4,will?6:2,0,150],str('cn'+rid()),...(will?[str(will[0]),[will[1].length>>8,will[1].length&255],will[1]]:[])));w.onmessage=e=>{if(ws===w)eat(new Uint8Array(e.data))};w.onclose=()=>{if(ws===w)shut()};w.onerror=()=>{}}
 open();return{url,get up(){return up},get queued(){return ws?.bufferedAmount||0},send(t,b){if(!up)return false;try{ws.send(pack(0x30,str(t),b));return true}catch{return false}},end(){dead=true;clearInterval(ping);try{ws?.send(new Uint8Array([0xE0,0]));ws?.close()}catch{}}}}
const squeeze=async(b,un)=>{if(typeof CompressionStream!=='function')return b;const s=new Blob([b]).stream().pipeThrough(un?new DecompressionStream('deflate-raw'):new CompressionStream('deflate-raw'));return new Uint8Array(await new Response(s).arrayBuffer())};
window.cozyJoin=(cfg,room)=>{const me=rid(),acts={},peers=new Map(),byT=new Map(),seen=new Set(),joins=[],leaves=[],wait=new Map(),parts=new Map(),slowQ=new Map();let out=false,key=null,top='',lines=[],rtc=null,idA=null,beat=0,clock=0;
 const code=room+'/'+(cfg.password||'');
 /* one friend, however we reach them */
 const peer=id=>{let p=peers.get(id);if(!p)peers.set(id,p={id,t:null,line:null,at:0,on:false});return p};
 const arrive=p=>{if(p.on||out)return;p.on=true;for(const f of joins)f({peerId:p.id})},check=p=>{if(p.on&&!p.t&&(!p.line||Date.now()-p.at>75000)){p.on=false;p.line=null;for(const f of leaves)f({peerId:p.id})}};
 const seal=async o=>{const iv=crypto.getRandomValues(new Uint8Array(12)),raw=TE.encode(JSON.stringify(o)),z=raw.length>900&&typeof CompressionStream==='function'?await squeeze(raw):raw,b=new Uint8Array(z.length+1);b[0]=z===raw?0:1;b.set(z,1);const c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,b)),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return r};
 const unseal=async b=>{const d=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))),z=d.slice(1);return JSON.parse(TD.decode(d[0]?await squeeze(z,true):z))};
 const BIG=48000,put=async(line,topic,o)=>{const b=await seal(o);if(b.length<=BIG){const f=new Uint8Array(b.length+1);f.set(b,1);return line.send(topic,f)}const n=Math.ceil(b.length/BIG),k=crypto.getRandomValues(new Uint8Array(6));for(let i=0;i<n;i++){const s=b.slice(i*BIG,(i+1)*BIG),f=new Uint8Array(11+s.length);f[0]=1;f.set(k,1);f[7]=i>>8;f[8]=i&255;f[9]=n>>8;f[10]=n&255;f.set(s,11);for(let w=0;line.queued>200000&&w<100;w++)await new Promise(r=>setTimeout(r,50));if(!line.send(topic,f))return false}return true};
 const give=(p,k,d)=>{const a=acts[k];if(a?.on)for(const f of a.on)f(d,{peerId:p.id})};
 const got=async(line,f)=>{let b;if(f[0]===0)b=f.slice(1);else if(f[0]===1&&f.length>11){const k=hex(f.slice(1,7)),i=f[7]<<8|f[8],n=f[9]<<8|f[10];if(!n||n>400||i>=n)return;let q=parts.get(k);if(!q){if(parts.size>30)parts.delete(parts.keys().next().value);parts.set(k,q={n,g:0,L:[]})}if(!q.L[i]){q.L[i]=f.slice(11);q.g++}if(q.g<n)return;parts.delete(k);b=new Uint8Array(await new Blob(q.L).arrayBuffer())}else return;
  let o;try{o=await unseal(b)}catch{return}if(out||!o||typeof o.f!=='string'||!/^[0-9a-f]{16}$/.test(o.f)||o.f===me||o.to&&o.to!==me)return;if(o.i){if(seen.has(o.i))return;seen.add(o.i);if(seen.size>4000)seen.delete(seen.values().next().value)}
  if(o.k==='bye'){const p=peers.get(o.f);if(p&&(o.s||p.line===line)){p.line=null;if(!p.t)setTimeout(()=>{p.at=p.line?p.at:0;check(p)},o.s?0:9000)}return}
  const p=peer(o.f),fresh=!p.line;if(!p.line||!p.line.up||lines.indexOf(line)<lines.indexOf(p.line))p.line=line;p.at=Date.now();
  if(o.k==='hi'){if(fresh||o.n)put(line,top+'/'+o.f,{f:me,k:'hi',i:rid(),to:o.f});/* give the direct way a moment first */if(!p.on)setTimeout(()=>arrive(p),p.t?0:1200);return}
  if(!p.on)arrive(p);if(o.k==='act'){if(o.q){const a=acts[o.a];let v='';try{v=await a?.ask?.(o.d,{peerId:p.id})}catch{}put(line,top+'/'+p.id,{f:me,k:'ans',q:o.q,d:v??'',i:rid(),to:p.id})}else give(p,o.a,o.d)}else if(o.k==='ans'){const w=wait.get(o.q);wait.delete(o.q);w?.(o.d)}};
 const far=(p,o)=>{if(!p.line)return Promise.resolve(false);return put(p.line,top+'/'+p.id,{f:me,i:rid(),to:p.id,...o})};
 const hello=n=>{if(key)for(const l of lines)if(l.up)put(l,top,{f:me,k:'hi',i:rid(),...(n?{n:1}:{})})};
 (async()=>{const base=await crypto.subtle.importKey('raw',TE.encode(code),'PBKDF2',false,['deriveBits']),bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:TE.encode('the cozy nook, friends'),iterations:150000,hash:'SHA-256'},base,384));key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']);top='cozynook/'+hex(bits.slice(32,48));if(out)return;
  const w=await seal({f:me,k:'bye'}),wf=new Uint8Array(w.length+1);wf.set(w,1);let n=0;for(const u of window.__mqtt||S){const l=wire(u,[top,top+'/'+me],[top,wf],(t,b)=>got(l,b),()=>{if(l.up)hello(1)});lines.push(l)}
  beat=setInterval(()=>{n++;const alone=![...peers.values()].some(p=>p.on);if(alone?n%2===0:n%10===0)hello(alone?1:0);for(const p of peers.values())check(p)},2000)})().catch(e=>console.log('meet',e.message));
 /* straight from device to device */
 try{if(typeof direct==='function'&&typeof RTCPeerConnection==='function'&&!window.__nortc){rtc=direct(cfg,room);idA=rtc.makeAction('id');
  const tie=(t,id)=>{const old=byT.get(t);if(old){old.t=t;return old}const p=peer(id);p.t=t;byT.set(t,p);arrive(p);return p};
  rtc.onPeerJoin(({peerId:t})=>{Promise.resolve(idA.send({id:me},{target:t})).catch(()=>{});setTimeout(()=>{if(!byT.has(t)&&rtc&&!out)tie(t,t)},4000)});
  idA.onMessage((d,{peerId:t})=>{const id=d?.id;if(typeof id!=='string'||!/^[0-9a-f]{16}$/.test(id)||id===me||byT.has(t))return;tie(t,id)});
  rtc.onPeerLeave(({peerId:t})=>{const p=byT.get(t);byT.delete(t);if(p&&p.t===t){p.t=null;check(p)}})}}catch(e){console.log('direct',e.message);rtc=null}
 let busy=0;const queue=[],turn=f=>new Promise((ok,no)=>{const run=()=>{busy++;f().then(ok,no).finally(()=>{busy--;queue.shift()?.()})};busy<4?run():queue.push(run)});
 const api={onPeerJoin:f=>{joins.push(f)},onPeerLeave:f=>{leaves.push(f)},
  makeAction(k,o){const a=acts[k]={on:[],ask:null};let r=null;try{r=rtc?.makeAction(k,o)}catch{}
   r?.onMessage?.((d,{peerId:t})=>{const p=byT.get(t);if(p)for(const f of a.on)f(d,{peerId:p.id});else{/* it arrived before the introduction */let n=0;const q=setInterval(()=>{const p=byT.get(t);if(p||++n>50){clearInterval(q);if(p)for(const f of a.on)f(d,{peerId:p.id})}},100)}});if(o?.kind==='request')r?.onRequest?.((d,{peerId:t})=>a.ask?.(d,{peerId:byT.get(t)?.id||t}));
   return{onMessage:f=>{a.on.push(f)},onRequest:f=>{a.ask=f},
    async send(d,{target}={}){const L=target?[target].flat().map(i=>peers.get(i)).filter(Boolean):[...peers.values()].filter(p=>p.on);await Promise.all(L.map(p=>{if(p.t&&r)return Promise.resolve(r.send(d,{target:p.t})).catch(()=>far(p,{k:'act',a:k,d}));
     /* where somebody is walking: only the newest matters, a few times a second */
     if(k==='mv'||k==='rel'&&d?.t==='mv'){const w=p.id+k,q=slowQ.get(w);if(q){q.d=k==='rel'&&q.d?{t:'mv',L:[...new Map([...q.d.L,...d.L].map(x=>[x[0],x])).values()]}:d;return}const go=()=>{const q=slowQ.get(w);if(!q)return;if(q.d===undefined){slowQ.delete(w);return}far(p,{k:'act',a:k,d:q.d});q.d=undefined;setTimeout(go,300)};slowQ.set(w,{d});go();return}
     return far(p,{k:'act',a:k,d})}))},
    request(d,{target,timeoutMs=20000}={}){const p=peers.get(target);if(!p)return Promise.reject(new Error('gone'));if(p.t&&r?.request)return r.request(d,{target:p.t,timeoutMs});return turn(()=>new Promise((ok,no)=>{const q=rid(),t=setTimeout(()=>{wait.delete(q);no(new Error('slow'))},timeoutMs);wait.set(q,v=>{clearTimeout(t);ok(v)});far(p,{k:'act',a:k,q,d}).then(s=>{if(!s){clearTimeout(t);wait.delete(q);no(new Error('gone'))}})}))}}},
  /* how things stand: servers reached, and how each friend is connected */
  status:()=>({servers:lines.filter(l=>l.up).length,of:lines.length,direct:[...peers.values()].filter(p=>p.on&&p.t).length,through:[...peers.values()].filter(p=>p.on&&!p.t).length}),
  async leave(){if(out)return;if(key)await Promise.all(lines.filter(l=>l.up).map(l=>put(l,top,{f:me,k:'bye',s:1}).catch(()=>{})));out=true;clearInterval(beat);setTimeout(()=>{for(const l of lines)l.end()},150);try{await rtc?.leave()}catch{}}};
 return api}})();
