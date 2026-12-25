const NOME = "plf-iphone-0689d9664efd";
const ARQUIVOS = ["./", "./app.webmanifest","./assets/celular-CBhTYhtc.glb","./assets/celular_pontos-DVpg8wCh.bin","./assets/estudio-sfOEYNeT.bin","./assets/index-DRwMg99H.js","./assets/index-tWx3083O.css","./assets/pontos-BVUxmZlK.bin","./assets/proleague-extenso-C58rATcS.svg","./assets/proleague-simbolo-5_K6KBGd.svg","./assets/saira-latin-wdth-normal-X2eA-qfZ.woff2","./icone-180.png","./icone-192.png","./icone-512.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(NOME).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("plf-iphone-") && k !== NOME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  // A medição de conexão sempre vai até o servidor.
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("/ping.txt")) return;
  // A página vem da rede quando há internet, para receber versões novas; o resto não muda de conteúdo.
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match("./")));
  else e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
