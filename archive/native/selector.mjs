// Adams fig 5.1, trial only. Inter-drum arbitration by oldest outstanding
// request is a local choice. No controller phase is consulted to build a chain.
import {Drums as Device} from '../../docs/781a/drums.js';
const turn=20000000,slot=turn/4;
export class Drums extends Device {
 chain=[];
 select(){
  if(!this.pending.length)return;
  if(!this.chain.length){
   const device=this.pending[0].drum;
   const queues=Array.from({length:4},()=>[]);
   for(const r of this.pending)if(r.drum===device)queues[r.sector].push(r);
   for(const q of queues)q.sort((a,b)=>a.priority-b.priority);
   for(let pass=0;pass<2;pass++)for(const q of queues)if(q.length)this.chain.push(q.shift());
  }
  const r=this.chain.shift();
  this.pending.splice(this.pending.indexOf(r),1);
  const delay=((r.sector*slot-this.phases[r.drum]-this.now)%turn+turn)%turn;
  const begin=this.now+delay;
  this.active={...r,begin,end:begin+slot};
 }
}
