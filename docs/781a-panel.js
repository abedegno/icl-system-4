import url from './781a/url.js';
import {samples} from './781a-samples.js';
const el=s=>document.querySelector(s);
const status=el('#status'),both=el('#both'),idle=el('#idle');
let focusAfter=-1;
let worker,waiting=[false,false],busy=true;
const stations=samples.map((sample,i)=>{
  const root=el('template').content.firstElementChild.cloneNode(true);
  const pick=s=>root.querySelector(s);
  const label='Terminal '+(i+1),input=pick('input'),paper=pick('pre'),source=pick('textarea');
  pick('h2 span').textContent=label;
  const example=pick('.note').textContent=i?'Print the ISO code of each character. Try ABC.':'Keep a running sum of digits. Try 123, then 4.';
  input.placeholder=i?'ABC':'123';
  input.setAttribute('aria-label',label+' input');
  paper.setAttribute('aria-label',label+' output');
  source.setAttribute('aria-label',label+' source');
  source.value=sample;
  pick('form').onsubmit=e=>{e.preventDefault();send(i);};
  pick('.restore').onclick=()=>{source.value=sample;};
  pick('.compile').onclick=()=>{
    paper.textContent='IMP 9/18\n';
    pick('.note').textContent=source.value===sample?example:'Running your IMP source.';
    input.placeholder=source.value===sample?(i?'ABC':'123'):'';
    request({op:'compile',id:i+1,source:source.value},'Compiling on '+label);
  };
  el('.pair').append(root);
  return {input,paper,source,pick,example};
});
function controls(lock){
  busy=lock;
  both.disabled=lock||!waiting.every(Boolean);
  idle.disabled=lock;
  stations.forEach(({pick,input},i)=>{
    input.disabled=pick('form button').disabled=lock||!waiting[i];
    pick('.compile').disabled=lock;
  });
}
function request(data,message){
  controls(true);
  status.textContent=message;
  worker.postMessage(data);
}
function send(index){
  if(busy)return;
  const lines=stations.map(({input},i)=>index===i||index===-1?input.value:null);
  if(lines.some(s=>s!==null&&/[^ -~]/.test(s))){
    status.textContent='Use printable ASCII characters';
    return;
  }
  lines.forEach((line,i)=>{
    if(line===null)return;
    stations[i].paper.textContent+='> '+line+'\n';
    stations[i].input.value='';
  });
  focusAfter=index;
  request({op:'send',lines},'Running');
}
function show({data}){
  if(data.stop){status.textContent='Machine stopped · '+data.stop;return;}
  data.stations.forEach((s,i)=>{
    const {pick,paper}=stations[i];
    waiting[i]=s.waiting;
    pick('small').textContent=s.error?'Stopped':s.waiting?'Awaiting input':'Finished';
    paper.textContent+=s.error?s.error+'\n':s.output;
    paper.scrollTop=paper.scrollHeight;
    pick('.counters').textContent='Cat '+s.category+' · '+s.faults+' faults · '+s.sites+' drum pages · '+s.ticks+' ticks';
  });
  el('#trace').replaceChildren(...data.history.map(id=>{
    const block=document.createElement('span');
    block.textContent=id;
    if(id===2)block.className='second';
    return block;
  }));
  el('#meter').textContent='P2 · '+data.stations.reduce((a,s)=>a+s.dispatches,0)+' dispatches · '+data.transfers+' drum transfers · '+(data.time/1e9).toFixed(2)+' s model time';
  const row=values=>values.map(n=>String(n).padStart(4)).join('');
  el('#matrix').textContent='FROM / TO\n    '+row(data.matrix.map((_,i)=>i+1))+'\n'+
    data.matrix.map((values,i)=>row([i+1,...values])).join('\n');
  status.textContent='P2 idle';
  controls(false);
  if(waiting[focusAfter])stations[focusAfter].input.focus({preventScroll:true});
  focusAfter=-1;
}
function boot(){
  focusAfter=-1;
  worker?.terminate();
  worker=new Worker(new URL(url,import.meta.url),{type:'module'});
  worker.onmessage=show;
  worker.onerror=e=>{status.textContent=e.message||'Worker unavailable';};
  stations.forEach(({input,source,paper,pick,example},i)=>{
    pick('.note').textContent=example;
    input.placeholder=i?'ABC':'123';
    source.value=samples[i];
    paper.textContent='IMP 9/18\n';
    input.value='';
    pick('small').textContent='Compiling';
    pick('.counters').textContent='';
  });
  for(const id of ['trace','meter','matrix'])el('#'+id).textContent='';
  request({op:'boot',sources:samples},'Compiling both programs…');
}
both.onclick=()=>send(-1);
idle.onclick=()=>request({op:'idle'},'Advancing clock');
el('#reset').onclick=boot;
boot();
