"""Make a source concordance in functional order. No edits to the source lines."""
from pathlib import Path
from html import escape
from collections import Counter
from difflib import SequenceMatcher
import re

here = Path(__file__).resolve().parent
files = ['BCIS','BCI','GETCOMNDS','CLIS','CALLS']
paths = [here.parent/'toal78'/'bcis.imp']+[here/('GT_NEWCLI_'+n+'.txt') for n in files[1:]]
texts = [p.read_text(encoding='latin1').splitlines() for p in paths]
seen = [Counter() for _ in files]
groups = [
    ('Specifications and state','1-85','1-23','1-28','1-16','1-12'),
    ('Startup, student extensions and initial options','86-170','','','17-37',''),
    ('Traps and recovery','171-245','266-278','','',''),
    ('Cleanup and accounting','246-258','63-116','','',''),
    ('Read the command prefix','313-325','117-137','29-41','',''),
    ('Command name and validation','326-345','138-179','42-59','',''),
    ('Parameter, continuation and length limit','346-374','180-213','60-85','',''),
    ('Record input','375-387','24-62','86-102','',''),
    ('Character tables and number checks','388-415','','','',''),
    ('Macros and call setup','259-277','214-219','','38-40',''),
    ('Ordinary and dot dispatch, loading and entry','278-297','220-253','','41-49','13-24'),
    ('Hash and dollar commands','298-312','254-265','','50-59','')
]
out=['''<!doctype html><meta charset="utf-8"><title>BCIS and NEWCLI source comparison</title>
<style>body{font:16px system-ui;margin:2rem;color:#17283b;background:#fafafa}
section{display:flex;gap:1rem;overflow:auto}article{min-width:34rem;flex:1;background:white}
h3{margin:0;padding:.5rem;background:#25465d;color:white}pre{font:13px/1.55 monospace;margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
span{display:block;padding-left:4em;text-indent:-4em}b{color:#637487;display:inline-block;text-indent:0;width:3.6em;text-align:center}
.same{background:#dbf1e1}a{color:#185888}nav a{margin-right:1em;line-height:2}</style>
<h1>BCIS and NEWCLI</h1><p>Grouped by function. Every line appears once with its original line number.
Green marks matching lines in the 4/75 reading edition and the indicated later module.
The comparison ignores case, spacing and the LPOS/LP spelling. It also ignores spaces inside literals.
These are reading aids, not evidence of identical behaviour.</p><nav>''']
for i,(title,*_) in enumerate(groups):
    out.append(f'<a href="#s{i}">{escape(title)}</a>')
out.append('</nav>')


def key(s):
    return re.sub(r'\s+','',s.upper()).replace('LPOS','LP')


for i,(title,*ranges) in enumerate(groups):
    out.append(f'<h2 id="s{i}">{escape(title)}</h2><section>')
    columns = {}
    for j,r in enumerate(ranges):
        if not r:
            continue
        a,b=map(int,r.split('-'))
        cols=list(range(a,b+1))
        seen[j].update(cols)
        columns[j]=[(n,texts[j][n-1]) for n in cols]
    highlights = {j:set() for j in columns}
    a=[key(s) for n,s in columns[0]]
    for j,rows in columns.items():
        if j:
            b=[key(s) for n,s in rows]
            for l,r,n in SequenceMatcher(None,a,b,autojunk=False).get_matching_blocks():
                for k in range(n):
                    if len(a[l+k])>4:
                        highlights[0].add(l+k)
                        highlights[j].add(r+k)
    for j,rows in columns.items():
        out.append(f'<article><h3>{files[j]} · {ranges[j]}</h3><pre>')
        for k,(n,line) in enumerate(rows):
            css='same' if k in highlights[j] else ''
            out.append(f'<span class="{css}"><b>{n}</b>{escape(line)}</span>')
        out.append('</pre></article>')
    out.append('</section>')
for j,t in enumerate(texts):
    assert seen[j]==Counter(range(1,len(t)+1)), files[j]
dest=here.parents[1]/'build/toal78/NEWCLI-comparison.html'
dest.parent.mkdir(parents=True,exist_ok=True)
dest.write_text(''.join(out))
print(sum(map(len,texts)), 'source lines accounted for in',dest)
