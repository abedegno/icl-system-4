import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {residentTerminal} from '../../docs/shared-run.js';
import {StudentMachine,bootStudent} from '../toal78/machine.mjs';
import {decks} from './share.mjs';
import {formatAccounts} from '../toal78/disc.mjs';
import {bootDisc} from '../toal78/format.mjs';

export async function distribution(adapt,{options=false}={}) {
  const image=JSON.parse(readFileSync('docs/bcis-resident.html','utf8').split('id="volume">')[1].split('</script>')[0]);
  const {cell,inherit}=decks(image);
  adapt?.(image);
  const {bci}=JSON.parse(readFileSync('docs/shared475.json','ascii'));
  const files=new Map(image.files);
  if(options) {
    const stub='%BYTEINTEGERFN OPT(%BYTEINTEGER SH)\n %RESULT=0\n%END';
    assert.ok(files.get('BCIS').includes(stub));
    const original=files.get('BCIS');
    const begin=original.indexOf('%ROUTINE INVOKE('),end=original.indexOf('%ROUTINE DOTCO\n',begin);
    assert.ok(begin>0 && end>begin);
    const recovered=original.slice(0,begin)+readFileSync('archive/newcli/invoke.imp','ascii')+original.slice(end);
    files.set('BCIS',recovered.replace(stub,readFileSync('archive/newcli/readopt.imp','ascii').trimEnd()));
  }
  const builder=residentTerminal(new StudentMachine(16,'GUEST1.TOALBASE'),bci,'GUEST1',
    ['SRC1','SRC6'].map(k=>[k,files.get(k)]));
  await builder.line('GUEST1');
  await builder.line('DEMO');
  for(const i of [1,6]) {
    assert.match(await builder.line('IMP SRC'+i+',MOD'+i),/COMPILED SUCCESSFULLY/);
    files.set('MOD'+i,builder.director.read('MOD'+i,true));
    console.log('Compiled MOD'+i);
  }
  await builder.line('LOGOFF');
  image.files=[...files];
  const s=await bootStudent(image);
  assert.equal(s.enter('IMP(BCIS,BCIO)').message,'Compiled BCIO\n');
  assert.equal(s.enter('LINK(RELINK)').message,'Linked NEXTBASE\n');
  assert.equal(s.enter('#SETBASE(NEXTBASE)').message,'BASEFILE SET TO NEXTBASE\n');
  assert.equal(s.enter('QUIT').waiting,false);
  const built=s.director.read('NEXTBASE',true);
  image.catalogue.find(([k])=>k===image.selection[0])[1]=built;
  console.log('Linked BASEFILE',Buffer.from(built.slice(1),'base64').readUInt32BE(8));
  const source='S%CONTROL 0\n%TRUSTEDPROGRAM\n%CONSTINTEGER LIB=8519680,CELLS=8519968\n'
    +cell+inherit+readFileSync('archive/newcli/tools.imp','ascii');
  const tools=options?source.replace('%ENDOFFILE',readFileSync('archive/newcli/option.imp','ascii')+'%ENDOFFILE'):source;
  image.files.push(['LIBSRC',tools]);
  if(options) image.files.push(['FLSRC','S'+readFileSync('archive/newcli/flist.imp','ascii')]);
  return image;
}

// Have the new subsystem create its own indexes. Earlier TOALLIB cells
// use a different layout and must never be reinterpreted as SERVAS LRF.
export async function libraryPack(image,options) {
  const files=image.files.filter(([k])=>!['TOALLIB','PROBEO'].includes(k));
  files.push(['PROBES','S'+readFileSync('archive/toal78/probes.imp','ascii')],
    ['DEMOX','S'+readFileSync('archive/newcli/count.imp','ascii')]);
  return bootDisc(await formatAccounts({...image,files},undefined,s=>{
    for(const [command,result] of [
      ['IMP(PROBES,PROBEO)','Compiled PROBEO\n'],
      ['USERLIB(TOOLS)','USERLIB TOOLS\n'],
      ['IMP(LIBSRC,LIBOBJ)','Compiled LIBOBJ\n'],
      ...(files.some(([name])=>name==='FLSRC')?[["IMP(FLSRC,FLOBJ)",'Compiled FLOBJ\n']]:[])])
      assert.equal(s.enter(command).message,result,command);
  },options));
}
