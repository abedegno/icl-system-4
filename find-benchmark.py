"""Read-only search of uncompressed tape images and loose EMAS files."""
import argparse
import mmap
import re
import struct
from pathlib import Path

NAMES = """F1UTIL FIUTIL F1PROC FIPROC BENCH1 BENCHI BENCH ERCC28 VTAPE01Y VTAPEO1Y
VTAPE0IY VTAPEOIY MAKEVCON BECKON UPDATY MAKEY MTSUPPY F1PROCY FIPROCY
F1SCRIPT TESTOBEY ECSB ECSE ECSF ECSG""".split()
# Longest first so that F1PROCY is distinguished from the reel.
def pattern(codec):
    return re.compile(b'|'.join(re.escape(n.encode(codec)) for n in
                                sorted(NAMES, key=len, reverse=True)),
                      re.I if codec == 'ascii' else 0)

patterns = [(codec, pattern(codec)) for codec in ('ascii', 'cp037')]


def members(data):
    # TOTAL0115S, PDF and PDHF, lines 161–165. Allow any base alignment.
    pos = 0
    while True:
        pos = data.find(b'\0\0\0\6', pos + 1)
        if pos < 0:
            return
        base = pos - 12
        if base < 0 or base + 32 > len(data):
            continue
        end, start, size, _, _, _, directory, count = struct.unpack_from('>8I', data, base)
        if not (32 <= start <= directory and count and
                directory + count * 32 <= end <= size and base + end <= len(data)):
            continue
        for i in range(count):
            entry = base + directory + i * 32
            off, length = struct.unpack_from('>IB', data, entry)
            if not (1 <= length <= 11 and start <= off <= directory - 16):
                continue
            name = data[entry+5:entry+5+length].decode('ascii', 'replace')
            if name not in NAMES:
                continue
            limit, first, _, kind = struct.unpack_from('>4I', data, base + off)
            if 16 <= first <= limit <= directory - off:
                yield entry + 5, name, base, base + off, limit, kind


def scan(data):
    entries = {r[0]: r for r in members(data)}
    for codec, regex in patterns:
        for hit in regex.finditer(data):
            i = hit.start()
            name = hit.group().decode(codec).upper()
            if name == "BENCH" and not (i and data[i-1] == 5):
                continue
            if name.startswith('ECS') and not (i and data[i-1] == 4):
                suffix = data[hit.end():hit.end()+2].decode(codec, 'replace')
                if len(suffix) != 2 or not suffix.isdecimal():
                    continue
                name += suffix
            detail = 'text'
            if i in entries:
                _, name, base, at, length, kind = entries[i]
                detail = f'PD candidate base={base:#x} member={at:#x} bytes={length} type={kind}'
            elif i >= 4 and data[i-4:i] == 'VOL1'.encode(codec) and len(name) == 6:
                detail = 'VOL1 prefix'
            elif i and data[i-1] == len(name):
                detail = 'length prefix'
            yield i, codec, name, detail


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('files', type=Path, nargs='+')
    for path in parser.parse_args().files:
        if not path.stat().st_size:
            continue
        with path.open('rb') as f, mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ) as image:
            for offset, codec, name, detail in scan(image):
                print(path, hex(offset), codec, name, detail, sep='\t')
