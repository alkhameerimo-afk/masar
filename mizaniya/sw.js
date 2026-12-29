/* Keeps the site opening without a connection. Pages come from the network first, so a new version always arrives. Data never passes through here. */
const V='dana-app-6',BIG='dana-ocr-1',SHELL=['./','read.js?v=6','supabase.js?v=1','manifest.json','icon.png','fonts/ruqaa-ar.woff2','fonts/ruqaa.woff2','fonts/readex-ar.woff2','fonts/readex.woff2','fonts/figures.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('dana-')&&n!==V&&n!==BIG).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url),root=new URL('./',self.location).pathname;
  if(r.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(root))return;
  const keep=(n,k,net)=>{const copy=net.then(x=>x.ok?x.clone():null);e.waitUntil(copy.then(c=>c&&caches.open(n).then(o=>o.put(k,c))).catch(()=>{}));return net}; // registered at once, so a slow answer is still kept
  if(r.mode==='navigate'){
    const net=keep(V,'./',fetch(r.url,{cache:'no-cache'}));
    e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,4000))]).catch(()=>caches.match('./').then(x=>x||net)));return;
  }
  const n=u.pathname.startsWith(root+'ocr/')?BIG:V;
  const hit=caches.match(r).then(async x=>{if(x)return x;const y=await fetch(r);if(y.ok){const c=y.clone();late=caches.open(n).then(o=>o.put(r,c)).catch(()=>{})}return y});let late;
  e.respondWith(hit);e.waitUntil(hit.then(()=>late).catch(()=>{}));
});
