// 初回に全部しまい，その後は通信なしで動く
const V='chemdrill-11b105f2a7', FILES=["./", ".gitignore", "app.js", "boot.js", "data/bank-69dd7fb8.bin", "data/check-f27cf80c.bin", "data/meta.json", "icon-180.png", "icon-192.png", "icon-512.png", "katex/fonts/KaTeX_AMS-Regular.woff2", "katex/fonts/KaTeX_Caligraphic-Bold.woff2", "katex/fonts/KaTeX_Caligraphic-Regular.woff2", "katex/fonts/KaTeX_Fraktur-Bold.woff2", "katex/fonts/KaTeX_Fraktur-Regular.woff2", "katex/fonts/KaTeX_Main-Bold.woff2", "katex/fonts/KaTeX_Main-BoldItalic.woff2", "katex/fonts/KaTeX_Main-Italic.woff2", "katex/fonts/KaTeX_Main-Regular.woff2", "katex/fonts/KaTeX_Math-BoldItalic.woff2", "katex/fonts/KaTeX_Math-Italic.woff2", "katex/fonts/KaTeX_SansSerif-Bold.woff2", "katex/fonts/KaTeX_SansSerif-Italic.woff2", "katex/fonts/KaTeX_SansSerif-Regular.woff2", "katex/fonts/KaTeX_Script-Regular.woff2", "katex/fonts/KaTeX_Size1-Regular.woff2", "katex/fonts/KaTeX_Size2-Regular.woff2", "katex/fonts/KaTeX_Size3-Regular.woff2", "katex/fonts/KaTeX_Size4-Regular.woff2", "katex/fonts/KaTeX_Typewriter-Regular.woff2", "katex/katex.min.css", "katex/katex.min.js", "katex/mhchem.min.js", "manifest.webmanifest", "style.css"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith('chemdrill-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// 同じアドレスの別アプリが消すことがあるので，開くたびに足りないものを戻す
const refill=async()=>{const c=await caches.open(V);for(const f of FILES) if(!await c.match(f)) await c.add(new Request(f,{cache:'reload'}))};
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  if(e.request.mode==='navigate') e.waitUntil(refill().catch(()=>{}));
  e.respondWith((async()=>{const c=await caches.open(V);
    return await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'&&await c.match('./'))||fetch(e.request)})());
});
