// Compare instruction runs, keeping register, mask and base fields.
// No instruction alignment is assumed in the container. This deliberately
// tolerates more than relocation and can only nominate fragments for review.
export function relocatable(decks) {
  const groups=new Map();
  for(const [label,b] of decks){
    for(let start=372;start<b.readUInt32BE(8);start+=2){
      let p=start,addresses=0,count=0;
      const keep=[],ops=new Set();
      for(;count<10;count++){
        const op=b[p],n=[2,4,4,6][op>>6];
        if(!op || p+n>b.readUInt32BE(8))break;
        ops.add(op);
        keep.push(255,255);
        for(let j=2;j<n;j+=2){
          // Retain absolute operands including shift counts and low storage.
          if(b[p+j]>>4){keep.push(240,0);addresses++;}
          else keep.push(255,255);
        }
        p+=n;
      }
      if(count!==10 || ops.size<5 || addresses<3 || p-start<30)continue;
      const bytes=b.subarray(start,p);
      const key=b.readUInt16BE(start);
      const group=groups.get(key)??new Map();
      const id=bytes.map((x,i)=>x&keep[i]).toString('hex')+':'+keep.join(',');
      group.set(id,{label,start,bytes,keep});
      groups.set(key,group);
    }
  }
  function match(data){
    const hits=[];
    for(let i=0;i+30<=data.length;i++){
      const g=groups.get(data[i]*256+data[i+1]);
      if(!g)continue;
      next:for(const {label,start,bytes,keep} of g.values()){
        if(i+bytes.length>data.length)continue;
        for(let j=2;j<bytes.length;j++)
          if((data[i+j]^bytes[j])&keep[j])continue next;
        hits.push({at:i,label,start,length:bytes.length});
      }
    }
    return hits;
  }
  return {patterns:[...groups.values()].flatMap(g=>[...g.values()]),match};
}
