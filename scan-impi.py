"""Read-only triage of local IMPI recovery candidates. See IMPI-SEARCH.md."""
import argparse
import collections
import gzip
import hashlib
import json
from pathlib import Path
import re
import struct

# Keep the byte length separate from the character encoding. A counted name
# can be a reference or a definition. Do not classify it as a recovered entry.
NAMES = b'IMPI IMPIP IMPIT ITEST S#IIGEN S#I8INIT S#I8PERM S#I8IOCP S#I8DIAG S#LOAD S#SIGNAL'.split()
TERMS = re.compile(rb'IMPILIB|IMPIOBJT?|INTSYST?Y|INTSYSS|IIGEN|II#CODE|S#I8(?:INIT|PERM|IOCP|DIAG)|'
                   rb'(?<![A-Z0-9#])(?:SINTS|SINTY|SINTL|ECSC17|CSDEPT|CONLIB|IMPI|IMPIP|IMPIT)(?![A-Z0-9#])')
CP037 = bytes(range(256)).decode('cp037').encode('latin1')
PERM = bytes.fromhex('000006a0000000100000060800000660')


BOOT = 'b158c9d82588958438ed9bd112bec6978b1281878991944a42b76bc359f51ce1'


def subsystem_exports(image):
    """Follow LDATA chain 1 in the identified 2900 tape, never in an arbitrary file."""
    if hashlib.sha256(image).hexdigest() != BOOT:
        raise ValueError('Unexpected boot tape')
    # Two non-adjacent physical pages. Link values exclude a 32-byte prefix.
    pages = image[0x171000:0x172000] + image[0x180000:0x181000]
    origin = 0x36000 - 32
    records = []
    count, link = struct.unpack_from('>II', pages, 0x948)
    if count != 14:
        raise ValueError('Unexpected LDATA header')
    end = 0x1808
    while link:
        pos = link - origin
        if pos % 4 or not 0x984 <= pos < end - 8:
            raise ValueError('Invalid procedure chain')
        previous, descriptor, length = struct.unpack_from('>IIB', pages, pos)
        name = pages[pos + 9:pos + 9 + length]
        if not re.fullmatch(rb'[!-~]{1,31}', name) or (pos + 12 + length) & ~3 != end:
            raise ValueError('Invalid procedure record')
        physical = (0x171000 if pos < 4096 else 0x180000) + pos % 4096
        records.append(dict(name=name.decode(), record=hex(physical),
                            link=hex(link), descriptor=hex(descriptor)))
        end, link = pos, previous
    if len(records) != 195 or end != 0x9cc:
        raise ValueError('Incomplete procedure chain')
    return records


def scan(raw):
    data = gzip.decompress(raw) if raw[:2] == b'\x1f\x8b' else raw
    result = dict(bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest())
    if result['sha256'] == BOOT:
        result['subsystem_exports'] = subsystem_exports(data)
    if data is not raw:
        result['expanded'] = len(data)
    if PERM in data:
        result['perm_header'] = data.index(PERM)
    for codec, table in [('ascii', None), ('cp037', CP037)]:
        text = data.translate(table).upper()
        counts = collections.Counter(m[0].decode() for m in TERMS.finditer(text))
        counted = {}
        for name in NAMES:
            pattern = bytes([len(name)]).translate(table) + name
            for match in re.finditer(re.escape(pattern), text):
                at = match.start()
                if data[at] == len(name):
                    counted.setdefault(name.decode(), []).append(at)
        if counts or counted:
            result[codec] = dict(terms=dict(counts), counted=counted)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('inputs', nargs='+', type=Path)
    args = parser.parse_args()
    results = {}
    for item in args.inputs:
        for path in sorted(item.rglob('*')) if item.is_dir() else [item]:
            if path.is_file():
                results[str(path)] = scan(path.read_bytes())
    print(json.dumps(results, indent=2, sort_keys=True))
