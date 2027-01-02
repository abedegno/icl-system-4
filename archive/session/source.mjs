import {decks} from '../781a/day/profile.mjs';
import {readFileSync} from 'node:fs';
export async function source(trial=false){
 const d=decks(n=>readFileSync('archive/781a/cold/'+n,'ascii'));
 for(const name of ['native','rotating','installation',...(trial?['session']:[])])
  (await import('../'+name+'/profile.mjs')).adapt(d);
 return d;
}
