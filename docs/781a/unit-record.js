import {parity} from './punch.js';
// Device side only. The IMP executive interprets JCL, owns the queue,
// selects the next job and supplies the print and punch buffers.
const port=40*4096,encoder=new TextEncoder();
const actions=['','read','hold','start','night','day','cancel','print','punch','release','status','offline','online','tick','accounts'];
// Older installations have no special-process master on page 31.
const master=31*4096+516;
export const owners=m=>new DataView(m.media.rdu.buffer,m.media.rdu.byteOffset).getUint32(31*4096+192)===20480;
export const installed=m=>String.fromCharCode(...m.media.rdu.subarray(master,master+6))==='\x05BATCH';
export function punch(text){
  if(/[^\x00-\x7f]/.test(text))throw Error('Expected ISO characters');
  const lines=text.replace(/\r\n|\n\r|\n/g,'\r\n');
  return Uint8Array.from(lines,c=>parity(c.charCodeAt(0)===127?26:c.charCodeAt(0)));
}
export function reader(bytes){
  let text='';
  for(const b of bytes){
    const c=parity(b)!==b?26:b&127;
    if(c!==0&&c!==127)text+=String.fromCharCode(c);
  }
  return text.replace(/[ \r]+\n/g,'\n');
}
export function cards(text){
  const rows=text.replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n');
  return rows.map(row=>{
    if(row.length>80||/[^ -~]/.test(row))throw Error('Use printable ISO card images of at most 80 columns');
    // Identifier columns are retained on data cards.
    return (row.startsWith('//')?row.slice(0,72):row).trimEnd()+'\n';
  }).join('');
}
export function request(m,{action,text,bytes,lines=[],hour}){
  if(!installed(m)||m.get(port)||m.get(port+4)||m.get(55200)||m.channel.mount)throw Error('Unit record service unavailable');
  const code=actions.indexOf(action);
  if(code<1)throw Error('Unknown unit record request');
  let data;
  if(action==='read'){
    data=encoder.encode(bytes?reader(bytes):cards(text));
    if(!data.length||data.length>4096)throw Error('Reader capacity is 4096 characters');
  }
  m.input(lines);
  if(m.six){
    if(hour===undefined)hour=action==='day'?12:action==='night'?22:undefined;
    if(hour!==undefined){
      if(!Number.isInteger(hour)||hour<0||hour>23)throw Error('Invalid hour');
      m.set(port+812,hour+1);
    }
  }
  if(data){
    m.cpu.memory.set(data,port+4096);
    m.set(port+36,data.length);
    m.set(port+56,bytes?0:1);
  }
  if(action==='punch')m.punch.bytes=[];
  m.set(port,code);
}
export function panel(m,action){
  if(!installed(m))return null;
  const text=(p,n)=>String.fromCharCode(...m.cpu.memory.subarray(port+p,port+p+n));
  const field=p=>text(p+1,m.cpu.memory[port+p]);
  const jobs=[];
  const extended=owners(m),start=extended?1024:128;
  for(let i=start;i<start+(m.six?768:extended?512:256);i+=64){
    const state=m.get(port+i);
    if(state)jobs.push({state,device:extended?field(i+12):"",serial:m.get(port+i+4),rc:m.get(port+i+8),name:field(i+16),title:field(i+32)});
  }
  const reply=field(64),size=m.get(port+32);
  const view={extended,jobs:jobs.sort((a,b)=>a.serial-b.serial),held:!!m.get(port+40),
    night:!!m.get(port+44),offline:!!m.get(port+48),reply:action?reply:''};
  if(action==='print'&&reply!=='QUEUE EMPTY'&&reply!=='PRINTER OFF LINE'&&reply!=='USE PUNCH')
    view.listing=field(448)+' UTC\n'+text(12288,size)+'\nRETURN CODE '+m.get(port+16);
  if(action==='punch'&&size){
    if(extended&&field(600)==='.CP'){
      const records=[];
      for(const line of text(12288,size).replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n')){
        for(let i=0;i<Math.max(1,line.length);i+=80)records.push(line.slice(i,i+80).padEnd(80));
      }
      view.cards=encoder.encode(records.join(''));
    }else view.tape=extended?Uint8Array.from(m.punch.bytes):punch(text(12288,size));
  }
  return view;
}
