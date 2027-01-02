import {Cold} from './cold.js';
import {instructionNs} from '../meter.js';

const start=65536,stride=128,count=55,perm=36864;
export class Boot55 extends Cold {
  port(i){return this.get(63400+4*i)}
  *slices(interval=Infinity){
    const {cpu}=this;
    if(!this.loads.length)throw Error('IPL required');
    if(this.ticks.length!==count+1){
      this.ticks=Array(count+1).fill(0);
      this.peak=0;
      this.shared=0;
    }
    this.output=Array(count).fill("");
    let elapsed=0,remaining=interval;
    cpu.timer=2012;
    cpu.timerTicks=(op,x)=>{
      const ns=instructionNs(op,x),i=(this.get(41060)-start)/stride;
      elapsed+=ns;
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
        switch(cpu.pc-perm){
          case 24:throw Error('P2 stop '+this.get(40972)+' page '+this.get(2008)+' proc '+this.get(41060));
          case 2300:this.io();break;
          case 2310:this.drums.wait();break;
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
          case 2400:{
            let active=0;
            for(let a=60000;a<60224;a+=4)if(this.get(a))active++;
            this.peak=Math.max(this.peak,active);
            for(let k=1;k<=27;k++)this.shared=Math.max(this.shared,this.get(44200+4*k));
            break;
          }
          case 2430:this.drums.advance(elapsed);elapsed=0;
            this.set(2016,Math.floor(this.drums.now/1e9));break;
        }
      }
      if(--remaining===0){remaining=interval;yield cpu.steps-initial}
      if(cpu.state!==1)elapsed+=instructionNs(cpu.memory[cpu.pc],cpu.memory[cpu.pc+1]);
      cpu.step();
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
      if(line!=null&&(!/^[ -~]{0,126}$/.test(line)||this.get(this.port(i))||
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
