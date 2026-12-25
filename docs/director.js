import { StateMachine, flags } from './states.js?v=afa6e23e9d9a';
import { assemble } from './usercode.js?v=bb435afe2daf';
// A separate console address space. One 16-page connection at segment 32.
// Each index entry holds a STRING(15), page count and private backing address.
const count = 80, index = 8192, list = 12288, segment = 65536, windowAt = 32 * segment;
const words = ['HELP', 'FILES', 'NEW', 'EDIT', 'LIST', 'RENAME', 'DESTROY', 'IMP', 'RUN', 'LOGOFF'];
const ascii = new TextEncoder();
const text = new TextDecoder();
const table = words
    .map((w) => " DC X'" +
    Array.from(ascii.encode(w.padEnd(8)), (b) => b.toString(16).padStart(2, '0')).join('') +
    "'")
    .join('\n');
// Z3.1.1. DSN occupies the first halfword. Parameters start at byte 12.
// R0..3 and R8..10 of P3 alias processor control words.
export const directorSource = `ENTRY PC SUPERV,6
CALL LD 0,BLOCK
 LD 2,BLOCK+8
 LD 4,BLOCK+16
 LD 6,BLOCK+24
 SVC 254
 STD 0,BLOCK
 STD 2,BLOCK+8
 STD 4,BLOCK+16
 STD 6,BLOCK+24
 B DONE
COMMAND LA 1,WORDS
 LA 2,${words.length}
 LA 3,1
MATCH CLC VERB(8),0(1)
 BC 8,DONE
 LA 1,8(1)
 LA 3,1(3)
 BCT 2,MATCH
 SR 3,3
DONE IDL 0,0
SUPERV STD 0,BLOCK
 STD 2,BLOCK+8
 STD 4,BLOCK+16
 STD 6,BLOCK+24
 LH 11,BLOCK
 LA 12,173
 CR 11,12
 BC 8,NAMES
 LA 12,164
 CR 11,12
 BC 7,LOOK
 MVC FIRST(9),PARAM
 MVC PARAM(9),PARAM+9
 BAL 14,FIND
 ST 6,SECOND
 MVC PARAM(9),FIRST
LOOK BAL 14,FIND
 LA 12,162
 CR 11,12
 BC 8,CREATE
 LA 12,163
 CR 11,12
 BC 8,DESTROY
 LA 12,164
 CR 11,12
 BC 8,RENAME
 LA 12,169
 CR 11,12
 BC 8,CONNECT
 LA 12,170
 CR 11,12
 BC 8,DISCON
 B INVALID
FIND L 4,DIR
 LA 5,${count}
 SR 6,6
 SR 7,7
SCAN CLI 0(4),0
 BC 7,CHECK
 LR 7,4
 B ADV
CHECK CLC PARAM(9),0(4)
 BC 7,ADV
 LR 6,4
 BCR 15,14
ADV LA 4,24(4)
 BCT 5,SCAN
 BCR 15,14
CREATE L 4,PARAM+12
 LA 5,16
 CR 4,5
 BC 7,INVALID
 LTR 6,6
 BC 7,THREE
 LTR 7,7
 BC 8,FOUR
 MVC 0(9,7),PARAM
 ST 4,16(7)
 L 13,20(7)
 LA 15,256
CLEAR XC 0(256,13),0(13)
 LA 13,256(13)
 BCT 15,CLEAR
 B OK
DESTROY BAL 14,UNUSED
 XC 0(20,6),0(6)
 B OK
RENAME BAL 14,UNUSED
 L 4,SECOND
 LTR 4,4
 BC 7,FOUR
 MVC 0(9,6),PARAM+9
 B OK
UNUSED LTR 6,6
 BC 8,TWO
 C 6,OPEN
 BC 8,THREE
 BCR 15,14
CONNECT LTR 6,6
 BC 8,THREE
 LH 4,PARAM+16
 LA 5,32
 CR 4,5
 BC 7,INVALID
 LH 4,PARAM+18
 LA 5,2
 CR 4,5
 BC 8,VALID
 LA 5,3
 CR 4,5
 BC 7,INVALID
VALID L 5,OPEN
 LTR 5,5
 BC 7,FIVE
 ST 6,OPEN
 ST 4,MODE
 L 12,20(6)
 L 13,WINDOW
 BAL 14,COPY
 LA 4,1
 ST 4,PARAM+4
 B OK
DISCON LTR 6,6
 BC 8,TWO
 C 6,OPEN
 BC 7,TWO
 CLI MODE+3,3
 BC 7,CLOSE
 L 12,WINDOW
 L 13,20(6)
 BAL 14,COPY
CLOSE XC OPEN(4),OPEN
 LA 4,32
 ST 4,PARAM+4
 LA 4,1
 ST 4,PARAM+8
 B OK
COPY LA 15,256
MOVE MVC 0(256,13),0(12)
 LA 12,256(12)
 LA 13,256(13)
 BCT 15,MOVE
 BCR 15,14
NAMES L 12,PARAM
 C 12,LISTING
 BC 7,INVALID
 L 4,DIR
 LA 5,${count}
 SR 6,6
NEXT CLI 0(4),0
 BC 8,SKIP
 MVC 0(20,12),0(4)
 LA 12,20(12)
 LA 6,1(6)
SKIP LA 4,24(4)
 BCT 5,NEXT
 ST 6,PARAM+4
OK SR 4,4
 B REPLY
INVALID LA 4,1
 B REPLY
TWO LA 4,2
 B REPLY
THREE LA 4,3
 B REPLY
FOUR LA 4,4
 B REPLY
FIVE LA 4,5
REPLY ST 4,PARAM
 LD 0,BLOCK
 LD 2,BLOCK+8
 LD 4,BLOCK+16
 LD 6,BLOCK+24
 PC SUPERV,6
 ORG 1024
BLOCK DS 3F
PARAM DS 5F
DIR DC F'${index}'
LISTING DC F'${list}'
WINDOW DC F'${windowAt}'
OPEN DS F
MODE DS F
SECOND DS F
FIRST DS 9C
VERB DS 8C
WORDS EQU *
${table}`;
const code = assemble(directorSource);
const loc = (name) => code.symbols.get(name);
const block = loc('BLOCK'), param = block + 12;
export function simple(name) {
    const n = name.toUpperCase();
    if (!/^[A-Z0-9]{1,8}$/.test(n))
        throw Error('Use one to eight letters or digits for a file name');
    return n;
}
export class Director {
    cpu = new StateMachine({ bytes: code.bytes, codeEnd: loc('DONE') }, 128 * segment);
    v = new DataView(this.cpu.memory.buffer);
    calls = [];
    constructor() {
        for (let i = 0; i < count; i++)
            this.v.setUint32(index + 24 * i + 20, (48 + i) * segment);
    }
    enter(label) {
        const cpu = this.cpu;
        cpu.monitor(0);
        cpu.regs[0] = flags.svc;
        cpu.regs[1] = 0x400;
        cpu.regs[2] = loc(label);
        for (let i = 0; i < 5000 && !cpu.done; i++)
            cpu.step();
        if (!cpu.done || cpu.state !== 1)
            throw Error('Director did not return');
    }
    command(verb) {
        if (!/^[A-Z]{1,8}$/.test(verb))
            return undefined;
        this.cpu.memory.set(ascii.encode(verb.padEnd(8)), loc('VERB'));
        this.enter('COMMAND');
        return words[this.cpu.regs[3] - 1];
    }
    call(service, name = '', other = '', mode = 2) {
        const m = this.cpu.memory, v = this.v;
        m.fill(0, block, block + 32);
        v.setUint16(block, service);
        function put(at, key) {
            const n = simple(key);
            m[at] = n.length;
            m.set(ascii.encode(n), at + 1);
        }
        if (service === 173)
            v.setUint32(param, list);
        else
            put(param, name);
        if (service === 162)
            v.setUint32(param + 12, 16);
        if (service === 164)
            put(param + 9, other);
        if (service === 169) {
            v.setUint16(param + 16, 32);
            v.setUint16(param + 18, mode);
        }
        this.enter('CALL');
        this.calls.push(service);
        if (this.calls.length > 100)
            this.calls.shift();
        return v.getUint32(param);
    }
    files() {
        if (this.call(173))
            throw Error('Directory unavailable');
        return Array.from({ length: this.v.getUint32(param + 4) }, (_, i) => {
            const at = list + 20 * i;
            return text.decode(this.cpu.memory.subarray(at + 1, at + 1 + this.cpu.memory[at]));
        }).sort();
    }
    connect(name, mode) {
        const flag = this.call(169, name, '', mode);
        if (flag)
            throw Error(flag === 3 ? 'File not found · ' + name : 'Connect failed · ' + flag);
        return this.cpu.memory.subarray(windowAt, windowAt + segment);
    }
    read(name) {
        const m = this.connect(name, 2);
        try {
            const size = new DataView(m.buffer, m.byteOffset).getUint32(0);
            if (size > segment - 4)
                throw Error('Invalid file length');
            return text.decode(m.subarray(4, size + 4));
        }
        finally {
            this.call(170, name);
        }
    }
    write(name, content) {
        const data = ascii.encode(content);
        if (data.length > segment - 4)
            throw Error('File exceeds one segment');
        const flag = this.call(162, name);
        if (flag !== 0 && flag !== 3)
            throw Error('File index full');
        const m = this.connect(name, 3);
        try {
            new DataView(m.buffer, m.byteOffset).setUint32(0, data.length);
            m.set(data, 4);
        }
        finally {
            this.call(170, name);
        }
    }
}
