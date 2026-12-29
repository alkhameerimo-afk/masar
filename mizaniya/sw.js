/* Keeps the site opening without a connection. Pages come from the network first, so a new version always arrives. Data never passes through here. */
const V='dana-app-4',BIG='dana-ocr-1',SHELL=['./','read.js?v=4','supabase.js?v=1','manifest.json','icon.png','fonts/alexandria-ar.woff2','fonts/alexandria.woff2','fonts/reemkufi-ar.woff2','fonts/reemkufi.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('dana-')&&n!==V&&n!==BIG).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url),root=new URL('./',self.location).pathname;
  if(r.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(root))return;
  const put=(n,k,x)=>{if(x.ok){const c=x.clone();e.waitUntil(caches.open(n).then(o=>o.put(k,c)).catch(()=>{}))}return x};
  if(r.mode==='navigate'){
    const net=fetch(r.url,{cache:'no-cache'}).then(x=>put(V,'./',x));
    e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,4000))]).catch(()=>caches.match('./').then(x=>x||net)));return;
  }
  const n=u.pathname.startsWith(root+'ocr/')?BIG:V;
  e.respondWith(caches.match(r).then(x=>x||fetch(r).then(y=>put(n,r,y))));
});
