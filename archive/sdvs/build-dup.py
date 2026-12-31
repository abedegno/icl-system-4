"""Build an isolated SIMH with DUP11 HDLC receive error summary."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

source = Path(sys.argv[1] if len(sys.argv)>1 else 'build/toal78/layout/simh-master')
out = Path('build/toal78/dcap')
out.mkdir(parents=True,exist_ok=True)
original = (source/'PDP11/pdp11_dup.c').read_bytes()
anchor = b'        *data = dup_rxdbuf[dup];'
if original.count(anchor)!=1:
    raise ValueError('Unexpected DUP11 source. Tested against SIMH 990b3881.')
extra = b"""
        /* Unibus, synchronous bit mode. Present the summary on a CPU
           read of RXDBUF. Leave DDCMP and the Qbus DPV alone. */
        if (UNIBUS && !(dup_parcsr[dup] & PARCSR_M_DECMODE) &&
            (*data & (RXDBUF_M_RCRCER | RXDBUF_M_RABRT | RXDBUF_M_RXOVR)))
            *data |= RXDBUF_M_RXERR;"""
with tempfile.TemporaryDirectory(dir=out) as tmp:
    work = Path(tmp)/'simh'
    shutil.copytree(source,work,ignore=shutil.ignore_patterns('.git','BIN'))
    (work/'PDP11/pdp11_dup.c').write_bytes(original.replace(anchor,anchor+extra))
    subprocess.run(['make','-j4','pdp11','TESTS=0','NONETWORK=1'],cwd=work,check=True)
    shutil.copy2(work/'BIN/pdp11',out/'pdp11-dup')
