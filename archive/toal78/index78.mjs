// EMAS Report 2, figs 2–4. Field widths are documented. Header offsets,
// hash, probing and placement of extents in this small pack are local.
export const page=4096, segment=65536, users=['GUEST1','GUEST2'];
export const indexAt=n=>(8+n)*page, area=n=>8+96*n;
export const size=200*segment;
const enc=new TextEncoder();
const text=new TextDecoder();
export function string(a,p,s,width=16) {
  if(s.length>=width) throw Error('Name too long');
  a.fill(0,p,p+width);
  a[p]=s.length;
  a.set(enc.encode(s),p+1);
}
export function name(a,p) { return text.decode(a.subarray(p+1,p+1+a[p])); }
export function indexPage(disc,n) {return disc.subarray(indexAt(n),indexAt(n)+page);}
export function descriptor(a,id,create=false) {
  let slot=0;
  for(const c of enc.encode(id)) slot=(slot+c)&127;
  for(let i=0;i<128;i++) {
    const p=128+24*((slot+i)&127);
    if(!a[p]) return create?p:0;
    if(name(a,p)===id) return p;
  }
  throw Error('Index full');
}
export function initialise(disc,n,selection,accounts=users) {
  const a=indexPage(disc,n), v=new DataView(a.buffer,a.byteOffset,page);
  a.fill(0);
  string(a,0,accounts[n],8);
  v.setUint16(8,224);
  v.setUint16(10,3200);
  for(let p=3200;p<4092;p+=4) v.setUint16(p+2,p+4);
  selection.forEach((s,i)=>string(a,16+16*i,s));
}
export function insert(a,id,block,shared=false) {
  const p=descriptor(a,id,true), v=new DataView(a.buffer,a.byteOffset,page);
  if(a[p]) throw Error('Duplicate file '+id);
  string(a,p,id,9);
  a[p+9]=15;
  a[p+10]=shared?8:0;
  v.setUint16(p+18,16);
  v.setUint16(p+22,block*16);
  v.setUint32(12,v.getUint32(12)+16);
}
// Inventory checks at restart. No examination of the selected name.
export function checkDisc(disc,accounts=users) {
  if(accounts.length!==2 || accounts[0]===accounts[1] ||
    accounts.some(u=>!/^([A-Z0-9]{6})$/.test(u))) throw Error('Invalid account pair');
  if(disc.length!==size) throw Error('Incorrect pack length');
  for(let n=0;n<users.length;n++) {
    const a=indexPage(disc,n), v=new DataView(a.buffer,a.byteOffset,page);
    if(name(a,0)!==accounts[n]) throw Error('Index owner mismatch');
    for(let i=16;i<128;i+=16) if(a[i]>15) throw Error('Invalid subsystem identifier length');
    const used=new Set(), cells=new Set();
    function claim(at) {
      if(at<3200||at>4092||at%4||cells.has(at)) throw Error('Bad cell chain');
      cells.add(at);
    }
    for(let p=128;p<3200;p+=24) {
      if(!a[p]) continue;
      const block=v.getUint16(p+22)/16;
      if(!Number.isInteger(block)||block<area(n)+4||block>area(n)+80||
         used.has(block)||![16,32].includes(v.getUint16(p+18))||a[p+9]>15||a[p+10]>15||
         a[p]>8||descriptor(a,name(a,p))!==p) throw Error('Bad file descriptor at '+p);
      used.add(block);
      if(v.getUint16(p+18)===32) {
        const next=v.getUint16(p+16)/16;
        if(!Number.isInteger(next)||next<area(n)+4||next>=area(n)+80||used.has(next))
          throw Error('Bad continuation block');
        // The extension at +16 must agree with the ordinary service
        // 162 slot chain, including the reserved unnamed second slot.
        const meta=(area(n)+81)*segment;
        const head=meta+(block-area(n))*24, tail=meta+(next-area(n))*24;
        const m=new DataView(disc.buffer,disc.byteOffset,disc.length);
        if(block===area(n)+80 || name(disc,head)!==name(a,p) ||
           m.getUint16(head+10)!==8192+tail-meta || m.getUint32(head+16)!==32 ||
           disc[tail] || disc[tail+9]!==1 || m.getUint16(tail+10))
          throw Error('Bad continuation slot chain');
        used.add(next);
      }
      const list=v.getUint16(p+20);
      if(list) {
        claim(list);
        if((v.getUint16(list)&4095)!==9-n || v.getUint16(list+2))
          throw Error('Bad permission cell');
      }
      a[p+11]=a[p+12]=0;
    }
    if(v.getUint32(12)!==used.size*16) throw Error('File page count mismatch');
    let free=0;
    for(let p=v.getUint16(10);p;p=v.getUint16(p+2)) {
      claim(p);
      free++;
    }
    if(cells.size!==224||v.getUint16(8)!==free) throw Error('Bad free cell count');
  }
}
