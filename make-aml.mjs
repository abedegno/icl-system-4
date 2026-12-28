import { compileArchive } from './docs/imp-self.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

// Four JOANNEL printouts, 29 May 1974. Keep all experimental changes
// here so the source files can be compared with the numbered lines.
export function amlModules() {
  const hashes = {
    OLDAMLS:'024948e60896057c233dea67ca3f8e15934456c81bf5d57a6122670e4f4a890c',
    OLDAML4S:'54b989fa2ab26040d5e8a3cfe0ae4771a13ef3fcb6645a61a3324f3382fba1ba',
    OLDAML5S:'6ba0fed1fb6ed876792c2f2804a83e640844eb1074580951b60c2e6dcb29219a',
    OLDALGS:'756bbf7b48f90338b4876f16470062034c8c6d2a86415fe1817ad60c3b6809cc',
  };
  return Object.entries(hashes).map(([name,hash])=>{
    const bytes=readFileSync('archive/late-emas/'+name+'.imp');
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
    let source=bytes.toString('latin1');
    if(name==='OLDAMLS') source=source.replace('AREND,J)=1','AREND,J)=0').replace("11/1/73\n    '","11/1/73\n'");
    if(name==='OLDALGS') source=source.replace('%CONSTSHORTINTEGER ZX','%OWNSHORTINTEGER ZX');
    if(name==='OLDAML5S') source=source
      .replace('FL=F(FF+1)<<8','FL=(F(FF+1)&63)<<8')
      .replace('%OWNSHORTINTEGERARRAY FORM(', '%EXTERNALSHORTINTEGERARRAY FORM(')
      .replace('%EXTRINSICBYTEINTEGERARRAY PTR1(', '%EXTRINSICSHORTINTEGERARRAY PTR1(')
      .replace('%EXTRINSICINTEGERARRAY PTR2(', '%EXTRINSICSHORTINTEGERARRAY PTR2(');
    return compileArchive(Buffer.from(source,'latin1'),0x810000);
  });
}
