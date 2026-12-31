// One selector. Phases in ns are experimental initial conditions.
// No phase reading is exposed to the processor.
const revolution=20000000,windowNs=revolution/4;
export class Drums {
  now=0;
  pending=[];
  history=[];
  constructor(phases=[0,6300000,13700000,18100000]){
    this.phases=phases;
  }
  request(site,kind,complete){
    const drum=(site-1)>>9,sector=(site-1)&3;
    const priority=['demand','prepage','write'].indexOf(kind);
    if(priority<0||site<1||!Number.isInteger(site)||!Number.isFinite(this.phases[drum]))
      throw Error('Invalid drum request');
    this.pending.push({site,drum,sector,kind,priority,complete});
  }
  select(){
    let selected,delay=Infinity;
    for(const r of this.pending){
      const wait=((r.sector*windowNs-this.phases[r.drum]-this.now)%revolution+revolution)%revolution;
      if(wait<delay || (wait===delay && r.priority<selected.priority)){
        selected=r;
        delay=wait;
      }
    }
    if(!selected)return;
    this.pending.splice(this.pending.indexOf(selected),1);
    const begin=this.now+delay;
    this.active={...selected,begin,end:begin+windowNs};
  }
  advance(ns=0){
    const target=this.now+ns;
    for(;;){
      if(!this.active)this.select();
      if(!this.active || this.active.end>target)break;
      const {complete,...event}=this.active;
      this.now=event.end;
      this.active=undefined;
      this.history.push(event);
      complete();
    }
    this.now=target;
  }
  wait(){
    if(!this.active)this.select();
    if(!this.active)throw Error('No outstanding drum request');
    this.advance(this.active.end-this.now);
  }
  drain(){
    while(this.active||this.pending.length)this.wait();
  }
}
