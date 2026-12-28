import type { ImpObject } from './imp-object.js';

// PACP, Primary Subsystem Reference Manual §§3.1, 3.3 and 9.3.2.
// The original compiler's types 11–21 postdate that interface. See EMAS.md
// for the local additions to the reference nodes and list seven.
export const packSource = packing(false);
export function packing(data: boolean) {
  return `! One IMP 9/18 compilation unit. Work areas are supplied by Director.
%externalroutine packobj
 %integer b,c,g,l,r,p,t,h,n,i,k,a,j,code,glap,shared,local,limit
 %routine copy(%integer src,dst,len)
  %while len>0 %cycle
   integer(dst)=integer(src)
   src=src+4
   dst=dst+4
   len=len-4
  %repeat
 %end
 %routine entry(%string(8) name,%integer displacement)
  integer(t)=integer(l+4)
  integer(l+4)=t-l
  integer(t+12)=displacement
  integer(t+16)=x'80000000'
  string(t+20)=name
  t=t+32
 %end
 b=integer(1356)
 r=integer(1364)
 limit=b+131072
 *BAL_15,384
 code=integer(r)
 glap=integer(r+4)
 shared=integer(r+12)
 local=integer(r+16)
 n=integer(r+20)
 c=b+16
 g=c+code+shared
 p=g+glap+local
 a=r+32
 j=a+code+glap+shared+local
 l=p
 %cycle i=1,1,n
  k=integer(j)
  %unless 11<=k<=${data?15:13} %or k=16 %or 18<=k<=21 %then %start
   integer(1320)=4
   %return
  %finish
  l=l+40 %if k=12 %or k=13${data?' %or k=15':''}
  j=j+24
 %repeat
 t=l+32
 %return %if t>limit
 copy(a,c,code)
 copy(a+code+glap,c+code,shared)
 copy(a+code,g,glap)
 copy(a+code+glap+shared,g+glap,local)
 integer(b+8)=g-b
 integer(b+12)=l-b
 integer(l)=7
 %if integer(r+24)#0 %then %start
  %return %if t+32>limit
  entry("S#GO",0)
 %finish
 j=a+code+glap+shared+local
 %cycle i=1,1,n
  k=integer(j)
  a=integer(j+8)
  %if k=11 %then %start
   %return %if t+32>limit
   entry(string(j+12),a)
  %finish
${data?`  ! PSRM 3-9-0. List 4 is relative to linkage, list 5 to GLAP.
  ! Retain the 9/18 slot in an extra doubleword on reference nodes.
  %if k=14 %or k=15 %then %start
   h=l+4*(k-10)
   %if k=14 %then %start
    %return %if t+32>limit
    integer(t)=integer(h)
    integer(h)=t-l
    integer(t+4)=a
    integer(t+8)=integer(j+4)
    integer(t+16)=x'80000000'
    string(t+20)=string(j+12)
    t=t+32
   %finish %else %start
    integer(p)=integer(h)
    integer(h)=p-g
    integer(p+8)=integer(j+4)
    integer(p+16)=x'80000000'
    string(p+20)=string(j+12)
    integer(p+32)=a
    p=p+40
   %finish
  %finish
`:''}  %if k=12 %or k=13 %then %start
   h=l+4*(k-10)
   integer(p)=integer(h)
   integer(h)=p-g
   integer(p+16)=x'80000000'
   string(p+20)=string(j+12)
   integer(p+32)=a
   integer(p+36)=integer(j+4)
   p=p+40
  %finish
  integer(l+24)=a %if k=16
  %if 18<=k<=21 %then %start
   %return %if t+16>limit
   integer(t)=integer(l+28)
   integer(l+28)=t-l
   copy(j,t+4,12)
   t=t+16
  %finish
  j=j+24
 %repeat
 integer(b)=t-b
%end
%endoffile
`;
}

function check(ok: boolean): asserts ok {
  if (!ok) throw Error('Invalid System 4 program file');
}
const identifier = /^[A-Z0-9#]{1,8}$/;
const maxProgram = 131072;
export type CompilerOutput = ImpObject & { linkRecords?: Uint8Array; main?: string };

// Transfer the five compiler buffers and its 24-byte LPUT records to PACKOBJ.
// Only imports of old browser saves need to reconstruct those work records.
export function workspace(object: CompilerOutput) {
  const { sections, links, linkRecords } = object;
  check(
    sections.length === 5 && sections[2].length === 0 && sections.every((s) => s.length % 8 === 0),
  );
  const size = sections.reduce((n, s) => n + s.length, 0);
  if (size > maxProgram) throw Error('File exceeds two segments');
  check(links.length > 0 && links.length <= 4096);
  const bytes = new Uint8Array(32 + size + 24 * links.length);
  const v = new DataView(bytes.buffer);
  let p = 32;
  sections.forEach((s, i) => {
    v.setUint32(i * 4, s.length);
    bytes.set(s, p);
    p += s.length;
  });
  v.setUint32(20, links.length);
  const main =
    object.main === undefined ? !links.some((l) => l.kind === 11) : object.main === '\x04S#GO';
  v.setUint32(24, Number(main));
  if (linkRecords) {
    check(linkRecords.length === 24 * links.length);
    bytes.set(linkRecords, p);
  }
  for (const { kind, name, offset, extra } of links) {
    check([11, 12, 13, 16, 18, 19, 20, 21].includes(kind));
    check(typeof name === 'string' && (kind <= 13 ? identifier.test(name) : name === ''));
    if (!linkRecords) {
      v.setUint32(p, kind);
      v.setUint32(p + 4, extra ?? 0);
      v.setUint32(p + 8, offset);
      bytes[p + 12] = name.length;
      bytes.set(new TextEncoder().encode(name), p + 13);
    }
    p += 24;
  }
  return bytes;
}

// Director clears the 16 KiB occupancy map and export catalogue at 448.
// A record consumes at least 16 bytes, so up to 4096 records fit in
// two workspace segments after expansion to 24-byte LPUT records.
export const unpackSource = unpacking(false);
export function unpacking(data: boolean) {
  return `! Reconstructed reader for PACKOBJ files. All offsets checked before addition.
%externalroutine unpack
 %integer b,n,g,l,c,d,r,t,seen,used,first,list,base,lo,hi,width
 %integer off,p,i,j,k,x,a,e,main,exports,names
 %routine record(%integer kind,extra,slot,id)
  integer(t)=kind
  integer(t+4)=extra
  integer(t+8)=slot
  byteinteger(t+12)=0
  string(t+12)=string(id) %if id#0
  t=t+24
 %end
 %routine section(%integer at,start,len)
  integer(r+at)=b+start
  integer(r+at+4)=len
 %end
 integer(1320)=4
 b=integer(1344)
 b=integer(1356) %if byteinteger(1024)=4 %or byteinteger(1024)=6
 b=integer(1356) %if byteinteger(1024)=8
 n=integer(b)
 %return %if byteinteger(1024)=6 %and n#integer(1368)
 %return %unless 64<=n<=131072
 %return %if n&7#0 %or integer(b+4)#0
 g=integer(b+8)
 l=integer(b+12)
 %return %unless 16<g<=n-48
 %return %unless g+16<=l<=n-32
 %return %if (g!l)&7#0
 c=integer(b+g+12)
 d=integer(b+g+8)
 %return %unless 0<c<=g-16
 %return %unless 16<=d<=l-g
 %return %if (c!d)&7#0
 %return %if integer(b+l)#7${data?'':' %or integer(b+l+16)#0 %or integer(b+l+20)#0'}
 r=integer(1364)
 t=r+40
 names=integer(1360)
 seen=integer(1372)
 *BAL_15,448
 used=0
 first=l
 main=0
 exports=0
 %cycle list=1,1,7
  %return %if t>=r+40+98304 %and list=6
  %if list=6 %then %start
   a=integer(b+l+24)
   %return %unless 0<a<=d-8
   %return %if a&3#0
   record(16,0,a,0)
  %finish
  %if list<=${data ? 5 : 3} %or list=7 %then %start
   base=l
   lo=l+32
   hi=n
   width=32
   width=16 %if list=7
   %if list=2 %or list=3${data?' %or list=5':''} %then %start
    base=g
    lo=g+d
    hi=l
    width=40
   %finish
   off=integer(b+l+4*list)
   %while off#0 %cycle
    %return %if t>=r+40+98304
    %return %unless lo-base<=off<=hi-width-base
    %return %if off&7#0
    p=base+off
    i=seen+(p>>3)
    j=i+(width>>3)
    %while i<j %cycle
     %return %if byteinteger(i)#0
     byteinteger(i)=1
     i=i+1
    %repeat
    used=used+width
    first=p %if p<first
    p=b+p
    a=integer(p+12)
    %if list=7 %then %start
     k=integer(p+4)
     %return %unless 18<=k<=21
     %return %unless 0<=a<=d-4
     %return %if a&3#0
     record(k,integer(p+8),a,0)
    %finish %else %start
     %return %if ${data?'list<=3 %and (integer(p+4)#0 %or integer(p+8)#0)':'integer(p+4)#0 %or integer(p+8)#0'}
     %return %if integer(p+16)#x'80000000'
     e=p+20
     %return %unless 1<=byteinteger(e)<=8
     %cycle i=1,1,byteinteger(e)
      x=byteinteger(e+i)
      %return %if list=1 %and x=35 %and string(e)#"S#GO"
      %return %unless 65<=x<=90 %or 48<=x<=57 %or x=35
     %repeat
     %if list=1${data?' %or list=4':''} %then %start
      %return %unless 0<=a<c
      %return %if a&1#0
${data?`      %if list=4 %start
       %return %if a#0 %or string(e)="S#GO"
       a=integer(p+4)
       %return %unless 0<=a<first-g
       %return %unless 0<integer(p+8)<=first-g-a
      %finish
`:''}      %if string(e)="S#GO" %then %start
       %return %if main#0 %or a#0
       main=1
      %finish %else %start
       %if exports>=113 %then %start
        integer(1320)=5
        %return
       %finish
       string(names+9*exports)=string(e)
       exports=exports+1
       ${data?'record(list+10,integer(p+8),a,e)':'record(11,0,a,e)'}
      %finish
     %finish %else %start
      %return %if a#0
      a=integer(p+32)
${data?`      %if list=5 %start
       %return %unless 0<=a<=d-4 %and integer(p+8)>0
       %return %if a&3#0 %or integer(p+4)#0
       record(15,integer(p+8),a,e)
      %finish %else %start
`:''}      %return %unless 0<=a<=d-16
      %return %if a&3#0
      record(list+10,integer(p+36),a,e)
${data?'      %finish\n':''}     %finish
    %finish
    off=integer(p)
   %repeat
  %finish
 %repeat
 %return %if used#n-first-32
 %return %if main+exports=0${data?'':' %or (main=1 %and exports#0)'}
 section(0,16,c)
 section(8,g,d)
 section(16,16+c,g-16-c)
 section(24,g+d,first-g-d)
 integer(r+32)=t-r-40
 integer(1320)=0
%end
%endoffile
`;
}

// Marshal the flat descriptors returned by UNPACK. No file-relative
// addresses or linked lists cross this interface.
export function loaderObject(
  get: (address: number, size: number) => Uint8Array,
  at: number,
): ImpObject {
  const raw = get(at, 36);
  const header = new DataView(raw.buffer, raw.byteOffset, raw.length);
  const section = (i: number) => get(header.getUint32(i), header.getUint32(i + 4));
  const size = header.getUint32(32);
  check(size <= 4096 * 24 && size % 24 === 0);
  const bytes = get(at + 40, size);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const links: ImpObject['links'] = [];
  for (let p = size - 24; p >= 0; p -= 24) {
    links.push({
      kind: view.getUint32(p),
      extra: view.getUint32(p + 4),
      offset: view.getUint32(p + 8),
      name: String.fromCharCode(...bytes.subarray(p + 13, p + 13 + bytes[p + 12])),
    });
  }
  return { sections: [section(0), section(8), new Uint8Array(), section(16), section(24)], links };
}
