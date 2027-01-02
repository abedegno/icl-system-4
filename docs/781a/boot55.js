import {Channel} from './cohort.js';
import {Cold} from './cold.js';
import {instructionNs} from '../meter.js';

const start=65536,stride=128,count=55,perm=36864;
export class Boot55 extends Cold {
  port(i){return this.get(63400+4*i)}
  // Advance the clock at the P2 wait gate. Every crossed second enters
  // guest code, including during long periods with no station input.
  waitUntil(ns){
    if(this.cpu.pc!==perm+2330)throw Error('CPU active');
    const d=this.drums;
    while(d.now<ns){
      const next=(Math.floor(d.now/1e9)+1)*1e9;
      d.advance(Math.min(ns,next)-d.now);
      if(d.now<next)break;
      this.set(2016,next/1e9);
      this.set(55080,1);
      this.run();
      if(this.get(55080))throw Error('Missing guest clock service');
    }
  }
  operator(text){
    if(!['DUMP','NIGHT','STATUS','OPEN','CLOSE'].includes(text)||this.cpu.pc!==perm+2330)throw Error('Operator unavailable');
    this.cpu.memory[55100]=0;
    this.set(55000,Number(text==='NIGHT'));
    this.cpu.memory.set([text.length,...new TextEncoder().encode(text)],55004);
    this.run();
    return String.fromCharCode(...this.cpu.memory.slice(55101,55101+this.cpu.memory[55100]));
  }
  io(){
    const slot=this.get(41032),site=this.get(slot+4);
    const d=this.drums;
    // Do not reuse a drum address before the previous transfer completes.
    while(d.active?.site===site||d.pending.some(r=>r.site===site))d.wait();
    super.io();
  }
  *slices(interval=Infinity){
    const {cpu}=this;
    if(!this.loads.length)throw Error('IPL required');
    if(this.ticks.length!==count+4){
      this.ticks=Array(count+4).fill(0);
      this.peak=0;
      this.cost={virtual:0,supervisor:0};
      if(this.media.rdu[41087]===1)this.drums=new Channel(this);
      this.shared=0;
    }
    this.output=Array(count).fill("");
    let elapsed=0,remaining=interval;
    cpu.timer=2012;
    cpu.timerTicks=(op,x)=>{
      const ns=instructionNs(op,x),i=(this.get(41060)-start)/stride;
      elapsed+=ns;
      this.cost.virtual+=ns;
      this.ticks[i]+=ns*131072;
      const ticks=Math.floor(this.ticks[i]/1e9);
      this.ticks[i]-=ticks*1e9;
      return ticks;
    };
    const initial=cpu.steps;
    this.drums.history.length=0;
    do{
      if(cpu.done||cpu.state===4||cpu.steps-initial>900000000||
        (cpu.state===3&&cpu.opcode===128))throw Error('CPU stop '+cpu.pc+' state '+cpu.state+' steps '+cpu.steps);
      if(cpu.state===2){
        const gate=cpu.pc-perm;
        if(this.drums instanceof Channel&&[2300,2310,2340,2400,2330].includes(gate)){
          this.drums.advance(elapsed);
          elapsed=0;
        }
        switch(gate){
          case 24:throw Error('P2 stop '+this.get(40972)+' page '+this.get(2008)+' proc '+this.get(41060));
          case 2300:this.io();break;
          case 2310:if(this.drums.active||this.drums.pending.length)this.drums.wait();break;
          case 2320:{
            const i=(this.get(41060)-start)/stride,b=this.port(i);
            if(i>=count||this.get(b+8)>128)throw Error('Console address');
            for(let k=0;k<this.get(b+8);k++)
              this.output[i]+=String.fromCharCode(cpu.memory[b+160+((this.get(b+12)+k)&127)]);
            this.set(b+8,0);
            break;
          }
          case 2350:{
            const id=this.get(this.get(41060)+124);
            for(const key of this.privatePages.keys())
              if(Math.floor((key-2000000)/4096)===id)this.privatePages.delete(key);
            break;
          }
          case 2360:{
            const q=this.get(this.get(2000)+736);
            this.drives[q].service();
            break;
          }
          case 2400:{
            this.observe?.(this.get(41060));
            let active=0;
            for(let a=60000;a<60236;a+=4)if(this.get(a))active++;
            this.peak=Math.max(this.peak,active);
            for(let k=1;k<=27;k++)this.shared=Math.max(this.shared,this.get(44200+4*k));
            break;
          }
          case 2430:this.drums.advance(elapsed);elapsed=0;
            this.set(2016,Math.floor(this.drums.now/1e9));
            this.pollStations?.();break;
        }
      }
      if(--remaining===0){remaining=interval;yield cpu.steps-initial}
      if(cpu.state!==1){
        const ns=instructionNs(cpu.memory[cpu.pc],cpu.memory[cpu.pc+1]);
        elapsed+=ns;
        this.cost.supervisor+=ns;
      }
      try{cpu.step()}catch(error){
        throw Error(error.message+' at PC '+cpu.pc+' in P'+cpu.state+
          ' process '+this.get(41060)+' after '+cpu.steps+' steps',{cause:error});
      }
    }while(cpu.state!==2||cpu.pc!==perm+2330);
    this.output=Array.from({length:count},(_,i)=>{
      const b=this.port(i),n=this.get(b+8),end=this.get(b+12);
      if(!b||n>127)throw Error('Station buffer '+i);
      this.set(b+8,0);
      return this.output[i]+String.fromCharCode(...Array.from({length:n},(_,k)=>cpu.memory[b+160+((end-n+k)&127)]));
    });
  }
  input(lines){
    if(lines.length>count)throw Error('Station count');
    lines.forEach((line,i)=>{
      if(line!=null&&(this.get(this.port(i)+20)>2||!/^[ -~]{0,126}$/.test(line)||this.get(this.port(i))||
        (this.get(this.port(i)+20)===2&&this.get(start+stride*i+96)!==1)))throw Error('Station unavailable '+(i+1));
    });
    lines.forEach((line,i)=>{
      if(line==null)return;
      line+="\n";
      const b=this.port(i);
      for(let k=0;k<line.length;k++)this.cpu.memory[b+32+((this.get(b+4)+k)&127)]=line.charCodeAt(k);
      this.set(b,line.length);
    });
  }
}
