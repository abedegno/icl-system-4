// Guest-written count followed by ASCII lines. The device only renders bytes.
export function printerOutput(media,q,user=false){
  const first=q*40960+(user?8:4),page=media.files.get(first);
  if(!page)return '';
  const size=new DataView(page.buffer,page.byteOffset).getUint32(0);
  if(!size||size>(user?4096:16384)-4)return '';
  const paper=new Uint8Array(size);
  for(let i=0;i<size;i++){
    const n=i+4;
    paper[i]=media.files.get(first+(n>>12))?.[n&4095]??32;
  }
  return new TextDecoder().decode(paper);
}
