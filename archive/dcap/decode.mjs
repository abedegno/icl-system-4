// DCAPAS writes positions as signed increments in 1/200 inch units.
// The listing supplies pin names and wrap layers. Never infer routes from DEMULT.
export function decode(tape,listing){
  const require=(ok,why)=>{if(!ok)throw Error(why)};
  const records=new TextDecoder().decode(tape).split('\r');
  require(records.splice(0,3).join(' ')==='S M69 T'&&records.splice(-2).join(' ')==='R ','Incomplete tape');
  const schedule=new Map();
  const pin=s=>{
    const edge=s.match(/^A\('(.)'\)$/);
    if(edge){
      const row='ABCDEFHJKLMNPRSTUV'.indexOf(edge[1]);
      require(row>=0,'Unknown edge contact');
      return {name:edge[1],x:0,y:50*row};
    }
    const ic=s.match(/^IC\('([ABC])',([12])\) : PIN +(\d+)$/);
    require(ic&&+ic[3]>=1&&+ic[3]<=14,'This view needs the manual’s DEC board and pin labels');
    const n=+ic[3];
    return {name:ic[1]+ic[2]+'.'+n,x:220*ic[2]+20*(n<=7?n-1:14-n),
      y:120*'ABC'.indexOf(ic[1])+(n<=7?50:110)};
  };
  let net;
  for(const line of listing.split('\n')){
    const group=line.match(/^ +NET +(\d+) *$/);
    if(group)net=+group[1];
    const m=line.match(/^ *(\d+) +(.+?) +-> +(.+?) +([BT]) +(\d+\.\d) *$/);
    if(!m)continue;
    const [,id,a,b,layer,length]=m;
    require(net&&!schedule.has(+id),'Ambiguous schedule');
    schedule.set(+id,{from:pin(a),to:pin(b),net,layer,length:+length});
  }
  let x=0,y=0;
  const wires=[];
  function move(dx,dy){
    x+=Number(dx);y+=Number(dy);
    return {x,y};
  }
  for(let i=0;i<records.length;){
    const start=records[i++].match(/^N(\d{4})M(\d\d)X([+-]\d{4})Y([+-]\d{4})$/);
    require(start&&records[i++]==='T','Invalid positioning record');
    const [,id,code,dx,dy]=start;
    const first=move(dx,dy);
    if(id==='0000'&&code==='69'&&!x&&!y)continue;
    const end=records[i++].match(/^M68X([+-]\d{4})Y([+-]\d{4})$/);
    require(end&&records[i++]==='T','Missing second post');
    const second=move(end[1],end[2]);
    const row=schedule.get(+id);
    require(row,'No unique listing entry for wire '+id);
    schedule.delete(+id);
    const {from,to,length}=row;
    const same=(a,b)=>a.x===b.x&&a.y===b.y;
    const [a,b]=same(first,from)?[from,to]:[to,from];
    require(same(first,a)&&same(second,b),'Tape and board disagree on wire '+id);
    require(code===(length*2-2).toString(8).padStart(2,'0'),'Length mismatch on wire '+id);
    wires.push({...row,id,first:{...first,name:a.name},second:{...second,name:b.name}});
  }
  require(wires.length&&!schedule.size,'Missing connections');
  return wires;
}
