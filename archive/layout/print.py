"""Render printer records without reflow, preserving overprinting and blank rows."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from pypdf import PdfReader

root = Path('build/toal78/layout')
out = root / 'manuals'
out.mkdir(exist_ok=True)

def render(name, title, columns, sources):
    path = out / (name + '.pdf')
    doc = Canvas(str(path), pagesize=A4, invariant=True)
    doc.setTitle(title)
    doc.setSubject('New printer rendering from the reconstructed EMAS-A guest')
    width, height = A4
    pitch = min(7.0, (width-68)/columns)
    count = 0
    for source, pages in sources:
        raw = (root/('ARTHMANS.jul' if source=='ARTHMANS' else source+'.txt')).read_bytes()
        (out/(source+'.txt')).write_bytes(raw)
        records = raw.decode('ascii').split('\f')
        assert records[0]=='' and not records[-1].strip()
        assert len(records)==pages+2
        for sheet in records[1:-1]:
            assert sheet.strip()
            count += 1
            doc.setFont('Courier',pitch/0.6)
            for row,line in enumerate(sheet.split('\n')):
                for layer in line.split('\r'):
                    if not layer.strip():
                        continue
                    assert len(layer)<=columns and row<67
                    doc.drawString((width-columns*pitch)/2,height-36-row*11.65,layer)
            doc.showPage()
    doc.save()
    assert len(PdfReader(path).pages)==count
    print(path,count)

render('LAYOUT-1977','LAYOUT · September 1977',82,[('JDOC',13)])
render('LAYOUT-H','LAYOUT · Document Production Program',72,[('HDOC',7)])
render('PDP-16-1974','Users Guide to a PDP-16 Design Aid · 1974',72,[('ARTHMANS',84)])

with ZipFile(out / 'printer-records.zip','w',ZIP_DEFLATED) as records:
    for stem in ['HDOC','JDOC','ARTHMANS','PART1','PART2']:
        path = (root if stem.startswith('PART') else out) / (stem+'.txt')
        records.write(path,path.name)
