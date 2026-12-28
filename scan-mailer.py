"""Read-only search of uncompressed EMAS mail-directory material.
Print offsets and counts only. The account field is a length-prefixed string.
"""
import json
import re
import struct
import sys
from pathlib import Path

CP = bytes(range(256)).decode('cp037').encode('latin1')
TOKEN = re.compile(rb'ADDRBACKUP|ADDRFILE|NAMEFIL(?![A-Z])|ERCC2[78]|R-NAMES ACCREDITED')
ROW = re.compile(rb'(?m)^[^,\r\n]{1,31},[^,\r\n]{0,39},[A-Z][A-Z0-9]{5},[^,\r\n]{1,15},[1-4]\r?$')
ACCOUNT = re.compile(rb'[A-Z][A-Z0-9]{5}')
PRINT = re.compile(rb'[ -~]+')

def scan(raw):
    # Both mailers use big-endian binary fields. Keep lengths as raw bytes.
    for m in re.finditer(rb'\x00\x00\x00\x80', raw):
        p = m.start()-4
        if p < 0 or p+128 > len(raw):
            continue
        end, start, size, _, _, _, count, version = struct.unpack_from('>8I',raw,p)
        if 256 <= end <= 128*10001 and end % 128 == 0 and end <= size < end+65536 and count < end//128 and version in (0,1):
            yield ('binary',p,'address header candidate',count)
    # NAMEFIL has 27 initial-letter offsets and two bounds at bytes 140 and 144.
    for m in re.finditer(rb'\x00\x00\x00\x01',raw):
        p = m.start()-32
        if p < 0 or p+196 > len(raw):
            continue
        starts = struct.unpack_from('>29I',raw,p+32)
        n = starts[-1]
        if 0 < n <= 10000 and starts[-2] <= n+1 and all(a<=b for a,b in zip(starts[:27],starts[1:28])) and 1<=raw[p+160]<=31:
            yield ('binary',p,'name header candidate',n)
    for codec, table in [('ascii',None),('cp037',CP)]:
        data = raw.translate(table).upper()
        for m in TOKEN.finditer(data):
            yield (codec,m.start(),m[0].decode())
        for m in ROW.finditer(data):
            yield (codec,m.start(),'update row candidate')
        # Search even a displaced or isolated address slot.
        for m in re.finditer(bytes([6]).translate(table)+ACCOUNT.pattern,data):
            p = m.start()-88
            if p<0 or p+128>len(raw):
                continue
            name, host = raw[p], raw[p+72]
            opts = struct.unpack_from('>I',raw,p+108)[0]
            if (1<=name<=31 and 1<=host<=15 and opts in (1,2,3,4)
                    and PRINT.fullmatch(data[p+1:p+1+name])
                    and PRINT.fullmatch(data[p+73:p+73+host])):
                yield (codec,p,'address slot candidate',opts)

if __name__ == '__main__':
    for arg in sys.argv[1:]:
        path = Path(arg)
        for f in (path.rglob('*') if path.is_dir() else [path]):
            if f.is_file() and not f.is_symlink():
                raw = f.read_bytes()
                print(json.dumps([str(f),len(raw),list(scan(raw))]))
