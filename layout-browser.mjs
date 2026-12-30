import {writeFileSync} from 'node:fs';
import {decks} from './archive/layout/decks.mjs';
const data=decks();
writeFileSync('docs/layout-decks.json',JSON.stringify({
  ARTHMANS:data.pdp16pd_arthmans,HLAYDCLS:data.lpd_hlaydcls,
  SAMPLE:'WORLD\n$E\n'
}));
