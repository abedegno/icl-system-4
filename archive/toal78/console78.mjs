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
    this.commandPrompt=director.response().prompt;
    this.nextCommand=true;
    this.resetMeter();
  }

  resetMeter() {
    const job=this.director.process;
    this.beginCPU=job.cpuNs;
    this.beginTurns=job.pageTurns;
  }

  saveDisc() {
    this.pendingSave=false;
    try {
      this.saved=this.machine.checkpoint(this.director);
      this.onSave?.(this.saved);
    } catch(error) {
      this.notice?.('Checkpoint failed · '+error.message);
    }
  }

  // Never change the queue halfway through a Director operation.
  interrupt(text) {
    const m=this.machine, job=this.director.process;
    const asleep=!this.running && job.status==='input' && this.director.awaitingLine;
    if(!asleep && (!this.running || job.status!=='ready')) return 'No running command';
    if(text==='T') {
      const ms=Math.floor((job.cpuNs-this.beginCPU)/1e6);
      this.output('\n'+ms+' MSECS  '+(job.pageTurns-this.beginTurns)+' PTS  '+m.sessions.size+' USERS\n');
      return '';
    }
    if(text==='M') {
      if(asleep && this.nextCommand) this.saveDisc();
      else {
        this.pendingSave=true;
        this.notice?.('Checkpoint pending until the next command prompt');
      }
      return '';
    }
    if(!asleep && (job.director || job.waiting)) {
      if(this.deferred) return 'Interrupt pending';
      this.deferred=text;
      return '';
    }
    if(/^[ACQH]$/.test(text)) {
      if(asleep) return 'No running command';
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

  async interruptWait(key) {
    const d=this.director;
    if(!/^[ACQH]$/.test(key) || this.running || !d.awaitingLine ||
       !d.get(volume.symbols.LINE,4).every(b=>b===255)) return null;
    // The local input adapter sees this record before CS1PACKS. It calls
    // Director 218 with weight 128, without reading a dummy command.
    d.put(volume.symbols.LINE,Uint8Array.of(255,key.charCodeAt(0)));
    return this.resume();
  }

  async enter(line,em=false) {
    const d=this.director;
    if(this.running || !d.awaitingLine) throw Error('No terminal input requested');
    if(!/^[\t -~]{0,127}$/.test(line)) throw Error('Invalid console line');
    if(this.nextCommand) this.resetMeter();
    d.put(volume.symbols.LINE,encode.encode(line+(em?'\x19':'\n')));
    return this.resume();
  }

  async resume() {
    const d=this.director,m=this.machine,job=d.process;
    m.resumeTerminal(job);
    this.running=true;
    let sent='';
    try {
      const pointers=new Uint8Array(8), view=new DataView(pointers.buffer);
      for(;;) {
        if(job.status!=='ready') {
          if(job.status!=='input') throw Error(job.error || 'Terminal stopped');
          const drain=d.get(volume.symbols.RESPONSE+3,1)[0]===16;
          const reply=d.response();
          if(!reply.message.startsWith(sent)) throw Error('Terminal output changed during delivery');
          reply.message=reply.message.slice(sent.length);
          if(!drain) {
            // BCIS writes its own prompt in the RIM record. A client may
            // have selected a data prompt, so keep the same meter interval.
            const barrier=String.fromCharCode(...d.get(2459264,4))==='CHK1';
            this.nextCommand=reply.prompt===this.commandPrompt ||
              (barrier && reply.prompt!=='Param:' && reply.prompt!=='DATA:');
            if(this.nextCommand && this.pendingSave) this.saveDisc();
            return reply;
          }
          sent='';
          m.resumeTerminal(job);
          if(reply.message) this.output(reply.message);
          await new Promise(resolve=>setTimeout(resolve,0));
        }
        const until=performance.now()+12;
        do {
          if(this.deferred && !job.director && !job.waiting) {
            const request=this.deferred;
            this.deferred='';
            const problem=this.interrupt(request);
            if(problem) this.notice?.(problem);
          }
          if(!m.runSlice()) throw Error('Terminal stalled');
        } while(job.status==='ready' && performance.now()<until);
        if(job.status!=='ready') continue;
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
    } finally {
      if(this.deferred) this.notice?.('Command finished before interrupt');
      this.deferred='';
      this.running=false;
    }
  }
}
