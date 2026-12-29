// ASSS lines 27-35, MINPERMS lines 521-542 and INTPERMS lines 619-643.
// Build the read-shared file from the very same records as the guest
// bootstrap, with file-relative offsets throughout the entry list.
import assert from 'node:assert/strict';

export function packBase(text, bytes, loader, origin) {
  const pattern=16+text.bytes.length;
  const start=label=>bytes.readUInt32BE(loader.symbols.get(label))-origin;
  const records=start('TABLE'), symbols=start('SYMBOLS');
  const entries=[{name:'S#GO',code:0,globals:0,entry:0}];
  const nameAt=p=>bytes.toString('ascii',p+1,p+1+bytes[p]);
  let end=symbols;
  for(;bytes[end];end+=28) {
    const code=bytes.readUInt32BE(end+12)-text.at;
    if(code<0) { assert.ok(end<symbols+56); continue; } // separately mounted PERM
    const globals=bytes.readUInt32BE(end+16)-text.globals;
    const entry=bytes.readUInt32BE(end+20)-text.at;
    assert.ok(code<=entry && entry<text.bytes.length && globals>=0);
    bytes.fill(0,end+12,end+24); // PREP must supply these from list 1
    entries.push({name:nameAt(end),code,globals,entry});
  }
  let first=bytes.length, top=0;
  for(let r=records;r<symbols;r+=24) {
    const kind=bytes.readUInt32BE(r);
    if(!kind) break;
    const dest=bytes.readUInt32BE(r+4)-text.globals;
    if(kind===1) {
      const from=bytes.readUInt32BE(r+8)-origin;
      first=Math.min(first,from);
      assert.equal(from-first,dest);
      // P1 copies the pristine GLAP from the connected file on login.
      bytes.writeUInt32BE(0x200000+pattern+dest,r+8);
    } else if(kind===16) {
      bytes.writeUInt32BE(top,first+dest);
      top=dest;
    }
  }
  assert.ok(first>=end+28 && first<bytes.length);
  const linkage=pattern+bytes.length-first;
  const file=Buffer.alloc(linkage+32+32*entries.length);
  const put=(offset,x)=>file.writeUInt32BE(x,offset);
  [file.length,16,pattern,linkage].forEach((n,i)=>{
    assert.equal(n%8,0);
    put(i*4,n);
  });
  file.set(text.bytes,16);
  file.set(bytes.subarray(first),pattern);
  put(linkage,6);
  put(linkage+24,top);
  // The reconstruction still binds imports with its own relocation
  // records. Do not invent historical list 2/3 nodes for these slots.
  put(linkage+4,32);
  for(const [i,{name,code,globals,entry}] of entries.entries()) {
    const offset=32+i*32, at=linkage+offset;
    put(at,i+1<entries.length ? offset+32 : 0);
    put(at+4,code);
    put(at+8,globals);
    put(at+12,entry);
    put(at+16,0x80000000);
    file[at+20]=name.length;
    file.write(name,at+21,'ascii');

  }

  text.bytes=file;
  return bytes.subarray(0,first);
}
