// Report 5 §§3,5 and Fig 2. Logical records, null tape marks.
// Header fields, flags offset and identifier contents are local conventions.
const B=4096,Q=40960;
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
const check=(ok,reason='Invalid backup tape')=>{if(!ok)throw Error(reason);};
const text=b=>new TextDecoder().decode(b.subarray(1,1+b[0]));
function put(b,s){
  const bytes=new TextEncoder().encode(s);
  check(bytes.length+1<=b.length);
  b[0]=bytes.length;b.set(bytes,1);
}
function owner(media,q){
  check(q===0||q===1,'Unaccredited quadrant');
  const names=media.files.get(q*Q+1);
  check(names?.length===B,'Missing name table');
  return text(names.subarray(1024));
}
function page(chapter,n,bytes){
  check(bytes?.length===B,'Short file page');
  const block=new Uint8Array(4120);
  view(block).setUint32(0,chapter);
  view(block).setUint32(4,n);
  block.set(bytes,24);
  return block;
}
function decode(tape,q,name){
  let pos=0;
  function block(size){
    const b=tape[pos++];
    check(b?.length===size);
    return b;
  }
  const label=block(80);
  check(text(label)==='EMAS-DUMP'&&label[12]===q&&label[13]<=1);
  const seq=view(label).getUint32(16),weekly=!!label[13];
  const files=new Map();
  while(true){
    check(tape[pos++]===null);
    if(tape[pos]===null)break;
    const chapter=files.size+1;
    const header=block(80);
    check(view(header).getUint32(0)===chapter);
    function read(n){
      const b=block(4120);
      check(view(b).getUint32(0)===chapter&&view(b).getUint32(4)===n);
      return b.slice(24);
    }
    const id=read(0),file=text(id.subarray(16)),count=id[32];
    check(text(id)===name&&file.length>=1&&file.length<=8&&!files.has(file));
    check(count>=1&&count<=32&&view(header).getUint32(4)===count+1);
    check([1,3].includes(id[33])&&id[34]<=2);
    check(tape[pos++]===null);
    const pages=[];
    for(let i=1;i<=count;i++)pages.push(read(i));
    files.set(file,{pages,access:id[33],grant:id[34]});
  }
  check(pos+1===tape.length);
  return {seq,weekly,files};
}

// Use only at a checkpoint, while no other writer can commit this image.
export function dump(media,q,seq,weekly=false){
  const name=owner(media,q),base=q*Q,index=media.files.get(base+2);
  check(Number.isInteger(seq)&&seq>0&&seq<=0xffffffff);
  check(index?.length===B&&text(index)===name,'Bad owner index');
  const v=view(index),label=new Uint8Array(80);
  put(label,'EMAS-DUMP');
  label[12]=q;label[13]=Number(weekly);
  view(label).setUint32(16,seq);
  const tape=[label],written=[];
  for(let p=128;p<3200;p+=24){
    const flags=index[p+13];
    if(!index[p]||!(flags&1)||(!weekly&&!(flags&2))||(index[p+11]&2))continue;
    const count=v.getUint16(p+18),first=v.getUint16(p+22),cell=v.getUint16(p+20);
    check(count>=1&&count<=32&&first>=720&&first+Math.min(count,16)<=Q);
    check(count<=16?cell===0:cell>=3200&&cell<=4092&&cell%4===0);
    const second=cell?v.getUint16(cell+2):0;
    if(cell)check(second>=720&&second+count-16<=Q);
    const id=new Uint8Array(B),header=new Uint8Array(80),chapter=written.length+1;
    view(header).setUint32(0,chapter);
    view(header).setUint32(4,count+1);
    put(id,name);put(id.subarray(16),text(index.subarray(p)));
    id[32]=count;id[33]=index[p+9];id[34]=index[p+10];
    tape.push(null,header,page(chapter,0,id),null);
    for(let j=0;j<count;j++){
      const at=base+(j<16?first+j:second+j-16);
      tape.push(page(chapter,j+1,media.files.get(at)));
    }
    written.push(p);
  }
  tape.push(null,null);
  const readback=decode(tape,q,name);
  check(readback.files.size===written.length);
  for(const p of written)index[p+13]&=~2;
  return tape;
}

// Restore to a new image. Rebuild descriptors and list cells from chapters.
// DEMONS reconstructs the allocation table when the replacement starts.
export function restore(media,q,tapes){
  const name=owner(media,q),base=q*Q;
  const selected=new Map();
  let previous=Infinity,complete=false;
  for(const tape of tapes){
    const {seq,weekly,files}=decode(tape,q,name);
    check(seq<previous,'Expected newest dump first');
    previous=seq;
    for(const [file,data] of files)if(!selected.has(file))selected.set(file,data);
    if(weekly){complete=true;break;}
  }
  check(complete,'Weekly checkpoint missing');
  check(selected.size<=128,'Owner index full');
  const out=structuredClone(media),index=new Uint8Array(B),v=view(index);
  for(const n of out.files.keys())if(n>=base+720&&n<base+Q)out.files.delete(n);
  out.files.set(base+2,index);
  put(index,name);put(index.subarray(32),'MANAGR.BASEFILE');put(index.subarray(48),'SS#GLA');
  v.setUint32(64,82640);v.setUint32(68,82656);v.setUint32(16,selected.size);
  let next=720,cell=3200;
  for(const [file,{pages,access,grant}] of selected){
    let hash=0;
    for(const c of file)hash=(hash*33+c.charCodeAt(0))&127;
    while(index[128+hash*24])hash=(hash+1)&127;
    const p=128+hash*24;
    put(index.subarray(p),file);
    index[p+9]=access;index[p+10]=grant;index[p+13]=1;
    v.setUint32(p+16,pages.length);v.setUint16(p+22,next);
    if(pages.length>16){
      v.setUint16(p+20,cell);
      v.setUint32(cell,next+16);
      cell+=4;
    }
    for(const page of pages)out.files.set(base+next++,page);
  }
  v.setUint32(8,(B-cell)/4);v.setUint32(12,cell);
  for(let i=cell;i<4092;i+=4)v.setUint32(i,i+4);
  return out;
}
