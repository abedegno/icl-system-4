// Only the packaged demonstration disc is admitted. No browser data.
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fresh,inspect,provenance} from '../fidelity/disc.mjs';
import {Cold} from '../../docs/781a/cold.js';
import {checkpoint,recover,rescueReel} from '../../docs/781a/recovery.js';
import {tapeRecords,tapeBytes} from '../../docs/tape.js';
const clock=()=>Date.UTC(1974,2,5,8);
const hash=b=>createHash('sha256').update(b).digest('hex');
const dir='build/continuity/';
mkdirSync(dir,{recursive:true});
const decks=JSON.parse(readFileSync('archive/fidelity/results/decks.json'));
function audit(media){
 assert.deepEqual(provenance(media),decks);
 for(const account of inspect(media))assert.equal(account.names.length,0);
 const pages=(first,n)=>hash(Buffer.concat(Array.from({length:n},(_,i)=>media.files.get(first+i))));
 return {rdu:hash(media.rdu),code:pages(83128,27),files:media.files.size};
}
function generate(){
 const media=fresh(),initial=audit(media),before=new Set(media.files.keys());
 const dump=checkpoint(new Cold(media,clock)),boot=rescueReel(media);
 return {initial,identity:audit(media),added:[...media.files.keys()].filter(n=>!before.has(n)),dump,boot,media};
}
const a=generate(),b=generate();
assert.deepEqual(a,b);
const manifest={installation:hash(readFileSync('docs/781a/day.bin')),before:a.initial,after:a.identity,added:a.added};
const path=mkdtempSync(dir+'rescue-');
for(const key of ['boot','dump']){
 const data=a[key],records=tapeRecords(data);
 assert.deepEqual(tapeBytes(records),data);
 writeFileSync(path+'/'+key,data,{flag:'wx'});
 manifest[key]={sha256:hash(data),bytes:data.length,records:records.length,marks:records.filter(r=>!r).length};
}
const records=tapeRecords(a.dump);
assert.deepEqual(records.slice(-2),[null,null]);
assert.ok(records.slice(0,-2).every(r=>r.length===4120));
for(const damage of [r=>r[1][87]^=1,r=>r.splice(2,1),r=>r.pop()]){
 const copy=structuredClone(records);
 damage(copy);
 assert.throws(()=>recover(a.boot,tapeBytes(copy)),/Incomplete recovery/);
}
const load=k=>new Uint8Array(readFileSync(path+'/'+k));
const {media,count}=recover(load('boot'),load('dump'));
assert.equal(count,records.length-3);
assert.deepEqual(media.files,a.media.files);
assert.deepEqual(media.rdu,a.media.rdu);
assert.deepEqual(audit(media),a.identity);
const m=new Cold(media,clock);
m.lines('GUEST1','GUEST2');
assert.ok(m.lines('DEMO','DEMO').slice(0,2).every(s=>s.includes('COMMAND:')));
console.log(JSON.stringify({...manifest,restored:count,decks},null,2));
