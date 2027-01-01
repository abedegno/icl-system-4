import {format} from '../../docs/781a/cold.js';
import {readFileSync} from 'node:fs';
import {Rotating as Base,clock} from '../rotating/machine.mjs';
import {withChannels} from './channels.mjs';
export {clock};
export const Rotating=withChannels(Base);
export const media=()=>format(readFileSync('build/781a/installation.bin'));
import {DiscMachine} from '../rotating/storage.mjs';
export const Machine=withChannels(DiscMachine);
