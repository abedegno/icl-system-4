// Read the guest's persistent circular journal, oldest record first.
// Charges are computed by DEMONS, in thousandths of a penny.
export function accounts(m){
  const b=m.media.files.get(300);
  if(!m.six||!b)return [];
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
  const end=v.getUint32(24),rows=[];
  for(let i=Math.max(0,end-56);i<end;i++){
    const a=512+64*(i%56);
    const [seq,kind,owner,serial,ticks,turns,seconds,units,priority,cost]=
      Array.from({length:10},(_,j)=>v.getUint32(a+4*j));
    if(seq!==i+1||b[a+40]>2)throw Error('Invalid accounting record');
    const project=String.fromCharCode(...b.subarray(a+41,a+41+b[a+40]));
    const rate=v.getUint32(a+44),time=v.getUint32(a+48);
    rows.push({seq,kind,owner,serial,ticks,turns,seconds,units,priority,cost,project,rate,time});
  }
  return rows;
}
