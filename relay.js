// Verschlüsselter Ersatzweg auf Basis der Kosino-Verbindung.
const relayHosts=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const peerConfig={config:{iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}],sdpSemantics:'unified-plan'}};
const relayText=new TextEncoder(),relayRead=new TextDecoder();
async function relayKeys(room){
 const raw=await crypto.subtle.importKey('raw',relayText.encode(room),'PBKDF2',false,['deriveBits']);
 const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:relayText.encode('fallakte-relay-v1'),iterations:150000},raw,512));
 return {
  key:await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']),
  base:'fallakte/'+[...bits.slice(32,48)].map(b=>b.toString(16).padStart(2,'0')).join('')
 };
}
// Kleiner MQTT-3.1.1-Client (QoS 0). Senden und Empfangen behalten ihre Reihenfolge.
function relaySocket(url,keys,topic,{ready,message,closed}){
 let ws,alive=true,buffer=new Uint8Array(0),out=Promise.resolve(),inbox=Promise.resolve(),ping=0;
 const str=s=>{const b=relayText.encode(s);return [b.length>>8,b.length&255,...b]};
 const packet=(type,head,body=new Uint8Array(0))=>{
  let n=head.length+body.length;const size=[];
  do{let b=n%128;n=Math.floor(n/128);size.push(n?b|128:b)}while(n);
  const p=new Uint8Array(1+size.length+head.length+body.length);
  p[0]=type;p.set(size,1);p.set(head,1+size.length);p.set(body,1+size.length+head.length);
  if(ws.readyState===1)ws.send(p);
 };
 const stop=()=>{if(!alive)return;alive=false;clearInterval(ping);clearTimeout(guard);try{ws?.close()}catch{}closed()};
 const guard=setTimeout(stop,10000);
 try{ws=new WebSocket(url,'mqtt')}catch{setTimeout(stop);return {send(){},stop}}
 ws.binaryType='arraybuffer';
 ws.onopen=()=>packet(16,[...str('MQTT'),4,2,0,60,...str('k'+Math.random().toString(36).slice(2,14))]);
 ws.onclose=ws.onerror=stop;
 ws.onmessage=e=>{
  const add=new Uint8Array(e.data),all=new Uint8Array(buffer.length+add.length);
  all.set(buffer);all.set(add,buffer.length);buffer=all;
  while(buffer.length>1){
   let n=0,shift=1,i=1,b;
   do{if(i>=buffer.length)return;b=buffer[i++];n+=(b&127)*shift;shift*=128}while(b&128&&i<5);
   if(buffer.length<i+n)return;
   const type=buffer[0]>>4,body=buffer.slice(i,i+n);buffer=buffer.slice(i+n);
   if(type===2){if(body[1])return stop();packet(130,[0,1,...str(topic),0])}
   else if(type===9){clearTimeout(guard);ping=setInterval(()=>packet(192,[]),25000);ready()}
   else if(type===3){
    const data=body.slice(2+(body[0]<<8|body[1]));
    inbox=inbox.then(async()=>{
     const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},keys.key,data.slice(12));
     if(alive)message(JSON.parse(relayRead.decode(plain)));
    }).catch(()=>{});
   }
  }
 };
 return {stop,send(to,data){
  const plain=relayText.encode(JSON.stringify(data));
  out=out.then(async()=>{
   const iv=crypto.getRandomValues(new Uint8Array(12)),secret=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},keys.key,plain));
   const body=new Uint8Array(12+secret.length);body.set(iv);body.set(secret,12);
   if(alive)packet(48,str(to),body);
  }).catch(()=>{});
 }};
}
// Verhält sich wie eine PeerJS-Datenverbindung.
function relayLink(post){
 const on={};
 return {
  relay:true,open:false,last:Date.now(),
  on(name,fn){(on[name]??=[]).push(fn)},
  emit(name,value){for(const fn of on[name]||[])fn(value)},
  send(m){if(!this.open)throw new Error('Verbindung geschlossen');post({t:'data',d:m})},
  end(){if(!this.open)return;this.open=false;this.emit('close')},
  close(){if(this.open)post({t:'bye'});this.end()}
 };
}
let hostRelay=null;
function stopHostRelay(){const r=hostRelay;hostRelay=null;r?.stop()}
function startHostRelay(room){
 if(hostRelay?.room===room||!globalThis.crypto?.subtle||!globalThis.WebSocket)return;
 stopHostRelay();
 const links=new Map(),socks={};let stopped=false;
 const watch=setInterval(()=>{for(const [id,c] of links)if(!c.open||Date.now()-c.last>25000){links.delete(id);c.end()}},5000);
 const self=hostRelay={room,get ready(){return Object.values(socks).some(s=>s.ready)},stop(){
  for(const c of links.values())c.close();
  stopped=true;clearInterval(watch);
  // Abschiedsnachrichten werden noch verschlüsselt verschickt.
  setTimeout(()=>{for(const s of Object.values(socks))s.stop()},300);
 }};
 relayKeys(room).then(keys=>{
  const open=url=>{
   if(stopped)return;
   const s=socks[url]=relaySocket(url,keys,keys.base+'/h',{
    ready(){s.ready=true;},
    closed(){s.ready=false;if(!stopped)setTimeout(()=>open(url),4000)},
    message(m){
     if(stopped||!/^[-a-f0-9]{36}$/.test(m?.c))return;
     let c=links.get(m.c);
     if(m.t==='hello'&&!c&&links.size<20){
      c=relayLink(x=>socks[url].send(keys.base+'/g/'+m.c,x));
      c.open=true;c.url=url;links.set(m.c,c);c.peer='f'+crypto.randomUUID();acceptGuest(c);
     }
     if(!c||!c.open||c.url!==url)return;
     c.last=Date.now();
     if(m.t==='ping'){s.send(keys.base+'/g/'+m.c,{t:'pong'});return}
     if(m.t==='hello')socks[url].send(keys.base+'/g/'+m.c,{t:'welcome'});
     else if(m.t==='data')c.emit('data',m.d);
     else if(m.t==='bye'){links.delete(m.c);c.end()}
    }
   });
  };
  relayHosts.forEach(open);
 }).catch(()=>{});
}
function relayJoin(room){
 const id=crypto.randomUUID();
 let chosen=null,stopped=false,keys,heartbeat;const socks=[];
 const c=relayLink(x=>chosen?.send(keys.base+'/h',{...x,c:id}));
 const shut=()=>{if(stopped)return;stopped=true;clearInterval(heartbeat);setTimeout(()=>socks.forEach(s=>s.stop()),300)};
 const close=c.close;c.close=function(){close.call(this);shut()};
 c.on('close',shut);
 relayKeys(room).then(k=>{
  keys=k;if(stopped)return;
  for(const url of relayHosts){
   let hello=0;
   const s=relaySocket(url,k,k.base+'/g/'+id,{
    ready(){const say=()=>{if(chosen||stopped)clearInterval(hello);else s.send(k.base+'/h',{t:'hello',c:id})};say();hello=setInterval(say,1500)},
    closed(){clearInterval(hello);if(chosen===s)c.end()},
    message(m){
     if(stopped)return;
     c.last=Date.now();if(m.t==='welcome'&&!chosen){
      chosen=s;
      heartbeat=setInterval(()=>{
       if(Date.now()-c.last>30000)return c.close();
       chosen.send(keys.base+'/h',{t:'ping',c:id});
      },6000);c.open=true;for(const other of socks)if(other!==s)other.stop();c.emit('open')}
     else if(chosen!==s)return;
     else if(m.t==='data')c.emit('data',m.d);
     else if(m.t==='bye')c.end();
    }
   });
   socks.push(s);
  }
 }).catch(()=>{});
 return c;
}
