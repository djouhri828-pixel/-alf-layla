// منطق التعرّف على الليالي وتقسيمها
const norm=s=>s.normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15);
const V={};'اولي:1 اول:1 واحده:1 حاديه:1 ثانيه:2 ثالثه:3 رابعه:4 خامسه:5 سادسه:6 سابعه:7 ثامنه:8 تاسعه:9 عاشره:10 عشره:10 عشرين:20 عشرون:20 ثلاثين:30 ثلاثون:30 اربعين:40 اربعون:40 خمسين:50 خمسون:50 ستين:60 ستون:60 سبعين:70 سبعون:70 ثمانين:80 ثمانون:80 تسعين:90 تسعون:90 مائه:100 مائتين:200 مائتان:200 ثلاثمائه:300 اربعمائه:400 خمسمائه:500 ستمائه:600 سبعمائه:700 ثمانمائه:800 ثمانيمائه:800 تسعمائه:900 الف:1000'.split(' ').forEach(x=>{const[k,v]=x.split(':');V[k]=+v});
const val=w=>V[w]??V[w.replace(/^ال/,'')]??V[w.replace(/^و/,'')]??V[w.replace(/^وال/,'')];
function parseNight(line){
 const s=norm(line).replace(/[^\u0621-\u064A0-9]+/g,' ').replace(/مئ/g,'مائ').replace(/ثلث/g,'ثلاث').replace(/(ثلاث|اربع|خمس|ست|سبع|ثمان|ثماني|تسع) (?=مائه)/g,'$1').trim();
 const m=s.match(/^((?:ف|و)لما كانت |وفي )?الليله (.+)$/);
 if(!m)return 0;
 const w=m[2].split(' ');let n=0,i=0;
 if(/^\d+$/.test(w[0])){n=+w[0];i=1}
 else for(;i<w.length;i++){if(w[i]==='بعد')continue;const v=val(w[i]);if(!v)break;n+=v}
 return n&&n<=1100&&(m[1]||i===w.length)?n:0;
}
const detect=paras=>{const m={};let last=0;paras.forEach((p,i)=>{const n=parseNight(p.t);if(n&&n!==last){m[i]=n;last=n}});return m};
// كل فقرة تنتمي إلى قسم واحد دائماً، فلا يضيع أي نص
function segments(b){const k=Object.keys(b.marks).map(Number).sort((a,c)=>a-c);if(k[0]!==0)k.unshift(0);return k.map((s,j)=>({id:b.id+':'+s,b,s,n:b.marks[s]||0,e:k[j+1]??b.paras.length})).filter(x=>x.e>x.s)}
if(typeof module!=='undefined')module.exports={parseNight,detect,segments};
