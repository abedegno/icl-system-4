import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const n=Number(process.argv[2]||5);
const m=new Boot55(format(readFileSync(process.argv[3]||'docs/781a/boot55.bin')));
// Sensitivity control. Keep the guest image unchanged and make the
// selector complete each request before the processor continues.
if(process.argv.includes('--serial')){
 const transfer=m.io.bind(m);
 m.io=()=>{transfer();m.drums.drain()};
}
function all(f){
 const result=m.lines(...Array.from({length:n},(_,i)=>typeof f==='function'?f(i):f));
 return result.slice(0,n);
}
all(i=>'USER'+String(i+1).padStart(2,'0'));
for(const line of ['DEMO','EDIT(S)','%BEGIN','WRITE(1,1)','%ENDOFPROGRAM','.'])all(line);
const bins={},first=[],grants=new Set(),domain=new Set();
let prev,changes=0,overlap=0,compilers=0,dispatch=0;
m.observe=p=>{
 const id=m.get(p+124),kind=m.get(p+120);
 if(id!==prev){changes++;prev=id}
 dispatch++;
 if(m.drums.active)overlap++;
 let concurrent=0,held=0,credit=m.get(41004);
 for(let r=65536;r<=72576;r+=128)if(m.get(r)>=2){
  held+=m.get(r+68);
  if(m.get(r+120)===2)concurrent++;
 }
 compilers=Math.max(compilers,concurrent);
 grants.add(m.get(p+68));
 if(kind===2&&!domain.has(id)){domain.add(id);first.push([id,dispatch,held,credit])}
 const key=[kind,m.get(p),m.get(p+4)].join('/');
 bins[key]=(bins[key]||0)+1;
};
const at=m.drums.now;
assert.deepEqual(all('IMP(S,O)'),Array(n).fill('SAVED\nCOMMAND:'));
console.log(JSON.stringify({n,dispatch,changes,overlap,compilers,peak:m.peak,refs:m.shared,chains:m.drums.decisions||0,grants:[...grants],first,bins,seconds:(m.drums.now-at)/1e9}));
