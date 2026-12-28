"""Extract evidence from the specific Edinburgh 2900 RAM capture checked by verify-ercc06.py."""
from collections import Counter, defaultdict
from hashlib import sha256
import csv
import json
import re
import struct


def recover(tape, entries, known, source, output):
    raw = source.read_bytes()
    assert sha256(raw).hexdigest() == '0bf2bab7ba08226b8413e09f1508be9542687ac267f1a6824291f01df63eb9ac'
    lines = raw.decode('latin1').split('\n')
    declarations = defaultdict(list)
    for number, line in enumerate(lines, 1):
        m = re.match(r'^ *%(SYSTEM|EXTERNAL)\w*?(ROUTINE|FN|MAP) +([A-Z0-9 ]+)', line)
        if m:
            declarations[m[3].replace(' ', '')].append(number)

    def word(p):
        return struct.unpack_from('>I', tape, p)[0]

    # All coordinates here are partition-relative, including the 32-byte prefix.
    pages = {p >> 12: t >> 12 for p, t in known.items() if p <= 0x39000}
    reasons = {j: 'partition or linkage' for j in pages}

    def place(j, physical, reason):
        assert pages.get(j, physical) == physical
        assert physical not in (p for k, p in pages.items() if k != j)
        pages[j], reasons[j] = physical, reason

    def read(pos, size):
        return bytes(tape[(pages[i >> 12] << 12) + (i & 4095)] for i in range(pos, pos+size))

    def uint(pos):
        return int.from_bytes(read(pos, 4), 'big')

    # BASEOBJECT's object file map gives code, GLA, PLT, SST and UST.
    areas = [(uint(0x39108+12*i)+32, uint(0x3910c+12*i)) for i in range(7)]
    assert areas[:5] == [(64,0x2d3a8),(0x32948,0x1840),(0x32948,0),
                         (0x2d3e8,0x5560),(0x34188,0x27c0)]
    # Find the original GLA at its file alignment. Other copies at page
    # boundaries contain process-specific data and are excluded.
    by_page = defaultdict(list)
    for name, (_, value) in entries.items():
        assert value >> 24 == 2
        d = value & 0xffffff
        assert d+8 <= areas[1][1]
        by_page[(0x32948+d) >> 12].append((name, d))
    targets = {}
    for j, group in by_page.items():
        candidates = []
        for base in range(0, len(tape), 4096):
            if all(word(base+((0x32948+d)&4095)) == 0xe1000000 and
                   0x800040 <= word(base+((0x32948+d)&4095)+4) < 0x82d3e8
                   for _, d in group):
                candidates.append(base >> 12)
        if j == 0x34:
            # One unrelated page also has descriptors at these three slots.
            # Only one has the adjacent run of references into the base GLA.
            candidates = [p for p in candidates if all(
                word(p*4096+i) == 0xb1000000 and 0x840000 <= word(p*4096+i+4) < 0x841840
                for i in range(0, 40, 8))]
        assert len(candidates) == 1, (j, candidates)
        place(j, candidates[0], f'{len(group)} GLA procedure descriptors')
        for name, d in group:
            targets[name] = (uint(0x32948+d+4)-0x800000, d)

    # Locate pages independently by exported IMP entry sequences.
    # TOTAL has a module GLA at +38 hex, as seen in the INCA adjustments.
    matches = {}
    for name, (addr, d) in targets.items():
        if addr >= 0x25000:
            continue
        marker = b'' if d == 56 else struct.pack('>Hh', 0x1583, 56-d)
        found = []
        for base in range(0, len(tape), 4096):
            a = base + (addr & 4095)
            t = a + len(marker)
            if t+12 > base+4096 or tape[a:t] != marker:
                continue
            if word(t)>>16 == 0x7780 and word(t+4) == 0x58835d98 and word(t+8)>>18 == 0x6380>>2:
                found.append((base >> 12, 0x2d428+(word(t)&65535), word(t+8)&0x3ffff))
        if found:
            assert len(found) == 1
            page, diag, line = found[0]
            place(addr >> 12, page, 'exported entry sequence')
            matches[name] = (diag, line)
    assert all((a >> 12 in pages) == (k in matches) for k,(a,d) in targets.items())

    # Gather diagnostic pages from independent LDB bounds, line numbers
    # and counted names. The external aliases ZACCEPT and ZCPUTIME retain Z.
    def label(name):
        return {'ACCEPT':'ZACCEPT', 'CPUTIME':'ZCPUTIME'}.get(name, name.removeprefix('S#'))

    assert uint(0x32948+0x44) == 0x82d428
    for name, (pos, line) in matches.items():
        text = label(name).encode()
        hits = [i >> 12 for i in range(pos & 4095, len(tape), 4096)
                if word(i)>>16 == line and tape[i+12:i+13+len(text)] == bytes([len(text)])+text]
        assert len(hits) == 1, (name, hits)
        if pos >> 12 in pages:
            assert pages[pos >> 12] == hits[0]
        else:
            place(pos >> 12, hits[0], 'diagnostics named by entry prologues')
    assert read(0x2d42c,8) == b'\x07SS 1.11'
    assert read(0x2dffb,10) == b'KLMNOPQRST'
    assert b'Member & does not exist' in read(0x30fd0,80)

    # PC-relative LDRL occurrences converge on one literal across the
    # independently matched pages. Use this to find the unexported pages.
    def target(pc, instruction):
        return pc + 2*((instruction & 0x1ffff) - (instruction & 0x20000))

    references = Counter()
    for i in range(0, len(tape)-3, 2):
        ins = word(i)
        if ins >> 18 != 0x7190 >> 2:
            continue
        delta = 0x22f88 - target(i & 4095, ins)
        if delta % 4096 == 0 and 0 <= delta < 0x23000:
            references[delta >> 12, i >> 12] += 1
    for (j, physical), n in references.items():
        if n >= 4:
            if j in pages:
                assert pages[j] == physical
            else:
                place(j, physical, f'{n} LDRL references to 22f88')
    assert uint(0x22f88) == 0x18000001
    # MOVE, FILL and the two translation routines reference the same pool.
    literals = {}
    for pc in (0x304,0x398,0x3cc,0x404,0x3d6,0x40e):
        addr = target(pc, uint(pc))
        literals[pc] = addr
        assert addr == (0x24598 if pc in (0x3d6,0x40e) else 0x2452c)
    hits = [i >> 12 for i in range(0,len(tape),4096)
            if word(i+0x52c)==0x18000000 and word(i+0x598)==0x18000100]
    assert len(hits) == 1
    place(0x24, hits[0], 'two independently addressed constants')
    hits = [i >> 12 for i in range(0,len(tape),4096)
            if tape[i:i+6]==b'N IT!\n' and tape[i+4090:i+4096]==b'   Rec']
    assert len(hits) == 1
    place(0x23, hits[0], 'two literal continuations')
    for value in (b'\nWORD ALLIGN IT!\n', b'   Records:'):
        assert value in raw and bytes([len(value)])+value in read(0x22f88,0x1100)
    assert not any(tape[i] == ord('T') for i in range(0,len(tape),4096))
    assert read(0x37ff8,8) == b'\x08DCONNEC'

    diag_rows = defaultdict(list)
    for p in range(0x2d428,0x32948-28,4):
        line = uint(p)>>16
        n = read(p+12,1)[0]
        if not (0 < line < 13000 and 0 < n <= 40 and (uint(p+4)&0x3fff0000)==0x00080000):
            continue
        name = read(p+13,n)
        if re.fullmatch(rb'[A-Z][A-Z0-9]*', name):
            diag_rows[name.decode()].append((p,line))

    # Preserve the distinction between names inferred from the public link
    # and names actually reached through an instruction in the code.
    table = []
    for name, (addr, d) in targets.items():
        ident = name.removeprefix('S#')
        if not name.startswith('S#') and 'Z'+name in diag_rows and 'Z'+name in declarations:
            ident = 'Z'+name
        diag = diag_rows.get(ident, [])
        src = declarations.get(ident, [])
        assert len(diag) <= 1 and len(src) <= 1, (name, diag, src)
        if src:
            assert lines[src[0]-1].strip().startswith('%SYSTEM' if name.startswith('S#') else '%EXTERNAL')
        if name in matches:
            assert diag == [matches[name]]
        pos, line = diag[0] if diag else (None, None)
        table.append([name, f'{d:04x}', f'{addr:05x}', 'yes' if name in matches else 'no',
                      ident if diag else '', f'{pos:05x}' if diag else '', line, src[0] if src else None])
    assert len(matches) == 122
    assert sum(bool(r[6]) for r in table) == 189
    assert [r[0] for r in table if r[6] and not r[7]] == ['QUIT']

    # NCODE provides an independent check on the mnemonic decoding.
    ops = re.findall("'(.{5})'", ''.join(lines[12433:12449]))
    assert len(ops) == 128
    assert read(0x32000, 768) == b''.join(b'\x05'+op.encode() for op in ops)
    inline = []
    for name, start in [('MOVE',0x2fe), ('FILL',0x392), ('ITOE',0x3c6), ('ETOI',0x3fe)]:
        pc = start
        assert targets['S#'+name][0] + (22 if name in ('MOVE','FILL') else 32) == pc
        for ln in range(declarations[name][0]+1, len(lines)):
            text = lines[ln-1].strip().split(';')[0]
            if text == 'L99:':
                break
            if not text.startswith('*'):
                continue
            opcode = ops[read(pc,1)[0] >> 1].strip()
            assert opcode == text[1:].split('_')[0], (name, hex(pc), text, opcode)
            length = 4 if opcode in ('JAT','LDTB','LUH') else 2
            if opcode in ('LDTB','LUH'):
                assert uint(literals[pc]) == int(text.split("'")[1],16)
            if opcode == 'JAT':
                assert read(pc,2) == bytes.fromhex('05c0')
                exit_pc = pc + 2*(uint(pc)&0xffff)
            inline.append([name, ln, text, f'{pc:05x}', read(pc,length).hex(), opcode])
            pc += length
        assert pc == exit_pc and read(pc,2) == bytes.fromhex('3840')
    assert len(inline) == 31
    # Check the layout of the original SIGNAL switch, including the two
    # unassigned slots. Table values are offsets, not routine addresses.
    sw = struct.unpack('>11i', read(0x46c,44))
    assert sw[0] == sw[1] == sw[10] and sw[8] == sw[9] < 0
    assert len(set(sw[1:8])) == 7
    assert re.findall(r'SW\((-?\d+)\):', '\n'.join(lines[670:739])) == [
        '-1','0','9','1','2','3','4','5','6']
    # LOAD and its nested LOADENTRY both have separate diagnostic records.
    assert matches['S#LOAD'] == (0x2f8b0,7485)
    assert uint(0x2f890) >> 16 == 7489 and read(0x2f89c,10) == b'\x09LOADENTRY'
    assert read(0x18924,10) == bytes.fromhex('7780246858834d985d98')
    assert uint(0x1892e) == 0x63800000+7489
    assert uint(target(0x1890c, uint(0x1890c))) == 0x18000020

    assert uint(0x2f894)&0x3ffff == uint(0x188fa)&0xffff
    assert 'LOADENTRY(' in lines[8437]
    assert set(('FUNDS','DONATEFUNDS')) <= declarations.keys()
    assert not {'FUNDS','DONATEFUNDS'} & entries.keys()
    assert all(s not in diag_rows for s in ('FUNDS','DONATEFUNDS'))
    assert len(pages) == 32 and len(set(pages.values())) == 32
    assert len(references) == 19 and sum(references.values()) == 349

    # Use the end of the history terminator as the last observed object
    # byte. Keep the entire partition page in separate evidence files.
    assert read(0x39247,2) == b'\x07\x00'
    output.mkdir(parents=True, exist_ok=False)
    manifest = {'image_sha256':sha256(tape).hexdigest(), 'source_sha256':sha256(raw).hexdigest(),
                'coordinates':'partition-relative bytes, BASEOBJECT begins at 32',
                'history_end_exclusive':0x39249, 'pages':[], 'gaps':[]}
    for j in range(0x3a):
        if j not in pages:
            manifest['gaps'].append(j*4096)
            continue
        src = pages[j]*4096
        block = tape[src:src+4096]
        file = f'{j:02x}000-from-{src:06x}.bin'
        (output/file).write_bytes(block)
        manifest['pages'].append(dict(file=file, offset=j*4096, tape=src,
            sha256=sha256(block).hexdigest(), evidence=reasons[j],
            literal_references=references[j,pages[j]]))
    # Export contiguous runs clipped to the observed object. File offsets
    # here exclude the partition prefix, unlike the evidence page table.
    runs = []
    for j in sorted(pages):
        start, stop = max(32,j*4096), min(0x39249,(j+1)*4096)
        if runs and runs[-1][1] == start:
            runs[-1][1] = stop
        else:
            runs.append([start, stop])
    manifest['object_runs'] = []
    for start, stop in runs:
        file = f'BASEOBJECT-{start-32:05x}.part'
        block = read(start, stop-start)
        (output/file).write_bytes(block)
        manifest['object_runs'].append(dict(file=file, object_offset=start-32,
            size=len(block), sha256=sha256(block).hexdigest()))
    for filename, columns, rows in [
        ('entries.tsv','entry gla partition_pc code_verified diagnostic_name diagnostic_offset line_111 line_115',table),
        ('inline.tsv','routine line_115 source partition_pc bytes opcode',inline)]:
        with (output/filename).open('w', newline='') as stream:
            writer = csv.writer(stream, delimiter='\t', lineterminator='\n')
            writer.writerow(columns.split())
            writer.writerows(rows)
    (output/'manifest.json').write_text(json.dumps(manifest, indent=2)+'\n')
    print(len(pages), 'pages located,', len(manifest['gaps']), 'unplaced')
    print(len(matches), 'verified prologues,', sum(bool(r[7]) for r in table), 'source name matches')
    print(len(inline), 'inline opcodes and', len(ops), 'NCODE slots verified')
