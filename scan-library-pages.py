"""Find possible 4/75 library pages in contiguous bytes, including unaligned dumps.

Require the SERVAS append-list bound and at least one F or S file cell.
No assumption about the entry flag, hash function or FL/CL/HL is needed.
"""
import re
import struct
import sys
from pathlib import Path


def pages(data):
    for match in re.finditer(b'\x00\x00\x10\x00', data):
        start = match.start()
        page = data[start:start + 4096]
        if len(page) != 4096:
            break
        end = struct.unpack_from('>I', page, 24)[0]
        if not (32 <= end <= 288 and end % 16 == 0):
            continue
        if any(not 1 <= page[i] <= 15 for i in range(32, end, 16)):
            continue
        files = []
        for i in range(288, 4096, 16):
            flag, size = page[i:i + 2]
            if flag not in b'FS' or not 1 <= size <= 8:
                continue
            name = page[i + 2:i + 2 + size]
            if flag == ord('S'):
                if i == 4080 or page[i + 17] != 6:
                    continue
                name = page[i + 18:i + 24] + b'.' + name
            if all(32 < byte < 127 for byte in name):
                files.append(((i - 288) // 16, name.decode(), struct.unpack_from('>3h', page, i + 10)))
        if files:
            yield start, files


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit('Supply files or directories of uncompressed images')
    count = hits = 0
    for root in map(Path, sys.argv[1:]):
        for path in root.rglob('*') if root.is_dir() else [root]:
            if path.is_file():
                count += 1
                for offset, cells in pages(path.read_bytes()):
                    hits += 1
                    print(path, hex(offset), cells)
    print(count, 'files checked,', hits, 'candidate pages')
