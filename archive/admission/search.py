"""Read-only tests against the previous catalogue, without executing any input."""
from pathlib import Path
import hashlib,json,struct
root=Path('build/fep78')
paths=[f for d in ('raw-objects','gt-objects','archweb') for f in (root/d).rglob('*') if f.is_file() and f.suffix!='.html']
paths+=list(root.glob('os_deimos_disk-images_rx02?.bin'))+[root/'os_emas_emas2_boottape_boottape.bin']
patterns={}
for name in ['SPAM','PART','FAST','CEDRIC','FORTE','PERM','LOADPART','NEWPART','GENPART','MAVIS','ERTE','JOBSCRIPT','S#READ','S#FRACPT']:
 for codec in ['ascii','cp037']:
  patterns[name+' counted '+codec]=bytes([len(name)])+name.encode(codec)
for name,code,data in [('SPAM',0xa370,0x19c0),('PART',0x3f88,0x3510),('FAST',0x26e0,0x1c68),('CEDRIC',0x23c8,0x1c18),('PERM',0x618,0x140),('FORTE',0x10058,0x14d0)]:
 for width in [2,3,4]:
  if code+data+16>=1<<(width*8):continue
  for i,fields in enumerate([(code,data),(data,code),(16,16+code,16+code+data)]):
   patterns[f'{name} {width}B {i}']=b''.join(v.to_bytes(width,'big') for v in fields)
# Printed 64-byte priority wheel and first two category records.
patterns['choice']=bytes(map(int,'5121212112112131211411212112113112112121411211311211212113121211'))
patterns['table']=bytes([1,1,42,20,80,64,17,15,11,14])+struct.pack('>II',131072,16384)+bytes([2,1,16,20,80,64,3,2,0,2])
for v in patterns.values():assert (b'X'+v).find(v)==1
seen=set()
hits={}
for f in sorted(paths):
 b=f.read_bytes()
 key=hashlib.sha256(b).digest()
 if key in seen:continue
 seen.add(key)
 for name,sig in patterns.items():
  pos=b.find(sig)
  if pos<0:continue
  hits.setdefault(name,[]).append([str(f.relative_to(root)),pos,b.count(sig),b[max(0,pos-8):pos+len(sig)+8].hex()])
print(json.dumps(dict(files=len(paths),distinct=len(seen),tests=len(patterns),hits=hits),indent=2))
