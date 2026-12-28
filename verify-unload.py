"""Check selected UNLOAD operands against the archived 2900 NCODE table."""
import csv
from zipfile import ZipFile

with ZipFile('docs/BASEOBJECT-1980.zip') as archive:
    def member(name):
        return archive.read('BASEOBJECT-1980/' + name)

    rows = csv.DictReader(member('entries.tsv').decode().splitlines(), delimiter='\t')
    entry, = (r for r in rows if r['entry'] == 'S#UNLOAD')
    assert entry['partition_pc'] == '1a316' and entry['line_111'] == '7989'
    page = member('1a000-from-18a000.bin')
    table = member('32000-from-15a000.bin')
    assert page[0x322:0x326] == bytes.fromhex('63801f35')
    for offset, index in [(0x336, 7), (0x342, 38), (0x348, 44), (0x3aa, 44)]:
        opcode, operand = page[offset:offset+2]
        pos = (opcode >> 1) * 6
        assert table[pos:pos+6] == b'\x05LB   '
        assert opcode == 0x7a and operand == index
        print(f'{0x1a000+offset:05x}  LB {operand}')
