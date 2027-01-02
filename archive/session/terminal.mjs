// Report 2. Delay display during a partial block. The DMA and interrupt
// still complete into the device. This is not multiplexer back pressure.
export const terminals=Base=>class extends Base{
 partial(i){
  const b=53248+512*i,n=this.get(b+280);
  if(!n)return false;
  const ch=this.cpu.memory[b+16+((this.get(b+4)+n-1)&127)];
  return ![3,10,25].includes(ch);
 }
 show(i,text){
  this.held??=['',''];
  this.held[i]+=text;
  if(this.partial(i))return;
  this.output[i]+=this.held[i];
  this.held[i]='';
 }
 receive(...buffers){
  super.receive(...buffers);
  buffers.forEach((b,i)=>{if(b)this.show(i,'')});
 }
 indicate(i,bytes){
  super.indicate(i,bytes);
  this.show(i,'');
 }
 startOutput(parts,commit){
  const i=parts[0].selector-768;
  if(i!==0&&i!==1)return super.startOutput(parts,commit);
  super.startOutput(parts,()=>this.show(i,parts.map(p=>String.fromCharCode(...p.data)).join('')));
 }
};
