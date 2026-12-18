const CDN='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),ar=n=>n.toLocaleString('ar-EG');
let db,books=[],view='home',cur,q='',sel=-1,page=0,timer;
let st={pos:{},done:{},fav:{},notes:{},set:{size:20,line:2,pad:18,theme:'paper',font:0},last:null,log:[],list:false};
const FONTS=['Amiri,serif','"Noto Naskh Arabic",serif','sans-serif'];
const req=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const tx=(s,m='readonly')=>db.transaction(s,m).objectStore(s);
const save=()=>req(tx('st','readwrite').put(st,1));
const putBook=b=>req(tx('books','readwrite').put(b));
const openPdf=async blob=>{if(!window.pdfjsLib)throw Error('تعذّر تحميل قارئ PDF. اتصل بالإنترنت في أول تشغيل.');pdfjsLib.GlobalWorkerOptions.workerSrc=CDN+'pdf.worker.min.js';return pdfjsLib.getDocument({data:await blob.arrayBuffer(),isEvalSupported:false}).promise};
const D='[\\u064B-\\u065F\\u0640]*',CUT=new RegExp('(?=(?:ف|و)'+D+[...'لما كانت الليل'].join(D)+')');

async function extract(file,say){
 const pdf=await openPdf(file),paras=[],empty=[];let last;
 for(let p=1;p<=pdf.numPages;p++){
  say(`${file.name}: صفحة ${ar(p)} من ${ar(pdf.numPages)}`);
  const{items}=await(await pdf.getPage(p)).getTextContent(),lines=[];let prev;
  for(const it of items){if(!it.str.trim())continue;const y=it.transform[5],h=it.height||12;let l=lines.find(l=>Math.abs(l.y-y)<h*.5);if(!l)lines.push(l={y,h,a:[]});l.a.push(it)}
  if(!lines.length)empty.push(p);
  for(const l of lines.sort((a,b)=>b.y-a.y)){
   let t='',left;
   for(const i of l.a.sort((a,b)=>b.transform[4]-a.transform[4])){if(left!==undefined&&left-(i.transform[4]+i.width)>l.h*.15)t+=' ';t+=i.str;left=i.transform[4]}
   for(let x of t.normalize('NFKC').replace(/\s+/g,' ').split(CUT)){
    if(!(x=x.trim()))continue;
    const n=parseNight(x),o=/^[فو]لما كانت الليل/.test(norm(x)),head=n>0&&!o&&x.length<60;
    if(!last||n||o||last.head||last.p!==p||prev-l.y>l.h*1.9)paras.push(last={t:x,p,head});else last.t+=' '+x;
    prev=l.y;
   }
  }
 }
 return{paras,empty};
}
async function importFiles(files){
 const say=m=>{const e=$('#status');if(e)e.textContent=m};const report=[];
 for(const f of files)try{
  const{paras,empty}=await extract(f,say);
  if(!paras.length){report.push(f.name+': لا يوجد نص قابل للتحديد');continue}
  const b={id:'b'+Date.now(),name:f.name,file:f,paras,marks:detect(paras)};
  await putBook(b);books.push(b);
  report.push(`${f.name}: ${ar(Object.keys(b.marks).length)} ليلة`+(empty.length?`، صفحات بلا نص: ${empty.map(ar).join('، ')}`:''));
 }catch(e){report.push(f.name+': تعذّر الاستيراد. '+e.message)}
 alert(report.join('\n')+'\nراجع التقسيم من صفحة «المزيد».');go('lib');
}
const all=()=>books.flatMap(segments).sort((a,b)=>(a.n||1e9)-(b.n||1e9));
const title=x=>x.n?'الليلة '+ar(x.n):'نصوص تحتاج إلى مراجعة';
const text=x=>x.b.paras.slice(x.s,x.e).map(p=>p.t).join(' ');
const status=x=>st.done[x.id]?'مكتملة':st.pos[x.id]!=null?'قيد القراءة':'لم تبدأ';
const btn=(a,label,id='')=>`<button data-a="${a}" data-id="${id}">${label}</button>`;
const card=x=>`<button class="card" data-a="read" data-id="${x.id}"><b>${title(x)}</b><small>${status(x)}، ${ar(x.b.paras[x.e-1].p-x.b.paras[x.s].p+1)} صفحة</small><small>${esc(x.b.name)}</small></button>`;
const grid=a=>`<div class="${st.list?'list':'grid'}">${a.map(card).join('')}</div>`;

const views={
 home(){const a=all(),n=a.filter(x=>x.n),d=n.filter(x=>st.done[x.id]).length,l=a.find(x=>x.id===st.last);
  if(!a.length)return `<h1>ألف ليلة وليلة</h1><p>مكتبتك فارغة. استورد كتبك لتبدأ الليلة الأولى.</p><label class="imp">استيراد ملفات PDF<input type="file" accept="application/pdf" multiple hidden></label>`;
  return `<h1>ألف ليلة وليلة</h1>${l?`<h2>متابعة القراءة</h2><div class="hero">${card(l)}</div>`:''}
  <progress max="${n.length||1}" value="${d}"></progress><p>قرأت ${ar(d)} من ${ar(n.length)} (${ar(Math.round(d*100/(n.length||1)))}٪)، وبقي ${ar(n.length-d)}</p>
  <h2>للمتابعة</h2>${grid(n.filter(x=>!st.done[x.id]).slice(0,4))}
  <h2>سجل القراءة</h2>${st.log.slice(-7).reverse().map(e=>`<p>${esc(e)}</p>`).join('')||'<p>لم تقرأ شيئاً بعد.</p>'}`},
 lib(){return `<h2>مكتبة الليالي</h2><input id="q" placeholder="رقم ليلة أو اسم أو عبارة" value="${esc(q)}">${btn('layout',st.list?'عرض الأغلفة':'عرض القائمة')}<div id="res">${results()}</div>`},
 fav(){const a=all();return '<h2>المفضلة والملاحظات</h2>'+([...new Set([...Object.keys(st.fav),...Object.keys(st.notes)])].map(k=>{const[id,i]=k.split(':'),x=a.find(x=>x.b.id===id&&+i>=x.s&&+i<x.e);return x?`<button class="card" data-a="read" data-id="${x.id}" data-i="${i}"><b>${title(x)}</b><span>${esc(x.b.paras[i].t)}</span><small>${esc(st.notes[k]||'')}</small></button>`:''}).join('')||'<p>اضغط على أي فقرة أثناء القراءة لحفظها.</p>')},
 more(){return `<h2>المزيد</h2><p id="status"></p><label class="imp">استيراد ملفات PDF<input type="file" accept="application/pdf" multiple hidden></label>
  ${books.map(b=>`<p>${esc(b.name)}<br>${btn('review','مراجعة التقسيم',b.id)}${btn('del','حذف',b.id)}</p>`).join('')}
  ${btn('backup','تصدير نسخة احتياطية')}<label class="imp">استعادة نسخة<input type="file" id="restore" accept=".json" hidden></label>`},
 read(){const x=all().find(x=>x.id===cur);if(!x)return'';const s=st.set;
  return `<div class="tools">${btn('lib','المكتبة')}${btn('prev','السابقة')}${btn('next','التالية')}${btn('done',st.done[x.id]?'مكتملة ✓':'أتممتها')}<details><summary>الإعدادات</summary>${btn('size+','تكبير')}${btn('size-','تصغير')}${btn('line','الأسطر')}${btn('pad','الهوامش')}${btn('font','الخط')}${btn('theme','الخلفية')}${btn('full','ملء الشاشة')}</details></div>
  <article style="font-size:${s.size}px;line-height:${s.line};padding:0 ${s.pad}px;font-family:${esc(FONTS[s.font])}"><h2>${title(x)}</h2>${x.b.paras.slice(x.s,x.e).map((p,j)=>{const i=x.s+j,k=x.b.id+':'+i;return `<p data-a="par" data-i="${i}" class="${st.fav[k]?'f':''}">${esc(p.t)}</p>${st.notes[k]?`<small>${esc(st.notes[k])}</small>`:''}${sel===i?`<div class="bar">${btn('star',st.fav[k]?'إزالة من المفضلة':'علامة ومفضلة',k)}${btn('note','ملاحظة',k)}${btn('orig','الصفحة الأصلية '+ar(p.p),p.p)}</div>`:''}`}).join('')}</article>`},
 review(){const b=books.find(b=>b.id===cur);return `<h2>مراجعة التقسيم</h2><p>اضغط على فقرة لتحديد بداية ليلة أو نهايتها. التغييرات تُحفظ فوراً.</p>${btn('pg-','السابق')}${btn('pg+','التالي')}${btn('more','تم')}
  ${b.paras.slice(page*150,page*150+150).map((p,j)=>{const i=page*150+j,m=b.marks[i];return `${m!=null?`<h3>${m?'بداية الليلة '+ar(m):'بداية نص للمراجعة'}</h3>`:''}<p data-a="mark" data-i="${i}">${esc(p.t)}</p>`}).join('')}`}
};
function results(){const a=all(),s=norm(q.trim());return grid(s?a.filter(x=>/^\d+$/.test(s)?x.n===+s:norm(text(x)+' '+title(x)).includes(s)):a)}
function render(){document.body.dataset.t=st.set.theme;app.innerHTML=views[view]()}
function go(v,id){view=v;if(id)cur=id;sel=-1;render();scrollTo(0,0)}
function read(id,i){const x=all().find(x=>x.id===id);if(!x)return;go('read',id);st.last=id;st.pos[id]??=0;const e=new Date().toLocaleDateString('ar-EG')+'، '+title(x);if(st.log.at(-1)!==e)st.log=[...st.log,e].slice(-100);save();
 if(i!=null)$(`[data-i="${i}"]`)?.scrollIntoView();else scrollTo(0,st.pos[id]*(document.body.scrollHeight-innerHeight))}
async function original(p){const x=all().find(x=>x.id===cur),pg=await(await openPdf(x.b.file)).getPage(p),vp=pg.getViewport({scale:2}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;const d=$('dialog');d.innerHTML=btn('close','إغلاق');d.append(c);d.showModal()}
async function backup(){const out=[];for(const b of books)out.push({...b,file:await new Promise(y=>{const r=new FileReader;r.onload=()=>y(r.result);r.readAsDataURL(b.file)})});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({books:out,st})]));a.download='alf-layla-backup.json';a.click()}
async function restore(f){try{const d=JSON.parse(await f.text());for(const b of d.books){b.file=await(await fetch(b.file)).blob();await putBook(b)}st=d.st;await save();books=await req(tx('books').getAll());alert('تمت الاستعادة');go('home')}catch{alert('ملف النسخة الاحتياطية غير صالح')}}

document.onclick=async e=>{
 const el=e.target.closest('[data-a]');if(!el)return;const{a,id,i}=el.dataset,s=st.set,y=scrollY;
 if(['home','lib','fav','more'].includes(a))return go(a);
 if(a==='read')return read(id,i);
 if(a==='prev'||a==='next'){const l=all(),x=l[l.findIndex(x=>x.id===cur)+(a==='next'?1:-1)];return x&&read(x.id)}
 if(a==='review'){page=0;return go('review',id)}
 if(a==='pg+'||a==='pg-'){const b=books.find(b=>b.id===cur);page=Math.max(0,Math.min(Math.ceil(b.paras.length/150)-1,page+(a==='pg+'?1:-1)));return go('review')}
 if(a==='mark'){const b=books.find(b=>b.id===cur),v=prompt('رقم الليلة التي تبدأ هنا\n0 = تنتهي الليلة وما بعدها للمراجعة\nاترك الحقل فارغاً لإزالة العلامة',b.marks[i]??'');if(v===null)return;if(!v.trim())delete b.marks[i];else{const n=+norm(v);if(!Number.isInteger(n)||n<0)return alert('أدخل رقماً صحيحاً');b.marks[i]=n}await putBook(b)}
 if(a==='del'){if(!confirm('سيُحذف الكتاب وكل لياليه من هذا الجهاز. هل أنت متأكد؟'))return;await req(tx('books','readwrite').delete(id));books=books.filter(b=>b.id!==id)}
 if(a==='close')return $('dialog').close();
 if(a==='orig')return original(+id).catch(e=>alert(e.message));
 if(a==='backup')return backup();
 if(a==='full')return document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
 if(a==='layout')st.list=!st.list;
 if(a==='done')st.done[cur]=!st.done[cur];
 if(a==='par')sel=sel===+i?-1:+i;
 if(a==='star'){if(st.fav[id])delete st.fav[id];else st.fav[id]=true}
 if(a==='note'){const v=prompt('ملاحظتك',st.notes[id]||'');if(v!==null){if(v)st.notes[id]=v;else delete st.notes[id]}}
 if(a==='size+')s.size+=2;if(a==='size-')s.size=Math.max(14,s.size-2);
 if(a==='line')s.line=s.line>=2.6?1.7:s.line+.3;
 if(a==='pad')s.pad=s.pad>=36?6:s.pad+10;
 if(a==='font')s.font=(s.font+1)%3;
 if(a==='theme')s.theme={paper:'dark',dark:'white',white:'paper'}[s.theme];
 const open=$('details')?.open;save();render();if(open)$('details').open=true;scrollTo(0,y);
};
document.onchange=e=>{const f=e.target.files;if(f?.length)e.target.id==='restore'?restore(f[0]):(view!=='more'&&go('more'),importFiles([...f]))};
document.oninput=e=>{if(e.target.id==='q'){q=e.target.value;$('#res').innerHTML=results()}};
onscroll=()=>{if(view!=='read')return;const id=cur;clearTimeout(timer);timer=setTimeout(()=>{if(view!=='read'||cur!==id)return;st.pos[id]=scrollY/Math.max(1,document.body.scrollHeight-innerHeight);save()},250)};
(async()=>{const r=indexedDB.open('alf',1);r.onupgradeneeded=()=>{r.result.createObjectStore('books',{keyPath:'id'});r.result.createObjectStore('st')};db=await req(r);books=await req(tx('books').getAll());st=await req(tx('st').get(1))||st;navigator.storage?.persist?.();navigator.serviceWorker?.register('sw.js');render()})();
