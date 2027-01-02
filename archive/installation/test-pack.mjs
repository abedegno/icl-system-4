// Explicit test switch. Production builds and the older day tests default
// to their own machines. Restoration must use the same processor as IPL.
import {Cold as Day,format} from '../../docs/781a/cold.js';
import {recoverFiles as restore} from '../../docs/781a/volumes.js';
export {format};
const residency=process.env.EMAS_RESIDENCY==='1';
const session=process.env.EMAS_SESSION==='1';
const installed=process.env.EMAS_INSTALLATION==='1';
export const Cold=residency?(await import('../residency/machine.mjs')).Session:session?(await import('../session/machine.mjs')).Session:installed?(await import('./machine.mjs')).Rotating:Day;
export const pack=residency?'build/781a/residency.bin':session?'build/781a/session.bin':installed?'build/781a/installation.bin':'build/781a/day.bin';
export const recoverFiles=(media,stacks,serial,pair=0)=>restore(media,stacks,serial,pair,Cold);
