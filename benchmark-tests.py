"""Synthetic checks for the read-only F1 search."""
from runpy import run_path
from pathlib import Path
from struct import pack_into

scan = run_path(str(Path(__file__).with_name('find-benchmark.py')))['scan']
for codec in ['ascii', 'cp037']:
    assert list(scan('VOL1F1UTIL'.encode(codec))) == [(4, codec, 'F1UTIL', 'VOL1 prefix')]
assert list(scan(b'ECSFILER')) == []
assert [hit[2] for hit in scan(b'\x04ECSB ECSF11 F1PROCY')] == ['ECSB', 'ECSF11', 'F1PROCY']
pd = bytearray(128)
pack_into('>8I', pd, 0, 128, 32, 4096, 6, 0, 0, 96, 1)
pack_into('>4I', pd, 32, 64, 32, 4096, 1)
pack_into('>I12p', pd, 96, 32, b'VTAPE01Y')
assert list(scan(b'abc' + pd)) == [
    (104, 'ascii', 'VTAPE01Y', 'PD candidate base=0x3 member=0x23 bytes=64 type=1')]
for at in [0, 12, 24, 28, 32, 96]:
    broken = pd.copy()
    pack_into('>I', broken, at, 0xffffffff)
    assert list(scan(broken))[0][3] == 'length prefix'
assert list(scan(pd[:-1]))[0][3] == 'length prefix'
print('F1 search tests passed')
