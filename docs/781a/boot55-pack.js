// Change mounted media only after the guest has verified the replacement.
export function replacement(media){
 const rdu=new Uint8Array(52*4096),files=new Map(media.files);
 for(let i=0;i<55;i++){
  const page=files.get(66000+i);
  if(page?.length!==4096)throw Error('Incomplete generation');
  if(i<52)rdu.set(page,i*4096);
  else files.set(84272+i-52,page.slice());
 }
 return {rdu,files};
}
