function startApp(B){
'use strict';
const {P,Q,X,E,G}=B,app=document.getElementById('app'),CI='①②③④⑤⑥⑦⑧⑨⓪';
const by=Object.fromEntries(Q.map(q=>[q.id,q])),uniq=a=>[...new Set(a)];
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('chemdrill-'+k))??d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem('chemdrill-'+k,JSON.stringify(v))}catch(e){}}};
// 記録 {id:{n:解いた回数, w:間違えた回数, x:いま間違えたままか}}
let rec=store.get('rec',{}),flt=Object.assign({f:'',u:'',from:'',to:'',s:'',o:'rand',done:false},store.get('flt',{})),run=store.get('run',null);
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tex=new Map();
// 長い反応式は「+」と矢印の後ろで折り返せるように分ける
const split=t=>{const m=/^\\ce\{(.*)\}$/.exec(t);if(!m||t.length<12)return[t];
  const o=[];let d=0,a=0;const s=m[1];for(let i=0;i<s.length;i++){if('{[('.includes(s[i]))d++;else if('}])'.includes(s[i]))d--;
    const k=!d&&/^ (\+|->|<=>) /.exec(s.slice(i));if(k){o.push('\\ce{'+s.slice(a,i)+'}\\;'+(k[1]==='+'?'{+}':'\\ce{'+k[1]+'}')+'\\;');i+=k[0].length-1;a=i+1}}
  if(d)return[t];o.push('\\ce{'+s.slice(a)+'}');return o};
const T=s=>s.split(/(\$[^$]+\$)/).map(p=>{if(p[0]==='$'&&p.length>2){if(!tex.has(p))tex.set(p,split(p.slice(1,-1)).map(t=>katex.renderToString(t,{throwOnError:false})).join('<wbr>'));return tex.get(p)}
  return esc(p)}).join('').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/__(.+?)__/g,'<u>$1</u>');
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// 出どころ：過去問／予想／正誤
const kind=q=>!q.moshi?'kako':q.id.startsWith('ts-')?'seigo':'moshi';
const hit=q=>{const p=P[q.p];return(!flt.f||p.f===flt.f)&&(!flt.u||p.u===flt.u)&&(!flt.from||q.y>=+flt.from)&&(!flt.to||(q.y&&q.y<=+flt.to))&&(!flt.s||flt.s===kind(q))};
// 絞り込みで本編が外れた論点は，残った類題の先頭を代わりに出す（論点を落とさない）
// 予想・正誤に絞ったときは，同じ論点の問題も省かずに全部出す
const pool=()=>{if(flt.s==='moshi'||flt.s==='seigo')return Q.filter(hit).sort((a,b)=>a.p-b.p);const seen=new Set();return Q.filter(hit).sort((a,b)=>b.main-a.main).filter(q=>{const k=q.main||!seen.has(q.p);seen.add(q.p);return k}).sort((a,b)=>a.p-b.p)};
// 類題：解いた回数の少ない順
const like=q=>Q.filter(z=>z.p===q.p&&z!==q).sort((a,b)=>(rec[a.id]?.n||0)-(rec[b.id]?.n||0));
const wrong=()=>Q.filter(q=>hit(q)&&rec[q.id]?.x);
const page=h=>{app.innerHTML=h;scrollTo(0,0)};
const on=(s,f)=>app.querySelectorAll(s).forEach(e=>e.onclick=()=>f(e));

let setOpen=false;
function home(){
  const fs=uniq(P.map(p=>p.f)),us=uniq(P.filter(p=>!flt.f||p.f===flt.f).map(p=>p.u)),ys=uniq(Q.map(q=>q.y).filter(Boolean)).sort((a,b)=>a-b);
  if(flt.u&&!us.includes(flt.u))flt.u='';
  const all=pool(),rest=all.filter(q=>!rec[q.id]),list=flt.done?rest:all,w=wrong();
  const opt=(v,t,c)=>`<option value="${v}"${v===String(c)?' selected':''}>${t}</option>`;
  const chip=(k,v,t)=>`<button class="chip" data-k="${k}" data-v="${v}" aria-pressed="${flt[k]===v}">${t}</button>`;
  const now=[flt.u||flt.f,{kako:'過去問',moshi:'予想',seigo:'正誤'}[flt.s],(flt.from||flt.to)&&`${flt.from}〜${flt.to}年度`,flt.done&&'まだの問題だけ',flt.o==='seq'&&'単元順'].filter(Boolean).join('・');
  page(`<header><h1>化学 知識ドリル</h1><progress max="${all.length||1}" value="${all.length-rest.length}"></progress><p>${all.length-rest.length}／${all.length}問</p></header>
  ${run?`<button class="go" id="cont">続きから<small>${run.i+1}／${run.l.length}問目</small></button>`:''}
  <button class="${run?'sub':'go'}" id="go"${list.length?'':' disabled'}>${list.length?(run?'新しく始める':'始める')+`<small>${list.length}問</small>`:'あてはまる問題がありません'}</button>
  ${w.length?`<button class="sub ngt" id="bad">間違えた問題<small>${w.length}問</small></button>`:''}
  <details id="set"${setOpen?' open':''}><summary>絞り込み${now?`<small>${esc(now)}</small>`:''}</summary>
  <div class="chips">${chip('f','','すべて')}${fs.map(f=>chip('f',f,f)).join('')}</div>
  <div class="chips">${chip('s','','すべて')}${chip('s','kako','過去問')}${chip('s','moshi','予想')}${chip('s','seigo','正誤')}</div>
  <div class="chips">${chip('o','rand','ランダム')}${chip('o','seq','単元順')}</div>
  <label class="row"><span>単元</span><select data-k="u">${opt('','すべて',flt.u)}${us.map(u=>opt(u,u,flt.u)).join('')}</select></label>
  <div class="row"><span>年度</span><select data-k="from" aria-label="年度の始め">${opt('','最初',flt.from)}${ys.map(y=>opt(String(y),y,flt.from)).join('')}</select>〜<select data-k="to" aria-label="年度の終わり">${opt('','最後',flt.to)}${ys.map(y=>opt(String(y),y,flt.to)).join('')}</select></div>
  <label class="row chk"><input type="checkbox" id="done"${flt.done?' checked':''}>まだ解いていない問題だけ</label>
  <nav><button id="pl">論点の一覧</button><button id="el">確認した試験</button><button id="xl">対象外の設問</button><button id="rs">記録を消す</button></nav></details>
  <p class="keys"><kbd>1</kbd>〜<kbd>9</kbd> 選ぶ　<kbd>Enter</kbd> 次へ　<kbd>Esc</kbd> 戻る</p>`);
  document.getElementById('set').ontoggle=e=>{setOpen=e.target.open};
  on('.chip',e=>{flt[e.dataset.k]=e.dataset.v;if(e.dataset.k==='f')flt.u='';store.set('flt',flt);home()});
  app.querySelectorAll('select').forEach(e=>e.onchange=()=>{flt[e.dataset.k]=e.value;store.set('flt',flt);home()});
  document.getElementById('done').onchange=e=>{flt.done=e.target.checked;store.set('flt',flt);home()};
  const order=a=>flt.o==='rand'?shuffle([...a]):a;
  on('#go',()=>begin(order(list).map(q=>q.id)));
  on('#bad',()=>{const seen=new Set(),l=[];for(const q of order(w)){if(seen.has(q.id))continue;for(const z of [q,...like(q).slice(0,2)])if(!seen.has(z.id)){seen.add(z.id);l.push(z.id)}}begin(l)});
  on('#cont',()=>quiz());on('#pl',points);on('#el',exams);on('#xl',excluded);
  on('#rs',()=>{if(confirm('解いた記録と，間違えた記録をすべて消します。元には戻せません。')){rec={};run=null;store.set('rec',rec);store.set('run',null);home()}});
}
function begin(l){run={l,i:0,ok:0,ng:[]};store.set('run',run);quiz()}
function quiz(){
  while(run.i<run.l.length&&!by[run.l[run.i]])run.i++;
  if(run.i>=run.l.length)return end();
  const q=by[run.l[run.i]],p=P[q.p],need=q.a.length,rui=run.r?.includes(q.id);let sel=[],done=false;
  page(`<div class="top"><button id="quit" aria-label="やめて最初の画面へ">×</button><progress max="${run.l.length}" value="${run.i}"></progress><span>${run.i+1}／${run.l.length}</span></div>
  <article><p class="src">${rui?'<b class="tag ru">類題</b>':''}${esc(q.src)}${q.m?`（${esc(q.m)}）`:''}${q.y&&q.y<2025?`・${esc(q.kt.replace(/（.*/,''))}`:''}</p>
  <div class="stem">${q.q.map(t=>`<p>${T(t)}</p>`).join('')}</div>
  ${q.fig.map(g=>`<figure><img src="${G[g[0]]}" alt="${esc(g[1])}"></figure>`).join('')}
  ${q.s.length?`<ul class="st">${q.s.map(s=>`<li><b>${esc(s[0])}</b><div>${T(s[1])}<p class="ex" hidden>${T(s[2])}</p></div></li>`).join('')}</ul>`:''}
  <div class="ops${q.h?' tb'+(q.h.length>3?' t4':''):''}">${q.h?`<div class="hd"><i></i>${q.h.map(h=>`<span>${T(h)}</span>`).join('')}</div>`:''}
  ${q.o.map((o,i)=>`<button class="op" data-i="${i}"><i>${CI[i]}</i>${q.h?o[0].map(c=>`<span>${T(c)}</span>`).join(''):`<span>${T(o[0])}</span>`}${o[1]?`<em class="ex" hidden>${T(o[1])}</em>`:''}</button>`).join('')}</div>
  <div id="res" role="status"></div></article><div class="foot"><button class="go" id="next" hidden>次へ</button></div>`);
  on('#quit',home);
  const ops=[...app.querySelectorAll('.op')];
  on('.op',e=>{if(done)return;const i=+e.dataset.i;
    if(sel.includes(i)){sel=sel.filter(x=>x!==i);e.classList.remove('sel');return}
    sel.push(i);e.classList.add('sel');if(sel.length<need)return;
    done=true;const ok=sel.every(x=>q.a.includes(x)),r=rec[q.id]||={n:0,w:0,x:0};
    r.n++;if(ok){r.x=0;run.ok++}else{r.w++;r.x=1;run.ng.push(q.id);
      // 間違えたら，同じ論点の類題を直後に出す（この回でまだ出していないものを2問まで）
      const add=like(q).filter(z=>!run.l.includes(z.id)).slice(0,2).map(z=>z.id);run.l.splice(run.i+1,0,...add);(run.r||=[]).push(...add)}
    store.set('rec',rec);run.i++;store.set('run',run);
    ops.forEach((b,j)=>{b.disabled=true;b.classList.toggle('ok',q.a.includes(j));b.classList.toggle('ng',sel.includes(j)&&!q.a.includes(j))});
    app.querySelectorAll('.ex').forEach(x=>x.hidden=false);
    document.getElementById('res').innerHTML=`<div class="res ${ok?'ok':'ng'}"><b>${ok?'正解':'不正解'}</b><span>正解は ${q.a.map(j=>CI[j]).join('，')}</span>${q.note?`<p>${T(q.note)}</p>`:''}<p class="pt">${esc(p.f)}・${esc(p.u)}：${esc(p.n)}</p></div>`;
    const n=document.getElementById('next');n.hidden=false;n.textContent=run.i<run.l.length?'次へ':'結果を見る';n.className='go '+(ok?'ok':'ng');
    n.insertAdjacentHTML('beforeend','<kbd>Enter</kbd>');n.insertAdjacentHTML('afterbegin',`<small>${ok?'正解':'不正解　正解は '+q.a.map(j=>CI[j]).join('，')}</small>`);n.onclick=quiz});
}
function end(){const r=run;run=null;store.set('run',null);
  page(`<header><h1>${r.l.length}問のうち${r.ok}問正解</h1></header>${r.ng.length?`<section><h2>間違えた論点</h2><ul class="pl">${uniq(r.ng.map(i=>by[i].p)).map(i=>`<li>${esc(P[i].n)}<small>${esc(P[i].f)}・${esc(P[i].u)}</small></li>`).join('')}</ul></section><button class="go bad" id="again">間違えた${r.ng.length}問をもう一度</button>`:''}<button class="sub" id="h">最初の画面へ</button>`);
  on('#again',()=>begin([...r.ng]));on('#h',home)}
const back=t=>`<div class="top"><button id="h" aria-label="最初の画面へ">←</button><b>${t}</b></div>`;
function points(){const m={},c={};for(const q of Q){(m[q.p]||=[]).push(q);q.also.forEach(a=>(c[a]||=[]).push(q))}
  const n=Object.keys(m).length;let f='',u='',h='';
  P.forEach((p,i)=>{if(p.f!==f){if(u)h+='</ul></details>';h+=`<h2>${esc(p.f)}</h2>`;f=p.f;u=''}
    if(p.u!==u){if(u)h+='</ul></details>';u=p.u;const g=P.map((z,j)=>j).filter(j=>P[j].u===u&&P[j].f===f);h+=`<details><summary>${esc(u)}<small>${g.filter(j=>m[j]||c[j]).length}／${g.length}</small></summary><ul class="pl">`}
    h+=m[i]?`<li><button data-p="${i}">${esc(p.n)}</button><small>${m[i].length}問</small></li>`:c[i]?`<li><button data-p="${i}">${esc(p.n)}</button><small>選択肢で触れる問題${c[i].length}問</small></li>`:`<li class="no">${esc(p.n)}<small>該当する問題なし</small></li>`});
  page(back('論点の一覧')+`<p class="lead">論点${P.length}件のうち${n}件は主題にした問題があり，${P.filter((p,i)=>!m[i]&&c[i]).length}件は選択肢で触れる問題があります。論点を押すと，その問題を解けます。</p>${h}</ul></details>`);
  on('#h',home);on('[data-p]',e=>begin((m[e.dataset.p]||c[e.dataset.p]).map(q=>q.id)))}
function exams(){page(back('確認した試験')+`<div class="tw"><table><tr><th>試験<th>確認<th>本編<th>類題<th>対象外</tr>${E.map(e=>`<tr><td>${esc(e.t)}<small>${esc(e.kt)}・${e.full?'全問を確認':'一部だけ確認'}</small><td>${e.main+e.rui+e.out}<td>${e.main}<td>${e.rui}<td>${e.out}</tr>`).join('')}<tr><th>合計<th>${Q.length+X.length}<th>${Q.filter(q=>q.main).length}<th>${Q.filter(q=>!q.main).length}<th>${X.length}</tr></table></div>`);on('#h',home)}
function excluded(){page(back('対象外の設問')+`<ul class="pl">${X.map(x=>`<li>${esc(x.t)} ${esc(x.n)}<small><b>${esc(x.r)}</b>　${esc(x.d)}</small></li>`).join('')}</ul>`);on('#h',home)}
// キーボード：1〜9・0で選ぶ，Enter・スペース・→で進む，Escで最初の画面へ。押しっぱなしでは進めない
document.addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
  const $=s=>app.querySelector(s),d=/^(?:Digit|Numpad)(\d)$/.exec(e.code),tap=b=>{if(b){e.preventDefault();b.click()}};
  if(e.code==='Escape')return tap($('#quit')||$('#h'));
  if(d)return e.shiftKey?undefined:tap($(`.op[data-i="${(+d[1]+9)%10}"]:not(:disabled)`));
  if(!['Enter','NumpadEnter','Space','ArrowRight'].includes(e.code))return;
  const n=$('#next:not([hidden])');if(n)return tap(n);
  // ほかのボタンや欄を選んでいるときは，その操作を優先する
  if(e.code!=='ArrowRight'&&(document.activeElement===document.body||!document.activeElement))tap($('#cont')||$('#again')||$('#go:not(:disabled)')||(!$('.op')&&!$('.pl')&&!$('.tw')&&$('#h')));
});
window.CD={Q,begin,home,get run(){return run}};
home();
}
