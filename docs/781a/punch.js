// Local selector 305. The guest supplies mode, byte count and the
// complete CR/LF stream. DVDUPY can replace the local station in Node.
const port=40*4096;
export function parity(x){
  let p=x;
  for(let n=1;n<8;n*=2)p^=p>>n;
  return x^((p&1)<<7);
}
export class Punch {
  bytes=[];
  constructor(machine){this.m=machine;}
  start(){
    const m=this.m,mem=m.cpu.memory,at=port+708,count=mem[at+1];
    if(this.pending||m.get(port+700)!==1||mem[at]!==1||count<1||count>32)
      throw Error('Invalid punch request');
    const packet=new Uint8Array(count+2);
    if(m.cpu.store.transfer({selector:305,key:2,address:at,data:packet,direction:'out'}).error)
      throw Error('Punch transfer failed');
    if(this.exchange)this.pending=this.exchange(packet);
    else{
      this.bytes.push(...packet.slice(2).map(parity));
      this.reply('Y');
    }
    return 0;
  }
  reply(code){
    if(!['Y','N','E'].includes(code))throw Error('Invalid punch reply');
    this.pending=null;
    this.m.set(port+704,code.charCodeAt(0));
    this.m.set(port+700,2);
  }
  async drain(exchange){
    this.exchange=exchange;
    try{
      do{
        this.m.run();
        if(!this.pending)return;
        this.reply(await this.pending);
      }while(true);
    }finally{this.exchange=null;}
  }
}
