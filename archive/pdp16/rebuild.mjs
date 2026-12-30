import {distribution} from '../newcli/build-share.mjs';
import {adapt} from './adapt.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
const dir='build/toal78/pdp16';
mkdirSync(dir,{recursive:true});
writeFileSync(dir+'/image.json',JSON.stringify(await distribution(adapt)));
