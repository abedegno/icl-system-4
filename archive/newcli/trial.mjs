// A comparison build only. No changes to the photographed interpreter.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=name=>readFileSync(new URL(name,import.meta.url),'latin1');
export const original={};
for(const row of read('SHA256SUMS').trim().split('\n')){
  const [hash,file]=row.split(/ +/);
  const s=read(file);
  if(createHash('sha256').update(s,'latin1').digest('hex')!==hash) throw Error(file);
  original[file.slice(10,-4)]=s;
}

// Preserve every token. Give 9/18 explicit continuations at long lines.
export function cards(s){
  return s.split('\n').map(line=>{
    if(line.length<=71||line.startsWith('!')) return line;
    const i=Math.max(line.lastIndexOf(',',66),line.lastIndexOf(' ',66))+1;
    if(!i||line.length-i>71) throw Error(line);
    return line.slice(0,i)+'%C\n'+line.slice(i);
  }).join('\n');
}

export function modules(){
  // Prevent a 2900 specification from binding to an incompatible 4/75
  // system procedure. Change the imported names only in CALLS.
  const aliases={FINDENTRY:'NFIND','FIND ENTRY':'NFIND',UNLOAD:'NDROP',
    LOAD:'NLOAD',ENTER:'NENTER',COMREG:'NREG'};
  // The two unused specifications still generate external references.
  const calls=original.CALLS.replace(/^.*%SPEC PSYSMES.*\n/m,'').replace(/\b(FIND ?ENTRY|UNLOAD|LOAD|ENTER|COMREG)\b/g,m=>aliases[m]);
  // Ordinary guest objects cannot export S# names. Bind only the
  // bridge procedures with ordinary external symbols.
  const parser=original.GETCOMNDS.replace(/^.*FNSPEC ITOS.*\n/m,'').replace('%SYSTEMINTEGERFNSPEC CHECK','%EXTERNALINTEGERFNSPEC CHECK');
  const dispatch=original.CLIS.replace('%SYSTEMROUTINESPEC HASHCOMMAND','%EXTERNALROUTINESPEC NHASH')
    .replace('HASH COMMAND(','NHASH(').replace('%SYSTEMSTRINGFNSPEC','%EXTERNALSTRINGFNSPEC');
  return {
    MAIN:`%BEGIN
%EXTERNALROUTINESPEC CLI(%STRING(255) S)
CLI("")
%ENDOFPROGRAM`,
    PARSER:parser,
    DISPATCH:cards(dispatch),
    CALLS:cards(calls.replace(/^%SYSTEM(?=.*(?:NFIND|NDROP|NENTER|NLOAD|NREG))/gm,"%EXTERNAL")),
    BRIDGE:read('bridge.imp')
  };
}
