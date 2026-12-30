const $=s=>document.querySelector(s);
const log=$('#log'), input=$('#line'), prompt=$('label'), files=$('#files');
let worker,disc,phase,busy,timer,queue=[],catalogue=new Map(),pages=[],page=0,dirty=false;
function sheet(text){
  const paper=document.createElement('div');
  paper.className='sheet';
  // A CR returns to column one on the same row. Preserve each print pass.
  for(const line of text.split('\n')){
    const row=document.createElement('div');
    for(const layer of line.split('\r')){
      if(!layer)continue;
      const span=document.createElement('span');
      span.textContent=layer;
      row.append(span);
    }
    paper.append(row);
  }
  return paper;
}
function show(n){
  page=n;
  $('#window').replaceChildren(sheet(pages[n]??''));
  $('#window').scrollTo(0,0);
  $('#page').textContent=pages.length?'Page '+(n+1)+' of '+pages.length:'No file selected';
  $('#prev').disabled=n===0;
  $('#next').disabled=n+1>=pages.length;
  $('#print').disabled=$('#raw').disabled=!pages.length;
}
function select(){
  pages=(catalogue.get(files.value)??'').split('\f');
  if(!pages[0].trim())pages.shift();
  while(pages.length&&!pages.at(-1).trim())pages.pop();
  show(0);
}
files.onchange=select;
$('#prev').onclick=()=>show(page-1);
$('#next').onclick=()=>show(page+1);
$('#print').onclick=()=>{
  $('#all').replaceChildren(...pages.map(sheet));
  window.print();
};
window.onafterprint=()=>$('#all').replaceChildren();
function download(name,text){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}));
  link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
$('#raw').onclick=()=>download(files.value+'.txt',catalogue.get(files.value));
$('#save').onclick=()=>download('layout-disc.json',disc);
function controls(status){
  $('#state').textContent=status;
  const locked=busy||phase!=='command';
  input.disabled=$('form button').disabled=busy||!phase;
  $('#save').disabled=locked||!disc;
  for(const id of ['edit','manual','guide'])$('#'+id).disabled=locked||!!input.value;
}
function append(s){
  log.textContent=(log.textContent+s).slice(-140000);
  log.scrollTop=log.scrollHeight;
}
function fail(reason){
  clearInterval(timer);
  queue=[];phase=null;busy=false;
  append(String(reason)+'\n');
  controls('Stopped · restart to retry');
}
function send(line){
  if(busy||!phase)return;
  if(!/^[\t -~]{0,767}$/.test(line)){controls('Use ASCII input');return;}
  append(prompt.textContent+' '+line+'\n');
  input.value=prompt.textContent='';
  dirty=busy=true;
  controls('Running…');
  const start=Date.now();
  timer=setInterval(()=>controls('Running · '+Math.floor((Date.now()-start)/1000)+' s'),1000);
  worker.postMessage({line});
}
function receive({data:r}){
  clearInterval(timer);
  if(r.error)return fail(r.error);
  busy=false;
  phase=r.phase;
  prompt.textContent=r.prompt;
  if(r.reply)append(r.reply+(r.reply.endsWith('\n')?'':'\n'));
  if(r.disc){
    disc=r.disc;
    const previous=files.value;
    const saved=r.reply.match(/^([A-Z0-9]+) saved$/)?.[1];
    catalogue=new Map(r.texts.map(([name,data])=>[name,data.slice(1)]));
    files.replaceChildren(...Array.from(catalogue.keys(),k=>new Option(k,k)));
    for(const k of [saved,previous,'GUIDE','MANUAL','DOC','SAMPLE']){
      if(catalogue.has(k)){files.value=k;break;}
    }
    select();
  }
  if(queue.length){
    const [next,expected,answer]=queue.shift();
    if(phase===expected&&(!answer||r.reply===answer))return send(next);
    queue=[];
    append('Sequence paused. Check the guest response.\n');
  }
  controls(phase==='command'?'Ready':phase==='ecce'?'ECCE':'Awaiting input');
  input.focus({preventScroll:true});
}
function boot(saved){
  worker?.terminate();
  clearInterval(timer);
  queue=[];busy=true;phase=null;dirty=false;disc=null;
  log.textContent=input.value=prompt.textContent='';
  catalogue.clear();files.replaceChildren();select();
  controls('Booting…');
  worker=new Worker('./layout-worker.js',{type:'module'});
  worker.onmessage=receive;
  worker.onerror=e=>fail(e.message||'Worker failed');
  worker.postMessage({boot:true,disc:saved});
}
function unused(base){
  let key=base;
  for(let n=2;catalogue.has(key);n++)key=base+n;
  return key;
}
$('#edit').onclick=()=>{
  const copy=unused('COPY');
  queue=[['I/HELLO /','ecce'],['%C','ecce'],['LAYOUT('+copy+'/'+unused('DOC')+')','command',copy+' saved']];
  send('E(SAMPLE/'+copy+')');
};
$('#manual').onclick=()=>send('LAYOUT(HLAYDCLS/'+unused('MANUAL')+')');
$('#guide').onclick=()=>send('LAYOUT(ARTHMANS/'+unused('GUIDE')+')');
$('form').onsubmit=e=>{e.preventDefault();send(input.value);};
input.oninput=()=>controls('Awaiting input');
const replace=()=>!dirty||confirm('Discard unsaved changes and restart?');
$('#reset').onclick=()=>{if(replace())boot();};
$('#open').onclick=()=>$('#disc').click();
$('#disc').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';
  if(!f||!replace())return;
  if(f.size>16000000){append('Disc too large.\n');return;}
  boot(await f.text());
};
boot();
