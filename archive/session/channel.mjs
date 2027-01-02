// Experimental selector. The order is prepared by IMP MOVE. A file page
// enters a reserved frame while P2 continues. A conflicting drum order,
// a second page or a wait is a fence. Status reaches P3 via channel 1.
export const controller=Base=>class extends Base{
 slices(...args){
  if(!this.counts){
   this.counts={reads:0,windows:0,fences:0,direct:0,checks:0};
   const cpu=this.cpu,step=cpu.step.bind(cpu);
   cpu.step=()=>{
    if(this.pendingOutput&&cpu.state===2&&cpu.pc===36864+2400)this.drainOutput();
    if(this.reading){
     if(cpu.state===2&&[36864+2400,36864+2310].includes(cpu.pc))this.fence();
     else this.progress(true);
    }
    step();
   };
  }
  return super.slices(...args);
 }
 progress(running=false){
  const op=this.reading;
  if(!op.done){
   this.cpu.store.window();
   if(running)this.counts.windows++;
  }
  if(!op.done)return;
  this.reading=null;
  if(op.error||op.count!==4096){
   this.counts.checks++;
   throw Error('Disc input check '+op.error+' residual '+(4096-op.count));
  }
 }
 fence(){
  if(this.reading)this.counts.fences++;
  while(this.reading)this.progress();
 }
 io(){
  this.fence();
  const action=this.get(41024),address=this.get(41072),frame=this.get(41036);
  if(action===1&&address<163840&&this.get(this.get(41032))!==32){
   this.drainOutput();
   if(this.busyFrames.has(frame))this.drums.drain();
   const data=this.page(address,false);
   if(data.length!==4096)throw Error('Short disc input');
   this.reading=this.cpu.store.issue({address:frame,selector:304,data,key:2,direction:'in'});
   this.counts.reads++;
   this.set(41024,0);
   return;
  }
  if(action===4&&frame){
   this.drainOutput();
   if(this.busyFrames.has(frame))this.drums.drain();
   const data=new Uint8Array(4096);
   // DiscMachine normally commits a deposit when synchronous io() returns.
   // This completion can happen later, including for compiler work pages.
   if(address>=81920&&address<163840&&(address%40960<16||address%40960>=272))
    throw Error('Invalid file-store address');
   this.startOutput([{address:frame,data,selector:304}],()=>{
    if(address>=163840)this.page(address,true).set(data);
    else if(this.media.files instanceof Map&&this.media.files.has(address))this.media.files.get(address).set(data);
    else this.media.files.set(address,data);
   });
   this.counts.direct++;
   this.set(41024,0);
   return;
  }
  super.io();
 }
};
