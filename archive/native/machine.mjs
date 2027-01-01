// Local device boundary. Only the guest can declare an input block ready.
import {Cold} from '../../docs/781a/cold.js';
export class Native extends Cold {
 input(lines){
  this.receive(...lines.map(line=>{
   if(line==null)return;
   if(!/^[ -~]{0,120}$/.test(line))throw Error('Invalid line');
   return new TextEncoder().encode(line+'\n');
  }));
 }
 receive(...buffers){
  if(buffers.length>2)throw RangeError('Station');
  const deposits=[];
  buffers.forEach((bytes,i)=>{
   if(bytes==null)return;
   const b=53248+512*i,k=this.get(b+280);
   if(!(bytes instanceof Uint8Array)||bytes.length+k>128)throw RangeError('Transfer');
   deposits.push(()=>{
    bytes.forEach((x,j)=>this.cpu.memory[b+16+((this.get(b+4)+k+j)&127)]=x);
    this.set(b+280,k+bytes.length);
   });
  });
  super.input([]);
  deposits.forEach(write=>write());
 }
}
