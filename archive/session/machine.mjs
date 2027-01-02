import {terminals} from './terminal.mjs';
import {Rotating,Machine as TrackBase,clock} from '../installation/machine.mjs';
import {controller} from './channel.mjs';
import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
export const Session=terminals(controller(Rotating));
export const Tracks=terminals(controller(TrackBase));
export const media=()=>format(readFileSync('build/781a/session.bin'));
export {clock};
