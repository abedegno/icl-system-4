"""Inventory the public ARCH4/75 records. Run at repository root with Python 3."""
import csv
import hashlib
from collections import Counter, defaultdict
from pathlib import Path
import re
import struct
import subprocess
import sys
from urllib.parse import unquote

root = 'https://gtoal.com/history.dcs.ed.ac.uk/archive/'
base = Path('build/fep78')
cache = base / 'archweb'
catalogue = base / 'catalogue-new.txt'
fetch = '--fetch' in sys.argv


def digest(data):
    return hashlib.sha256(data).hexdigest()


def get(url, target):
    if fetch and not target.exists():
        target.parent.mkdir(parents=True, exist_ok=True)
        tmp = target.with_suffix(target.suffix + '.part')
        status = subprocess.run(['curl', '-fsS', '--max-time', '30', '--max-filesize',
                                 '5000000', url, '-o', str(tmp)])
        if status.returncode == 0:
            tmp.replace(target)
    return target.read_bytes() if target.exists() else b''


raw = get(root+'os/emas/emas-archive-files.txt', catalogue)
assert digest(raw) == '657c4a894714b7aa5bae73b75d4ae408bc21c4f2c0b685d5bb2f37815470fc5d', 'Review catalogue changes first'
lines = raw.decode('latin1').splitlines()
records = defaultdict(list)
for i, line in enumerate(lines):
    if not line.startswith('ARCH4/75 '):
        continue
    tag, date, name, path, *fields = line.split()
    dimensions = tuple(int(field.split('=')[1], 16) for field in fields[:3])
    kind = 'UNKNOWN 4' if fields[-1]=='4' else fields[-1]
    members = []
    if kind == 'PDFILE':
        for row in lines[i+1:i+1+int(fields[-2],16)]:
            assert row.strip().startswith(name+'_'), (i, row)
            members.append(row.strip().split('_',1)[1])
    records[name,date,dimensions,kind,tuple(members)].append((i+1,path))

# Check repository content even where local filenames have changed.
repo = defaultdict(list)
normalized = defaultdict(list)
def clean(data):
    return b'\n'.join(l.rstrip(b' \t\r') for l in data.split(b'\n')).rstrip(b'\n\0')

for f in subprocess.check_output(['git','ls-files','-z','archive','docs','examples']).decode().split('\0'):
    if not f or not Path(f).is_file():
        continue
    data = Path(f).read_bytes()
    repo[digest(data)].append(f)
    if Path(f).suffix in ('.txt','.imp','.uc','.lis'):
        normalized[digest(clean(data))].append(f)


def matches(data):
    direct = repo.get(digest(data))
    if direct:
        return ','.join(direct)
    return ','.join('~'+f for f in normalized.get(digest(clean(data)), []))


def string(b, offset):
    return b[offset+1:offset+1+b[offset]].decode('latin1')


def parse_image(b, key):
    name, date, dimensions, kind, members = key
    assert string(b,48)=='ARCH4/75' and string(b,30)==date
    assert string(b,7)+'.'+string(b,14)==name
    end, start, size, filetype = struct.unpack_from('>4I',b,4096)
    assert (end,start,size)==dimensions and start<=end<=size==len(b)-4096
    assert filetype=={'PDFILE':6,'TEXT':3,'UNKNOWN 4':4}[kind]
    image = b[4096:]
    if kind!='PDFILE':
        return [(name,image[start:end])]
    first, count = struct.unpack_from('>II', image,24)
    assert first+32*count<=end and count==len(members)
    parts = []
    for j, expected in enumerate(members):
        p = first+32*j
        offset = struct.unpack_from('>I',image,p)[0]
        assert string(image,p+4)==expected
        limit, begin = struct.unpack_from('>II',image,offset)
        assert start<=offset and 0<=begin<=limit<=first-offset
        parts.append((expected,image[offset+begin:offset+limit]))
    return parts


def locations(paths):
    # Historical paths are catalogue labels only. Use advertised public indexes.
    for _,path in paths:
        sub = path.split('/archive/')[-1]
        folder, leaf = sub.rsplit('/',1)
        if folder.startswith('sm/EMAS/ecsc'):
            ident = folder.split('/')[2]
            url = root+folder+'/'
        else:
            ident = folder.split('sure/')[-1].split('deletion/')[-1]
            url = root+'os/emas/users/'+ident+'/'
        yield ident,url,leaf
        if ident=='ecslib/emas-2900':
            extra = 'ecslib/emas-a/impis-unpacked'
            yield extra,root+'os/emas/users/'+extra+'/',leaf


details = []
scan = '--fidelity' in sys.argv
if scan:
    from archive.fidelity.members import identify, report
    witnesses = []
search = '--services' in sys.argv or scan
if search:
    terms = re.compile(r'(?<![A-Z])(?:DEMONS?|DAEMONS?|JOB *RECEPTION|SLOW *DEVICE|JOBREC|SPOOLR?|JOBBER|FORTE|FPROG|IMPR|PROG1Y|BASE11S|BASES|BASEFILE|S#MDIAG|S#LOAD|S#SIGNAL)(?![A-Z])')

if '--content' in sys.argv:
    from archive.layout.content import evidence
rows = []
contents = []
indexes = {}
for key, paths in sorted(records.items()):
    name,date,dims,kind,members = key
    ids = ','.join(str(i) for i,p in paths)
    result = 'unlocated'
    copies, local, urls, hashes = [],[],[],[]
    for folder,url,leaf in sorted(set(locations(paths)),key=lambda t:(-len(t[2]),t)):
        if folder not in indexes:
            page = get(url,cache/folder/'index.html').decode('latin1')
            assert '<a href=' in page, folder
            indexes[folder] = {unquote(n):n for n in re.findall('href="([^"]+)"',page)
                               if re.fullmatch(r'[a-zA-Z0-9_%+.-]+',n)}
        files = indexes[folder]
        if leaf in files:
            src = files[leaf]
            b = get(url+src,cache/folder/src)
            if b:
                parts = parse_image(b,key)
                result = 'wrapped'
                copies = parts
                urls, hashes = [url+src],[digest(b)]
                break
            if not copies:
                result = 'listed only'
                urls = [url+src]
        if kind=='TEXT' and leaf+'.txt' in files and not copies:
            src = files[leaf+'.txt']
            b = get(url+src,cache/folder/src)
            if b and not b.lstrip().lower().startswith(b'<!doctype'):
                copies = [(name,b)]
                urls, hashes = [url+src],[digest(b)]
                result = 'text candidate'
        if members and not copies and folder in ('ecslib/emas-2900','ercs07/emas-2900','ercc07/emas-2900'):
            for member in members:
                src = files.get(leaf+'_'+member.lower()+'.txt')
                if not src:
                    continue
                b = get(url+src,cache/folder/src)
                if b:
                    copies.append((member,b))
                    urls.append(url+src)
                    hashes.append(digest(b))
                    result = 'member extracts'
    if result == 'member extracts':
        assert [label for label,_ in copies] == list(members), name
    for label,b in copies:
        if scan:
            witnesses.append(identify(name, date, label, b, result))
        elif search:
            for encoding in ('latin1','cp037'):
                hits = Counter(terms.findall(b.decode(encoding).upper()))
                if hits:
                    print(name, date, label, encoding, dict(hits))
        if '--content' in sys.argv:
            details.append([name,date,label,digest(b),*evidence(b)])
        match = matches(b)
        if match:
            local.append(label+'='+match)
        contents.append([name,date,label,len(b),digest(b),match])
    rows.append([name,date,kind,*dims,ids,result,len(copies),','.join(members),
                 ';'.join(local),';'.join(urls),';'.join(hashes)])
assert len({row[0] for row in rows})==183
if search or '--content' in sys.argv:
    with open('arch475-payloads.tsv', newline='') as source:
        rows_to_check = csv.reader(source, delimiter='\t')
        next(rows_to_check)
        expected = [row[:3] + [row[4]] for row in rows_to_check]
    if search:
        assert expected == [row[:3]+[row[4]] for row in contents]
        if scan:
            report(witnesses, lines)
        print(len(contents), 'verified members')
        sys.exit()
    assert expected == [row[:4] for row in details]
    with open('arch475-content.tsv','w',newline='') as out:
        writer=csv.writer(out,delimiter='\t',lineterminator='\n')
        writer.writerow(['name','date','payload','sha256','possible_exports','possible_imports','mentions'])
        writer.writerows(details)
    print(len(details),'payloads scanned')
    sys.exit()
for filename,header,data in [
        ('arch475.tsv','name date type end start allocation catalogue_lines evidence payloads members repository urls sha256',rows),
        ('arch475-payloads.tsv','name date payload bytes sha256 repository',contents)]:
    with open(filename,'w',newline='') as out:
        writer = csv.writer(out,delimiter='\t',lineterminator='\n')
        writer.writerow(header.split())
        writer.writerows(data)
print(len(rows), 'records from', sum(map(len,records.values())), 'catalogue lines')
print(Counter(r[7] for r in rows), Counter(r[2] for r in rows))
print(sum(bool(r[10]) for r in rows), 'records with local matches')
