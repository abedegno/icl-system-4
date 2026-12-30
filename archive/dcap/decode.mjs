// DCAPAS tape dialect only. Each yield is a pointer position or end of tape.
// No listing, board geometry, BRD pin names or wrapping order supplied by the host.
export function* readWWM(tape){
  const records=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(tape).split('\r');
  if(records.splice(0,3).join('\r')!=='S\rM69\rT'||records.splice(-2).join('\r')!=='R\r')
    throw Error('Incomplete tape');
  let x=0,y=0,count=0,pending=null;
  yield {type:'zero',record:'M69',x,y};
  for(let i=0;i<records.length;){
    const record=records[i++];
    const match=/^(?:N(\d{4}))?M(\d\d)X([+-]\d{4})Y([+-]\d{4})$/.exec(record);
    if(!match||records[i++]!=='T')throw Error('Invalid positioning record');
    const [,id,code,dx,dy]=match;
    x+=Number(dx);y+=Number(dy);
    if(count===25){
      if(id!=='0000'||code!=='69'||x||y)throw Error('Expected DCAP return to zero');
      count=0;
      yield {type:'zero',record,x,y};
    }else if(pending){
      if(id||code!=='68')throw Error('Missing second post');
      yield {type:'second',record,id:pending,x,y};
      pending=null;
      count++;
    }else{
      // WRITE2 uses octal for 0..38. 59 is an alert, not a length.
      if(!id||id==='0000'||!(code==='59'||/^[0-4][0-7]$/.test(code)&&code!=='47'))
        throw Error('Invalid DCAP wire selector');
      pending=id;
      const inches=code==='59'?null:1+parseInt(code,8)/2;
      yield {type:'first',record,id,x,y,inches};
    }
  }
  if(pending)throw Error('Missing second post');
  if(count===25)throw Error('Missing DCAP return to zero');
  yield {type:'end',record:'R',x,y};
}

// DCAPAS writes positions as signed increments in 1/200 inch units.
// The listing supplies pin names and wrap layers. Never infer routes from DEMULT.
export function decode(tape,listing){
  const require=(ok,why)=>{if(!ok)throw Error(why)};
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
  const wires=[];
  let start;
  for(const step of readWWM(tape)){
    if(step.type==='first')start=step;
    if(step.type!=='second')continue;
    const {id}=step;
    const first={x:start.x,y:start.y},second={x:step.x,y:step.y};
    const row=schedule.get(+id);
    require(row,'No unique listing entry for wire '+id);
    schedule.delete(+id);
    const {from,to,length}=row;
    const same=(a,b)=>a.x===b.x&&a.y===b.y;
    const [a,b]=same(first,from)?[from,to]:[to,from];
    require(same(first,a)&&same(second,b),'Tape and board disagree on wire '+id);
    require((start.inches===null?length>20:length===start.inches),'Length mismatch on wire '+id);
    wires.push({...row,id,first:{...first,name:a.name},second:{...second,name:b.name}});
  }
  require(wires.length&&!schedule.size,'Missing connections');
  return wires;
}
