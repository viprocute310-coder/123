// Service Worker — cache app shell để chạy offline
const CACHE='fxjournal-v1';
const ASSETS=[
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install',function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){return c.addAll(ASSETS)}).then(function(){return self.skipWaiting()})
  );
});

self.addEventListener('activate',function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))
    }).then(function(){return self.clients.claim()})
  );
});

self.addEventListener('fetch',function(e){
  var url=new URL(e.request.url);
  // Không cache API GitHub
  if(url.hostname==='api.github.com')return;
  // Không cache Google Fonts (để tự fallback)
  if(url.hostname.indexOf('fonts.googleapis.com')>=0||url.hostname.indexOf('fonts.gstatic.com')>=0){
    e.respondWith(fetch(e.request).catch(function(){return caches.match(e.request)}));
    return;
  }
  // Cache-first cho app shell, network-first cho còn lại
  if(e.request.method==='GET'){
    e.respondWith(
      caches.match(e.request).then(function(cached){
        if(cached)return cached;
        return fetch(e.request).then(function(res){
          if(res.ok&&url.origin===self.location.origin){
            var clone=res.clone();
            caches.open(CACHE).then(function(c){c.put(e.request,clone)});
          }
          return res;
        }).catch(function(){
          return caches.match('./index.html');
        });
      })
    );
  }
});

