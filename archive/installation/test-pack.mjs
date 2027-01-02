// Explicit test switch. Production builds and the older day tests default
// to their own machines. Restoration must use the same processor as IPL.
import {Cold as Day,format} from '../../docs/781a/cold.js';
import {recoverFiles as restore} from '../../docs/781a/volumes.js';
export {format};
const cohort=process.env.EMAS_COHORT==='1';
const pool=process.env.EMAS_POOL==='1';
const residency=process.env.EMAS_RESIDENCY==='1';
const session=process.env.EMAS_SESSION==='1';
const installed=process.env.EMAS_INSTALLATION==='1';
export const Cold=cohort?(await import('../cohort/machine.mjs')).Session:pool?(await import('../figure7/pool.mjs')).Session:residency?(await import('../residency/machine.mjs')).Session:session?(await import('../session/machine.mjs')).Session:installed?(await import('./machine.mjs')).Rotating:Day;
export const pack=cohort?'build/781a/cohort.bin':pool?'build/781a/pool.bin':residency?'build/781a/residency.bin':session?'build/781a/session.bin':installed?'build/781a/installation.bin':'build/781a/day.bin';
export const recoverFiles=(media,stacks,serial,pair=0)=>restore(media,stacks,serial,pair,Cold);
