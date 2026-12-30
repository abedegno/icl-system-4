// Browser front end for the late BCIS disc only. The supervisor still
// schedules P1 and P2. Yield to browser messages between completed slices.
import {volume} from '../../docs/terminal-volume.js';

const encode=new TextEncoder(), decode=new TextDecoder();
const start=16385, limit=20480, identifiers=1987624;

export class Console78 {
  constructor(machine,director,output) {
    this.machine=machine;
    this.director=director;
    this.output=output;
    this.running=false;
  }

  // The Director frame is saved between slices. Never change the queue
  // halfway through a Director operation.
  interrupt(text) {
    const m=this.machine, job=this.director.process;
    if(!this.running || job.status!=='ready') return 'No running command';
    if(job.director) {
      if(this.deferred) return 'Interrupt pending';
      this.deferred=text;
      return '';
    }
    if(/^[ACQH]$/.test(text)) {
      if(!m.interrupt(job)) return 'No available signal frame';
      const symbols=m.serviceImage.symbols;
      job.terminal[symbols.get('OPKEY')-symbols.get('SUPERV')]=text.charCodeAt(0);
      return '';
    }
    if(!/^[ -~]{2,15}$/.test(text)) return 'Unsupported interrupt';
    const list=new Uint8Array(160);
    m.port(job,identifiers,list,false);
    let free=-1;
    for(let i=0;i<160;i+=20) {
      if(!list[i+3]) {
        if(free<0) free=i;
      } else if(decode.decode(list.subarray(i+5,i+5+list[i+4]))===text) return '';
    }
    if(free<0) return 'Eight console interrupts pending';
    m.port(job,identifiers+free,Uint8Array.of(0,0,0,1,text.length,...encode.encode(text)),true);
    return '';
  }

  async enter(line) {
    const d=this.director,m=this.machine,job=d.process;
    if(this.running || !d.awaitingLine) throw Error('No terminal input requested');
    if(!/^[\t -~]{0,127}$/.test(line)) throw Error('Invalid console line');
    d.put(volume.symbols.LINE,encode.encode(line+'\n'));
    m.resumeTerminal(job);
    this.running=true;
    let sent='';
    try {
      const pointers=new Uint8Array(8), view=new DataView(pointers.buffer);
      while(job.status==='ready') {
        const until=performance.now()+12;
        do {
          if(this.deferred && !job.director) {
            const request=this.deferred;
            this.deferred='';
            const problem=this.interrupt(request);
            if(problem) this.notice?.(problem);
          }
          if(!m.runSlice()) throw Error('Terminal stalled');
        } while(job.status==='ready' && performance.now()<until);
        if(job.status!=='ready') break;
        // The compiler can redirect 3400 to a private listing. Observe only
        // complete writes in the terminal window, without draining it.
        m.port(job,3400,pointers,false);
        const end=view.getUint32(0);
        if(view.getUint32(4)===limit && end>start+sent.length && end<=limit) {
          const bytes=new Uint8Array(end-start-sent.length);
          m.port(job,start+sent.length,bytes,false);
          const chunk=decode.decode(bytes);
          sent+=chunk;
          this.output(chunk);
        }
        await new Promise(resolve=>setTimeout(resolve,0));
      }
      if(job.status!=='input') throw Error(job.error || 'Terminal stopped');
      const reply=d.response();
      if(!reply.message.startsWith(sent)) throw Error('Terminal output changed during delivery');
      reply.message=reply.message.slice(sent.length);
      return reply;
    } finally {
      if(this.deferred) this.notice?.('Command finished before interrupt');
      this.deferred='';
      this.running=false;
    }
  }
}
