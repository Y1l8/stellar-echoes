// Only the invitation, icons, and optional assets in this release under
// this directory are eligible. No arbitrary URLs or navigations are stored.
const BASE=new URL('./',self.location.href);
const INDEX=new URL('index.html',BASE).href;
const prefix='star-echoes|'+BASE.pathname+'|';
const cacheKey=prefix+'5b0b6070f1fe6da0';
const assets={"cover.jpg": "151a1acb5bd4707cb264d4ee18aecd799be329f1e539c462cb7d3bcd38001c08", "handlib.178933fa6df8.bin": "178933fa6df8ad839f1530093a0028d69fd4c985868ddb635e7f297d2594f6aa", "icon192.png": "cf0107a0d1c4999d5cda2f5cacfc40dc995821add6b25b1bc6cad27e8622998e", "icon512.png": "e4f94b1c0954ed25d49c8a6eadce617b031aeab917e40722b01c147d5bdf6572", "loader.0e7b87aaad86.bin": "0e7b87aaad86d402679b11935b12af0224cea40da286ddbcb42ee23f57f4656a", "lullaby.c2484cdf174e.mp3": "c2484cdf174eb255c022fbaebb691b81643bfabee6b7af45759fd502e0830117", "model.000a4ea0eaff.bin": "000a4ea0eaff70f24510bb30a36212d9cd05bde31749bab0b67a1d4bbb9b372f", "touch.png": "4b84d047db9a72df7f5edb3d629988e86acebb1b8b7e67619dc7d172d0670611", "wasm.f0f5ab41da66.bin": "f0f5ab41da66ab6ffadf8b5cdca23b86739ece258c85179119c0a691ef04db35"};
const digest=async body=>{
 const bytes=await crypto.subtle.digest('SHA-256',body);
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const response=await fetch(INDEX+'?v=5b0b6070f1fe6da0',{cache:'no-cache',credentials:'omit'});
 if(!response.ok||response.redirected||!response.headers.get('Content-Type')?.startsWith('text/html'))throw Error('No document');
 const data=await response.clone().arrayBuffer();
 if(await digest(data)!=='5b0b6070f1fe6da096f79ecc21a34ea8a07a1152d71ca6870d7904adf3ab16b7')throw Error('Update still propagating');
 const box=await caches.open(cacheKey);
 await box.put(INDEX,response);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 // Keep previously downloaded, identical optional assets across releases.
 // Never carry a page, unknown URL or unchecked file into the new cache.
 const box=await caches.open(cacheKey);
 for(const key of await caches.keys()){
   if(key===cacheKey||!key.startsWith(prefix))continue;
   const old=await caches.open(key);
   for(const name of Object.keys(assets)){
     try{
       const path=new URL(name,BASE).href;
       if(await box.match(path))continue;
       const r=await old.match(path);
       if(r?.ok&&await digest(await r.clone().arrayBuffer())===assets[name])await box.put(path,r);
     }catch{}
   }
   await caches.delete(key);
 }
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname)||req.headers.has('range'))return;
 const name=url.pathname.slice(BASE.pathname.length);
 if(req.mode==='navigate'&&(name===''||name==='index.html')){
   // Return the actual online result, falling back to the known-good shell only
   // when offline or when the host temporarily fails. Do not cache query URLs.
   event.respondWith((async()=>{
     const cached=await (await caches.open(cacheKey)).match(INDEX);
     try{
       const live=await fetch(req);
       return live.status>=500&&cached?cached:live;
     }catch(e){if(cached)return cached;throw e}
   })());
   return;
 }
 if(!Object.prototype.hasOwnProperty.call(assets,name)||url.search)return;
 // Keep streaming progress visible. Cache the checked copy in parallel.
 const checked=(async()=>{
   const box=await caches.open(cacheKey);
   const copy=await box.match(req);
   if(copy)return {visible:copy};
   const fresh=await fetch(req);
   const extra=fresh.ok&&!fresh.redirected&&fresh.status===200?fresh.clone():null;
   return {visible:fresh,extra,box};
 })();
 event.respondWith(checked.then(r=>r.visible));
 event.waitUntil(checked.then(async({extra,box})=>{
   if(!extra)return;
   const content=await extra.arrayBuffer();
   if(await digest(content)!==assets[name])return;
   const cleanHeaders=new Headers(extra.headers);
   for(const header of ['content-length','content-encoding','vary'])cleanHeaders.delete(header);
   await box.put(req,new Response(content,{headers:cleanHeaders}));
 }).catch(()=>{}));
});

