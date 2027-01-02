const el=id=>document.getElementById(id);
let worker,busy=true;
const consoles=Array.from({length:6},(_,i)=>{
 const node=document.createElement('section');
 node.innerHTML='<h2>Station '+(i+1)+'<small>Idle</small></h2><pre tabindex="0"></pre><form><input maxlength="120" autocomplete="off" aria-label="Station '+(i+1)+' command"><button>Send</button></form>';
 el('stations').append(node);
 const input=node.querySelector('input'),out=node.querySelector('pre'),state=node.querySelector('small');
 node.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  if(!busy)send({commands:consoles.map((_,j)=>i===j?input.value:null)});
 };
 return {input,out,state};
});
function status(s){el('status').textContent=s}
function lock(value){
 busy=value;
 document.querySelectorAll('button:not(#reset)').forEach(b=>b.disabled=value);
}
function send(message){
 if(message.commands){
  if(message.commands.some(x=>x!=null&&!/^[ -~]{0,120}$/.test(x)))return status('Use printable ASCII');
  message.commands.forEach((x,i)=>{if(x!=null)consoles[i].input.value=''});
 }
 lock(true);status('P2 running');worker.postMessage(message);
}
function start(){
 worker?.terminate();
 consoles.forEach(c=>{c.input.value='';c.out.textContent=''});
 worker=new Worker(new URL('./cohort-worker.js',import.meta.url),{type:'module'});
 worker.onerror=e=>status(e.message||'Worker failed');
 worker.onmessage=({data:d})=>{
  if(d.error){status(d.error+' · Reset to restart');return}
  if(d.done){
   lock(false);el('login').disabled=!d.empty;el('demo').disabled=!d.ready;
   status(d.demo?'Six results verified':'P2 idle');return;
  }
  status(d.label);
  for(const key of ['active','waiting','dispatch','refs'])el(key).textContent=d[key];
  el('frames').textContent=d.frames+' / 201';el('core').value=d.frames;
  consoles.forEach(({out,state,input},i)=>{
   input.type=d.password[i]?'password':'text';
   state.textContent=['Idle','Waiting','Fault return','Runnable','Penalised','Suspended'][d.state[i]];
   if(!d.lines?.[i])return;
   out.textContent=(out.textContent+d.lines[i]).slice(-12000);out.scrollTop=out.scrollHeight;
  });
 };
 send({boot:true});
}
el('reset').onclick=start;
el('boot').onclick=()=>{consoles.forEach(c=>c.out.textContent='');send({boot:true})};
el('login').onclick=()=>send({login:true});
el('demo').onclick=()=>send({demo:true});
el('send').onclick=()=>send({commands:consoles.map(c=>c.input.value||null)});
start();
