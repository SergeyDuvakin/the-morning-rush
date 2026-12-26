const prefix='davka5:'+self.registration.scope+':'
const name=prefix+'__REVISION__'
const urls=/*assets*/[].map(path=>new URL(path,self.registration.scope).href)
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(name).then(cache=>cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))))
})
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)))))
})
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(event.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return
 url.search='';url.hash=''
 const path=url.href===self.registration.scope?url.href+'index.html':url.href
 if(!urls.includes(path))return
 event.respondWith(caches.open(name).then(cache=>cache.match(path)).then(found=>found??fetch(event.request)))
})
