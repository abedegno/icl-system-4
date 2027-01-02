"""Read-only search of local archive cache. No later objects are executed."""
from pathlib import Path
import hashlib,struct,json
here=Path('build/fep78')
files=[f for d in ('raw-objects','gt-objects','archweb') for f in (here/d).rglob('*') if f.is_file() and f.suffix!='.html']
files+=list(here.glob('os_deimos_disk-images_rx02?.bin'))+[here/'os_emas_emas2_boottape_boottape.bin']
signatures={}
for name in ['FORTE','S4FORT','F1SCRIPT','ERCC28','S#READ','R#READ','S#INT','S#FRACPT','F1UTIL','JOBSCRIPT','MAVIS','781A']:
 for encoding in ['ascii','cp037']:
  raw=name.encode(encoding)
  signatures[name+' '+encoding]=raw
  signatures[name+' counted '+encoding]=bytes([len(raw)])+raw
# Hypotheses only. Direct code/static pairs and a simple ASSS object
# with 16-byte prefix and no intervening shared area.
for name,code,data in [('FORTE',0x10058,0x14d0),('PERM',0x618,0x140),('SPAM',0xa370,0x19c0)]:
 for kind,sizes in [('direct',(code,data)),('offsets',(16,16+code,16+code+data))]:
  signatures[name+' '+kind]=struct.pack('>'+len(sizes)*'I',*sizes)
def find(b):
 return {name:[b.count(sig),b.find(sig)] for name,sig in signatures.items() if sig in b}
for k,s in signatures.items():
 assert k in find(b'X'+s)
seen=set()
total=0
hits={}
for f in sorted(files):
 b=f.read_bytes()
 h=hashlib.sha256(b).digest()
 if h in seen:continue
 seen.add(h)
 total+=len(b)
 r=find(b)
 if r:hits[str(f.relative_to(here))]=r
print(json.dumps(dict(files=len(files),distinct=len(seen),total=total,patterns=len(signatures),hits=hits),indent=2))
