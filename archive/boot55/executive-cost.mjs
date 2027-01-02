// Separate experiment. No backup or batch work in the afternoon scripts.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {start,finish,replay} from '../../docs/781a/boot55-backup.js';
for(const pack of ['extra','executives']){
 const image=readFileSync('build/boot55/'+pack+'/system.bin');
 const rows=[];
 function observe(m,phase){
  const processes=Array.from({length:4},()=>({dispatches:0,peak:0,cats:[],ns:0}));
  let prior=m.cost.virtual,last;
  function close(){
   if(last)last.ns+=m.cost.virtual-prior;
   prior=m.cost.virtual;
  }
  m.observe=p=>{
   close();
   last=processes[(p-72576)/128];
   if(!last)return;
   const c=m.get(p+4);
   if(pack==='executives')assert.ok(c>=2&&c<=4);
   if(last.cats.at(-1)!==c)last.cats.push(c);
   last.peak=Math.max(last.peak,m.get(p+20));
   last.dispatches++;
  };
  return ()=>{close();m.observe=null;rows.push({phase,processes});return processes};
 }
 const m=new Boot55(format(image));
 const end=observe(m,'login');
 m.lines('USER01','USER02');m.lines('DEMO','DEMO');
 assert.ok(end()[0].dispatches);
 for(const line of ['EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','CHERISH(S)'])
  assert.ok(m.lines(line,line.replace('42','55'))[0]);
 const done=observe(m,'weekly');
 start(m,true);
 assert.deepEqual(m.lines('IMP(S,O)','IMP(S,O)').slice(0,2),Array(2).fill('SAVED\nCOMMAND:'));
 const tapes=finish(m);
 const writers=done();
 assert.ok(writers[1].dispatches&&writers[2].dispatches);
 const fresh=new Boot55(format(image));
 const stop=observe(fresh,'restore');
 replay(fresh,tapes);
 assert.ok(stop()[3].dispatches);
 fresh.lines('USER01','USER02');fresh.lines('DEMO','DEMO');
 assert.deepEqual(fresh.lines('LIST(S)','LIST(S)').slice(0,2),[42,55].map(x=>'%BEGIN\nWRITE('+x+',1)\n%ENDOFPROGRAM\nCOMMAND:'));
 console.log(JSON.stringify({pack,rows}));
}
