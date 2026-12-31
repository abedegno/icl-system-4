import {readFileSync} from 'node:fs';
import {DiscMachine} from './archive/toal78/disc.mjs';
import {command,source} from './archive/newcli/test-disc.mjs';

const m=new DiscMachine(readFileSync('build/late-sysgen/wide.disc'),{libraries:true,wide:true});
const u=await m.login('GUEST1');
source(u,'NEST',['ECHO(NEST)']);
source(u,'BATCH',['ECHO(START)','OBEYFILE(NEST)','NOWHERE','ECHO(END)']);
const report='[START]\n[NEST]\nCannot load\n[END]\n';
command(u,'OBEYFILE(BATCH)',report);
source(u,'CALLJOB',['%BEGIN','%EXTERNALROUTINESPEC OBEYFILE(%STRING(63) S)',
 'OBEYFILE("BATCH")','PRINTSTRING("RETURN")','NEWLINE',
 'OBEYFILE("MISSING")','OBEYFILE("BATCH,RESULT")','PRINTSTRING("BACK")','NEWLINE','%ENDOFPROGRAM']);
command(u,'IMP(CALLJOB,JO)','Compiled JO\n');
command(u,'R(JO)',report+'RETURN\nOBEYFILE failed\nBACK\n');
command(u,'LIST(RESULT)',report);
command(u,'ECHO(OK)','[OK]\n');
console.log('OBEYFILE returned synchronously after nested command calls, redirection and errors');
