// A modern view of the measured endpoints. Keep the original tape order.
import {readFileSync,writeFileSync} from 'node:fs';
const dir='build/toal78/dcap/';
const wires=readFileSync(dir+'wires.csv','ascii').trim().split('\n').slice(1).map(line=>line.split(','));
const pins=new Map();
const point=(x,y)=>[42+Number(x),544-Number(y)];
for(const [,,,,,a,b,x,y,u,v] of wires){
 pins.set(x+','+y,a);
 pins.set(u+','+v,b);
}
const rows=[],lines=[];
for(const [number,,,layer,inches,,,x,y,u,v] of wires){
 const [a,b]=point(x,y),[c,d]=point(u,v);
 const pair=[pins.get(x+','+y),pins.get(u+','+v)];
 rows.push('<tr><td><button>'+number+'</button></td><td>'+pair.join(' → ')+'</td><td>'+layer+'</td><td>'+Number(inches).toFixed(1)+'</td></tr>');
 lines.push('<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" class="'+layer+'"/>');
}
let labels='';
for(const [key,id] of pins){
 const [x,y]=point(...key.split(','));
 const [chip,n]=id.split('.');
 const dy=n?(Number(n)<=7?18:-10):4;
 labels+='<circle cx="'+x+'" cy="'+y+'" r="4"/><text x="'+(n?x:x-17)+'" y="'+(y+dy)+'">'+(n||chip)+'</text>';
}
writeFileSync(dir+'wiring.html',`<!doctype html><html lang="en-GB"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DEMULT2 · Tape inspection</title>
<style>
body{margin:auto;padding:2vw;max-width:1090px;color:#18302b;background:#fbf8f2;font:16px/1.45 system-ui}
main{display:grid;grid-template-columns:1.6fr 1fr;gap:20px}
h1{font:600 26px monospace;margin:8px 0}
svg{width:100%;border:1px solid #c4c3b8;background:#fff}
text{fill:#18302b;text-anchor:middle;font:13px monospace}
circle{fill:white;stroke:#132c27;stroke-width:2}
line{stroke:#036a63;stroke-width:2.5}
.T{stroke:#a24913;stroke-dasharray:5 3}
.active line{opacity:.14}
.active line.chosen{opacity:1;stroke-width:4}
table{width:100%;font:14px monospace;border-collapse:collapse}
td,th{text-align:left;padding:3px 5px;border-bottom:1px solid #dad7cd}
button{font:inherit;cursor:pointer;background:none;color:#036a63;border:1px solid #9aaca8;border-radius:4px;padding:3px 8px}
button:focus-visible{outline:2px solid #a24913}
tr.chosen{background:#f9deb0}
p{max-width:83ch}
@media(max-width:760px){main{display:block}figure{position:sticky;top:0;background:#fbf8f2;padding:5px 0}svg{max-height:45vh}}
figure{margin:0}
</style>
<h1>DEMULT2 · Wire-wrap tape</h1>
<p>Choose a wire to see its endpoints. Rows follow the tape sequence. Solid lines indicate bottom wraps and dashed lines indicate top wraps. Lengths are in inches.</p>
<main><figure><svg viewBox="0 0 640 570" role="img" aria-label="Wire-wrap post coordinates from DCAP">
<g fill="#ebeee7"><rect x="250" y="301" width="144" height="86"/><rect x="470" y="301" width="144" height="86"/><rect x="250" y="421" width="144" height="86"/></g>
<g><text x="322" y="348">B1</text><text x="542" y="348">B2</text><text x="322" y="469">A1</text></g>
${lines.join('')}${labels}</svg>
<button id="all">All wires</button> <output aria-live="polite">21 signal wires</output>
</figure>
<table><thead><tr><th>Wire</th><th>Post sequence</th><th>Wrap</th><th>Inches</th></tr></thead>
<tbody>${rows.join('')}</tbody></table></main>
<p>Modern inspection view of output from DCAP version A, 14 May 1979. Straight lines connect measured endpoints. The guest listing gives power and ground separately. No physical machine was tested.</p>
<script>
const svg=document.querySelector('svg'),rows=[...document.querySelectorAll('tbody tr')],lines=[...svg.querySelectorAll('line')];
function select(n){
 svg.classList.toggle('active',n>=0);
 rows.forEach((r,i)=>{r.classList.toggle('chosen',i===n);lines[i].classList.toggle('chosen',i===n)});
 document.querySelector('output').textContent=n<0?'21 signal wires':'Wire '+rows[n].cells[0].textContent+' · '+rows[n].cells[1].textContent;
}
rows.forEach((r,i)=>r.querySelector('button').onclick=()=>select(i));
document.querySelector('#all').onclick=()=>select(-1);
</script></html>`);
