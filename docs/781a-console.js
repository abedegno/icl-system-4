import url from './781a/console-url.js';
const el=s=>document.querySelector(s),status=el('#status'),both=el('#both'),step=el('#step');
const cold=!!el('#ipl');
const examples=['GUEST1',...(cold?['DEMO']:[]),'EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)'];
const fresh=new URLSearchParams(location.search).has('fresh');
const query=new URLSearchParams(location.search);
if(cold&&query.has('recover')&&!/^[a-f0-9-]{36}$/.test(query.get('recover'))){
  query.set('recover',crypto.randomUUID());
  history.replaceState(null,'','?'+query);
}
const tariff=cold&&['1972','1976'].includes(query.get('six'))?Number(query.get('six')):0;
const dayPack=tariff&&query.has('day');
if(tariff){
  el('#loginHelp').textContent='Sign on as GUEST1 to GUEST6 using DEMO. Use either terminal. Each tariff has its own local discs. Never enter a real password.';
  el('#tariff').hidden=el('#charges').hidden=false;
  el('#bands').hidden=tariff!==1972;
  el('#slots').textContent='Eight';
  el('#traceKey').textContent='1–6 = owners · D = DEMONS · Latest at right';
  el('#rates').textContent=tariff===1972?'1972 tariff · Deferred jobs wait for a rate of 0.8 or less. Day selects noon and Night selects 22:00.':'1976 tariff · Use PROJECT(A9) to assign subsequent charges. LOW discounts computing to one third.';
  if(tariff===1972)el('#shiftHelp').textContent='The 1972 rates apply at 00:00, 08:00, 10:00 and 18:00. This trial uses the later command file syntax.';
  if(dayPack){
    el('#traceKey').textContent='1–6 = owners · D = DEMONS · B = reader · Latest at right';
    el('#loginHelp').textContent='Working-day reconstruction. Sign on as GUEST1 to GUEST6 with DEMO. Separate local discs for each tariff. Use demonstration data only.';
  }else for(const e of document.querySelectorAll('.decks'))e.hidden=true;
}
const installation=dayPack&&query.has('installation');
if(installation)el('#loginHelp').textContent='Experimental 4/75 installation. Sign on as GUEST1 and GUEST4 with DEMO. Discs are local to this browser. Use demonstration data only.';
const coldURL='./781a/cold-worker.js?v=installation1'+(installation?'&installation':'')+(dayPack?'&day':'')+(tariff?'&six='+tariff:'')+(query.has('overnight')?'&overnight':'')+(query.has('batch')?'&batch':'')+(query.has('operator')?'&operator':'')+(query.has('volumes')?'&volumes':'')+(query.has('files')?'&files':'')+(query.has('executives')?'&executives':'')+(fresh?'&fresh':'')+
  (query.has('recover')?'&recover='+query.get('recover'):'');
const worker=new Worker(new URL(cold?coldURL:url,import.meta.url),{type:'module'});
const operators=[...document.querySelectorAll('[data-op]')];
const devices=[...document.querySelectorAll('[data-unit]')];
let night=false;
if(cold){
  const clock=el('#autoShift');
  const hour=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',hourCycle:'h23'});
  const check=()=>{
    if(!clock.checked||status.textContent!=='P2 idle'||el('[data-unit=night]').disabled)return;
    const h=Number(hour.format(new Date())),now=h>=21||h<9;
    if(tariff===1972)return send(-2,null,{action:'tick',hour:h});
    if(now!==night)send(-2,null,{action:now?'night':'day'});
  };
  clock.onchange=check;
  setInterval(check,tariff===1972?60000:15000);
  if(tariff)setInterval(()=>{
    if(status.textContent==='P2 idle'&&!el('[data-unit=night]').disabled&&!(tariff===1972&&clock.checked))send(-2,null,{action:'tick'});
  },60000);
}
for(const button of devices)button.onclick=async()=>{
  const action=button.dataset.unit;
  const batch={action};
  if(action==='tick'){
    batch.hour=Number(button.dataset.hour);
    el('#autoShift').checked=false;
  }
  if(action==="night"||action==="day")el("#autoShift").checked=false;
  if(action==='read')batch.text=el('#cards').value;
  if(action==='tape'){
    const file=el('#pt').files[0];
    if(!file||file.size>65536){
      el('#receipt').textContent='Choose an ISO tape up to 64 KiB';
      return;
    }
    batch.action='read';
    batch.bytes=new Uint8Array(await file.arrayBuffer());
    if(button.disabled)return;
  }
  const together=['read','start','night'].includes(batch.action)&&el('#withBatch').checked;
  if(together)el('#withBatch').checked=false;
  send(together?-1:-2,null,batch);
};
function displayBatch(b,disabled){
  el('#oldBatch').hidden=!!b;
  el('#oldOwner').hidden=!!b?.extended;
  el('#owners').hidden=!b?.extended;
  if(b&&el('#batch').hidden&&(tariff||query.has('batch')||query.has('overnight')))el('#batch').open=true;
  el('#batch').hidden=!b;
  if(!b)return;
  night=b.night;
  const ready=b.jobs.find(j=>j.state===3);
  el('[data-unit=punch]').textContent=ready?.device==='.CP'?'Punch cards':ready?.device==='.PP'?'Punch paper tape':'Punch SYSIN';
  el('#shift').textContent=(b.night?'Night':'Day')+' shift · '+(b.held?'held':'running')+' · printer '+(b.offline?'offline':'online');
  el('#queue').textContent=b.jobs.map(j=>j.serial+'  '+j.name+'  '+['','Waiting','Running','Output RC '+j.rc,'Low','NOW','Standard','Low'][j.state]+'  '+(j.device||'Deck')+'  '+j.title).join('\n')||'Queue empty';
  if(b.accounts){
    if(b.rate)el('#shift').textContent='1972 · R = '+(b.rate/10).toFixed(1)+(b.held?' · held':' · running');
    el('#journal').textContent=b.accounts.slice().reverse().map(r=>{
      const job=r.serial?'job '+r.serial:'terminal';
      const what=r.kind===4?'reader   '+r.units+' records incl. output':r.kind===3?'storage  '+r.turns+' cherished  '+r.units+' ordinary':r.kind===2?'output   '+r.units+' records':job.padEnd(8)+' '+(r.ticks/131072).toFixed(3)+'s CPU  '+r.turns+' PT  '+r.seconds+'s CT';
      return 'GUEST'+r.owner+'  '+(r.project||'  ')+'  '+(r.cost/1000).toFixed(3).padStart(8)+'p  '+what+(r.priority===7?' LOW':'');
    }).join('\n')||'No charges recorded';
  }
  if(b.error||b.reply||b.dispatches!==undefined||b.ownerRuns?.length)
    el('#receipt').textContent=[b.error||b.reply,b.ownerRuns?.length?'Background IMP in '+new Intl.ListFormat('en-GB').format(b.ownerRuns.sort().map(n=>'GUEST'+n)):'',b.peak?'Peak IMP entry references '+b.peak:'',b.dispatches?b.dispatches+' batch compiler dispatches':'',b.frame?'Three processes sharing IMP frame '+b.frame:'',b.glas?'Private GLA frames '+b.glas.join(', '):''].filter(Boolean).join(' · ');
  if(b.listing){
    el('#listing').hidden=false;
    el('#listing').textContent=b.listing.replaceAll('\f','\n────────  New page  ────────\n');
  }
  if(b.tape||b.cards){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([b.cards||b.tape],{type:'application/octet-stream'}));
    a.download=b.cards?'OUTPUT.cards':ready?.device==='.PP'?'OUTPUT.pt':'SYSIN.pt';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  for(const button of devices){
    const action=button.dataset.unit;
    button.hidden=(tariff&&!dayPack&&action==='cancel')||(action==='offline'&&b.offline)||(action==='online'&&!b.offline);
    button.disabled=disabled||(['print','punch','release'].includes(action)&&!b.jobs.some(j=>j.state===3))
      ||(action==='print'&&['.CP','.PP'].includes(ready?.device))
      ||(action==='punch'&&ready?.device==='.LP')
      ||(action==='cancel'&&!b.jobs.some(j=>[1,4].includes(j.state)));
  }
}
function lock(){
  for(const button of devices)button.disabled=true;
  both.disabled=step.disabled=true;
  if(cold)el('#shutdown').disabled=el('#shelf button').disabled=true;
  for(const button of operators)button.disabled=true;
  for(const {input,find} of panels)input.disabled=find('button').disabled=true;
  status.textContent='P2 running';
}
function operate(op){
  if(op==='WEEKLY'||op==='DAILY'){
    if(status.textContent==='P2 running'){
      for(const button of operators)button.disabled=true;
      worker.postMessage({interruptBackup:op});
      return;
    }
    const together=el('#withUsers').checked;
    el('#withUsers').checked=false;
    el('#typewriter').textContent+='> '+op+'\n';
    return send(together?-1:-2,op);
  }
  lock();
  el('#typewriter').textContent+='> '+op+'\n';
  worker.postMessage({operator:op});
}
for(const button of operators)button.onclick=()=>operate(button.dataset.op);
if(cold)el('#shelf').onsubmit=async event=>{
  event.preventDefault();
  const files=[...el('#shelf input').files];
  if(files.reduce((n,f)=>n+f.size,0)>64*1024*1024){
    el('#typewriter').textContent+='Select up to 64 MiB per mount\n';
    return;
  }
  lock();
  worker.postMessage({archiveFiles:await Promise.all(files.map(async f=>({
    name:f.name,bytes:new Uint8Array(await f.arrayBuffer())
  })))});
};
let modern=false;
const notice=el('#notice');
if(notice)notice.onsubmit=e=>{
  e.preventDefault();
  const input=notice.querySelector('input');
  if(!/^[ -~]{1,63}$/.test(input.value))return;
  worker.postMessage({notice:input.value});
  input.value='';
};
let next=0,focus=-1;
const reelURLs=[];
let archiveShelf=[],activeRequest='';
function mountPanel(request){
  el('#deck').hidden=!request;
  if(!request){activeRequest='';return;}
  const key=[request.q,request.serial,request.chapter].join('-');
  if(activeRequest===key)return;
  activeRequest=key;
  const name=['MANAGR','ENGINR'][request.q];
  el('#request').textContent='Mount '+name+' '+request.serial+' · chapter '+request.chapter+
    '. Both terminals remain available while the request waits.';
  const select=el('#reel');
  select.replaceChildren();
  archiveShelf.forEach((a,i)=>{
    const option=new Option(a.name+' · '+a.serial,String(i));
    select.add(option);
    if(a.q===request.q&&a.serial===request.serial&&!a.copy)option.selected=true;
  });
  el('#loadReel').disabled=!archiveShelf.length;
}
function answer(reel){
  el('#deck').hidden=true;
  if(status.textContent!=='P2 running')lock();
  worker.postMessage({mountReply:reel});
}
if(cold){
  el('#loadReel').onclick=()=>answer(Number(el('#reel').value));
  el('#refuse').onclick=()=>answer(-1);
}
function showReels(tapes){
  archiveShelf=tapes.filter(t=>t.mode==='ARCHIVE');
  activeRequest='';
  for(const url of reelURLs)URL.revokeObjectURL(url);
  reelURLs.length=0;
  const list=el('#reels');
  list.replaceChildren();
  for(const tape of tapes){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([tape.bytes],{type:'application/octet-stream'}));
    reelURLs.push(a.href);
    a.download=tape.name+'-'+tape.serial+'-'+tape.mode+'.tap';
    a.textContent=tape.name+' · '+tape.serial+' '+tape.mode+(tape.chapters===undefined?'':' · '+tape.chapters+' files');
    list.append(a);
  }
}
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
let availableStation=-1,submitted=0;
function send(i,backup,batch){
  const lines=panels.map(({input},n)=>i===-1||i===n?input.value:null);
  if(lines.some(s=>s!==null&&/[^ -~]/.test(s))){
    status.textContent='Use printable ASCII';
    return;
  }
  const independent=installation&&i>=0&&!backup&&!batch;
  const other=independent&&status.textContent==='P2 idle'&&!panels[1-i].input.disabled?1-i:-1;
  availableStation=other;
  focus=i;
  lock();
  panels.forEach(({input,paper,find},n)=>{
    input.disabled=find('button').disabled=true;
    if(lines[n]===null)return;
    paper.textContent+=(input.type==='password'?'':lines[n])+'\n';
    paper.scrollTop=paper.scrollHeight;
    input.value=input.placeholder='';
    find('small').textContent='Running';
  });
  status.textContent='P2 running';
  if(independent){
    worker.postMessage({station:i,line:lines[i],ticket:++submitted});
    return;
  }
  worker.postMessage(batch?{batch,lines}:backup?{backup,lines}:lines);
}
worker.onerror=e=>{status.textContent=e.message||'Cannot start worker';};
worker.onmessage=({data})=>{
  if(data.filesBlank){
    lock();
    el('#fileRecovery').hidden=false;
    status.textContent='Mount backup tapes';
    el('#fileRecovery form').onsubmit=async event=>{
      event.preventDefault();
      const files=[...el('#fileReels').files];
      if(files.reduce((n,f)=>n+f.size,0)>64*1024*1024){
        status.textContent='Select up to 64 MiB';
        return;
      }
      el('#fileRecovery button').disabled=true;
      status.textContent='Reading backup tapes…';
      worker.postMessage({files:await Promise.all(files.map(async f=>({
        name:f.name,bytes:new Uint8Array(await f.arrayBuffer())
      })))});
    };
    return;
  }
  if(data.blank){
    lock();
    el('#mount').hidden=false;
    el('#mount form').onsubmit=async event=>{
      event.preventDefault();
      const file=el('#dumpReel').files[0],boot=el('#bootReel').files[0];
      if(!file||file.size>64*1024*1024||boot?.size>64*1024*1024){
        status.textContent='Select a tape of up to 64 MiB';
        return;
      }
      el('#mount button').disabled=true;
      status.textContent='Loading MAGIPLS…';
      worker.postMessage({tape:new Uint8Array(await file.arrayBuffer()),
        boot:boot?new Uint8Array(await boot.arrayBuffer()):null});
    };
    status.textContent='Mount dump tape';
    return;
  }
  if(data.reel){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([data.reel],{type:'application/octet-stream'}));
    a.download=data.rescue?'EMAS-781A-IPL.tap':'EMAS-781A.tap';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  if(data.progress){
    if(installation&&availableStation>=0&&data.ticket===submitted){
      const p=panels[availableStation];
      p.input.disabled=p.find('button').disabled=false;
    }
    if(cold){
      mountPanel(data.request);
      el('[data-op=WEEKLY]').disabled=!data.available;
      el('[data-op=DAILY]').disabled=!data.available||!data.daily;
      el('#withUsers').disabled=true;
    }
    status.textContent='P2 running';
    el('#meter').textContent=data.progress.toLocaleString('en-GB')+' instructions · '+data.messages+' operator messages delivered';
    return;
  }
  if(data.notice){
    el('#typewriter').textContent+=data.notice+'\n';
    return;
  }
  if(data.stop){status.textContent=data.stop;if(cold)el('#fileRecovery button').disabled=el('#mount button').disabled=false;return;}
  if(cold){
    modern=data.modern;
    displayBatch(data.batch,!!(data.phase||data.request||data.closed));
    el('#fileRecovery').hidden=true;
    el('#shelf button').disabled=false;
    el('#volumes').hidden=!data.volumes;
    el('#oldVolumes').hidden=!!data.volumes;
    el('[data-op=COPY]').textContent='Use archive copy '+(data.copy?'A':'B');
    el("#withUsers").disabled=false;
    el('#executives').hidden=!data.executives;
    el('#oldExecutive').hidden=!!data.executives;
    if(data.tapes)showReels(data.tapes);
    mountPanel(data.request);
    el('#legacy').hidden=!!data.manual;
    el('[data-op=COPY]').hidden=!!data.manual;
    el('#instructions').hidden=!data.manual;
    if(data.manual){
      el('#channel').textContent='Next archive period '+data.nextDate+' · '+data.interrupts+' tape interrupts since IPL';
      el('#paper').textContent=data.paper.map((s,i)=>s?'GUEST'+(1+(i>>1))+(i%2?' · FINDFILE':' · ARCHIVE')+'\n'+s:'').filter(Boolean).join('\n')||'No output yet';
    }
    if(data.report)el('#backupReport').textContent=data.report;
    el('#mount').hidden=true;
    el('#tapeOps').hidden=!data.tapeOps;
    el('#control').hidden=!!tariff||!modern;
    el('#older').hidden=modern;
    const stages=['Idle','Runtime','Supervisor','Director','DEMONS','BASEFILE','Pack ready','IMP 9/18','ASSS and PERM'];
    notice.querySelector('button').disabled=!data.bootstrap||data.closed;
    el('[data-op=REBUILD]').hidden=!data.bootstrap;
    el('#unit').textContent='RDU '+data.pack+' · '+(data.phase>0&&data.phase!==6?'Next · ':'')+stages[data.phase];
    if(data.reply)el('#typewriter').textContent+=data.reply+'\n';
    if(data.closed){
      powerOff(data.closed===2?' · discs exchanged':' · disc saved');
      return;
    }
    for(const button of operators)button.disabled=(!!data.request&&['BUILD','REBUILD','CHANGE','MIGRATE','DUMP'].includes(button.dataset.op))||(button.dataset.op==='CHANGE'&&data.phase!==6)||(['DUMP','WEEKLY','DAILY','MIGRATE'].includes(button.dataset.op)&&data.phase!==0)||(button.dataset.op==='DAILY'&&!data.canIncrement);
  }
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
  el('#meter').textContent='P2 · '+(data.total??data.pair.reduce((a,s)=>a+s.ticks,0))+' user ticks · Disc revision '+data.revision;
  if(data.boot){
    el('#ipl').textContent=(data.boot.existing?'Mounted saved media':'Installed system media')+
      ' · '+data.boot.steps.toLocaleString('en-GB')+' instructions to the first wait';
    el('#load').textContent=data.boot.loads.map(x=>x.title+'  '+x.detail).join('\n');
  }
  if(data.frames){
    const [frame,g1,g2]=data.frames;
    el('#proof').textContent='Shared BASEFILE frame '+frame+' · private GLA frames '+g1+' and '+g2;
  }
  if(cold)el('#shutdown').disabled=!!data.request||data.detached||data.pair.some(x=>x.attached||x.password);
  if(data.proof){
    const [a,b]=data.proof;
    el('#proof').textContent='Last shared IMP entry frame '+a.frame+' · key '+a.key+' · private GLA frames '+a.gla+' and '+b.gla;
  }
  availableStation=-1;
  if(data.ticket&&data.ticket<submitted){lock();return;}
  status.textContent='P2 idle';
  if(focus>=0)panels[focus].input.focus({preventScroll:true});
};
step.onclick=()=>{
  const line=examples[next++];
  panels[0].input.value=line;
  panels[1].input.value=line.replace('GUEST1','GUEST2').replace('42','55');
  step.disabled=true;
};
both.onclick=()=>send(-1);
el('#reset').onclick=()=>location.reload();
if(cold)el('#shutdown').onclick=()=>modern&&!tariff?operate('CLOSE'):powerOff(' · disc saved');
function powerOff(suffix){
  lock();
  worker.terminate();
  step.disabled=both.disabled=el('#shutdown').disabled=true;
  for(const {find,input} of panels)input.disabled=find('button').disabled=true;
  status.textContent='Power off'+suffix;
};
worker.postMessage(null);
