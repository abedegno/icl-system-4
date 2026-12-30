// DCAPAS tape dialect only. Each yield is a pointer position or end of tape.
// No listing, board geometry, BRD pin names or wrapping order supplied by the host.
export function* readWWM(tape){
  for(const frame of feedWWM(tape))if(frame.stop)yield frame.stop;
}

// Read the logical guest file a byte at a time. DCAP emits CR, never CRLF.
// Commit a movement only after its terminating T record has been consumed.
export function* feedWWM(tape){
  let buffer='',phase='S',record='',x=0,y=0,count=0,pending=null;
  for(let offset=0;offset<tape.length;offset++){
    const byte=tape[offset];
    if(phase==='done')throw Error('Data after R');
    if(byte!==13){
      if(byte<32||byte>126||buffer.length>=20)throw Error('Invalid DCAP tape byte');
      buffer+=String.fromCharCode(byte);
      yield {offset,buffer};
      continue;
    }
    const line=buffer;
    buffer='';
    let stop;
    if(phase==='S'||phase==='M69'){
      if(line!==phase)throw Error('Incomplete tape');
      phase=phase==='S'?'M69':'initial T';
    }else if(phase==='initial T'){
      if(line!=='T')throw Error('Incomplete tape');
      stop={type:'zero',record:'M69',x,y};
      phase='command';
    }else if(phase==='command'){
      if(line==='R'){
        if(pending)throw Error('Missing second post');
        if(count===25)throw Error('Missing DCAP return to zero');
        stop={type:'end',record:'R',x,y};
        phase='done';
      }else{
        record=line;
        phase='T';
      }
    }else{
      if(line!=='T')throw Error('Missing T');
      phase='command';
      stop=move(record);
    }
    yield {offset,buffer:line,stop};
  }
  if(phase!=='done')throw Error('Incomplete tape');

  function move(record){
    const match=/^(?:N(\d{4}))?M(\d\d)X([+-]\d{4})Y([+-]\d{4})$/.exec(record);
    if(!match)throw Error('Invalid positioning record');
    const [,id,code,dx,dy]=match;
    x+=Number(dx);y+=Number(dy);
    if(count===25){
      if(id!=='0000'||code!=='69'||x||y)throw Error('Expected DCAP return to zero');
      count=0;
      return {type:'zero',record,x,y};
    }else if(pending){
      if(id||code!=='68')throw Error('Missing second post');
      const wire=pending;
      pending=null;
      count++;
      return {type:'second',record,id:wire,x,y};
    }else{
      // WRITE2 uses octal for 0..38. 59 is an alert, not a length.
      if(!id||id==='0000'||!(code==='59'||/^[0-4][0-7]$/.test(code)&&code!=='47'))
        throw Error('Invalid DCAP wire selector');
      pending=id;
      const inches=code==='59'?null:1+parseInt(code,8)/2;
      return {type:'first',record,id,x,y,inches};
    }
  }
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

// Payload comparison only. The January 1978 EMAS guide, pp. 19–20,
// specifies the character punch and the binary punch. Neither includes
// the separate feed hole in its eight data tracks.
export function ppByte(byte){
  let value=byte>127?26:byte;
  for(let n=value;n;n>>=1)if(n&1)value^=128;
  return value;
}
export const tracks=[1,2,3,'F',4,5,6,7,8].map((name,i)=>({
  name,mm:9.96+(i-3)*2.54,diameter:name==='F'?1.17:1.83,
  mask:name==='F'?0:1<<(name-1)
}));

// Simulation interchange, not an Edinburgh file format. Columns in reference
// edge order. The feed hole is mandatory even in an otherwise blank row.
export function punchStrip(bytes){
  return Array.from(bytes,b=>tracks.map(t=>!t.mask||(b&t.mask)?'o':'.').join('')+'\n').join('');
}
export function readStrip(strip,mode){
  if(!['.PP','.BPP'].includes(mode)||!strip.endsWith('\n'))throw Error('Unknown punch format');
  return Uint8Array.from(strip.slice(0,-1).split('\n'),(row,index)=>{
    if(!/^[.o]{9}$/.test(row)||row[3]!=='o')throw Error('Invalid row or missing feed hole at '+(index+1));
    const b=tracks.reduce((v,t,i)=>row[i]==='o'?v|t.mask:v,0);
    if(mode==='.BPP')return b;
    if(ppByte(b&127)!==b)throw Error('Parity error at row '+(index+1));
    return b&127;
  });
}
