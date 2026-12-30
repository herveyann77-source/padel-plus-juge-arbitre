/* Padel+ — hors-ligne + mise à jour automatique.
   Réseau d'abord : dès qu'une nouvelle version est en ligne,
   elle est récupérée ; le cache ne sert que sans réseau.
   Changer CACHE à chaque mise en ligne force le nettoyage.
   Le numéro de CACHE = le numéro de version affiché (version.js). */
const CACHE='padel-plus-juge-arbitre-v247';
const CACHE_PHOTOS='padel-plus-photos-v1';
const FILES=['./','index.html','style.css','donnees-1.js','donnees-2.js','donnees-3.js','donnees-4.js','qr.js','copie-supabase.js','version.js','app.js','ameliorations.js','v87.js','v88.js','v99.js','v112.js','v116.js','manifest.webmanifest','icon.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(
 Promise.all([
  caches.open(CACHE).then(c=>Promise.all(FILES
   .filter(f=>f.indexOf('donnees-')!==0)
   .map(f=>c.add(f).catch(()=>null)))),
  caches.open(CACHE_PHOTOS).then(c=>Promise.all(FILES
   .filter(f=>f.indexOf('donnees-')===0)
   .map(f=>c.add(f).catch(()=>null))))])
 .then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(
 caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!==CACHE_PHOTOS).map(x=>caches.delete(x))))
 .then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 if(new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(
  fetch(e.request,{cache:'no-cache'}).then(r=>{
   const copy=r.clone();
   caches.open(/donnees-\d+\.js$/.test(new URL(e.request.url).pathname)
    ?CACHE_PHOTOS:CACHE).then(c=>c.put(e.request,copy));
   return r;})
  .catch(()=>caches.match(e.request,{ignoreSearch:true})
   .then(r=>r||caches.match('index.html'))));});
