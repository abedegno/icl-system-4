// Graham Toal's test listing supplies the function. Use Wichmann's
// arguments and check values. Count P1 operations in the application.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
const listing=readFileSync('build/boot55/ack.lis');
assert.equal(createHash('sha256').update(listing).digest('hex'),'4a952c1b77f74fd0d7356771b502528d84c0abf6bfc28d7d760b1ada1da767cb');
const rows=listing.toString('latin1').split('\n').filter(s=>/^ *[0-9]+[ ']   /.test(s)).map(s=>s.slice(10).trim());
assert.equal(rows.length,10);
const m=new Boot55(format(readFileSync('build/boot55/system.bin')));
const send=s=>m.lines(s)[0];
send('USER01');send('DEMO');
for(let i=1;i<=6;i++){
 for(const line of ['EDIT(S)',...rows.slice(1,8),'I=ACKERMANN(3,'+i+')','WRITE(I,1)',rows[9],'.'])assert.match(send(line),/^>|SAVED/);
 assert.match(send('IMP(S,O)'),/SAVED/);
 let steps=0,ns=0,lo=Infinity,hi=0;
 const step=m.cpu.step.bind(m.cpu);
 m.cpu.step=()=>{
  const take=m.cpu.state===1&&m.get(65536+120)===3;
  const before=m.cost.virtual;
  step();
  if(take&&m.cost.virtual>before){
   ns+=m.cost.virtual-before;
   steps++;
   const sp=m.cpu.regs[11];
   lo=Math.min(lo,sp);hi=Math.max(hi,sp);
  }
 };
 const out=send('RUN(O)');
 m.cpu.step=step;
 const value=8*2**i-3;
 assert.equal(out,' '+value+'\nCOMMAND:');
 const calls=(128*4**i-120*2**i+9*i+37)/3;
 console.log(JSON.stringify({i,value,calls,steps,ns,lo,hi,usPerCall:ns/1000/calls,stepsPerCall:steps/calls}));
}
