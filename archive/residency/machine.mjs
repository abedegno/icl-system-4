import {Session as Base,Tracks as Pack,clock} from '../session/machine.mjs';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
export {clock};
// Observation only. The guest builds the segment table and loads scratch 0.
const traced=Machine=>class extends Machine{
 traceFrame(n){
  const root=this.get(1996)&0xffffff;
  const row=this.get(root+4*(n>>4))&0xffffff;
  return this.get(row+4*(n&15))&4095;
 }
};
export const Session=traced(Base),Tracks=traced(Pack);
export const media=()=>format(readFileSync('build/781a/residency.bin'));
