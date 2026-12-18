const C='alf-v1',P='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
self.oninstall=e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','core.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png',P+'pdf.min.js',P+'pdf.worker.min.js'])));
self.onfetch=e=>{if(e.request.method!=='GET'||!e.request.url.startsWith('http'))return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{const k=n.clone();caches.open(C).then(c=>c.put(e.request,k));return n})))};
