// Local keyboard switch for the late-A library trial. A tab between lines
// queues one record on each terminal before restarting the processor.
import {createInterface} from 'node:readline';
import {readFileSync,writeFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {volume} from './docs/terminal-volume.js';

const [, ,path='build/toal78/libraries.disc',saveAs]=process.argv;
const site=new DiscMachine(readFileSync(path),{libraries:true});
const users=['GUEST1','GUEST2'];
const sessions=[];
for(const id of users) sessions.push((await site.login(id)).director);
console.log('Prefix each line with 1 or 2 and a space. Separate simultaneous lines with a tab.');
const input=createInterface({input:process.stdin,terminal:false});
for await (const line of input) {
  const requests=line.split('\t').map(item=>{
    const match=/^([12]) ([ -~]{0,767})$/.exec(item);
    if(match) return {i:Number(match[1])-1,line:match[2]};
  });
  if(requests.some(r=>!r || !sessions[r.i]) ||
     new Set(requests.map(r=>r.i)).size!==requests.length) {
    console.log('Use one record per active terminal, e.g. 2 LIBANAL(GUEST1.MATH)');
    continue;
  }
  for(const {i,line} of requests) {
    const d=sessions[i];
    d.put(volume.symbols.LINE,Buffer.from(line+'\n'));
    site.resumeTerminal(d.process);
  }
  while(requests.some(r=>sessions[r.i].process.status==='ready'))
    if(!site.runSlice()) throw Error('Guest stopped');
  for(const {i} of requests) {
    const response=sessions[i].response();
    console.log(users[i],response.message.trimEnd(),response.prompt);
    if(!response.waiting) {
      site.close(users[i]);
      sessions[i]=null;
    }
  }
  if(sessions.every(d=>!d)) {
    if(saveAs) writeFileSync(saveAs,site.image(),{flag:'wx'});
    break;
  }
}
if(saveAs && sessions.some(Boolean)) throw Error('Log off both users before saving');
