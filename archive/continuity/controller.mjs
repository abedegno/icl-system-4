// Isolated sensitivity experiment. Times are integer nanoseconds.
// Adams fig 5.1 shows the queued order and the two passes. The priority
// order is from his simulator. Same-priority FIFO is a trial assumption.
import {Drums} from '../781a/drums.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const slot=5000000,turn=slot*4;
const priority='X+o';
function build(input){
 const queues=Array.from({length:4},()=>[]);
 for(const req of input){
  assert.ok(Number.isInteger(req.sector)&&queues[req.sector]);
  assert.ok([...priority].includes(req.kind));
  queues[req.sector].push(req);
 }
 for(const q of queues)q.sort((a,b)=>priority.indexOf(a.kind)-priority.indexOf(b.kind));
 const chain=Array.from({length:8},(_,i)=>queues[i%4].shift());
 return {chain,queues};
}
// Phase is supplied externally. Never look ahead to choose a sector.
// A late command waiting one revolution is a hypothesis, not a measured delay.
function execute(chain,payload,latency,command,change){
 for(const n of [latency,command,change,payload])assert.ok(Number.isSafeInteger(n)&&n>=0);
 assert.ok(latency<=turn&&payload>0&&payload<=slot);
 let free=0,last,delay=0;
 const trace=[];
 for(const [i,req] of chain.entries()){
  if(!req)continue;
  const ready=last?free+command+(last.track===req.track?0:change):0;
  const window=latency+i*slot+delay;
  const missed=Math.max(0,Math.ceil((ready-window)/turn));
  delay+=missed*turn;
  const start=window+missed*turn;
  free=start+payload;
  trace.push({start,free,missed});
  last=req;
 }
 return trace;
}
const fig=['XX+oo','+ooo','XX+++','+oo'];
const {chain,queues}=build(fig.flatMap((q,sector)=>[...q].map((kind,track)=>({kind,sector,track}))));
const symbols=q=>q.map(x=>x.kind).join('');
assert.equal(symbols(chain),'X+X+XoXo');
assert.deepEqual(queues.map(symbols),['+oo','oo','+++','o']);
const work=build([...'o+X'].map(kind=>({sector:0,track:0,kind})));
assert.equal(symbols(work.chain.filter(Boolean)),'X+');
assert.equal(symbols(work.queues[0]),'o');
for(const k of [1000,1024]){
 const payload=Math.ceil(4096e9/(860*k)),gap=slot-payload;
 const pair=(sector,track)=>build([{sector:0,track:0,kind:'X'},{sector,track,kind:'+'}]).chain;
 const test=(sector,track,cost)=>execute(pair(sector,track),payload,10000000,50000,cost)[1];
 assert.equal(test(1,1,gap-50000).start,15000000);
 assert.equal(test(1,1,gap-49999).start,35000000);
 assert.equal(test(1,0,gap-49999).start,15000000);
 assert.equal(test(2,1,gap-49999).start,20000000);
 assert.equal(execute(work.chain,payload,0,0,0)[1].start,turn);
 console.log({k,payload,gap});
}
for(const line of readFileSync('archive/fidelity/results/timing.jsonl','utf8').trim().split('\n')){
 const {owners,bounded,workload,mode,ns,busy,model,forced,idle,residual}=JSON.parse(line);
 assert.equal(ns.reduce((a,b)=>a+b),busy);
 assert.equal(model-busy-forced-idle,residual);
 assert.equal(owners.reduce((a,b)=>a+b),ns[1]);
 assert.ok(ns[1]/busy<0.85);
 console.log(bounded,workload,mode,'P1 owners 1-6, other P1, P2 ns',owners.slice(1,7).reduce((a,b)=>a+b),ns[1]-owners.slice(1,7).reduce((a,b)=>a+b),ns[2],'P1 / busy %',(100*ns[1]/busy).toFixed(2));
}
// Independently exercise the existing selector. An issued write is not
// pre-empted by a later demand. The next opportunity has all three classes.
const d=new Drums([0]),done=[];
for(const [site,kind] of [[1,'write'],[2,'write'],[6,'prepage'],[10,'demand']]){
 d.request(site,kind,()=>done.push(site));
}
d.advance(slot-1);
assert.deepEqual(done,[]);
assert.equal(d.active.site,1);
d.advance(1);
assert.deepEqual(done,[1]);
assert.equal(d.active.site,10);
d.advance(2*turn+slot);
assert.deepEqual(done,[1,10,6,2]);
assert.deepEqual(d.history.map(e=>e.end),[slot,2*slot,6*slot,10*slot]);
console.log('Selector completions',done);
