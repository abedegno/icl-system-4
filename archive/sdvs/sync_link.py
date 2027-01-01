"""Loopback peer for the SIMH Unibus DUP-11 in HDLC mode."""
from contextlib import contextmanager
import binascii
import hashlib
import socket
import sys
import tempfile
from pathlib import Path

def frame(data):
    return data + binascii.crc_hqx(data, 0xffff).to_bytes(2, 'big')

@contextmanager
def connect(command):
    with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as peer:
        peer.bind(('127.0.0.1',0))
        peer.settimeout(1)
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as reserve:
            reserve.bind(('127.0.0.1',0))
            target=reserve.getsockname()
        peer.connect(target)
        command('set dup enabled')
        command('set dup vector=360')
        command(f'attach dup0 127.0.0.1:{target[1]},UDP,Connect=127.0.0.1:{peer.getsockname()[1]}')
        info=command('show dup')
        assert 'attached to' in info and '17760050' in info and 'vector=360' in info,info
        yield peer

def serve(path, command, assemble, records, probe):
    image = path.read_bytes()
    if hashlib.sha256(image).hexdigest() != 'e84f5163e96a9e8a14b7d3526b90d589bde02585d9c3ce23bdeb9eaa272fd076':
        raise ValueError('Expected RX02 A DVDUPY')
    with connect(command) as peer:
        blocks=list(records(image))
        if len(blocks)!=26 or blocks[-1]!=(1,b''):
            raise ValueError('Unexpected DVDUPY records')
        command(f'load "{path.resolve()}"')
        labels,code,_=assemble('dup.s',0o5000)
        for line in code:
            command(line)
        command('d pc 5000')
        command('set cpu history=2000')
        def advance():
            result=command('step 100000000')
            if f"HALT instruction, PC: {labels['listen']:06o}" not in result:
                raise RuntimeError(result + command('show cpu history=12'))
        advance()
        def exchange(packet):
            peer.send(packet)
            advance()
            # Repeated TEOMs while the real device idles flags produce
            # zero-payload frames in SIMH. Ignore only valid empty FCSs.
            for _ in range(4):
                reply=peer.recv(65535)
                if reply!=frame(b''):
                    break
            if len(reply)!=4 or reply!=frame(reply[:2]) or reply[0]!=6:
                raise ValueError(f'Invalid DUP reply {reply.hex()}')
            return reply

        if probe:
            return exercise(command, exchange)
        print('READY',flush=True)
        truncate=False
        printer=False
        with open('frames.txt','w') as trace:
            while True:
                header=sys.stdin.buffer.read(2)
                if not header:
                    break
                if len(header)!=2:
                    raise EOFError('Short device header')
                if header==bytes([0,1]):
                    command('attach -n ptp punched.bin')
                    print('ATTACHED',flush=True)
                elif header==bytes([0,3]):
                    command('attach -n lpt listing.txt')
                    printer=True
                    print('ATTACHED',flush=True)
                elif header==bytes([0,2]):
                    # Lab fault switch. Break the next frame mid-payload.
                    truncate=True
                elif header==bytes([0,0]):
                    if printer:
                        command('detach lpt')
                    command('detach ptp')
                    break
                else:
                    data=sys.stdin.buffer.read(header[1])
                    if len(data)!=header[1]:
                        raise EOFError('Short device block')
                    packet=frame(header+data)
                    if truncate:
                        packet=packet[:2+len(data)//2]
                        truncate=False
                    reply=exchange(packet)
                    print(packet.hex(),reply.hex(),file=trace)
                    print(chr(reply[1]),flush=True)


def exercise(command, exchange):
    # An isolated device test. Nothing here enters the DCAP punch file.
    with tempfile.TemporaryDirectory(dir='.') as directory:
        tape=Path(directory)/'test.bin'
        command(f'attach -n ptp {tape}')
        def check(data, expected, mode):
            reply=exchange(frame(data))
            status=command('ex 2336')
            if reply[1]!=ord(expected) or f'{mode:06o}' not in status:
                raise RuntimeError((reply.hex(),status))
        check(bytes([2,33])+bytes(33),'N',0o177776)
        check(bytes([2,3,0]),'E',0)
        history=command('show cpu history=480')
        if '003060 ' not in history or '002504 ' not in history:
            raise RuntimeError('Missing DVDUPY handler in instruction history')
        damaged=bytearray(frame(bytes([2,1,65])))
        damaged[-1]^=1
        reply=exchange(damaged)
        status=command('ex 2336')
        if reply[1]!=ord('N') or '177777' not in status:
            raise RuntimeError('Bad FCS passed the driver. Check SIMH RXERR and run build:dup. '+status)
        for first in range(0,256,32):
            check(bytes([2,32])+bytes(range(first,first+32)),'Y',0)
        command('detach ptp')
        if tape.read_bytes()!=bytes(range(256)):
            raise RuntimeError('Binary punch mismatch')
        print('DVDUPY RX and TX traced. Overlength -2, CRC -1, bad count rejected, all 256 byte values punched.')


def netboot(drive,command,assemble,values):
    # Install only the receiving stub. The core enters via DUP RXDBUF.
    command('set cpu 128k')
    command('set tto 7b')
    command('set tti 7b')
    command('set rx disabled')
    command('set ry enabled')
    command('set ry0 rx02')
    command(f'attach -r ry0 "{drive.resolve()}"')
    labels,code,_=assemble('down.s',0o100000)
    for line in code:
        command(line)
    command('d pc 100000')
    command('set cpu history=100')
    command('break 400')
    with connect(command) as peer:
        ready=command('step 1000')
        if 'HALT instruction' not in ready:
            raise RuntimeError(ready)
        image=bytearray()
        for line in sys.stdin:
            data=bytes.fromhex(line)
            if len(data)==6:
                break
            image.extend(data[6:])
            peer.send(frame(data))
            status=command('step 100000000')
            if f"HALT instruction, PC: {labels['resume']:06o}" not in status:
                raise RuntimeError(str(len(image))+status+command('ex r1-r5')+command('show cpu history=8'))
        if len(image)!=29184 or data!=bytes.fromhex('0000ff7a0001'):
            raise ValueError('Unexpected core length or entry')
        # Verify RAM before RESET changes anything.
        for start in range(0,len(image),1024):
            end=min(start+1024,len(image))
            listing=command(f'ex {start:o}-{end-2:o}')
            actual=b''.join(int(v,8).to_bytes(2,'little') for v in values(listing))
            if actual!=image[start:end]:
                raise ValueError(f'Core mismatch at {start:o}')
        print('DUP received and checked all 29184 bytes',flush=True)
        peer.send(frame(data))
        status=command('step 100000000')
        print(status)
        if 'Breakpoint, PC: 000400' not in status:
            raise RuntimeError('No transfer')
        command('nobreak 400')
        print(command('step 3000000'))
        command('send "DIR\\r"')
        print(command('step 3000000'))
        print(command('show cpu history=15'))
