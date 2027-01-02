import {format,Cohort} from './cohort.js';
let machine;
const all=fn=>Array.from({length:6},(_,i)=>fn(i+1));
const clock=()=>Date.UTC(1974,3,22,15);
let refs,dispatch,seen;
function report(label,lines){
 const m=machine;
 while(seen<m.trace.length){
  const r=m.trace[seen++];
  refs=Math.max(refs,r.compilerRefs);
  dispatch++;
 }
 const state=Array.from({length:11},(_,i)=>m.get(65536+i*2176));
 postMessage({label,lines,refs,dispatch,frames:m.get(41000),active:state.filter(s=>s>=2).length,
   waiting:state.filter(s=>s===1).length,
   state:all(i=>state[m.get(53248+(i-1)*288+272)-1]??0),
   password:all(i=>!!m.get(53248+(i-1)*288+276))});
}
function issue(commands,label){
 const secret=all(i=>!!machine.get(53248+(i-1)*288+276));
 machine.input(commands);
 seen=0;
 for(const _ of machine.slices(150000))report(label);
 report(label,machine.output.map((out,i)=>(commands[i]==null?'':secret[i]?'\n':' '+commands[i]+'\n')+out));
 return machine.output;
}
onmessage=async({data})=>{
 try{
  refs=dispatch=seen=0;
  if(data.boot){
   const media=machine?.media??await fetch('./cohort.bin').then(async r=>{
    if(!r.ok)throw Error('System pack unavailable');
    return format(new Uint8Array(await r.arrayBuffer()));
   });
   machine=new Cohort(media,clock);
   const greeting=machine.output;
   machine.operator('AUTO');
   report('Cold boot',greeting);
  }else if(data.login){
   issue(all(i=>'GUEST'+i),'Account names');
   issue(all(()=>'DEMO'),'Login');
  }else if(data.demo){
   for(const s of ['EDIT(S)','%BEGIN','WRITE(@,1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)']){
    const output=issue(all(i=>s.replace('@',40+i)),s);
    if(s==='RUN(O)'&&!output.every((v,i)=>v===' '+(41+i)+'\nCOMMAND:'))throw Error('Check the six terminal replies');
   }
  }else issue(data.commands,'Guest command');
  const states=all(i=>machine.get(53248+(i-1)*288+272));
  postMessage({done:true,empty:states.every((x,i)=>!x&&!machine.get(53248+i*288+276)),ready:states.every((x,i)=>x===i+1),demo:data.demo});
 }catch(e){postMessage({error:e.message})}
};
