// Explicit test switch. Production builds and the older day tests default
// to their own machines. Restoration must use the same processor as IPL.
import {Cold as Day,format} from '../../docs/781a/cold.js';
import {recoverFiles as restore} from '../../docs/781a/volumes.js';
export {format};
const installed=process.env.EMAS_INSTALLATION==='1';
export const Cold=installed?(await import('./machine.mjs')).Rotating:Day;
export const pack=installed?'build/781a/installation.bin':'build/781a/day.bin';
export const recoverFiles=(media,stacks,serial,pair=0)=>restore(media,stacks,serial,pair,Cold);
