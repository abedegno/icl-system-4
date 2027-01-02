"""Inventory the later ERCM09 ERTE family and search by contents."""
import hashlib
import json
import re
import sys
import urllib.request
from pathlib import Path

root = Path('build/boot55/bench/erte')
url = 'https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/'
if '--fetch' in sys.argv:
    root.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(url, timeout=30) as response:
        index = response.read().decode('latin1')
    for name in sorted(set(re.findall(r'href="(erte[a-z0-9_]+\.txt)"', index))):
        with urllib.request.urlopen(url + name, timeout=30) as response:
            (root / name).write_bytes(response.read())


def signatures(data):
    # Loose matches even within longer text. Preserve leading prompt spaces.
    lines = data.replace('\r', '').split('\n')
    params, scripts = [], []
    for i, line in enumerate(lines):
        if re.fullmatch(r'\s*\d+\s+\d+\s+\d+\s*', line) and i+4 < len(lines):
            if len(lines[i+1]) == 6 and all(x.strip().isdigit() for x in lines[i+2:i+5]):
                params.append(i+1)
        if line.strip() == '&' and i+5 < len(lines) and lines[i+3].strip().upper() == 'EMAS':
            if all(re.fullmatch(r'\s*-?\d+\s*', lines[j]) for j in (i+2, i+5)):
                scripts.append(i+1)
    return params, scripts


assert signatures('1 25 10\nEXAMPL\n0\n1\n10\n&\n0\n1\nEMAS\n0\n-2') == ([1], [6])
paths = sorted(root.glob('erte*.txt'))
assert paths, 'Fetch the ERTE files first'
for path in paths:
    raw = path.read_bytes()
    content = raw.decode('latin1')
    assert b'<html' not in raw.lower()
    params, scripts = signatures(content)
    terms = sorted(set(re.findall(r'\b(?:4/75|TKPAR\w*|CS1BM|MAVIS|F1SCRIPT|F1UTIL|F1PROC|Z16301)\b', content.upper().replace('@',''))))
    print(json.dumps(dict(name=path.name, sha256=hashlib.sha256(raw).hexdigest(),
                          size=len(raw), terms=terms, params=params, scripts=scripts)))
