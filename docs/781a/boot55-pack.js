// Change mounted media only after the guest has verified the replacement.
export function replacement(media,tools=false){
 const rdu=new Uint8Array(52*4096),files=new Map(media.files);
 for(let i=0;i<57;i++){
  const page=files.get(66000+i);
  if(page?.length!==4096)throw Error('Incomplete generation');
  if(i<52)rdu.set(page,i*4096);
  else files.set(84270+i-52,page.slice());
 }
 if(tools){
  // Mount the translator extent written by USER01. The station reader
  // and P2 device gates remain specific to this installation.
  const get=i=>{
   const block=files.get(66000+i);
   if(block?.length!==4096)throw Error('Missing tool page '+i);
   return block.slice();
  };
  for(let i=0;i<27;i++)files.set(83000+i,get(60+i));
  for(const [address,i] of [[82518,87],[84320,87],[82512,88],[84323,88],[84321,89],[84276,92]])
   files.set(address,get(i));
  const pair=new Uint8Array(8192);
  pair.set(get(89),1750000%4096);
  files.set(82939,pair.slice(0,4096));
  files.set(82940,pair.slice(4096));
  rdu.set(get(90));
  for(const n of [44,50,51])rdu.set(get(92),n*4096);
 }
 return {rdu,files};
}
