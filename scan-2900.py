"""Read-only search of uncompressed EMAS media. Output one JSON object per file."""
import hashlib
import json
import re
import struct
import sys
from pathlib import Path

# Director Note 12. Search at any alignment, including inside tape containers.
HEADER = re.compile(rb'\x06[A-Z][A-Z0-9]{5}')
TERMS = re.compile(rb'DIRECTORY\s+OF\s+USERNAMES|USERNAMES|ERCC28|F[1I](?:UTIL|PROCY?|SCRIPT)|BENCH1?|VTAPE[O0][1I]Y|MAKEVCON|BECKON|MTSUPPY|UPDATY|MAKEY|TESTOBEY|[A-Z0-9]{6}    FSYS +[0-9]+')
EBCDIC = bytes(range(256)).decode('cp037').encode('latin1')

def index(data, base, table):
    page = data[base:base+4096]
    if len(page) < 4096:
        return
    links, cells, _, _, start, end, limit, size = struct.unpack_from('>8I', page, 20)
    if not (size == 4096 and 52 <= links and links+256 <= cells and
            cells+1024 <= start <= end <= limit <= size):
        return
    chain, name, n = set(), b'', page[15]
    while n != 255:
        if n in chain:
            return
        chain.add(n)
        name += page[cells+n*4:cells+n*4+4]
        n = page[links+n]
    files = []
    while start < end:
        length = page[start]
        start += 1
        if not 1 <= length <= 11 or start+length >= end:
            return
        files.append(page[start:start+length].translate(table).decode('latin1'))
        start += length+1
    return dict(offset=hex(base), owner=page[1:7].translate(table).decode('latin1'),
                surname=name.translate(table).decode('latin1').rstrip(' \x00'), files=files)

def scan(data):
    for codec, table in [('ascii', None), ('cp037', EBCDIC)]:
        text = data.translate(table).upper()
        # Length fields are binary even when the account text is EBCDIC.
        headers = text if table is None else text.replace(bytes([table[6]]), b'\x06')
        for m in HEADER.finditer(headers):
            row = index(data, m.start(), table)
            if row:
                yield dict(codec=codec, **row)
        for m in TERMS.finditer(text):
            yield dict(codec=codec, offset=hex(m.start()), term=m[0].decode('ascii'))

if __name__ == '__main__':
    for arg in sys.argv[1:]:
        data = Path(arg).read_bytes()
        print(json.dumps(dict(file=arg, bytes=len(data), sha256=hashlib.sha256(data).hexdigest(),
                              hits=list(scan(data)))))
