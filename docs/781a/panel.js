const el=id=>document.getElementById(id);
const form=document.querySelector('form'),mode=el('mode'),stop=el('stop');
const description=()=>el('description').textContent=mode.value.endsWith('c')?
  'Each copy of IMP 9/18 compiles a different loop. A second machine runs the objects. Each processor requests 42 pages. Larger runs may take a minute.':
  mode.value==='136'?'Synthetic arrivals from Report 7. Each program reads a letter for each command and returns the count and a weighted sum. These are scheduling probes, with no editor or compiler work.':
  'Each program reads a distinct character and returns its length and character code. Each processor requests 16 pages.';
mode.onchange=description;description();
let worker,index;
function finish(message){
  worker?.terminate();worker=null;
  mode.disabled=form.querySelector('button').disabled=false;
  stop.disabled=true;el('status').textContent=message;
}
stop.onclick=()=>finish('Stopped');
form.onsubmit=e=>{
  e.preventDefault();
  if(worker)return;
  index=0;
  for(const id of ['answers','log','summary'])el(id).replaceChildren();
  mode.disabled=form.querySelector('button').disabled=true;
  stop.disabled=false;el('status').textContent='Running';
  worker=new Worker(new URL('./worker-admission.js',import.meta.url),{type:'module'});
  worker.onerror=e=>finish(e.message||'Worker failed');
  worker.onmessage=({data})=>{
    if(data.error||data.done)return finish(data.error||'Verified');
    const {r,stage,outputs}=data;
    const label=document.createElement('label'),bar=document.createElement('meter');
    label.textContent=stage+' · '+r.frames+' / 201 frames';
    bar.max=201;bar.value=r.frames;label.append(bar);el('summary').append(label);
    el('log').textContent+=stage+' · '+r.users+' users\nPeak admitted '+r.peak+' · waiting '+r.waiting+
      '\n'+r.dispatches+' dispatches · '+r.turns+' page turns\n'+r.refills+' refills · '+r.drum+' transfers\n'+
      (r.commands?r.commands+' command events\n':'')+'\n';
    for(const value of outputs)el('answers').textContent+=String(++index).padStart(3)+'   '+value+'\n';
    el('status').textContent=stage+' complete';
  };
  worker.postMessage(mode.value);
};
