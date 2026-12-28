const CACHE='leasedial-v7.0';
const assets=['./desk.mjs','./desk.css','./quick-math.mjs','./sign-check.mjs','./request.mjs','./strategy.mjs','./waterfall.mjs','./media/kia-telluride-hybrid.jpg','./value.css','./value-panel.mjs','./end-value.mjs','./worksheet.mjs','./worksheet-parser.mjs','./sheet-view.mjs','./brand-retention.json','./','./index.html','./app.css','./studio.css','./guide.css','./guide.mjs','./guide-data.mjs','./intents.mjs','./economics.mjs','./optimizer.mjs','./retention.json','./offers.json','./programs.json','./specials.json','./app.js','./chart.js','./consumer.mjs','./lease-engine.mjs','./prices.json','./images.json','./media/530i.webp','./manifest.webmanifest','./media/192.png','./media/512.png','./media/Inter_400Regular.woff','./media/Inter_700Bold.woff'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await Promise.all(assets.map(async url=>{const r=await fetch(url,{cache:'reload'});if(!r.ok||r.redirected)throw Error('Unavailable');await cache.put(url,r)}));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys();const old=keys.includes('leasedial-v1');await Promise.all(keys.filter(k=>k.startsWith('leasedial-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim();
 for(const c of await self.clients.matchAll({type:'window'})){if(old&&new URL(c.url).pathname==='/')await c.navigate(c.url);else c.postMessage('leasedial-updated')}
})()));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||url.search||!(assets.some(a=>new URL(a,self.registration.scope).pathname===url.pathname)||url.pathname.startsWith('/media/')))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);if(url.pathname.startsWith('/media/')){const hit=await c.match(req);if(hit)return hit}
 try{const res=await fetch(req);if(res.ok&&!res.redirected&&res.type==='basic')await c.put(req,res.clone());return res}
 catch{return await c.match(req)||Response.error()}})());
});
