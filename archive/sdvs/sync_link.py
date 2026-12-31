"""Loopback peer for the SIMH Unibus DUP-11 in HDLC mode."""
import binascii
import hashlib
import socket
import sys
import tempfile
from pathlib import Path

def frame(data):
    return data + binascii.crc_hqx(data, 0xffff).to_bytes(2, 'big')

def serve(path, command, assemble, records, probe):
    image = path.read_bytes()
    if hashlib.sha256(image).hexdigest() != 'e84f5163e96a9e8a14b7d3526b90d589bde02585d9c3ce23bdeb9eaa272fd076':
        raise ValueError('Expected RX02 A DVDUPY')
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
        with open('frames.txt','w') as trace:
            for line in sys.stdin:
                if line.strip()=='ATTACH':
                    command('attach -n ptp punched.bin')
                    print('ATTACHED',flush=True)
                elif line.strip()=='END':
                    command('detach ptp')
                    break
                else:
                    packet=frame(bytes.fromhex('0'+line.strip()))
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
