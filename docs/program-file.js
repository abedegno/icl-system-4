// PACP, Primary Subsystem Reference Manual §§3.1, 3.3 and 9.3.2.
// The original compiler's types 11–21 postdate that interface. See EMAS.md
// for the local additions to the reference nodes and list seven.
export const packSource = `! One IMP 9/18 compilation unit. Work areas are supplied by Director.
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
 limit=b+65536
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
  l=l+40 %if k=12 %or k=13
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
  %if k=12 %or k=13 %then %start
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
function check(ok) {
    if (!ok)
        throw Error('Invalid System 4 program file');
}
const identifier = /^[A-Z0-9#]{1,8}$/;
const segment = 65536;
// Transfer the five compiler buffers and its 24-byte LPUT records to PACKOBJ.
// Only imports of old browser saves need to reconstruct those work records.
export function workspace(object) {
    const { sections, links, linkRecords } = object;
    check(sections.length === 5 && sections[2].length === 0 && sections.every((s) => s.length % 8 === 0));
    const size = sections.reduce((n, s) => n + s.length, 0);
    if (size > segment)
        throw Error('File exceeds one segment');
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
    const main = object.main === undefined ? !links.some((l) => l.kind === 11) : object.main === '\x04S#GO';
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
// Read the guest file without modifying the GLAP. The loader patches a copy.
export function readProgramFile(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const word = (at) => {
        check(at >= 0 && at + 4 <= bytes.length && at % 4 === 0);
        return v.getUint32(at);
    };
    const length = word(0), g = word(8), l = word(12);
    check(length === bytes.length && length <= segment && length % 8 === 0 && word(4) === 0);
    check(g > 16 && g % 8 === 0 && l >= g + 16 && l % 8 === 0 && l + 32 <= length && word(l) === 7);
    check(!word(l + 16) && !word(l + 20));
    const glap = word(g + 8), code = word(g + 12);
    check(code > 0 && code % 8 === 0 && 16 + code <= g && glap >= 16 && glap % 8 === 0 && g + glap <= l);
    const links = [];
    const seen = new Set();
    function walk(list, start, min, end, width, visit) {
        let off = word(l + 4 * list);
        while (off) {
            const p = start + off;
            check(off % 8 === 0 && p >= min && p + width <= end);
            for (let i = p; i < p + width; i += 8) {
                check(!seen.has(i));
                seen.add(i);
            }
            visit(p);
            off = word(p);
        }
    }
    function nameAt(p) {
        check(word(p + 16) === 0x80000000 && bytes[p + 20] <= 8);
        const name = String.fromCharCode(...bytes.subarray(p + 21, p + 21 + bytes[p + 20]));
        check(identifier.test(name));
        return name;
    }
    let main = false, firstRef = l;
    walk(1, l, l + 32, length, 32, (p) => {
        const name = nameAt(p), offset = word(p + 12);
        check(!word(p + 4) && !word(p + 8) && offset < code && offset % 2 === 0);
        if (name === 'S#GO') {
            check(!main && offset === 0);
            main = true;
        }
        else
            links.push({ kind: 11, offset, extra: 0, name });
    });
    check(main ? links.length === 0 : links.length > 0);
    for (const list of [2, 3])
        walk(list, g, g + glap, l, 40, (p) => {
            firstRef = Math.min(firstRef, p);
            const offset = word(p + 32);
            check(!word(p + 4) && !word(p + 8) && !word(p + 12) && offset % 4 === 0 && offset + 16 <= glap);
            links.push({ kind: 10 + list, offset, extra: word(p + 36), name: nameAt(p) });
        });
    const stack = word(l + 24);
    check(stack > 0 && stack % 4 === 0 && stack + 8 <= glap);
    links.push({ kind: 16, offset: stack, name: '', extra: 0 });
    walk(7, l, l + 32, length, 16, (p) => {
        const kind = word(p + 4), offset = word(p + 12);
        check(kind >= 18 && kind <= 21 && offset % 4 === 0 && offset + 4 <= glap);
        links.push({ kind, offset, extra: word(p + 8), name: '' });
    });
    check(seen.size * 8 === length - firstRef - 32);
    return {
        sections: [
            bytes.slice(16, 16 + code),
            bytes.slice(g, g + glap),
            new Uint8Array(),
            bytes.slice(16 + code, g),
            bytes.slice(g + glap, firstRef),
        ],
        links: links.reverse(),
    };
}
