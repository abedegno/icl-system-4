// Local P2 interface. 0 idle, 1 channel busy, 2 completion, 3 mount wait.
// The simulated clock is the same one used for drum movement.
export class TapeChannel {
  events=[];
  history=[];
  interrupts=0;
  constructor(machine){this.m=machine;}
  submit(unit){
    const m=this.m,drive=unit===2?m.volumeDrive:m.backupDrives?.[unit];
    const ctl=94576+8192*unit,flag=(m.day?56700:55460)+4*unit,op=m.get(ctl)|0;
    if(m.get(flag))throw Error('Outstanding tape request');
    m.set(ctl+4,1);
    if(!drive){m.set(flag,2);return;}
    if(op===-6&&drive.manual){
      this.mount={q:m.get(ctl+8),serial:m.get(ctl+16),chapter:m.get(ctl+60)};
      m.set(flag,3);
      return;
    }
    const deck=drive.other&&m.get(ctl+32)?drive.other:drive;
    const selector=deck.selector;
    const now=m.drums.now;
    // One transfer path. Rewinding occupies the deck but releases the path.
    const bytes=op===-1?deck.records.slice(0,deck.position).reduce((sum,b)=>sum+(b?.length??0),0):
      Math.abs(op)>=80?Math.abs(op):0;
    const duration=1000000+Math.ceil(bytes*1e9/120000);
    const begin=this.events.reduce((t,e)=>e.selector===selector||(op!==-1&&e.op!==-1)?Math.max(t,e.end):t,now);
    this.events.push({unit,flag,drive,op,selector,begin,end:begin+duration,requested:now});
    this.events.sort((a,b)=>a.end-b.end);
    m.set(flag,1);
  }
  respond(reel){
    if(!this.mount)throw Error('No outstanding mount');
    const d=this.m.volumeDrive;
    if(reel)d.loadReel(reel);
    this.m.set(110964,reel?0:1);
    this.m.set(this.m.day?56708:55468,2);
    this.mount=null;
  }
  wait(){
    if(!this.events.length)throw Error('No pending transfer');
    this.m.drums.advance(Math.max(0,this.events[0].end-this.m.drums.now));
    this.complete(false);
  }
  complete(interrupt){
    const {drive,flag,...event}=this.events.shift();
    drive.service();
    this.m.set(flag,2);
    this.history.push({...event,interrupt});
    if(interrupt){
      this.interrupts++;
      this.m.cpu.channelInterrupt();
    }
  }
}
