// 音源聴き比べ：一度開いたあとは、電波がなくても使えるようにする
const NAME='audio-compare-v2',HOME=new URL('./',self.location).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(NAME);
  await c.put(HOME,await ok(HOME));
  await Promise.all(['manifest.json','icon.png'].map(f=>c.add(f).catch(()=>{})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  // 同じgithub.ioにある、ほかのツールの保存分には触らない
  for(const k of await caches.keys())if(k.startsWith('audio-compare-')&&k!==NAME)await caches.delete(k);
  await self.clients.claim();
})()));
async function ok(u){const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw new Error(r.status);return r}
// 画面は新しい版を優先し、4秒待っても来なければ保存した版を出す
async function page(){
  const c=await caches.open(NAME),old=await c.match(HOME);
  const net=ok(HOME).then(async r=>{await c.put(HOME,r.clone());return r});
  if(!old)return net;
  net.catch(()=>{});
  return Promise.race([net.catch(()=>old),new Promise(f=>setTimeout(()=>f(old),4000))]);
}
async function saved(req){
  const c=await caches.open(NAME),old=await c.match(req);
  if(old)return old;
  const r=await fetch(req);if(r.ok)await c.put(req,r.clone());return r;
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url),here=u.origin+u.pathname;
  if(e.request.mode==='navigate'&&(here===HOME||here===HOME+'index.html'))e.respondWith(page());
  else if(here===HOME+'manifest.json'||here===HOME+'icon.png'||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(saved(e.request));
});
