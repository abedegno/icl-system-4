// Additional P2 code for the disc trial. Entered after the Director has
// received the four parameter doublewords. R10 addresses REL, R15 this page.
import {assemble} from '../../docs/usercode.js';
import {indexServices} from './index-services.mjs';
import {terminalServices} from './terminal77.mjs';
import {libraryChannel} from './library-channel.mjs';
import {area} from './index78.mjs';

export function installDirector(service,space,director,n,reader,slot,libraries=false,channel='',wide=false) {
  const sym=k=>service.symbols.get(k);
  const rel=k=>sym(k)-sym('REL');
  const addr=0x4a000;
  const jump=sym('METEREND')-sym('SUPERV');
  const branch=sym('REL')+20-sym('SUPERV');
  const view=new DataView(director.buffer,director.byteOffset);
  if(view.getUint32(branch)!==0x47f0a000+rel('TIMECALL')) throw Error('Director gate moved');
  view.setUint32(branch,0x47f0a000+jump-2);
  director.set(assemble(` L 15,${jump+8-2}(10)
 BCR 15,15
 DS 2C
 DC F'${addr}'`).bytes,jump);
  // BCIS explicitly handles A alongside C in ERR. The generic terminal
  // forces A past ERR into the outer login handler. Keep its other uses
  // of OUTERMOST (including deliberate signals) intact.
  const abort=sym('DELIBERATE')-sym('SUPERV')-4;
  if(view.getUint32(abort)!==0x47f0a000+rel('OUTERMOST')) throw Error('Signal gate moved');
  view.setUint32(abort,0x47f0a000+rel('CURRENT'));
  const src=directorDeck(service,n,reader,slot,libraries,channel,wide);
  const body=assemble(src);
  if(body.bytes.length>4096) throw Error('Director extension overflow');
  space.set(body.bytes,addr);
}

export function directorDeck(service,n,reader,slot,libraries,channel,wide){
  const rel=k=>service.symbols.get(k)-service.symbols.get('REL');
  return `HERE EQU *
 USING HERE,15
* An asynchronous trap can leave a previous DSNO in the call record.
* Dispatch the pending weight before inspecting any service parameters.
 CLI ${rel('WEIGHT')+3}(10),0
 BC 7,${rel('SIG218')}(10)
${channel}
 CLI 1037,220
 BE POLLTTY
 CLI 1037,203
 BE PROMPT
 CLI 1037,206
 BE TTYIN
 CLI 1037,208
 BE TTYOUT
${libraries?' CLI 1038,118\n BE LIBCON':''}
 CLI 1038,119
 BE INDEXOP
 CLI 1037,161
 BE SETFILE
 CLI 1037,0
 BNE TRYCON
 CLI 1048,0
 BNE FLUSH
 L 2,OWNER
 BAL 11,REINDEX
 B OK
TRYCON EQU *
 CLI 1037,169
 BNE PASS
 CLI 1065,32
 BNE PASS
 CLI 1067,6
 BNE PASS
 L 2,OWNER
 LA 6,${rel('SYSNAMES')}(10)
 CLC 0(7,2),0(6)
 BNE FAIL
 MVC 16(112,6),16(2)
* Check the private writable area in the caller's own index.
 LA 3,32(2)
 BAL 14,LOOK
 CLI 0(4),7
 BNE FAIL
 CLC 0(8,4),BNAME
 BNE FAIL
 LH 7,22(4)
 C 7,DATA
 BNE FAIL
* IOS PERMS 907-910. Private read-write requires W (1).
* Public rights supplement the caller's rights, including the owner.
 TM 9(4),1
 BNE WRITEOK
 TM 10(4),1
 BZ FAIL
WRITEOK EQU *
 CLI 12(4),0
 BNE FAIL
 ST 4,WRITER
* A qualified name has a six-character owner and a full stop.
 LA 3,16(2)
 SR 12,12
 CLI 0(3),8
 BNH LOCAL
 CLI 7(3),46
 BNE FAIL
 L 2,FIRST
 CLC 1(6,3),1(2)
 BE QUAL
 L 2,SECOND
 CLC 1(6,3),1(2)
 BNE FAIL
QUAL SR 1,1
 IC 1,0(3)
 SH 1,SEVEN
 STC 1,KEY
 MVC KEY+1(8),8(3)
 LA 3,KEY
 C 2,OWNER
 BE LOCAL
 LA 12,1
LOCAL BAL 14,LOOK
 LTR 12,12
* Connection mode 6 requires the shared-read bit (8).
 BNE FOREIGN
 TM 9(4),8
 BNE READ
 B PUBLIC
FOREIGN LH 5,20(4)
 LTR 5,5
 BZ PUBLIC
 AR 5,2
 TM 0(5),128
 BNE READ
PUBLIC TM 10(4),8
 BZ FAIL
READ C 4,WRITER
 BE FAIL
 CLI 12(4),0
 BE OPEN
 CLI 11(4),6
 BNE FAIL
OPEN LH 7,18(4)
 C 7,SIXTEEN
${wide?` BE ONEPAGESET
 LA 8,32
 CR 7,8
 BNE FAIL
 LH 7,16(4)
 SLL 7,12
 L 8,CHANNEL
 ST 7,8(8)
ONEPAGESET EQU *`:' BNE FAIL'}
 LH 7,22(4)
 SLL 7,12
 L 8,CHANNEL
 ST 7,0(8)
 L 8,STATUS
 MVI 0(8),32
 MVI 11(4),6
 SR 1,1
 IC 1,12(4)
 LA 1,1(1)
 STC 1,12(4)
 L 4,WRITER
 MVI 11(4),3
 MVI 12(4),1
 B OK
* Keep service 160's table and the account index in step.
SETFILE L 4,1048
 LTR 4,4
 BC 12,FAIL
 LA 5,7
 CR 4,5
 BH FAIL
 CLI 1052,15
 BH FAIL
 SLL 4,4
 L 2,OWNER
 AR 2,4
 MVC 0(16,2),1052
PASS BC 15,${rel('TIMECALL')}(10)
* Original IOS SVC stores through R1 after SVC 254. Keep R1 intact.
POLLTTY CLC 1048(4),ALLINT
 BNE PASS
 L 3,1052
 C 3,INTBUF
 BE GOODINT
 C 3,STACK
 BL FAIL
 C 3,LASTBUF
 BH FAIL
GOODINT L 7,INTS
 LA 2,8
 SR 4,4
NEXTINT CLI 3(7),0
 BE NOINT
 MVC 0(20,3),0(7)
 XC 0(20,7),0(7)
 LA 3,20(3)
 LA 4,1(4)
NOINT LA 7,20(7)
 BCT 2,NEXTINT
 BC 15,${rel('REPLY')}(10)
ALLINT DC F'-2'
INTS DC F'1987624'
INTBUF DC F'1987824'
STACK DC F'32768'
LASTBUF DC F'65376'
MISSING BC 15,${rel('THREE')}(10)
CLOSED LA 4,13
 BC 15,${rel('REPLY')}(10)
FAIL BC 15,${rel('INVALID')}(10)
OK BC 15,${rel('OK')}(10)
* Find a descriptor. The sum and linear probing are local choices.
LOOK BAL 13,HASH
 LA 7,128
PROBE CLI 0(4),0
 BE MISSING
 SR 1,1
 IC 1,0(3)
 EX 1,MATCH
 BCR 8,14
 BAL 13,ADV
 BCT 7,PROBE
 B FAIL
MATCH CLC 0(1,3),0(4)
HASH SR 5,5
 IC 5,0(3)
 LTR 5,5
 BZ FAIL
 LA 1,8
 CR 5,1
 BH FAIL
 SR 4,4
 SR 1,1
SUM IC 1,0(5,3)
 AR 4,1
 BCT 5,SUM
 N 4,MASK
 MH 4,WIDTH
 LA 4,128(4,2)
 LA 6,3200(2)
 BCR 15,13
ADV LA 4,24(4)
 CR 4,6
 BCR 4,13
 LA 4,128(2)
 BCR 15,13
* Local checkpoint request. Re-index ordinary catalogue slots after
* closing the subsystem. Slots 0 through 3 hold transient work files.
FLUSH CLC 1048(6),SYNC
 BNE FAIL
* Disconnect by physical page. Service 161 may have changed the name.
 L 8,CHANNEL
${wide?' XC 8(4,8),8(8)':''}
 L 1,0(8)
 SRL 1,12
 L 2,FIRST
NEXTIDX LA 4,128(2)
 LA 5,128
FIND CLI 0(4),0
 BE SKIP
 CH 1,22(4)
 BE FOUND
SKIP LA 4,24(4)
 BCT 5,FIND
 C 2,SECOND
 BE FAIL
 L 2,SECOND
 B NEXTIDX
FOUND CLI 12(4),0
 BE FAIL
 SR 1,1
 IC 1,12(4)
 BCT 1,RETAIN
 MVI 11(4),0
RETAIN STC 1,12(4)
 L 2,OWNER
 LA 3,BNAME
 BAL 14,LOOK
 XC 11(2,4),11(4)
 LA 4,128(2)
 LA 5,128
RELEASE CLI 11(4),2
 BNE STILL
 XC 11(2,4),11(4)
STILL LA 4,24(4)
 BCT 5,RELEASE
 BAL 11,REINDEX
 B OK
REINDEX LA 4,128(2)
 LA 5,12
 L 12,BACKUP
CLEAR MVC 0(256,12),0(4)
 LA 12,256(12)
 XC 0(256,4),0(4)
 LA 4,256(4)
 BCT 5,CLEAR
 XC 12(4,2),12(2)
 L 3,DIR
 L 8,START
 LA 9,76
SCAN CLI 0(3),0
 BE MORE
 L 1,16(3)
 C 1,SIXTEEN
${libraries?` BE SLOTOK
 LA 7,32
 CR 1,7
 BNE FAIL
SLOTOK EQU *`:' BNE FAIL'}
 BAL 14,INSERT
MORE LA 3,24(3)
 LA 8,16(8)
 BCT 9,SCAN
 LA 3,BNAME
 BAL 14,INSERT
* Return permission cells of deleted files to the free chain.
 L 12,BACKUP
 LA 7,128
RECLAIM LH 5,20(12)
 LTR 5,5
 BZ UNUSED
 AR 5,2
 XC 0(2,5),0(5)
 MVC 2(2,5),10(2)
 MVC 10(2,2),20(12)
 LH 1,8(2)
 LA 1,1(1)
 STH 1,8(2)
UNUSED LA 12,24(12)
 BCT 7,RECLAIM
 BCR 15,11
INSERT BAL 13,HASH
CHAIN CLI 0(4),0
 BE PUT
 BAL 13,ADV
 B CHAIN
PUT MVC 0(9,4),0(3)
 MVI 9(4),15
 L 12,BACKUP
 LA 7,128
PRIOR CLC 0(9,4),0(12)
 BE KEEP
 LA 12,24(12)
 BCT 7,PRIOR
 B PRIVATE
KEEP MVC 9(11,4),9(12)
 MVC 20(2,4),20(12)
 XC 20(2,12),20(12)
PRIVATE LA 1,16
${libraries?` XC 16(2,4),16(4)
 CLC 0(8,3),BNAME
 BE REGULAR
 L 1,16(3)
 C 1,SIXTEEN
 BE REGULAR
 LH 7,10(3)
 L 7,20(7)
 SRL 7,12
 A 7,BIAS
 STH 7,16(4)
REGULAR EQU *`:''}
 STH 1,18(4)
 STH 8,22(4)
 A 1,12(2)
 ST 1,12(2)
 BCR 15,14
${libraries?libraryChannel(reader,rel)+`OTHGLA DC F'${(area(1-n)+80)*16}'`:''}
${terminalServices}
${indexServices.replace('@OTHER@',String(9-n)).replace('@PAGE@',String(0x48000+(1-n)*4096))}
OWNER DC F'${0x48000+n*4096}'
FIRST DC F'294912'
SECOND DC F'299008'
DATA DC F'${(area(n)+80)*16}'
${libraries?`BIAS DC F'${(area(n)-48)*16}'`:''}
START DC F'${(area(n)+4)*16}'
DIR DC F'8288'
SIXTEEN DC F'16'
CHANNEL DC F'${0x39000+3840+reader*4}'
MASK DC F'127'
WIDTH DC H'24'
SEVEN DC H'7'
BNAME DC X'0753532342474C4100'
WRITER DC F'0'
BACKUP DC F'307200'
STATUS DC F'${0x39000+slot+16+reader}'
SYNC DC X'05494E444558'
KEY DS 9C`;
}

// Late-A only. The service entry supplies R10 and R15. Reserve R9 for
// the master page, moving the scan counter and saved rename slot.
export function sharedDirectorDeck(service) {
  const fields=['OWNER','DATA','BIAS','START','CHANNEL','STATUS','WINDOWS','OTHGLA','OTHER'];
  const templates=[];
  let common;
  for(let n=0;n<2;n++)for(let reader=0;reader<2;reader++){
    let src=directorDeck(service,n,reader,32,true,'',true);
    const values=[];
    for(const [i,name] of fields.entries()){
      const match=src.match(new RegExp('^'+name+" DC F'(-?\\d+)'",'m'));
      if(!match)throw Error('Missing Director field '+name);
      values.push(Number(match[1]));
      src=src.replace(match[0]+'\n','').replaceAll(new RegExp(','+name+'\\b','g'),','+4*i+'(9)');
    }
    // Director writes the disc address into the segment's own master slot.
    values[fields.indexOf('CHANNEL')]=0x20000+512+32*4;
    values[fields.indexOf('WINDOWS')]=0x20000+512+222*4;
    src=src.replace(' L 8,16(9)\n ST 7,8(8)',' L 8,16(9)\n ST 7,4(8)')
      .replace(' L 8,16(9)\n XC 8(4,8),8(8)',' L 8,16(9)\n XC 4(4,8),4(8)');
    templates.push([...values,9-n]);
    src=src.replace(' USING HERE,15',' USING HERE,15\n L 9,MASTER')
      .replace(' LA 9,76',' LA 0,76').replace(' BCT 9,SCAN',' BCT 0,SCAN')
      .replace(' LR 9,4',' LR 12,4').replace(' MVC 0(9,9),1057',' MVC 0(9,12),1057')
      .replace(' LA 1,'+(9-n)+'(1)\n STH 1,0(5)',' A 1,36(9)\n STH 1,0(5)')
      .replace("WRITER DC F'0'","MASTER DC X'00024000'").replaceAll(',WRITER',',40(9)')
      .replaceAll(' MVC KEY+1(8),',' MVC 45(8,9),').replaceAll(',KEY',',44(9)')
      .replace('KEY DS 9C','');
    if(common && common!==src)throw Error('Account-dependent Director instructions');
    common=src;
  }
  return {code:common,templates};
}
