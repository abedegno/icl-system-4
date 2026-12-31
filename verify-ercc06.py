"""Check the ERCC06 base object on Edinburgh's specific 2900 tape, read-only."""
import hashlib
import re
import struct
import sys
from datetime import datetime
from pathlib import Path

if not __debug__ or len(sys.argv) < 2:
    sys.exit('Usage: python3 verify-ercc06.py boottape.bin [--list]')
tape = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(tape).hexdigest() != 'b158c9d82588958438ed9bd112bec6978b1281878991944a42b76bc359f51ce1':
    sys.exit('Expected the Edinburgh boottape.bin image')


for encoding in ('latin1', 'cp037'):
    text = tape.decode(encoding).upper()
    assert not re.search(r'BASE[1IL][1IL]S|ERCC(?:06|27)[.:_ ]{1,3}BASE|\bBASES\b', text)
assert tape[0x17542c:0x175434] == b'\x07SS 1.11'


def word(at):
    return struct.unpack_from('>I', tape, at)[0]


def counted(at):
    return tape[at+1:at+1+tape[at]].decode('ascii')


def stamp(at):
    n = word(at)
    return datetime(1970+(n >> 26), n >> 22 & 15, n >> 17 & 31,
                    n >> 12 & 31, n >> 6 & 63, n & 63)


# Three-member partition. The pages are interleaved in this physical capture.
# Member one's length word is overwritten. Do not use it to bound the object.
pages = {0: 0x166000, 0x36000: 0x171000, 0x37000: 0x180000,
         0x39000: 0x159000, 0x3a000: 0x179000, 0x3e000: 0x178000}


def physical(pos):
    return pages[pos & ~4095] + (pos & 4095)


header = physical(0)
end, start, size, kind, _, _, directory, count = struct.unpack_from('>8I', tape, header)
assert (start, kind, count, end-directory) == (32, 6, 3, 96)
members = []
for at in range(directory, end, 32):
    p = physical(at)
    offset = word(p)
    members.append((counted(p+4), offset, word(physical(offset)+12)))
assert members == [('BASEOBJECT', 32, 1), ('OPTIONFILE', 0x39250, 9), ('BASEDIR', 0x3a250, 2)]
print('Partition', stamp(header+20), members)
# OPTIONFILE crosses two non-contiguous tape pages. Use the directory
# bounds even though the second fragment is indistinguishable from padding.
first, limit = members[1][1], members[2][1]
options = bytes(tape[physical(pos)] for pos in range(first, limit))
assert hashlib.sha256(options).hexdigest() == '1fd997d82eae308dd02822efde3cb07fa38695f09f4148436a9620a5fb3f3fe2'
fields = struct.unpack('>1024I', options)
assert fields[:4] == (4096, 32, 4096, 9)
assert stamp(physical(first+20)) == datetime(1979, 11, 10, 15, 33, 42)
assert fields[8] == 4
assert fields[14:19] == (72, ord('('), ord(')'), 0, 0)
assert options[256:263] == b'\x06SS#DIR'
print('OPTIONFILE', len(options), stamp(physical(first+20)), 'mark', fields[8])

obj = members[0][1]
lda = word(physical(obj)+24)
ofm = word(physical(obj)+28)
assert (lda, ofm) == (0x36928, 0x390e4)
assert word(physical(obj+ofm)) == 7
assert word(physical(obj+lda)) == 14

# History tags from OBJANAL6S. Timestamps are the member history values.
at = obj + word(physical(obj+lda+48))
assert at == obj+ofm+4+7*12+4  # Four bytes after the seven area records.
assert tape[physical(at):physical(at)+2] == b"\x03\x00"
at += 2
for source in ('SSLD06S', 'TOTAL0111S', 'EDIT22S', 'HDEDIT18S'):
    fields = {}
    for tag in (4, 6, 1, 2):
        p = physical(at)
        assert tape[p] == tag
        n = tape[p+1]
        assert physical(at+1+n) == p+1+n
        fields[tag] = tape[p+2:p+2+n]
        if tag == 6:
            assert n == 4
            date = stamp(p+2)
        at += 2+n
    assert fields[1].decode() == 'ERCC06.'+source
    print(date, fields[4].decode(), fields[1].decode())
assert tape[physical(at):physical(at)+2] == b'\x07\x00'
assert at+2 <= members[1][1]

# List 1 is procedure definitions. The offsets are relative to BASEOBJECT.
entries = {}
seen = set()
pos = word(physical(obj+lda+4))
while pos:
    assert lda < pos < ofm and pos % 4 == 0 and pos not in seen
    seen.add(pos)
    p = physical(obj+pos)
    # A name may straddle two nonadjacent tape pages.
    assert physical(obj+pos+7) == p+7
    n = tape[physical(obj+pos+8)]
    name = bytes(tape[physical(obj+pos+9+i)] for i in range(n)).decode('ascii')
    assert name.isprintable() and name
    assert name not in entries
    entries[name] = (p, word(p+4))
    pos = word(p)
assert len(entries) == 195 and 'S#MDIAG' not in entries
print(len(entries), 'procedure entries')
for name in ('S#LOAD', 'S#SIGNAL', 'S#NDIAG', 'S#INDIAG'):
    p, value = entries[name]
    assert value >> 24 == 2
    # Cross-check against short-name directory records elsewhere in the image.
    address = 0x840000 + (value & 0xffffff)
    pattern = bytes([len(name)])+name.encode().ljust(10,b'\x81')+bytes.fromhex('b1000000')
    match = tape.find(pattern+address.to_bytes(4,'big'))
    assert match >= 0
    print(name, 'entry', hex(p), 'value', hex(value), 'directory match', hex(match))
if '--list' in sys.argv[2:]:
    for name, (at, value) in entries.items():
        print(f'{at:06x} {value:08x} {name}')

if '--extract' in sys.argv:
    from recover_baseobject import recover
    idx = sys.argv.index('--extract')
    source, output = sys.argv[idx+1:idx+3]
    recover(tape, entries, pages, Path(source), Path(output))
