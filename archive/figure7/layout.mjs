import assert from 'node:assert/strict';
// Whitfield & Wight, table 2. Only the rows marked RESIDENT.
const components={
 SPAM:[0xa370,0x19c0],CEDRIC:[0x23c8,0x1c18],PART:[0x3f88,0x3510],
 FAST:[0x26e0,0x1c68],TAPE:[0x32a8,0xa98],SLOW:[0x1520,0x8d0],PERM:[0x618,0x140]
};
const sum=a=>a.reduce((s,n)=>s+n,0),page=4096,round=n=>Math.ceil(n/page);
const entries=Object.values(components);
const [code,data]=[0,1].map(i=>sum(entries.map(r=>r[i])));
const total=code+data;
const pages=1024*1024/page,free=201,reserve=pages-free;
assert.equal(total,137080);
const layouts={tight:round(total),split:round(code)+round(data),byModule:sum(entries.map(r=>round(sum(r)))),bySection:sum(entries.flat().map(round))};
// Region accounting for the local machine, inclusive page numbers.
const regions=[[0,49,'low'],[50,52,'tables'],[53,74,'ports and staging'],[75,250,'available'],[251,252,'sharing and sections'],[253,253,'tables'],[254,255,'PART']];
let at=0;
const local={};
for(const [lo,hi,label] of regions){
 assert.equal(lo,at);at=hi+1;
 local[label]=(local[label]??0)+hi-lo+1;
}
assert.equal(at,pages);
assert.equal(local.tables,4);
assert.equal(local.available,176);
assert.ok(1035328+72<=1036288);
assert.equal(1036288+4096,1040352+32);
assert.ok(4096+27336+8<=31488&&31488+976<=32768);
export const budget={components,code,data,total,reserve,unexplained:reserve*page-total,layouts,local,gap:free-local.available};
