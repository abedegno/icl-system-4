// Identify the DEIMOS material by directory entry and content, not the name alone.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {verifyDisks,catalogue} from '../../deimos-perm.mjs';
const dir=process.argv[2];
if(!dir)throw Error('Supply a directory containing rx02a.bin through rx02d.bin');
verifyDisks(dir);
const out='build/toal78/dcap';
mkdirSync(out,{recursive:true});
let driver;
for(const disk of 'abcd'){
 let b=readFileSync(join(dir,'rx02'+disk+'.bin'));
 if(b.length===524288)b=b.subarray(32,b.readUInt32BE());
 const files=Array.from(catalogue(b).values());
 console.log(disk,files.length,'files',files.filter(f=>/^(DUP|DVDUP|PARR|DOWN|SDVS|NODE|LP23|PRT|GATE|NSIW|DQS)/.test(f.name)).map(f=>f.name.trim()));
 if(disk==='a')driver=files.find(f=>f.name==='DVDUPY').data;
 if(disk==='d')assert.match(files.find(f=>f.name==='DUP11E').data.toString('latin1'),/10.APR.80/);
}
writeFileSync(out+'/DVDUPY',driver);
execFileSync('python3',['archive/sdvs/station.py','--archive',out+'/DVDUPY'],{stdio:'inherit',timeout:90000});
