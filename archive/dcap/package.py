"""Package the observed output separately from the archival input and trial disc."""
import sys
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED

base = Path('build/toal78/dcap')
items = {
    'wiring.html': 'wiring.html', 'wires.csv': 'wires.csv',
    'demult2.tap': 'demult2.tap', 'LISTING': 'demult2-listing.txt',
    'DATA': 'guest/DATA', 'TAPE': 'guest/TAPE',
    'DEMULT': 'input/DEMULT.txt', 'BOARD': 'input/BOARD.imp',
    'model70.bin': 'interdata/model70.bin', 'model70.lst': 'interdata/model70.lst',
    'DOC': 'layout/dcap-manual.txt', 'SRCOUT': 'layout/source-listing.txt'
}
for n in range(4, 10):
    for prefix in ('TAB', 'REP'):
        name = prefix + str(n)
        items[name] = 'algol/' + name + '.txt'
archive = base / 'ECSC04-results.zip'
with ZipFile(archive, 'w', ZIP_DEFLATED) as z:
    z.write('DCAP.md', 'DCAP.md')
    for source, target in items.items():
        z.write(base / source, target)
    z.writestr('SHA256SUMS', ''.join(sha256(z.read(name)).hexdigest() + '  ' + name + '\n'
                                    for name in z.namelist()))
with ZipFile(archive) as z:
    assert z.testzip() is None
    for row in z.read('SHA256SUMS').decode().splitlines():
        digest, name = row.split('  ')
        assert sha256(z.read(name)).hexdigest() == digest
    print(archive, len(z.namelist()), 'files')

if '--pages' in sys.argv:
    pages = Path('docs/dcap')
    pages.mkdir(exist_ok=True)
    for file in [archive, base / 'demult2.tap', base / 'wires.csv']:
        (pages / file.name).write_bytes(file.read_bytes())
    nav = """<nav><a href="index.html">System 4</a> ·
<a href="dcap-terminal.html">Run DCAP</a> ·
<a href="https://github.com/abedegno/icl-system-4/blob/main/DCAP.md">Reconstruction notes</a> ·
<a download href="dcap/demult2.tap">Paper tape</a> ·
<a download href="dcap/wires.csv">Wire list</a> ·
<a download href="dcap/ECSC04-results.zip">All results (ZIP)</a></nav>"""
    view = (base / 'wiring.html').read_text()
    Path('docs/dcap.html').write_text(view.replace('<h1>', nav + '\n<h1>', 1))
