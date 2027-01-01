// Count logical gate operations once, including template-backed initialisation.
// A recursive page lookup does not imply a second channel transfer.
export function observe(m){
 const io=m.io.bind(m),reads={},writes={},barriers={},templates={};
 const add=(o,k)=>o[k]=(o[k]??0)+1;
 const medium=n=>n>=2000000?'private':n>=1000000?'RDU':m.media.files.has(n)?'store':'sparse';
 m.io=()=>{
  const gate=n=>m.get(40960+n);
  const op=gate(64),address=gate(112),source=gate(116);
  const active=m.drums.now;
  if(op===1){
   let key=medium(address);
   if(key==='private'&&!m.privatePages.has(address)){
    key=source?'copy':'zero';
    if(source)add(templates,medium(source));
   }
   add(reads,key);
  }
  if(op===4)add(writes,medium(address));
  const type=['none','bring','reload','stage','checkpoint','move'][op];
  io();
  barriers[type]=(barriers[type]??0)+m.drums.now-active;
 };
 return ()=>{
  m.io=io;
  return {reads,writes,templates,barriers};
 };
}
