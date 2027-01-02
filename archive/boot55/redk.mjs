// The in-core path of SCPT2S. One script, one block, no DEIMOS services.
import {Boot55} from '../../docs/781a/boot55.js';
import {format} from '../../docs/781a/cold.js';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const raw=readFileSync('build/boot55/bench/erte/erteicl_scpt2s.txt');
assert.equal(createHash('sha256').update(raw).digest('hex'),'74271b0d3a3bb32fe2f2629a010a9982a4c0affd74f0791e3c037e848f44d0b3');
const part=(a,b)=>raw.toString('latin1').split('\n').slice(a-1,b).join('\n');
// The 9/18 record grammar differs. Map the single status record to scalars,
// and the array of buffer records to parallel pointer and byte arrays.
const lower=text=>text.replace(/SCBUF\(([^)]+)\)_CMD\(([^)]+)\)/g,'CMD($1,$2)')
 .replace(/SCBUF\(([^)]+)\)_PTR/g,'PTR($1)').replaceAll('S_','SS').replaceAll('D_COFF','COFF');
const data='IMP(SOURCE,OBJECT)\nignored\n 125\nFLIST\ncheck\n0\n';
const deck=[
 '%BEGIN','%CONSTINTEGER SCBUFFS=50,SCBUFL=15,EMARK=-1,EOT=4,NUMSCR=16',
 '%INTEGERARRAY PTR(0:SCBUFFS),CC(1:NUMSCR),DKQ(1:NUMSCR)',
 '%BYTEINTEGERARRAY CMD(0:SCBUFFS,1:SCBUFL),G(0:511),DBLK(0:511)',
 '%INTEGER SCR,BUFUSD,BUFMAX,FREETOP,SSBUFS,SSLEN,SSSCPTR,SSDEL,SSESTAT',
 '%INTEGER I,J,COFF,TOPQ,FOOTQ,QCT',
 '%ROUTINE REPORT(%INTEGER N)','WRITE(N,1)','%STOP','%END',
 lower(part(352,419)),
 '%ROUTINE REDK(%INTEGER SCRNO)',part(456,456),part(458,477),
 part(490,499),lower(part(502,504)),
 'NEXTCHAR:','COFF=COFF+1','%STOP %IF COFF>=512',
 lower(part(552,604)),'->NEXTONQ',lower(part(607,613)),'%END',
 'FREETOP=0','BUFUSD=0','BUFMAX=0','SSBUFS=0','SSSCPTR=-1',
 'SCR=1','CC(1)=0','COFF=-1','QCT=0','TOPQ=1','FOOTQ=1',
 '%CYCLE I=1,1,NUMSCR','DKQ(I)=0','%REPEAT',lower(part(709,712)),
 ...Array.from(data,(c,i)=>'DBLK('+i+')='+c.charCodeAt(0)),
 '%CYCLE J=1,1,2','SSDEL=0','SSESTAT=1','REDK(1)',
 // Line 994 restores SCR from the service message before COPY COMMAND.
 'SCR=1','COPY COMMAND',
 '%CYCLE I=0,1,SSLEN-1','PRINTSYMBOL(G(I))','%REPEAT',
 'WRITE(SSDEL,1)','WRITE(SSESTAT,1)','WRITE(SSBUFS,1)','WRITE(BUFUSD,1)','NEWLINE',
 '%REPEAT','WRITE(CC(1),1)','WRITE(BUFMAX,1)','%ENDOFPROGRAM'
].join('\n').split('\n').map(s=>s.split('!')[0].trim()).filter(Boolean);
const m=new Boot55(format(readFileSync('build/boot55/files/system.bin')));
const send=line=>m.lines(line)[0];
send('USER01');send('DEMO');
for(const line of ['EDIT(S)',...deck])assert.equal(send(line),'>',line);
assert.match(send('.'),/SAVED/);
assert.equal(send('IMP(S,O)'),'SAVED\nCOMMAND:');
const reply=send('RUN(O)');
assert.equal(reply,'IMP(SOURCE,OBJECT)\n 125 0 0 0\nFLIST\n 0 0 0 0\n 2 2\nCOMMAND:');
console.log(JSON.stringify({data,reply}));
