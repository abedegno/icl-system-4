import { amlModules } from './make-aml.mjs';
import { mathsSource } from './make-maths.mjs';
import { compile918, compileArchive } from './docs/imp-self.js';
import { interactiveAt as at, popEnvironment } from './docs/terminal-layout.js';
import { base } from './docs/imp-object.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { assemble } from './docs/usercode.js';

export function interactiveBlock(editor,names,cpu) {
  const block = Buffer.alloc(popEnvironment-at);
  const words = (pos,values,target=block) => values.forEach((x,i)=>target.writeUInt32BE(x>>>0,pos+4*i));
  block.set(cpu.memory.slice(base,base+4096));
  // Use the login's temporary P4, P5 and P14 gates. STOP returns to BCI.
  const exit = assemble(` L 1,2816(12)
 LM 11,15,2240(1)
 BR 15`);
  block.set(exit.bytes,2800);
  words(2816,[1985024]);
  words(0x3ac,[3145600]);
  words(88,[0x47f0caf0]); // P22 exits after AML prints a fault
  words(24,[0x47f0caf0]);
  // TVC1 from ERCC07 IBM_IPERM97S. Invalid cycles leave the command.
  block.set(assemble(` LM 2,3,0(2)
 LTR 0,2
 BC 8,2944(12)
 SR 3,1
 LR 2,3
 SRDA 2,32
 DR 2,0
 LTR 2,2
 BC 7,2944(12)
 LTR 3,3
 BCR 10,15
 BC 15,2944(12)`).bytes,2824);
  words(68,[0x47f0cb08]);
  // ABC10 in the same listing. Keep the link in a private PERM word.
  block.set(assemble(` ST 15,2936(12)
 L 15,8(3)
 CLI 1(15),1
 BC 7,3008(12)
 C 1,4(15)
 BC 4,3008(12)
 C 1,8(15)
 BC 2,3008(12)
 MH 1,2(15)
 L 15,0(3)
 L 2,2936(12)
 BCR 15,2`).bytes,2880);
  words(92,[0x47f0cb40]);
  // Report failed checks through the command's PRINTTEXT path.
  for(const [pos,message] of [[2944,'INVALID CYCLE'],[3008,'ARRAY BOUNDS']]) {
    const text = Buffer.from('\n'+message+'\n');
    words(pos,[0x45f0c078]); // BAL 15,P30
    block[pos+4]=text.length;
    block.set(text,pos+5);
    words((pos+6+text.length)&~1,[0x47f0caf0]);
  }
  const services = new Map(names);
  services.set('I#PERM',[at,1999744,at]);
  let next = 4096;
  const sources = [
    ['confers',0x800000,'eb203f1d7d71d612c45a6c6a27fe656367966f70c0a864a75f4412a5cb3cba69'],
    ['dskclcs',0x810000,'9f93734c2387a020d79a147924338901e007abe64a244d7e70728bfb660ddbfa'],
  ];
  const modules = sources.map(([name,options,hash]) => {
    const bytes = readFileSync('archive/late-emas/'+name+'.txt');
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
    return compileArchive(bytes,options);
  });
  modules.push(compile918(readFileSync('examples/desk-services.imp','ascii')),
    compileArchive(Buffer.from(mathsSource())));
  const aml=modules.length;
  modules.push(...amlModules());
  const editorIndex=modules.length;
  const ecce=readFileSync('archive/late-emas/ecces.txt');
  assert.equal(createHash('sha256').update(ecce).digest('hex'),
    '0be592e9cd9099d31c90b5ed443533a78338ebb6749a99139fdf37b0d25f9276');
  const obey=readFileSync('archive/late-emas/obeyint.imp','ascii');
  assert.equal(createHash('sha256').update(obey).digest('hex'),
    'f3ce43c89c841b6573d0325903f67ce923dc7497d3459300fbe392a9976d37ca');
  const adapter=readFileSync('examples/editor78.imp','ascii')
    .replace('! OBEYINT',obey.replace(/^ +/gm,''));
  modules.push(compileArchive(ecce,0x800000),compile918(adapter));
  const imports = [], copies = [], globals=new Map(), references=[];
  for (const [index,{sections:[code,data,,shared,local],links}] of modules.entries()) {
    const pc=at+next, gla=pc+code.length+shared.length;
    for(const section of [code,shared,data,local]) {
      block.set(section,next);
      next+=section.length;
    }
    const areas=[pc+code.length,gla+data.length,pc,gla];
    for(const {kind,offset,name:id,extra} of links) {
      const pos=gla-at+offset;
      if(kind===11) services.set(id,[pc,gla,pc+offset]);
      else if(kind===12) imports.push([pos,id,index]);
      else if(kind===14) {
        assert.ok(!globals.has(id) && offset+extra<=data.length+local.length,id);
        globals.set(id,[gla+offset,extra]);
      } else if(kind===15) references.push([pos,id,extra]);
      else if(kind===16) words(pos,[1,3145600]);
      else {
        assert.ok(areas[kind-18],String(kind));
        words(pos,[areas[kind-18]+block.readUInt32BE(pos)]);
      }
    }
    if(index>=sources.length && index<aml) continue;
    const size=data.length+local.length;
    if(index>=editorIndex) words(2500+12*(index-editorIndex),[size,at+next,gla],editor);
    else if(index>aml) words(2456+12*(index-aml-1),[size,at+next,gla],editor);
    else words(2360+28*(index===aml?2:index),[size,at+next,gla,pc,3014656,at,gla],editor);
    copies.push([gla-at,size,next]);
    next+=size;
  }
  for(const [pos,id,size] of references) {
    const def=globals.get(id);
    assert.ok(def && def[1]===size,'Invalid data reference '+id+" "+def+" "+size);
    words(pos,[def[0]+block.readInt32BE(pos)]);
  }
  const aliases = {'S#READ':'GETNUM','S#PRINT':'SHOW','S#INTPT':'CUTNUM','S#FRACPT':'FRACTION',
    'I#SIN':'ISIN','I#COS':'ICOS','I#TAN':'ITAN','I#LOG':'ILOG','I#EXP':'IEXP','I#SQRT':'ISQRT'};
  for(const [pos,id,index] of imports) {
    if(id==='PARITY') continue; // Unused specification in DSKCLCS
    const entry=index>=editorIndex && id==='I#PERM' ? names.get(id)
      : services.get(id==='S#INITRE' ? 'RECALL78' : aliases[id] ?? id);
    assert.ok(entry,'Missing interactive service '+id);
    words(pos,entry);
  }
  for(const [start,size,to] of copies) block.copy(block,to,start,start+size);
  names.set('LATEEDIT',services.get('LATEEDIT'));
  assert.ok(at+next<=884736);
  return [at,block.subarray(0,next).toString('base64')];
}
