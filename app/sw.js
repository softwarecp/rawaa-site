/* Rawaa service worker — offline-first app shell */
const V='rawaa-v35';
const SHELL=['./','index.html','native.css?v=35','native.js?v=35','watermark.webp','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png','icons/favicon-32.png','fonts/rawaa-icons.woff2','fonts/0d5c8bf746.woff2','fonts/106e7890fb.woff2','fonts/27e6612f40.woff2','fonts/39be73fb4a.woff2','fonts/4b9fe9de15.woff2','fonts/512096345f.woff2','fonts/5d42876fdf.woff2','fonts/60476d985a.woff2','fonts/9b492f0308.woff2','fonts/ad3f1f0bd7.woff2','fonts/af9642d59f.woff2','fonts/ef8a93b169.woff2','fonts/f092ff05cd.woff2','fonts/f98e53b455.woff2','fonts/fdcf69f950.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin||u.pathname.endsWith('config.js'))return;
 if(r.mode==='navigate'){
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('index.html',cp))}return res}).catch(()=>caches.match('index.html').then(m=>m||caches.match('./'))));return}
 e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})));
});
