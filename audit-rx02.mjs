// Read-only DEIMOS RX02 survey. The 1979 DIR and FSYS1S listings on D
// give the logical layout. RX022S's interleave is for physical media.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {basename} from 'node:path';
import assert from 'node:assert/strict';

const files=process.argv.slice(2);
if(!files.length) throw Error('Supply one or more logical RX02 .bin images');
for(const path of files) {
  const disk=readFileSync(path);
  assert.equal(disk.length,77*13*512);
  const word=p=>disk.readUInt16LE(p);
  const block=i=>disk.subarray(i*512,(i+1)*512);
  const used=new Set(), hits=[], names=[], stale=[];
  const search=(where,data)=>{
    const found=data.toString('latin1').toUpperCase().match(/ECSLIB|TOALS|NEWCLI|SYSTEM4|NOTIFY|JIOCP|SIM2|BCIS/g);
    if(found) hits.push([where,[...new Set(found)]]);
  };
  for(let dir=0;dir<64;dir++) for(let slot=0;slot<51;slot++) {
    const p=(97+dir)*512+10*slot;
    const name=Array.from(disk.subarray(p,p+6),b=>String.fromCharCode(b&127)).join('').trim();
    let n=word(p+6);
    if(!n) {
      if(name.match(/^[A-Z0-9]+$/)) stale.push(dir+'.'+name);
      continue;
    }
    const id=dir+'.'+name, chain=[];
    names.push(id);
    while(n) {
      assert(n>=161 && n<1001 && !used.has(n),id+' bad chain at '+n);
      used.add(n);
      const descriptor=88*512+4*n;
      assert.equal(word(descriptor),word(p+8),id+' tag mismatch at '+n);
      chain.push(block(n));
      n=word(descriptor+2);
    }
    search(id,Buffer.concat(chain));
  }
  // Preserve adjacency across consecutive unclaimed blocks only.
  const residue=Buffer.from(disk);
  let nonzero=0,tagged=0;
  for(let n=161;n<1001;n++) {
    if(used.has(n)) residue.fill(0,n*512,(n+1)*512);
    else {
      if(block(n).some(Boolean)) nonzero++;
      if(word(88*512+4*n)) tagged++;
    }
  }
  search('reserved and directory',residue.subarray(0,161*512));
  search('unclaimed',residue.subarray(161*512));
  console.log(basename(path),createHash('sha256').update(disk).digest('hex'));
  console.log({files:names.length,used:used.size,unclaimed:840-used.size,nonzero,tagged,stale:stale.length,hits});
  if(process.env.VERBOSE) console.log({names,stale});
}
