const prefix='davka5:'+self.registration.scope+':'
const name=prefix+'d0646a8ad1717db1'
const urls=["apple-touch-icon.png","art/ch.png","art/cover.png","art/frames.json","art/gtr.png","art/heroes.png","art/pg.png","art/pr.png","art/tr.png","art/umb.png","assets/index-BO0c3ODB.css","assets/index-fhB-C3JJ.js","favicon-32.png","icon-192.png","index.html","site.webmanifest","build.json"].map(path=>new URL(path,self.registration.scope).href)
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
