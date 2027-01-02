"""Search the same bounded corpus as archive/admission, including uncounted text."""
import hashlib,json,re
from pathlib import Path
base=Path('build/fep78')
files=[f for directory in ['raw-objects','gt-objects','archweb']
       for f in (base/directory).rglob('*') if f.is_file() and f.suffix!='.html']
files+=list(base.glob('os_deimos_disk-images_rx02?.bin'))+[base/'os_emas_emas2_boottape_boottape.bin']
terms=['MAVIS','EXPERIMENTOR','EXPERIMENTER','ADAMS','BREBNER','ERTE','MCCCU',
       'F1SCRIPT','SCRIPT TASK','THINK TIME','DIRECTOR 781','SPAM','4/75']
seen=set();tokens=[]
hits={}
for f in sorted(files):
 data=f.read_bytes()
 digest=hashlib.sha256(data).digest()
 if digest in seen:continue
 seen.add(digest)
 if re.search(rb"(?<![A-Za-z])ERTE(?![A-Za-z])",data,re.I):tokens.append(f.name)
 for codec in ['ascii','cp037']:
  b=data.upper() if codec=='ascii' else data
  for term in terms:
   word=term.encode(codec)
   at=b.find(word)
   if at>=0:
    hits.setdefault(term,[]).append([f.name,codec,at,b.count(word)])
print(json.dumps(dict(distinct=len(seen),terms=terms,standaloneERTE=tokens,hits=hits),indent=2))
