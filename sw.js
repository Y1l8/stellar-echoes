// Only the invitation, icons, and optional assets in this release under
// this directory are eligible. No arbitrary URLs or navigations are stored.
const BASE=new URL('./',self.location.href);
const INDEX=new URL('index.html',BASE).href;
const prefix='star-echoes|'+BASE.pathname+'|';
const cacheKey=prefix+'240d9374f0012d63';
const assets={"cover.jpg": "151a1acb5bd4707cb264d4ee18aecd799be329f1e539c462cb7d3bcd38001c08", "handlib.178933fa6df8.bin": "178933fa6df8ad839f1530093a0028d69fd4c985868ddb635e7f297d2594f6aa", "icon192.png": "cf0107a0d1c4999d5cda2f5cacfc40dc995821add6b25b1bc6cad27e8622998e", "icon512.png": "e4f94b1c0954ed25d49c8a6eadce617b031aeab917e40722b01c147d5bdf6572", "key0.45b0abac6727.mp3": "45b0abac6727195428fd44cc8d44c0ea61a84dee71d3cbf56eb96f8eab429547", "key1.23ae4b7b203c.mp3": "23ae4b7b203c3e76f76cdfd23ac3c3a4e71cec1a0b90a9bc0ea34282c333efb0", "key2.b0dc52f58f1c.mp3": "b0dc52f58f1c61f921e2a061eb885d7720f6cf5c5af1ed7e774c5e5429092ff1", "key3.82f4e2dbe297.mp3": "82f4e2dbe297caaf9d25b0d55df2950ba892acdccd07be417aa489b8caf2ada9", "key4.95a31b0224ae.mp3": "95a31b0224aeda2e64909285360824c4ccf43a6b0fff6f55492314aed91670a9", "key5.cafa30f04e00.mp3": "cafa30f04e00de89fdff34798e3ce29ef640c7f4f2058846de6aa6c82d71c450", "key6.63e132b734a7.mp3": "63e132b734a74d0c11980bd9230ea431203db03a1502ca081b16e8876c07d691", "key7.c7e636175520.mp3": "c7e6361755200f76c0bec5a8ff659014c850a9cb94e18d7dc5071c39b377f3c5", "loader.0e7b87aaad86.bin": "0e7b87aaad86d402679b11935b12af0224cea40da286ddbcb42ee23f57f4656a", "lullaby.c2484cdf174e.mp3": "c2484cdf174eb255c022fbaebb691b81643bfabee6b7af45759fd502e0830117", "model.000a4ea0eaff.bin": "000a4ea0eaff70f24510bb30a36212d9cd05bde31749bab0b67a1d4bbb9b372f", "touch.png": "4b84d047db9a72df7f5edb3d629988e86acebb1b8b7e67619dc7d172d0670611", "wasm.f0f5ab41da66.bin": "f0f5ab41da66ab6ffadf8b5cdca23b86739ece258c85179119c0a691ef04db35"};
const digest=async body=>{
 const bytes=await crypto.subtle.digest('SHA-256',body);
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const response=await fetch(INDEX+'?v=240d9374f0012d63',{cache:'no-cache',credentials:'omit'});
 if(!response.ok||response.redirected||!response.headers.get('Content-Type')?.startsWith('text/html'))throw Error('No document');
 const data=await response.clone().arrayBuffer();
 if(await digest(data)!=='240d9374f0012d635699bfb459203ef5cf158071b6efcb839a5b5c5446ee6ad3')throw Error('Update still propagating');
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

