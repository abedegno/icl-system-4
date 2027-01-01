import url from './781a/console-url.js';
const el=s=>document.querySelector(s),status=el('#status'),both=el('#both'),step=el('#step');
const examples=['GUEST1','EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)'];
const worker=new Worker(new URL(url,import.meta.url),{type:'module'});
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
  panels.forEach(({input,paper,find},n)=>{
    input.disabled=find('button').disabled=true;
    if(lines[n]===null)return;
    paper.textContent+=lines[n]+'\n';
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
    if(id===2)block.className='second';
    return block;
  }));
  el('#meter').textContent='P2 · '+data.pair.reduce((a,s)=>a+s.ticks,0)+' user ticks · Disc revision '+data.revision;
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
worker.postMessage(null);
