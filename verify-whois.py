"""Verify the Edinburgh ECSLIB WHOIS capture without republishing the directory."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import re
import sys

data = Path(sys.argv[1]).read_bytes()
if sha256(data).hexdigest() != '54d9c300b4e09024c529e3c4bb92083630bbbd78b915685b0f2e011cc8a9f26e':
    raise SystemExit('Expected the unmodified Edinburgh whoisall.log')
lines = data.decode('ascii').splitlines()
assert lines[0].lower() == 'command:whois *'
totals = Counter()
targets = []
empty = 0
for number, line in enumerate(lines[4:], 5):
    if not line.strip():
        continue
    if line == 'EMPTY':
        empty += 1
        continue
    row = re.fullmatch(r"(.+?)\s+(\S+)\s+(\S+)\s+(S'name|Alias|Dlist|Bboard)(?:\s+.*)?", line)
    if not row:
        raise ValueError(f'Unrecognised row on line {number}')
    name, user, host, kind = row.groups()
    totals[host, kind] += 1
    if user in ('ERCC27','ERCC28'):
        targets.append((number, user, host, kind, name.rstrip()))
assert sum(totals.values()) == 3782 and empty == 4
assert (3493,'ERCC27','2972',"S'name",'S.Shaw') in targets
assert b'ERCC28' not in data.upper() and not any(h=='2970' for h,k in totals)
print(sum(totals.values()), 'entries,', empty, 'empty slots')
for key, count in sorted(totals.items()):
    print(*key, count)
for row in targets:
    print(*row)
