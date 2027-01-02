import {observed} from './check.mjs';
import {Session as Base,media,clock} from './machine.mjs';
import {live} from '../rotating/live.mjs';
import assert from 'node:assert/strict';
const Session=observed(Base);
const m=new Session(media(),clock);
await live(m,media,Session);
console.log(m.observations);
assert.ok(m.observations.dispatches>500&&m.observations.cells>0);
