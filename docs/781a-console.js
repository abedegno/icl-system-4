import url from './781a/console-url.js';
const el=s=>document.querySelector(s),status=el('#status'),both=el('#both'),step=el('#step');
const cold=!!el('#ipl');
const examples=['GUEST1',...(cold?['DEMO']:[]),'EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)'];
const worker=new Worker(new URL(cold?'./781a/cold-worker.js':url,import.meta.url),{type:'module'});
let next=0,focus=-1;
const panels=[1,2].map(id=>{
  const root=el('template').content.firstElementChild.cloneNode(true);
  el('.pair').append(root);
  const find=s=>root.querySelector(s),input=find('input'),paper=find('pre');
  find('h2 span').textContent='Terminal '+id;
  input.setAttribute('aria-label','Terminal '+id+' input');
  paper.setAttribute('aria-label','Terminal '+id+' output');
  input.placeholder='GUEST'+id;
  find('form').onsubmit=e=>{e.preventDefault();send(id-1);};
  return {input,paper,find};
});
function send(i){
  const lines=panels.map(({input},n)=>i===-1||i===n?input.value:null);
  if(lines.some(s=>s!==null&&/[^ -~]/.test(s))){
    status.textContent='Use printable ASCII';
    return;
  }
  focus=i;
  both.disabled=step.disabled=true;
  if(cold)el('#shutdown').disabled=true;
  panels.forEach(({input,paper,find},n)=>{
    input.disabled=find('button').disabled=true;
    if(lines[n]===null)return;
    paper.textContent+=(input.type==='password'?'':lines[n])+'\n';
    paper.scrollTop=paper.scrollHeight;
    input.value=input.placeholder='';
    find('small').textContent='Running';
  });
  status.textContent='P2 running';
  worker.postMessage(lines);
}
worker.onerror=e=>{status.textContent=e.message||'Cannot start worker';};
worker.onmessage=({data})=>{
  if(data.stop){status.textContent=data.stop;return;}
  data.pair.forEach((s,i)=>{
    const {input,paper,find}=panels[i];
    paper.textContent+=s.text;
    if(cold){
      input.type=s.password?'password':'text';
      input.placeholder=s.password?'DEMO':s.attached?'':'GUEST'+(i+1);
    }
    paper.scrollTop=paper.scrollHeight;
    find('small').textContent=s.reason===1?'Awaiting input':'Stop '+s.reason;
    find('.counters').textContent='Cat '+s.category+' · '+s.faults+' faults · '+s.dispatches+' dispatches';
    input.disabled=find('button').disabled=s.reason!==1;
  });
  both.disabled=panels.some(p=>p.input.disabled);
  step.disabled=both.disabled||next>=examples.length;
  el('#trace').replaceChildren(...data.trace.map(id=>{
    const block=document.createElement('span');
    block.textContent=id;
    if(id==='D')block.style.backgroundColor='#374757';
    if(id===2)block.className='second';
    return block;
  }));
  el('#meter').textContent='P2 · '+data.pair.reduce((a,s)=>a+s.ticks,0)+' user ticks · Disc revision '+data.revision;
  if(data.boot){
    el('#ipl').textContent=(data.boot.existing?'Mounted saved media':'Installed system media')+
      ' · '+data.boot.steps.toLocaleString('en-GB')+' instructions to the first wait';
    el('#load').textContent=data.boot.loads.map(x=>x.title+'  '+x.detail).join('\n');
  }
  if(data.frames){
    const [frame,g1,g2]=data.frames;
    el('#proof').textContent='Shared BASEFILE frame '+frame+' · private GLA frames '+g1+' and '+g2;
  }
  if(cold)el('#shutdown').disabled=data.pair.some(x=>x.attached||x.password);
  if(data.proof){
    const [a,b]=data.proof;
    el('#proof').textContent='Last shared IMP entry frame '+a.frame+' · key '+a.key+' · private GLA frames '+a.gla+' and '+b.gla;
  }
  status.textContent='P2 idle';
  if(focus!==-1)panels[focus].input.focus({preventScroll:true});
};
step.onclick=()=>{
  const line=examples[next++];
  panels[0].input.value=line;
  panels[1].input.value=line.replace('GUEST1','GUEST2').replace('42','55');
  step.disabled=true;
};
both.onclick=()=>send(-1);
el('#reset').onclick=()=>location.reload();
if(cold)el('#shutdown').onclick=()=>{
  worker.terminate();
  step.disabled=both.disabled=el('#shutdown').disabled=true;
  for(const {find,input} of panels)input.disabled=find('button').disabled=true;
  status.textContent='Power off · disc saved';
};
worker.postMessage(null);
