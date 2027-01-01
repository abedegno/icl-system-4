"""Supply a concordance, never infer a provider merely from a string."""
import collections
import re
from pathlib import Path
from archive.layout.content import evidence

terms = ('CPUGIVE SWITCH3 SWITCH4 PAGEFLT PON POFF SUPERVISOR DIRECTOR JOBREC JOBGEN '
         'DEMONS DEMON SLOWDEV FORTE IMPR FPROG BASE11S BASES BASEFILE S#LOAD S#SIGNAL '
         'S#MDIAG VOLUMES VOLUMS FINDFILE MANAGR ENGINR SDVS DOWN4M DVDUPY NODE6 '
         'SYSGEN MAGIPLS JALGPS01 JALG01S PSPROG2S ALGOL FORTRAN').split()
tokens = re.compile(r'(?<![A-Z0-9#])('+'|'.join(terms)+r')(?![A-Z0-9#])')
def identify(name,date,label,b,kind):
    exports, imports, _ = evidence(b)
    hits=[]
    for encoding in ('latin1','cp037'):
        text=b.decode(encoding).upper()
        # A packed identifier split by a zero byte is a lead only.
        for variant,body in [('literal',text),('deinterleaved',text.replace('\x00',''))]:
            if variant!='literal' and body==text:
                continue
            counts=collections.Counter(tokens.findall(body))
            if variant=='literal':
                literal=counts
            else:
                counts-=literal
            for k,n in sorted(counts.items()):
                hits.append(f'{encoding}/{variant}/{k}/{n}')
    return [name,date,label,kind,exports,imports,' '.join(hits) or '-']

def report(rows, lines):
    dest=Path('archive/fidelity')
    providers=collections.defaultdict(set)
    clients=collections.defaultdict(set)
    for name,date,label,kind,exports,imports,hits in rows:
        for group,words in [(providers,exports),(clients,imports)]:
            for term in set(words.split())-{'-'}:
                group[term].add(name+'/'+label)
    def save(path,data):
        (dest/path).write_text(''.join('\t'.join(row)+'\n' for row in data))
    save('members.tsv',[['file','date','member','form','possible exports','possible imports','string counts'],*rows])
    save('symbols.tsv',[['entry','possible providers','possible clients']]+[
        [k,' '.join(sorted(providers[k])) or '-',' '.join(sorted(clients[k]))] for k in sorted(clients)])
    print('forms',collections.Counter(r[3] for r in rows))
    print('imports',len(clients),'without indexed provider',sum(not providers[k] for k in clients))
    print('records',sum(line.startswith('ARCH4/75 ') for line in lines))
    print('catalogue names',collections.Counter(k for line in lines for k in tokens.findall(
        (line.strip() if line.startswith(' ') else ' '.join(line.split()[2:3])).upper().replace('_','.'))))
