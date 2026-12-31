import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {residentTerminal} from '../../docs/shared-run.js';
import {StudentMachine,bootStudent} from '../toal78/machine.mjs';
import {assemble} from '../../docs/usercode.js';
import {imp8Sources} from '../../imp8.mjs';
import {decks} from './share.mjs';
import {formatAccounts} from '../toal78/disc.mjs';
import {bootDisc} from '../toal78/format.mjs';

function invocation() {
  const gates=assemble(readFileSync('archive/newcli/monitor-gates.uc','ascii'));
  const at=gates.symbols.get('MONITOR');
  const bytes=Buffer.from(gates.bytes.subarray(at));
  assert.ok(at>=2324 && bytes.length<=256 && bytes.length%4===0);
  const words=bytes.toString('hex').toUpperCase().match(/.{8}/g);
  const table=' %CONSTINTEGERARRAY GATES(0:'+ (words.length-1) +')=%C\n'+
    words.map(x=>" X'"+x+"'").join(',%C\n');
  const install=[' PCOUNT=ADDR(GATES(0))',' *L_1,PCOUNT',' *L_2,PERM',' *MVC_'+at+'('+bytes.length+',2),0(1)'];
  for(const [n,key] of [[31,'MONITOR'],[17,'TVC1'],[23,'ABC10']]){
    const target=gates.symbols.get(key);
    assert.ok(target>=at && target<at+bytes.length);
    install.push(" INTEGER(PERM+"+(4*n)+")=X'"+(0x47f0c000+target).toString(16).toUpperCase()+"'");
  }
  return readFileSync('archive/newcli/invoke.imp','ascii')
    .replace(' ! GATE WORDS',table).replace(' ! INSTALL GATES',install.join('\n'));
}

export async function distribution(adapt,{options=false}={}) {
  const image=JSON.parse(readFileSync('docs/bcis-resident.html','utf8').split('id="volume">')[1].split('</script>')[0]);
  const {cell,inherit}=decks(image);
  adapt?.(image);
  const {bci}=JSON.parse(readFileSync('docs/shared475.json','ascii'));
  const files=new Map(image.files);
  let commands='';
  if(options) {
    // Only the late-A two-terminal pack. Move the MODIFY dialogue into
    // LIBOBJ. LINK still needs the common JOINO entry during installation.
    const deck=files.get('SRC6');
    const start=deck.indexOf('%EXTERNALROUTINE MOD475(');
    const endModify=deck.indexOf("! Users' Guide p.52",start);
    assert.ok(start>0 && endModify>start);
    commands=deck.slice(start,endModify).replace('MOD475','MODIFY')
      .replace(' %CONSTINTEGER CTL',` %EXTERNALROUTINESPEC WAIT475(%STRING(15) S)
 %EXTERNALROUTINESPEC COMB475(%STRING(8) S)
 %CONSTINTEGER CTL`).replace('COMBINE475','COMB475').replace('NOTICE475','SAY');
    const obey=readFileSync('archive/newcli/obey.imp','ascii');
    files.set('SRC6',(deck.slice(0,start)+deck.slice(endModify))
      .replace(/%ROUTINE RR\([\s\S]*?(?=%EXTERNALROUTINE PARM475)/,'')
      .replace(/%STRINGFN FAULTMESSAGE\([\s\S]*?%END\n/,'')
      .replace('%ROUTINE WAIT475(',obey+'%EXTERNALROUTINE WAIT475(')
      .replace(' STRING(SD+600)=PROMPT',' %RETURN %IF RECORD475#0\n STRING(SD+600)=PROMPT')
      .replace('  L=X\n  %IF INTEGER(SD+544)', '  L=X\n  X=REDIR475 %IF EP=9 %AND X=0\n  %IF INTEGER(SD+544)')
      .replace('%ROUTINE COMBINE475','%EXTERNALROUTINE COMB475')
      .replace('COMBINE475(ITEM)','COMB475(ITEM)')
      .replace(' ! Split off only',` I=ENTER(3,"WAIT475",V,GP,VECTOR475("WAIT475",12))
 I=ENTER(3,"COMB475",V,GP,VECTOR475("COMB475",12))
 ! Split off only`)
      .replace(/^ I=ENTER\(3,"MODIFY".*$/m,' I=ENTER(3,"OBEYFILE",V,GP,VECTOR475("OBEYFILE",12))'));

    // IMP 9/18 exports system procedures as S# followed by up to six letters.
    const check='      %RETURN %IF LIST=1 %AND X=35 %AND STRING(E)#"S#GO"';
    assert.ok(files.get('SRC4').includes(check));
    files.set('SRC4',files.get('SRC4').replace(check,
      "      %IF LIST=1 %AND X=35 %THEN %START\n       %RETURN %IF I#2 %OR BYTEINTEGER(E+1)#83 %OR BYTEINTEGER(E)<3\n      %FINISH"));
    // Preserve the packaging options for the system modules. Ordinary
    // IMP commands retain lines, symbol tables and the unassigned sentinel.
    const flags='  INTEGER((131<<16)+4204)=INTEGER((131<<16)+4204)!INTEGER(15492)';
    assert.ok(files.get('SRC1').includes(flags));
    // A file service reply (notably "SS#LIST saved") must not reuse
    // the pending terminal line. Reserve space after the 80 name records.
    const service=files.get('SRC1').replaceAll('INTEGER(BUFFER)','14336');
    files.set('SRC1',service.replace(flags,
      "  %IF INTEGER(15492)&64=0 %AND INTEGER(1524)=0 %THEN %C\n   INTEGER((131<<16)+4204)=X'800028'\n"+flags));
    const parm=' %IF S="MAP" %THEN INTEGER(15492)=32768 %AND %RETURN';
    assert.ok(files.get('SRC6').includes(parm));
    files.set('SRC6',files.get('SRC6').replace(parm,
      ' %IF S="MON" %THEN INTEGER(15492)=16 %AND %RETURN\n %IF S="NODIAG" %THEN INTEGER(15492)=64 %AND %RETURN\n'+parm)
      .replace('PARM(MAP) or PARM(NOLIST)','PARM(MAP), PARM(NOLIST), PARM(MON) or PARM(NODIAG)'));
    const stub='%BYTEINTEGERFN OPT(%BYTEINTEGER SH)\n %RESULT=0\n%END';
    assert.ok(files.get('BCIS').includes(stub));
    const original=files.get('BCIS').replace('ID=VERB %IF VERB="USERLIB"',
      'ID=VERB %IF VERB="USERLIB" %OR VERB="OBEYFILE"');
    const begin=original.indexOf('%ROUTINE INVOKE('),end=original.indexOf('%ROUTINE DOTCO\n',begin);
    assert.ok(begin>0 && end>begin);
    const recovered=original.slice(0,begin)+invocation()+original.slice(end);
    const err='->RESTACK %IF INTERP=0\n';
    assert.ok(recovered.includes(err));
    const dispatch=recovered.replace(err,err+readFileSync('archive/newcli/exceptions.imp','ascii'));
    files.set('BCIS',dispatch.replace(stub,readFileSync('archive/newcli/readopt.imp','ascii').trimEnd()));
  }
  const modules=options?[1,4,6]:[1,6];
  const builder=residentTerminal(new StudentMachine(16,'GUEST1.TOALBASE'),bci,'GUEST1',
    modules.map(i=>['SRC'+i,files.get('SRC'+i)]));
  await builder.line('GUEST1');
  await builder.line('DEMO');
  for(const i of modules) {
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
  const tools=options?source.replace('%ENDOFFILE',commands+readFileSync('archive/newcli/option.imp','ascii')+'%ENDOFFILE'):source;
  image.files.push(['LIBSRC',tools]);
  if(options) image.files.push(
    ['FLSRC','S'+readFileSync('archive/newcli/flist.imp','ascii')],
    ['MONRT','S'+readFileSync('archive/newcli/monitor.imp','ascii')],
    ['PDIAGS','S'+imp8Sources().get('pdiags').toString('latin1')]);
  return image;
}

// Have the new subsystem create its own indexes. Earlier TOALLIB cells
// use a different layout and must never be reinterpreted as SERVAS LRF.
export async function libraryPack(image,options) {
  const files=image.files.filter(([k])=>!['TOALLIB','PROBEO'].includes(k));
  files.push(['PROBES','S'+readFileSync('archive/toal78/probes.imp','ascii')],
    ['DEMOX','S'+readFileSync('archive/newcli/count.imp','ascii')]);
  return bootDisc(await formatAccounts({...image,files},undefined,s=>{
    const commands=[
      ...(files.some(([name])=>name==='PDIAGS')?[['PARM(NODIAG)','']]:[]),
      ['IMP(PROBES,PROBEO)','Compiled PROBEO\n'],
      ['USERLIB(TOOLS)','USERLIB TOOLS\n'],
      ['IMP(LIBSRC,LIBOBJ)','Compiled LIBOBJ\n'],
    ];
    if(files.some(([name])=>name==='FLSRC')) commands.push(['IMP(FLSRC,FLOBJ)','Compiled FLOBJ\n']);
    if(files.some(([name])=>name==='PDIAGS')) commands.push(
      ['IMP(MONRT,MONRTO)','Compiled MONRTO\n'],
      ['IMP(PDIAGS,PDIAGO)','Compiled PDIAGO\n']);
    for(const [command,result] of commands)
      assert.equal(s.enter(command).message,result,command);
  },options));
}
