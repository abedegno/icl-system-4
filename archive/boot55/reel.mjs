// Staging format only. First 30 pages are the translator and its work
// templates, followed by IPL, the supervisor runtime and two user runtimes.
import {gzipSync,gunzipSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
const block=4096;
const path=new URL('results/translator.gz',import.meta.url);
export function stage(tools,rdu){
 const pages=[0,9,49,51].map(i=>rdu.subarray(i*block,(i+1)*block));
 writeFileSync(path,gzipSync(Buffer.concat([tools,...pages]),{level:9}));
}
export function transfer(rdu,pages){
 const file=n=>pages.get(n-82000);
 const source=gunzipSync(readFileSync(path));
 if(source.length!==34*block)throw Error('Incomplete translator');
 const page=n=>source.subarray(n*block,(n+1)*block);
 function copy(n,target,data=page(n)){
  if(!target||!data.equals(target))throw Error('Unexpected difference in translator page '+n);
  target.set(data);
 }
 // Rebind only the installation-specific IPL state and local P2 gates.
 for(const [a,b] of [[1700,1760],[1800,1808],[2560,2576]])
  page(30).set(rdu.subarray(a,b),a);
 page(31).set(rdu.subarray(9*block+2300,9*block+2848),2300);
 for(const [i,n] of [[0,30],[9,31],[44,32],[50,32],[51,33]])
  copy(n,rdu.subarray(i*block,(i+1)*block));
 for(let i=0;i<27;i++)copy(i,file(83000+i));
 // Remove the maintenance installation's FFFE halfword.
 if(page(28).readUInt16BE(1438)!==65534)throw Error('Unexpected work template');
 page(28).writeUInt16BE(0,1438);
 for(const [key,n] of [[82518,27],[84320,27],[84321,29],[82512,28],[84323,28],[84276,32]])
  copy(n,file(key));
 // PERM also straddles two pages at byte 1750000 in the initial image.
 const pair=Buffer.alloc(2*block);
 pair.set(page(29),1750000%block);
 copy(29,file(82939),pair.subarray(0,block));
 copy(29,file(82940),pair.subarray(block));
 // Preserve the application reader, SVC and stream entries.
 const application=Buffer.from(page(29));
 for(const [a,b] of [[1432,1450],[1500,1516],[1850,1976]])
  application.set(file(84322).subarray(a,b),a);
 copy(29,file(84322),application);
}
