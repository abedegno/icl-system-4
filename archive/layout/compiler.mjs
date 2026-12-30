import {compileArchive} from '../../docs/imp-self.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {decks} from './decks.mjs';

const sam=decks().pdp16pd_mynewsam;
const algebra=readFileSync('archive/late-emas/OLDALGS.imp');
for(const options of [0x800000,0x810000]){
  for(const [name,deck,id,count] of [['MYNEWSAM',Buffer.from(sam),'DATABUS',1],['OLDALGS',algebra,'ZX',26]]){
    assert.throws(()=>compileArchive(deck,options),e=>{
      const errors=e.log.split('\n').filter(s=>/^\*.*FAULT /.test(s));
      console.log(name,options.toString(16),errors.length,errors[0]);
      return errors.length===count && errors.every(s=>s.includes('FAULT 29 ') && s.includes(id));
    });
  }
}
