"""Local SIMH harness. The control PTY is separate from the DUP line."""
import os, pty, re, select, sys, time
from pathlib import Path

here = Path(__file__).resolve().parent
sim = os.environ.get('PDP11', str(here.parents[1]/'build/toal78/layout/simh-master/BIN/pdp11'))

fixed = here.parents[1]/'build/toal78/dcap/pdp11-dup'
if 'PDP11' not in os.environ and fixed.is_file() and sys.argv[1:2] in (['--dup'],['--probe'],['--netboot']):
    sim = str(fixed)

def assemble(name, address):
    # Let SIMH assemble instructions. Resolve only local labels and sizes.
    labels, lines = {}, {}
    for line in (here/name).read_text().splitlines():
        text = line.partition(';')[0].strip()
        if not text:
            continue
        if ':' in text:
            label, text = text.split(':')
            labels[label] = address
        lines[address] = text.strip()
        address += 2 + 2*text.count('#')
    def label(m):
        return format(labels[m[1]], 'o')
    return labels, [f'd {a:o} '+re.sub(r'@([a-z]+)', label, t) for a,t in lines.items()], address

def command(line=''):
    if line:
        os.write(fd, line.encode()+b'\r')
    end = time.monotonic()+8
    out = b''
    while not out.endswith(b'sim> '):
        if time.monotonic()>end:
            raise TimeoutError((line[:30],out[-150:]))
        if select.select([fd],[],[],.2)[0]:
            out += os.read(fd,8192)
    if b'%SIM-ERROR' in out or b'Invalid argument' in out:
        raise ValueError(out[-200:])
    return out.replace(b'\r',b'').decode('ascii',errors='replace')

def send(data):
    command('send "'+''.join(f'\\x{x:02x}' for x in data)+'"')
    return command('step 12000000')

def values(output):
    result=[]
    for line in output.splitlines():
        word=re.fullmatch(r'([0-7]+):\s+([0-7]+)',line)
        repeat=re.match(r'([0-7]+): thru ([0-7]+): same as above',line)
        if word:
            result.append(word[2])
        if repeat:
            result.extend([result[-1]]*((int(repeat[2],8)-int(repeat[1],8))//2+1))
    return result

def records(tape):
    # DOWN4M checks each DEC sum. The archived specimen has short
    # records, so do not infer a continuation rule for oversized ones.
    pos=0
    while True:
        while pos<len(tape) and not tape[pos]:
            pos+=1
        if tape[pos:pos+2]!=b'\x01\x00':
            raise ValueError('Missing DEC record')
        size=int.from_bytes(tape[pos+2:pos+4],'little')
        record=tape[pos:pos+size+1]
        if not 6<=size<=246 or len(record)!=size+1 or sum(record)&255:
            raise ValueError('Bad DEC record or checksum')
        yield int.from_bytes(record[4:6],'little'), record[6:-1]
        if size==6:
            return
        pos+=size+1

def download(blocks,base):
    _,loader,_=assemble('loader.s',base)
    for line in loader:
        command(line)
    command(f'd pc {base:o}')
    total=0
    for seq,(target,block) in enumerate(blocks):
        if not block and target&1:
            print(f'{seq} data records, {total} bytes checked. Transfer {target:o} held.')
            return
        if block:
            assert target%2==0 and len(block)%2==0
            assert target+len(block)<=base or target>=base+512
            assert target+len(block)<=0o160000
        frame=bytes([0,0,255,seq&255])+target.to_bytes(2,'little')+block
        result=send(bytes([len(block)])+frame)
        if not block:
            assert 'Step expired' in result,result[-170:]
            return
        # SIMH polls the terminal on its own clock. A step limit can
        # expire with octets still queued. Never inject the record twice.
        for _ in range(4):
            if 'Step expired' not in result or 'bytes of pending input' not in command('show send'):
                break
            result=command('step 12000000')
        assert 'HALT instruction' in result,(seq,len(block),result[-170:])
        words=values(command(f'ex {target:o}-{target+len(block)-2:o}'))
        actual=b''.join(int(w,8).to_bytes(2,'little') for w in words)
        assert actual==block,(seq,target,actual[:12],block[:12])
        total+=len(block)
    raise ValueError('No transfer record')

def run():
    command()
    for line in ['set cpu 11/45','set tti 8b','set tto 8b']:
        command(line)
    if len(sys.argv)==3 and sys.argv[1]=='--netboot':
        from sync_link import netboot
        return netboot(Path(sys.argv[2]),command,assemble,values)
    if len(sys.argv)==3 and sys.argv[1]=='--archive':
        tape=Path(sys.argv[2]).read_bytes()
        blocks=list(records(tape))
        assert blocks[-1]==(1,b'') and len(blocks)==26
        download(blocks,0o40000)
        return
    if len(sys.argv)==3 and sys.argv[1] in ('--dup','--probe'):
        from sync_link import serve
        return serve(Path(sys.argv[2]),command,assemble,records,sys.argv[1]=='--probe')
    entry=0o2000
    _,code,limit=assemble('receiver.s',entry)
    for line in code:
        command(line)
    listing=command(f'ex {entry:o}-{limit-2:o}')
    words=values(listing)
    data=b''.join(int(w,8).to_bytes(2,'little') for w in words)
    assert len(data)==limit-entry, listing[:300]
    # Clear the assembly workspace. Only the loader may restore the image.
    command(f'd {entry:o}-{limit-2:o} 0')
    assert values(command(f'ex {entry:o}-{limit-2:o}'))==['000000']*len(words)
    download([(entry,data),(entry,b'')],0o1000)
    print('READY',flush=True)
    for line in sys.stdin:
        if line.strip()=='ATTACH':
            command('attach -n ptp punched.bin')
            print('ATTACHED',flush=True)
        elif line.strip()=='END':
            command('detach ptp')
            break
        else:
            result=send(bytes.fromhex('0'+line.strip()))
            match=re.search(r'([YNE])\nHALT instruction',result)
            if not match:
                raise ValueError(result[-190:])
            print(match[1],flush=True)

if __name__=='__main__':
    pid,fd=pty.fork()
    if pid==0:
        os.execvp(sim,[sim,'-q'])
    try:
        run()
    finally:
        try:
            os.write(fd,b'quit\r')
        except OSError:
            pass
        for _ in range(100):
            if os.waitpid(pid,os.WNOHANG)[0]:
                break
            # Drain the PTY while SIMH closes attached devices. Darwin
            # can otherwise block process teardown on unread output.
            if select.select([fd],[],[],.02)[0]:
                try:
                    if os.read(fd,8192):
                        continue
                except OSError:
                    pass
                time.sleep(.01)
        else:
            os.close(fd)
            os.kill(pid,9)
            os.waitpid(pid,0)
