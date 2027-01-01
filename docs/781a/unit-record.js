// Device side only. The IMP executive interprets JCL, owns the queue,
// selects the next job and supplies the print and punch buffers.
const port=40*4096,encoder=new TextEncoder();
const actions=['','read','hold','start','night','day','cancel','print','punch','release','status','offline','online'];
// Older installations have no special-process master on page 31.
const master=31*4096+516;
export const installed=m=>String.fromCharCode(...m.media.rdu.subarray(master,master+6))==='\x05BATCH';
function parity(x){
  let p=x;
  for(let n=1;n<8;n*=2)p^=p>>n;
  return x^(p&1)<<7;
}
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
export function request(m,{action,text,bytes,lines=[]}){
  if(!installed(m)||m.get(port)||m.get(port+4)||m.get(55200)||m.channel.mount)throw Error('Unit record service unavailable');
  const code=actions.indexOf(action);
  if(code<1)throw Error('Unknown unit record request');
  let data;
  if(action==='read'){
    data=encoder.encode(bytes?reader(bytes):cards(text));
    if(!data.length||data.length>4096)throw Error('Reader capacity is 4096 characters');
  }
  m.input(lines);
  if(data){
    m.cpu.memory.set(data,port+4096);
    m.set(port+36,data.length);
    m.set(port+56,bytes?0:1);
  }
  const stamp=new Date().toISOString().slice(0,19).replace('T',' ');
  m.cpu.memory.set([stamp.length,...encoder.encode(stamp)],port+400);
  m.set(port,code);
}
export function panel(m,action){
  if(!installed(m))return null;
  const text=(p,n)=>String.fromCharCode(...m.cpu.memory.subarray(port+p,port+p+n));
  const field=p=>text(p+1,m.cpu.memory[port+p]);
  const jobs=[];
  for(let i=128;i<384;i+=64){
    const state=m.get(port+i);
    if(state)jobs.push({state,serial:m.get(port+i+4),rc:m.get(port+i+8),name:field(i+16),title:field(i+32)});
  }
  const reply=field(64),size=m.get(port+32);
  const view={jobs:jobs.sort((a,b)=>a.serial-b.serial),held:!!m.get(port+40),
    night:!!m.get(port+44),offline:!!m.get(port+48),reply:action?reply:''};
  if(action==='print'&&reply!=='QUEUE EMPTY'&&reply!=='PRINTER OFF LINE')
    view.listing=field(448)+' UTC\n'+text(12288,size)+'\nRETURN CODE '+m.get(port+16);
  if(action==='punch'&&size)view.tape=punch(text(12288,size));
  return view;
}
