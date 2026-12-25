import { TimeShare } from './timeshare.js?v=b9eb273c45a0';
import { assemble } from './usercode.js?v=bb435afe2daf';
// The terminal process virtual address space. One 16-page connection at segment 32.
// Each index entry holds a STRING(15), page count and private backing address.
const count = 80, index = 8192, list = 12288, segment = 65536, windowAt = 32 * segment;
const words = [
    'HELP',
    'FILES',
    'NEW',
    'EDIT',
    'LIST',
    'RENAME',
    'DESTROY',
    'IMP',
    'RUN',
    'LOGOFF',
    'JOBS',
];
const ascii = new TextEncoder();
const text = new TextDecoder();
const table = words
    .map((w) => " DC X'" +
    Array.from(ascii.encode(w.padEnd(8)), (b) => b.toString(16).padStart(2, '0')).join('') +
    "'")
    .join('\n');
// Z3.1.1. DSN occupies the first halfword. Parameters start at byte 12.
// SVC 253 sleeps in P2. SVC 254 maps the process's Director at page 16.
// SVC 4 unmaps Director and resumes the caller after the service instruction.
export const directorSource = `ENTRY SVC 253
POLL CLI OP,1
 BC 8,COMMAND
CALL LD 0,BLOCK
 LD 2,BLOCK+8
 LD 4,BLOCK+16
 LD 6,BLOCK+24
 SVC 254
 STD 0,BLOCK
 STD 2,BLOCK+8
 STD 4,BLOCK+16
 STD 6,BLOCK+24
 B ENTRY
COMMAND LA 4,LINE
 MVC VERB(8),BLANKS
 LA 5,VERB
 LA 6,8
SCANWORD CLI 0(4),0
 BC 8,ENDWORD
 CLI 0(4),32
 BC 8,ENDWORD
 CLI 0(4),9
 BC 8,ENDWORD
 LTR 6,6
 BC 8,UNKNOWN
 MVC 0(1,5),0(4)
 LA 4,1(4)
 LA 5,1(5)
 BCTR 6,0
 B SCANWORD
ENDWORD CLI 0(4),32
 BC 8,SPACE
 CLI 0(4),9
 BC 7,SEARCH
SPACE LA 4,1(4)
 B ENDWORD
SEARCH ST 4,ARG
 TR VERB(8),UPPER
 LA 1,WORDS
 LA 2,${words.length}
 LA 3,1
MATCH CLC VERB(8),0(1)
 BC 8,DONE
 LA 1,8(1)
 LA 3,1(3)
 BCT 2,MATCH
UNKNOWN SR 3,3
DONE ST 3,RESULT
 LA 1,${words.indexOf('FILES') + 1}
 CR 3,1
 BC 7,ENTRY
 LA 1,173
 STH 1,BLOCK
 L 1,LISTING
 ST 1,PARAM
 B CALL
 ORG 1024
OP DS F
RESULT DS F
ARG DS F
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
${table}
BLANKS DC X'2020202020202020'
UPPER DS 256C
LINE DS 768C
 ORG 3072
SUPERV BALR 10,0
REL EQU *
 USING REL,10
 USING 0,0
 STD 0,BLOCK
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
 SVC 4`;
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
    system;
    process;
    get cpu() {
        return this.system.cpu;
    }
    calls = [];
    constructor(system = new TimeShare(512, 24, 64)) {
        this.system = system;
        const space = new Uint8Array(128 * segment);
        // SUPERV is separately mapped at 0x10000. Its branches use R10,
        // while the caller's low addresses remain accessible via base zero.
        space.set(code.bytes.subarray(0, loc('SUPERV')));
        for (let i = 0; i < 256; i++)
            space[loc('UPPER') + i] = i >= 97 && i <= 122 ? i - 32 : i;
        const v = new DataView(space.buffer);
        for (let i = 0; i < count; i++)
            v.setUint32(index + 24 * i + 20, (48 + i) * segment);
        this.process = system.attachTerminal({ space, services: code.bytes.slice(loc('SUPERV')) });
    }
    get(at, size) {
        const bytes = new Uint8Array(size);
        this.system.transfer(this.process, at, bytes);
        return bytes;
    }
    put(at, data) {
        this.system.transfer(this.process, at, data, true);
    }
    enter(op) {
        this.put(loc('OP'), Uint8Array.of(op));
        this.system.wakeTerminal(this.process);
    }
    command(verb) {
        return this.parse(verb).action;
    }
    parse(line) {
        const input = line.trim();
        if (input.length >= 768 || /[^\t -~]/.test(input))
            throw Error('Use up to 767 ASCII characters');
        this.put(loc('LINE'), ascii.encode(input + '\0'));
        this.enter(1);
        const reply = new DataView(this.get(loc('RESULT'), 8).buffer);
        const action = words[reply.getUint32(0) - 1];
        const arg = action ? input.slice(reply.getUint32(4) - loc('LINE')) : '';
        if (action === 'FILES')
            this.note(173);
        return { action, arg };
    }
    note(service) {
        this.calls.push(service);
        if (this.calls.length > 100)
            this.calls.shift();
    }
    call(service, name = '', other = '', mode = 2) {
        const m = new Uint8Array(32), v = new DataView(m.buffer), param = 12;
        v.setUint16(0, service);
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
        this.put(block, m);
        this.enter(0);
        m.set(this.get(block, 32));
        this.note(service);
        return v.getUint32(param);
    }
    files() {
        this.call(173);
        return this.listing();
    }
    listing() {
        if (new DataView(this.get(param, 4).buffer).getUint32(0))
            throw Error('Directory unavailable');
        const length = new DataView(this.get(param + 4, 4).buffer).getUint32(0);
        if (length > count)
            throw Error('Invalid directory length');
        const entries = this.get(list, 20 * length);
        return Array.from({ length }, (_, i) => {
            const at = 20 * i;
            return text.decode(entries.subarray(at + 1, at + 1 + entries[at]));
        }).sort();
    }
    connect(name, mode) {
        const flag = this.call(169, name, '', mode);
        if (flag)
            throw Error(flag === 3 ? 'File not found · ' + name : 'Connect failed · ' + flag);
    }
    read(name) {
        this.connect(name, 2);
        try {
            const size = new DataView(this.get(windowAt, 4).buffer).getUint32(0);
            if (size > segment - 4)
                throw Error('Invalid file length');
            return text.decode(this.get(windowAt + 4, size));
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
        this.connect(name, 3);
        try {
            const header = new Uint8Array(4);
            new DataView(header.buffer).setUint32(0, data.length);
            this.put(windowAt, header);
            this.put(windowAt + 4, data);
        }
        finally {
            this.call(170, name);
        }
    }
}
