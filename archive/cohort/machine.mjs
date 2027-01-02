import {readFileSync} from 'node:fs';
import {format} from '../../docs/781a/cold.js';
export {Session,Tracks,clock} from '../figure7/pool.mjs';
export const media=()=>format(readFileSync('build/781a/cohort.bin'));
