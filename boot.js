// 暗号化したデータを開いてアプリを始める。鍵は取り出せない形で端末に残すので，次からは入力もネットもいらない
(async()=>{
const app=document.getElementById('app');
const db=()=>new Promise((ok,ng)=>{const r=indexedDB.open('chemdrill',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error)});
const idb=async(m,...a)=>{const d=await db();return new Promise((ok,ng)=>{const r=d.transaction('k',m==='get'?'readonly':'readwrite').objectStore('k')[m](...a);r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error)})};
if('serviceWorker'in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
let meta;
try{meta=await(await fetch('data/meta.json')).json()}catch(e){app.innerHTML='<div class="gate"><h1>化学 知識ドリル</h1><p>データを読み込めませんでした。通信できる場所で一度開いてください。</p></div>';return}
const open=async(key,name)=>{const b=new Uint8Array(await(await fetch('data/'+meta.files[name])).arrayBuffer());
  return crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:new TextEncoder().encode(name)},key,b.subarray(12))};
const derive=async pw=>{const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.normalize('NFKC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(atob(meta.salt),c=>c.charCodeAt(0)),iterations:meta.iterations},k,{name:'AES-GCM',length:256},false,['decrypt'])};
const start=async key=>{const raw=await open(key,'bank');
  startApp(JSON.parse(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text()));
  navigator.storage?.persist?.().catch(()=>{})};
let saved;try{saved=await idb('get',meta.salt)}catch(e){}
if(saved)try{await start(saved);return}catch(e){console.error(e)}
app.innerHTML='<div class="gate"><h1>化学 知識ドリル</h1><form id="f"><label for="pw">パスワード</label><input id="pw" type="password" autocomplete="current-password" autocapitalize="off" required><button class="go">開く</button><p id="m" role="status"></p></form></div>';
const m=document.getElementById('m');if(matchMedia('(pointer:fine)').matches)document.getElementById('pw').focus();
document.getElementById('f').onsubmit=async e=>{e.preventDefault();m.textContent='確認しています…';let key;
  try{key=await derive(document.getElementById('pw').value);await open(key,'check')}catch(e){m.textContent='パスワードが違います。';return}
  try{await idb('put',key,meta.salt)}catch(e){}
  await start(key)};
})();
