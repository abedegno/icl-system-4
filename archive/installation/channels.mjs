// Experimental channel attachments. Store arbitrates the transfers word by
// word. One grant window per instruction is a test setting, not a 4/75 rate.
export const withChannels=Base=>class extends Base{
 slices(...args){
  this.stats??={disc:0,console:0,overlap:0,drains:0};
  return super.slices(...args);
 }
 queueLine(station,line){
  if(this.waitingInput||![0,1].includes(station)||!/^[ -~]{0,120}$/.test(line))
   throw Error('Terminal transfer unavailable');
  this.waitingInput={station,line};
 }
 pollLine(){
  const {station,line}=this.waitingInput;
  if(this.cpu.state!==1||!(this.cpu.scratch[32]&16)||this.cpu.testPending)return;
  this.indicate(station,new TextEncoder().encode(line+'\n'));
  this.waitingInput=null;
 }
 io(){
  // The next order may read the destination or reuse the staging frame.
  this.drainOutput();
  super.io();
 }
 discWrite(page){
  if(page>=81920)return false;
  const data=new Uint8Array(4096);
  this.stats.disc++;
  this.startOutput([{address:217088,data,selector:304}],()=>{
   const files=this.media.files;
   if(files instanceof Map&&files.has(page))files.get(page).set(data);
   else files.set(page,data);
  });
  return true;
 }
 consoleWrite(b){
  this.drainOutput();
  const station=(b-53248)/512,n=this.get(b+8),at=this.get(b+12);
  if(!n)return;
  const data=new Uint8Array(n),parts=[];
  for(let i=0;i<n;){
   const offset=(at+i)&127,size=Math.min(n-i,128-offset);
   parts.push({selector:768+station,address:b+144+offset,data:data.subarray(i,i+size)});
   i+=size;
  }
  this.stats.console++;
  this.startOutput(parts,()=>{this.output[station]+=String.fromCharCode(...data)});
 }
 startOutput(parts,commit){
  if(this.pendingOutput)throw Error('Busy transfer');
  const ops=parts.map((piece,i)=>this.cpu.store.issue({...piece,key:2,direction:'out'},i===parts.length-1));
  this.pendingOutput={ops,commit};
 }
 advanceOutput(running=true){
  const {ops,commit}=this.pendingOutput;
  if(!ops.at(-1).done){
   this.cpu.store.window();
   if(running)this.stats.overlap++;
  }
  if(!ops.at(-1).done)return;
  this.pendingOutput=null;
  if(ops.some(op=>op.error||op.count!==op.data.length))throw Error('Output channel check');
  commit();
 }
 drainOutput(){
  if(this.pendingOutput)this.stats.drains++;
  while(this.pendingOutput)this.advanceOutput(false);
 }
};
