import {Session as Base,Tracks as Disk,clock} from '../residency/machine.mjs';
import {format} from '../../docs/781a/cold.js';
import {observed} from '../residency/check.mjs';
import {readFileSync} from 'node:fs';
export {clock};
export const media=()=>format(readFileSync('build/781a/pool.bin'));
const pooled=Machine=>class extends Machine{
 get pooled(){return true}
};
export const Session=pooled(Base),Tracks=pooled(Disk),Checked=observed(Session);
