"""Index lexical evidence in extracts. This does not resolve calls or disassemble data."""
import re

def evidence(b):
    text=b.decode('latin1')
    # Permit IMP spaces and optional % decoration. Exclude comment tails.
    source='\n'.join(line.split('!',1)[0] for line in text.upper().splitlines())
    source=re.sub(r'%C\s*\n\s*','',source)
    decl=re.compile(r"^\s*%(?:EXTERNAL|SYSTEM)\s*%?(?:(?:LONG|SHORT|BYTE)?\s*(?:INTEGER|REAL|STRING(?:\s*\(\d+\))?)\s*%?)?(?:ROUTINE|FN|MAP)\s*(%?SPEC)?\s*([A-Z][ A-Z0-9#]*)(?=\(|;|$)",re.M)
    exports=set()
    imports=set()
    for spec,name in decl.findall(source):
        (imports if spec else exports).add(name.replace(' ',''))
    leads=[]
    for token in ['SETSTREAMS','LOGOINIT','LOGOFILE','LOGODIR','EXEC26','LOAD42','IMP89','IMPS8/9','IMP8/9','PDP16LIB']:
        if token in re.sub(r'\s+','',text.upper()):
            leads.append(token)
    return [' '.join(sorted(names)) or '-' for names in [exports,imports,leads]]
