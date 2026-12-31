import {System781A,compiler,application} from './system.mjs';

// Two P1 stations. Only P2 assigns frames, rotates histories and dispatches.
// The host loader replaces a sleeping image after P2 retires its drum sites.
export class Stations {
  constructor(sources){
    if(sources.length!==2)throw Error('Expected two sources');
    this.machine=new System781A(sources.map(text=>compiler(text)));
    this.cursors=[0,0];
    this.errors=['',''];
    this.compile([1,2]);
  }
  wake(id){
    const m=this.machine,p=m.proc(id);
    m.set(p+112,m.get(p+76)+262144);
    m.set(p+116,m.get(p+80)+1000);
    m.wake(id);
  }
  replace(id,job){
    const m=this.machine;
    m.event(13,id);
    m.workloads[id-1]=job;
    m.jobs[id-1]=new Map(job.pages);
  }
  compile(ids){
    const m=this.machine;
    for(const id of ids)this.wake(id);
    m.cycle();
    const ready=[];
    for(const id of ids){
      try{
        const reason=m.get(m.proc(id)+96);
        if(reason!==2)throw Error('Compiler stop '+reason);
        const obj=m.workloads[id-1].finish(m.meters[id-1].instructions);
        this.replace(id,application(obj,{station:true}));
        ready.push(id);
      }catch(e){this.errors[id-1]=e.message;}
    }
    for(const id of ready)this.wake(id);
    if(ready.length)m.cycle();
  }
  reload(id,text){
    this.machine.proc(id);
    try{
      this.replace(id,compiler(text));
    }catch(e){
      this.errors[id-1]=e.message;
      return;
    }
    this.cursors[id-1]=0;
    this.errors[id-1]='';
    this.compile([id]);
  }
  send(lines){
    const m=this.machine;
    const requests=lines.flatMap((line,i)=>{
      if(line===null)return [];
      const id=i+1,p=m.proc(id);
      if(m.get(p+96)!==1||m.get(p)!==0)throw Error('No outstanding read');
      if(!/^[ -~]{0,120}$/.test(line))throw Error('Use up to 120 printable ASCII characters');
      return [{id,p,bytes:new TextEncoder().encode(line+'\n')}];
    });
    for(const {id,p,bytes} of requests){
      const at=62000+128*(id-1);
      m.cpu.memory.set(bytes,at);
      m.set(p+100,bytes[0]);
      m.set(p+104,at+1);
      m.set(p+108,at+bytes.length);
      this.wake(id);
    }
    m.cycle();
  }
  // Observe the private listing at a quiescent boundary. Dirty pages may
  // still be on drum. Reading them here must not trigger a checkpoint.
  output(id){
    const m=this.machine;
    const sites=new Map(m.pages(id).map(x=>[x.page,x.site]));
    const read=address=>{
      const site=sites.get(64+(address>>>12));
      return site?m.drum[(site-1)*4096+(address&4095)]:m.workloads[id-1].memory[address];
    };
    let end=0;
    for(let i=3400;i<3404;i++)end=end*256+read(i);
    if(end<6000000 || end>6004096)throw Error('Invalid listing cursor');
    let result='';
    for(let i=6000000+this.cursors[id-1];i<end;i++)result+=String.fromCharCode(read(i));
    this.cursors[id-1]=end-6000000;
    return result;
  }
  snapshot(){
    const m=this.machine;
    const stations=[1,2].map(id=>{
      const i=id-1,reason=m.get(m.proc(id)+96);
      const error=this.errors[i]||(reason===3?'Runtime call unavailable or listing full':
        reason===4?'Browser execution limit reached':reason>4?'Processor interrupt '+reason:'');
      return {error,output:error?'':this.output(id),waiting:!error&&reason===1,
        ...m.statistics(id),sites:m.pages(id).length};
    });
    const data={stations,matrix:m.matrix(),history:m.dispatches.slice(-60).map(d=>d.id),
      time:m.drums.now,transfers:m.drums.history.length};
    m.transfers.length=0;
    m.dispatches.splice(0,Math.max(0,m.dispatches.length-60));
    return data;
  }
}
