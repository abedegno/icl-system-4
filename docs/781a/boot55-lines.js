// Single CPU iterator. Yield to the worker event loop between instruction
// batches. New lines enter at a processor return, before the P2 scan.
export class Lines {
  constructor(machine,report){
    this.machine=machine;
    this.report=report;
    this.pending=new Map();
    this.outstanding=new Map();
    this.running=false;
  }
  receive(id,text){
    if(this.pending.has(id)||this.outstanding.has(id))throw Error('Line already waiting');
    this.pending.set(id,text);
  }
  deliver(){
    const m=this.machine;
    if(this.mount){this.mount();this.mount=null}
    if(this.night)m.set(55000,1);
    if(!this.night&&!this.pending.size)return;
    const lines=[];
    for(const [i,text] of this.pending){
      lines[i]=text;
      this.outstanding.set(i,text);
    }
    m.input(lines);
    this.pending.clear();
    this.night=false;
    m.set(55020,1);
  }
  async run(){
    if(this.running)return;
    const m=this.machine;
    this.running=true;
    try{
      do{
        this.deliver();
        m.pollStations=()=>this.deliver();
        for(const steps of m.slices(50000)){
          this.report(steps,false);
          await new Promise(resolve=>setTimeout(resolve,0));
        }
        this.report(0,true);
      }while(this.pending.size||this.night||this.mount);
    }finally{
      this.running=false;
      m.pollStations=null;
    }
  }
}
