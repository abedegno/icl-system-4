// Decode the guest tape independently of the routing algorithm.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const dir='build/toal78/dcap/';
const listing=readFileSync(dir+'LISTING','latin1');
assert.match(listing,/^0 WARNINGS$/m);
assert.equal(readFileSync(dir+'DATA').readUInt32BE(0),2144);
const file=readFileSync(dir+'TAPE');
const start=file.readUInt32BE(4),end=file.readUInt32BE(0);
assert.equal(start,16);
assert.ok(end>start&&end<=file.length);
const tape=file.subarray(start,end);
assert.equal(tape.length,871);
const lines=tape.toString('latin1').split('\r');
assert.equal(lines.splice(0,3).join(' '),'S M69 T');
assert.equal(lines.splice(-2).join(' '),'R ');
// Expected connectivity from the manual's pin maps. A1 is the HEXINV
// package. B1 and B2 each use the first two NAND gates.
const nets=[
 'E A1.1','F A1.5','H A1.11',
 'A1.2 A1.3 B1.1 B2.1','A1.4 B1.4 B2.3',
 'A1.6 A1.9 B1.2 B1.3','A1.8 B2.2 B2.4',
 'A1.10 B1.13 B1.5 B2.13 B2.5',
 'B1.12 J','B1.6 K','B2.12 L','B2.6 M'
].map(s=>s.split(' '));
const pins=new Map();
for(const p of nets.flat()){
 const [chip,n]=p.split('.'),i=Number(n);
 const x=n?220*Number(chip[1])+20*(i<=7?i-1:14-i):0;
 const y=n?(chip[0]==='A'?0:120)+(i<=7?50:110):50*'ABCDEFHJKLMNPRSTUV'.indexOf(p);
 assert.ok(!pins.has(x+','+y));pins.set(x+','+y,p);
}
const simple=s=>s.trim().replace(/^A\('(.)'\)$/,'$1').replace(/^IC\('(.)',(\d)\) : PIN +(\d+)$/,'$1$2.$3');
const schedule=new Map();
for(const match of listing.matchAll(/^\s*(\d+) +(.+?) +-> +(.+?) +([BT]) +(\d+\.\d) *$/gm)){
 const [,no,a,b,layer,len]=match;
 schedule.set(Number(no),[simple(a),simple(b),layer,Number(len)]);
}
let x=0,y=0;
function move(dx,dy){
 x+=Number(dx);y+=Number(dy);
 const p=pins.get(x+','+y);
 assert.ok(p,'unexpected position '+x+','+y);
 return p;
}
const seen=new Set(),edges=new Map();
const rows=['wire,listing_from,listing_to,layer,length_inches,first_post,second_post,first_x,first_y,second_x,second_y'];
while(lines.length){
 const [one,t,other,u]=lines.splice(0,4);
 const [,no,code,dx,dy]=one.match(/^N(\d{4})M([0-7]{2})X([+-]\d{4})Y([+-]\d{4})$/);
 assert.equal(t,'T');assert.equal(u,'T');
 const a=move(dx,dy),first=[x,y];
 const [,tx,ty]=other.match(/^M68X([+-]\d{4})Y([+-]\d{4})$/);
 const b=move(tx,ty);
 const [from,to,layer,length]=schedule.get(Number(no));
 assert.deepEqual([a,b].sort(),[from,to].sort());
 assert.equal((parseInt(code,8)+2)/2,length);
 assert.equal(Math.trunc(2*(Math.hypot(+tx,+ty)/200+0.99))/2,length);
 assert.ok(!seen.has(no));seen.add(no);
 assert.ok(nets.some(net=>net.includes(a)&&net.includes(b)));
 for(const [p,q] of [[a,b],[b,a]]){
  if(!edges.has(p))edges.set(p,[]);
  edges.get(p).push(q);
 }
 rows.push([no,from,to,layer,length,a,b,...first,x,y].join(','));
}
assert.equal(seen.size,21);assert.equal(schedule.size,21);
for(const net of nets){
 const connected=new Set([net[0]]);
 for(const p of connected)for(const q of edges.get(p))connected.add(q);
 assert.deepEqual(connected,new Set(net));
}
writeFileSync(dir+'demult2.tap',tape);
writeFileSync(dir+'wires.csv',rows.join('\n')+'\n');
console.log(tape.length,'tape bytes,',seen.size,'wires,',nets.length,'nets,',pins.size,'contacts');
