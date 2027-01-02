const el=id=>document.getElementById(id);
const reboot=el("reboot");
let request=0,weeklyRequired=false,mounted=false,passes=0,live=false,waiting=[],ready=false,tape=false,worker,selected,logs,buttons,busy,mode;
const map=Array.from({length:256},(_,i)=>{
 const node=document.createElement('i');node.title='Frame '+i;el('map').append(node);return node;
});
const label=i=>'USER'+String(i+1).padStart(2,'0');
function render(){
 el('name').textContent=label(selected);
 const screen=el('screen');
 screen.textContent=logs[selected];screen.scrollTop=screen.scrollHeight;
 const input=el('line');
 input.type=mode[selected]==='password'?'password':'text';
 input.disabled=el('send').disabled=(busy&&(!live||waiting.includes(selected)))||['object','off'].includes(mode[selected]);
 if(reboot){
  for(const id of ['status','open','close'])el(id).disabled=busy;
  el('migrate').disabled=mounted||busy;
  el('mountA').disabled=el('mountB').disabled=!request||mounted||(busy&&!live);
  reboot.disabled=el('dump').disabled=busy;
  el('weekly').disabled=mounted||(busy&&!live);
  el('daily').disabled=el('weekly').disabled||!passes||weeklyRequired;
  el('replay').disabled=busy||!passes;
  el('night').disabled=busy&&!live;
  el('spare').disabled=busy||!ready;
  el('restore').disabled=busy||!tape;
 }
 el('login').disabled=busy||!mode.every(x=>x==='name');
 el('compile').disabled=busy||!mode.every(x=>x==='ready');
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===selected));
}
function send(data){live=false;busy=true;el('phase').textContent='Running…';render();worker.postMessage(data)}
function fail(text){busy=true;el('phase').textContent=text+' · Restart to remount saved media';render()}
function start(blank=false){
 live=false;waiting=[];ready=tape=false;passes=0;mounted=false;
 worker?.terminate();
 const count=Number(el('size').value);
 selected=0;logs=Array(count).fill('');mode=Array(count).fill('name');
 el('phase').textContent='Preparing the guest…';el('line').value='';
 el('stations').replaceChildren();
 buttons=logs.map((_,i)=>{
  const button=document.createElement('button');
  button.append(String(i+1).padStart(2,'0'),document.createElement('small'));
  button.title=label(i);button.onclick=()=>{selected=i;el('line').value='';render()};
  el('stations').append(button);return button;
 });
 worker=new Worker(new URL(reboot?'./boot55-worker.js':'./scale-worker.js',import.meta.url),{type:'module'});
 worker.onerror=e=>fail(e.message||'Worker failed');
 worker.onmessage=({data:d})=>{
  if(d.clock!=null){el('clock').textContent=d.clock;return}
  if(d.error)return fail(d.error);
  el('phase').textContent=d.phase;mode=d.mode;
  if(d.done)busy=false;
  if(reboot){
   weeklyRequired=d.weeklyRequired;mounted=d.mounted;passes=d.passes;live=d.live;waiting=d.waiting;ready=d.ready;tape=d.tape;
   request=d.request;
   el('mount').textContent=request?'Mount tape '+request+' for '+label(d.owner-1):'No outstanding mount';
   el('pairs').textContent=d.pairs;
   el('tools').textContent=d.runtime?'Compiler and runtime rebuilt':d.compiler?'Compiler rebuilt':'Mounted tools';
   el('revision').textContent=d.revision;
   el('fast').textContent=d.fast;
  }
  for(const key of ['locked','turns','chains'])el(key).textContent=d[key];
  el('frames').textContent=d.used+' / 201';
  el('active').textContent=d.states.filter(s=>s>=2).length;
  el('waiting').textContent=d.states.filter(s=>s===1).length;
  el('peak').textContent='Peak MPS '+d.peak;
  d.frames.forEach((value,j)=>map[55+j].className=value);
  buttons.forEach((b,j)=>{
   if(d.lines?.[j])logs[j]=(logs[j]+d.lines[j]).slice(-10000);
   b.classList.toggle('live',d.states[j]>=2);
   b.lastChild.textContent=['','queue','fault','run','penalty','held'][d.states[j]]||mode[j];
  });
  render();
 };
 send({count,blank});
}
if(reboot)for(const id of ['reboot','night','dump','spare','restore','mountA','mountB','weekly','daily','replay']){
 el(id).onclick=()=>send({[id]:true});
}
if(reboot){
 for(const id of ['status','open','close'])el(id).onclick=()=>send({order:id.toUpperCase()});
 el('migrate').onclick=()=>{
  if(confirm('Advance one archive period? Inactive unprotected files can be permanently deleted.'))send({migrate:true});
 };
}
el('size').onchange=()=>start();
el('reset').onclick=()=>{if(!reboot||confirm('Discard this installation, including files and tapes?'))start(!!reboot)};
if(reboot)el('cut').onclick=()=>start();
el('login').onclick=()=>send({login:true});
el('compile').onclick=()=>send({demo:true});
document.querySelector('form').onsubmit=e=>{
 e.preventDefault();
 const text=el('line').value;
 if(el('send').disabled||(!text&&!reboot))return;
 if(!/^[ -~]*$/.test(text)||text.length>el('line').maxLength){el('phase').textContent='Use printable ASCII';return}
 el('line').value='';send({id:selected,text});
};
start();
