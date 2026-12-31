import {readFileSync,writeFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {source,save} from './archive/newcli/test-disc.mjs';
const dir='build/late-sysgen/',id=process.argv[2];
const m=new DiscMachine(readFileSync(dir+id+'.disc'),{wide:true,libraries:true});
const u=await m.login('GUEST1');
source(u,'RETIRE',readFileSync('archive/newcli/retire.imp','ascii').trimEnd().split('\n'));
writeFileSync(dir+id+'-kit.disc',save(m,u));
