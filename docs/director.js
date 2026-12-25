import { prepareSource, reportTo } from './compiler-port.js?v=27246044a286';
import { packSource, workspace, unpackSource, loaderObject, } from './program-file.js?v=9988420482e0';
import { installConsole } from './paged-imp.js?v=538dae0e0afc';
import { commandStart, loader, residentImage, commandCaller } from './linkage.js?v=b71ad1116584';
import { buildSource } from './build-program.js?v=4974c07be830';
import { bciSource } from './bci.js?v=1a9e88bdeb3a';
import { fileCommands } from './file-commands.js?v=6d907e011826';
import { compile918, start } from './imp-self.js?v=55010eac338e';
import { origin } from './imp-object.js?v=daa503ca3fa5';
import { TimeShare } from './timeshare.js?v=59663d7a47ab';
import { assemble } from './usercode.js?v=bb435afe2daf';
export const sourceLimit = 7 * 65536 - 5;
let interpreter;
// The terminal process virtual address space. One connection at segments 32–38.
// Bytes 0–8 hold the name, 9 marks a reserved slot, 10–11 point to the next
// slot, 12–13 hold the requested page count, 15 holds the type, 16 the page count and 20 the backing address.
const catalogue = 0x20000, editor = 39 * 65536, cache = 0x18000, slotSize = 1024, count = 80, index = 8192, list = 12288, segment = 65536, windowAt = 32 * segment, objectAt = 46 * segment, namesAt = 34 * segment, workspaceAt = 35 * segment, stubAt = commandStart - 4096;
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
    'EXTERNAL',
];
const ascii = new TextEncoder();
const text = new TextDecoder();
// Z3.1.1. DSN occupies the first halfword. Parameters start at byte 12.
// SVC 253 sleeps in P2. SVC 254 maps the process's Director at page 16.
// OP 0 calls Director directly, 1 probes a verb, 2 executes a line.
// OP 3 saves editor input, 4 commits a compiled object, 5 reads a library and 6 restores a binary file.
// OP 7 builds a child image, 8 builds a resident command, 9 invalidates the cache.
// IMP returns via MINPERM vector 24 to address 40. BRIDGE distinguishes
// ordinary requests (0), a call from IMP (1) and a completed file command
// (2). The last case must not issue the final Director service twice.
// FIND advances R8 through the export catalogue in step with R4 in the directory.
// SVC 4 unmaps Director and resumes the caller after the service instruction.
// MOVETEXT uses four words at 1480 for source, destination, length and
// a lower-case scan flag. TRT leaves the flag set if PREPIMP must fold case.
// CREATE links reserved slots privately in R9 and attaches the chain only
// after finding enough storage. RELEASE also rolls back partial reservations.
export const directorSource = `ENTRY SVC 253
POLL MVI BRIDGE,0
 XC TRACE(6),TRACE
 CLI OP,0
 BC 8,CALL
 XC BLOCK(32),BLOCK
 B INTERPRET
 ORG 40
RETURN CLI BRIDGE,0
 BC 7,ENTRY
 MVC NAMESOUT(18),PARAM
 CLI BLOCK+1,0
 BC 8,ENTRY
CALL MVC TRACE(5),TRACE+1
 MVC TRACE+5(1),BLOCK+1
 LD 0,BLOCK
 LD 2,BLOCK+8
 LD 4,BLOCK+16
 LD 6,BLOCK+24
 SVC 254
 STD 0,BLOCK
 STD 2,BLOCK+8
 STD 4,BLOCK+16
 STD 6,BLOCK+24
 CLI BRIDGE,1
 BC 7,ENTRY
 MVI BRIDGE,2
 LM 0,15,SAVED
 BCR 15,15
INTERPRET CLI OP,9
 BC 7,CONTINUE
 MVI BLOCK+1,243
 B CALL
CONTINUE MVI COMPILING,0
 XC ERROR(30),ERROR
 XC RESPONSE(16),RESPONSE
 L 10,INIT
 CLI LOADED,1
 BC 8,${loader.symbols.get('MAIN')}(10)
 MVI LOADED,1
 BCR 15,10
INIT DC F'${origin}'
LOADED DS 1C
 ORG 256
SERVICE STM 0,15,SAVED
 MVI BRIDGE,1
 B CALL
SAVED DS 16F
BRIDGE DS 1C
 ORG 384
CLEAROBJ STM 1,2,OBJREG
 L 1,OBJECT
 LA 2,512
ZEROOBJ XC 0(256,1),0(1)
 LA 1,256(1)
 BCT 2,ZEROOBJ
 LM 1,2,OBJREG
 BCR 15,15
OBJREG DS 2F
 ORG 448
CLEARMAP STM 1,2,OBJREG
 L 1,PUBLIC
 XC 0(256,1),0(1)
 XC 256(256,1),256(1)
 XC 512(256,1),512(1)
 XC 768(256,1),768(1)
 L 1,BITMAP
 LA 2,64
ZEROMAP XC 0(256,1),0(1)
 LA 1,256(1)
 BCT 2,ZEROMAP
 LM 1,2,OBJREG
 BCR 15,15
 ORG 640
RECEIVE STM 1,2,NOTICE
 CLI COMPILING,1
 BC 7,ENTRY
 MVI COMPILING,0
 XC TRACE(6),TRACE
 LM 0,15,IMPREG
 BCR 15,15
 ORG 704
NOTICE DS 2F
 ORG 768
WAITIMP STM 0,15,IMPREG
 SVC 253
 B POLL
IMPREG DS 16F
 ORG 848
MOVETEXT STM 1,6,TREG
 LM 3,6,TEXTARGS
 LA 1,256
BLOCKS CR 5,1
 BC 4,TAIL
 MVC 0(256,4),0(3)
 LTR 6,6
 BC 8,NEXTBLK
 TRT 0(256,3),LOWER
 BC 7,FOLD
NEXTBLK LA 3,256(3)
 LA 4,256(4)
 SR 5,1
 B BLOCKS
TAIL LTR 5,5
 BC 8,FINISH
CHAR MVC 0(1,4),0(3)
 LTR 6,6
 BC 8,NEXTCHAR
 TRT 0(1,3),LOWER
 BC 7,FOLD
NEXTCHAR LA 3,1(3)
 LA 4,1(4)
 BCT 5,CHAR
FINISH XC TEXTARGS+12(4),TEXTARGS+12
FOLD LM 1,6,TREG
 BCR 15,15
 ORG 1024
OP DS F
RESULT DS F
ARG DS F
BLOCK DS 3F
PARAM DS 5F
DIR DC F'${index}'
LISTING DC F'${list}'
WINDOW DC F'${windowAt}'
EXPORTS DC F'${catalogue}'
OPEN DS F
MODE DS F
SECOND DS F
CACHE DC F'${cache}'
CACHED DS F
FIRST DS 9C
 ORG 1280
ERROR DS F
JOB DS F
INPUT DS F
NAMESOUT DS 18C
 ORG 1320
RESPONSE DS 4F
BUFFER DC F'16384'
DIRECTORY DC F'${list}'
CONNECTED DC F'${windowAt}'
EDITOR DC F'${editor}'
 DS 4C
OBJECT DC F'${objectAt}'
PUBLIC DC F'${namesAt}'
WORKSPACE DC F'${workspaceAt}'
ACTUAL DS F
BITMAP DC F'${37 * segment}'
LINKCTL DS F
TEMPLATE DC F'${stubAt}'
 DS 8F
FREECMD DC F'${commandStart}'
RANGES DS 9F
NEXTCMD DC F'${cache}'
CMDINDEX DC F'${cache}'
CMDSTART DC F'${commandStart}'
COMPILING DS F
TRACE DS 6C
 ORG 1480
TEXTARGS DS 4F
TREG DS 6F
 ORG 1536
LINE DS 768C
LOWER DS 97C
 DC X'0101010101010101010101010101010101010101010101010101'
 DS 133C
 ORG 2560
SUPERV BALR 10,0
REL EQU *
 USING REL,10
 USING 0,0
 STD 0,BLOCK
 STD 2,BLOCK+8
 STD 4,BLOCK+16
 STD 6,BLOCK+24
 LH 11,BLOCK
 LA 12,240
 CR 11,12
 BC 7,RUNTEST
 MVI COMPILING,1
 B SUBMIT
RUNTEST LA 12,241
 CR 11,12
 BC 7,FILE
SUBMIT ST 11,JOB
 B OK
FILE LA 12,243
 CR 11,12
 BC 8,INVALIDATE
 LA 12,242
 CR 11,12
 BC 8,RESOLVE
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
RESOLVE L 4,DIR
 L 5,EXPORTS
 LA 6,${count}
 SR 7,7
NEXTFILE CLI 15(4),79
 BC 7,ADVFILE
 LR 8,5
NEXTNAME CLI 0(8),0
 BC 8,ADVFILE
 CLC PARAM(9),0(8)
 BC 7,ADVNAME
 LTR 7,7
 BC 7,FOUR
 LR 7,4
ADVNAME LA 8,9(8)
 B NEXTNAME
ADVFILE LA 4,24(4)
 LA 5,${slotSize}(5)
 BCT 6,NEXTFILE
 LTR 7,7
 BC 8,TWO
 XC CACHED(4),CACHED
 L 8,CACHE
SEARCH CLI 0(8),0
 BC 8,RESOLVED
 CLC PARAM(9),0(8)
 BC 8,HIT
 LA 8,16(8)
 B SEARCH
HIT MVC CACHED(4),12(8)
RESOLVED MVC PARAM+4(9),0(7)
 MVC NAMESOUT+9(9),0(7)
 B SUBMIT
FIND L 4,DIR
 L 8,EXPORTS
 LA 5,${count}
 SR 6,6
 SR 7,7
SCAN CLI 0(4),0
 BC 7,CHECK
 CLI 9(4),0
 BC 7,ADV
 LR 7,4
 B ADV
CHECK CLC PARAM(9),0(4)
 BC 7,ADV
 LR 6,4
 BCR 15,14
ADV LA 4,24(4)
 LA 8,${slotSize}(8)
 BCT 5,SCAN
 BCR 15,14
CREATE L 1,OPEN
 LTR 1,1
 BC 7,FIVE
 L 4,PARAM+12
 LTR 4,4
 BC 12,INVALID
 LA 5,112
 CR 4,5
 BC 2,INVALID
 LR 5,4
 SRL 5,4
 LR 1,5
 SLL 1,4
 CR 1,4
 BC 7,INVALID
 LTR 6,6
 BC 8,FRESH
 LR 7,6
FRESH LTR 7,7
 BC 8,FOUR
 LR 3,7
WALK BCT 5,MORE
 B READY
MORE LH 1,10(3)
 LTR 1,1
 BC 8,NEED
 LR 3,1
 B WALK
NEED L 1,DIR
 LA 2,${count}
 SR 9,9
SPARE CR 1,7
 BC 8,ANOTHER
 CLI 0(1),0
 BC 7,ANOTHER
 CLI 9(1),0
 BC 7,ANOTHER
 STH 9,10(1)
 MVI 9(1),1
 LR 9,1
 BCT 5,ANOTHER
 STH 9,10(3)
 B READY
ANOTHER LA 1,24(1)
 BCT 2,SPARE
 BAL 14,RELEASE
 B FOUR
READY STH 4,12(7)
 LTR 6,6
 BC 7,THREE
 MVC 0(9,7),PARAM
 ST 4,16(7)
 LR 3,7
CLEARSEG L 13,20(3)
 LA 15,256
CLEAR XC 0(256,13),0(13)
 LA 13,256(13)
 BCT 15,CLEAR
 LH 3,10(3)
 LTR 3,3
 BC 7,CLEARSEG
 B INVALIDATE
RELEASE LTR 9,9
 BCR 8,14
 LR 1,9
 LH 9,10(1)
 XC 9(5,1),9(1)
 B RELEASE
DESTROY BAL 14,UNUSED
 LH 9,10(6)
 BAL 14,RELEASE
 XC 0(20,6),0(6)
 B INVALIDATE
RENAME BAL 14,UNUSED
 L 4,SECOND
 LTR 4,4
 BC 7,FOUR
 MVC 0(9,6),PARAM+9
INVALIDATE BAL 14,RESETCMD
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
 L 13,WINDOW
 LR 7,6
 L 5,16(6)
 SRL 5,4
READSEG L 12,20(7)
 BAL 14,COPY
 LH 7,10(7)
 BCT 5,READSEG
SINGLE LA 4,1
 ST 4,PARAM+4
 MVC PARAM+8(1),0(8)
 MVC PARAM+9(1),15(6)
 B OK
DISCON LTR 6,6
 BC 8,TWO
 C 6,OPEN
 BC 7,TWO
 CLI MODE+3,3
 BC 7,CLOSE
 L 12,WINDOW
 CLI OP,6
 BC 8,PUBLISH
 CLI OP,4
 BC 8,PUBLISH
 MVC 15(1,6),4(12)
 MVI 0(8),0
 B COMMIT
PUBLISH L 12,OBJECT
MARK MVI 15(6),79
 L 7,PUBLIC
 MVC 0(256,8),0(7)
 MVC 256(256,8),256(7)
 MVC 512(256,8),512(7)
 MVC 768(256,8),768(7)
COMMIT LH 5,12(6)
 ST 5,16(6)
 SRL 5,4
 LR 7,6
WRITESEG L 13,20(7)
 BAL 14,COPY
 BCT 5,CONTSEG
 LH 9,10(7)
 XC 10(2,7),10(7)
 BAL 14,RELEASE
 B COMMITTED
CONTSEG LH 7,10(7)
 B WRITESEG
COMMITTED BAL 14,RESETCMD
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
 SVC 4
RESETCMD L 8,CACHE
 MVI 0(8),0
 ST 8,NEXTCMD
 MVC FREECMD(4),CMDSTART
 BCR 15,14
`;
// MINPERM uses the low page for its own vectors, work area and constants.
// Both overlays park at address zero and resume at the same saved PC.
const runtime = assemble(`ENTRY SVC 253
 B INVOKE
 ORG 40
 B ENTRY
 ORG 3500
INVOKE L 10,CACHED
 LTR 10,10
 BC 7,WARM
 L 10,NEWCMD
 BCR 15,10
WARM BC 15,${loader.symbols.get('MAIN')}(10)
CACHED DS F
NEWCMD DS F`);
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
    commandPage;
    get cpu() {
        return this.system.cpu;
    }
    calls = [];
    constructor(system = new TimeShare(512, 24, 64)) {
        this.system = system;
        interpreter ??= residentImage({
            ...compile918(bciSource),
            libraries: [
                compile918(fileCommands),
                compile918(prepareSource),
                compile918(packSource),
                compile918(unpackSource),
                compile918(buildSource),
            ],
        }, origin, windowAt);
        if (!interpreter)
            throw Error('BCI image too large');
        const space = start({ sections: Array.from({ length: 5 }, () => new Uint8Array()), links: [] }, 128 * segment).cpu.memory;
        space.set(interpreter, origin);
        space.set(loader.bytes, stubAt);
        // SUPERV is separately mapped at 0x10000. Its branches use R10,
        // while the caller's low addresses remain accessible via base zero.
        installConsole(space);
        this.commandPage = space.slice(0, 4096);
        for (const [from, to] of [
            [0, 6],
            [40, 44],
            [3500, runtime.bytes.length],
        ])
            this.commandPage.set(runtime.bytes.subarray(from, to), from);
        space.set(code.bytes.subarray(0, loc('SUPERV')));
        const v = new DataView(space.buffer);
        for (let i = 0; i < count; i++)
            v.setUint32(index + 24 * i + 20, (48 + i) * segment);
        this.process = system.attachTerminal({ space, services: code.bytes.slice(loc('SUPERV')) });
    }
    compilerReport() {
        const v = new DataView(this.get(reportTo, 16).buffer);
        const n = v.getUint32(0);
        if (n === 1)
            throw Error('File exceeds two segments');
        if (n === 2)
            throw Error('Invalid compiler output');
        if (n > 0 && n <= 180)
            throw Error(text.decode(this.get(reportTo + 16, n)).trim());
        if (!this.response().changed)
            throw Error('Object save failed');
        return { count: v.getUint32(4), size: v.getUint32(8) };
    }
    completion() {
        const notice = new DataView(this.get(loc('NOTICE'), 8).buffer);
        return { id: notice.getUint32(0), outcome: notice.getUint32(4) };
    }
    forgetCommands() {
        this.enter(9);
    }
    async invoke(name, input, run) {
        if (input.length > 255)
            throw Error('External argument exceeds 255 characters');
        let address = new DataView(this.get(loc('CACHED'), 4).buffer).getUint32(0);
        const hot = address !== 0;
        if (!address)
            address = this.buildProgram(name);
        const saved = this.get(0, 4096);
        const page = this.commandPage.slice();
        const view = new DataView(page.buffer);
        view.setUint32(runtime.symbols.get(hot ? 'CACHED' : 'NEWCMD'), address);
        page.set(Uint8Array.of(input.length, ...ascii.encode(input)), 2048);
        this.put(0, page);
        let completed = false;
        try {
            const output = await this.system.runCommand(this.process, address, run);
            completed = true;
            return output;
        }
        finally {
            this.put(0, saved);
            if (!completed)
                this.forgetCommands();
        }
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
        const { action, arg } = this.interpret(line, false);
        return { action, arg };
    }
    saveSource(name, source) {
        if (source.length > sourceLimit || /[^\t\n -~]/.test(source))
            throw Error('Use up to 458,747 ASCII characters');
        return this.exchange(3, name, editor, ascii.encode(source)).message;
    }
    saveObject(name, object) {
        this.put(workspaceAt, workspace(object));
        return this.exchange(4, name).changed;
    }
    restoreObject(name, bytes) {
        if (bytes.length > 2 * segment)
            throw Error('Invalid System 4 program file');
        const size = new Uint8Array(4);
        new DataView(size.buffer).setUint32(0, bytes.length);
        this.put(loc('ACTUAL'), size);
        const slot = new Uint8Array(2 * segment);
        slot.set(bytes);
        this.put(objectAt, slot);
        return this.exchange(6, name).changed;
    }
    compilerProgram() {
        // A stored compiler replaces the two COMREG-only transfers with code and data.
        const stored = new DataView(this.get(loc('RANGES') + 16, 4).buffer).getUint32(0) === origin;
        const large = new DataView(this.get(loc('RANGES') + 8, 4).buffer).getUint32(0) > 16025;
        return { imageParent: this.process, compiler: true, stored, large };
    }
    library(name) {
        this.exchange(5, name);
        return loaderObject((at, n) => this.get(at, n), workspaceAt);
    }
    exchange(op, name, at = 0, data) {
        if (data) {
            const header = new Uint8Array(4);
            new DataView(header.buffer).setUint32(0, data.length);
            this.put(at, header);
            this.put(at + 4, data);
        }
        const key = ascii.encode(simple(name));
        this.put(loc('LINE'), Uint8Array.of(key.length, ...key));
        this.enter(op);
        return this.response();
    }
    interpret(line, execute = true) {
        const input = line.trim();
        if (input.length >= 768 || /[^\t -~]/.test(input))
            throw Error('Use up to 767 ASCII characters');
        this.put(loc('LINE'), ascii.encode(input + '\0'));
        this.enter(execute ? 2 : 1);
        const reply = new DataView(this.get(loc('RESULT'), 8).buffer);
        const action = words[reply.getUint32(0) - 1];
        const data = this.get(loc('ERROR'), 30);
        const view = new DataView(data.buffer);
        const error = view.getUint32(0);
        if (execute && error)
            throw Error([
                '',
                'Invalid arguments',
                'Use one to eight letters or digits for a file name',
                'Give two different names separated by a comma',
            ][error]);
        const raw = this.get(loc('LINE'), input.length + 1);
        const tail = (at) => text.decode(raw.subarray(at - loc('LINE'), raw.indexOf(0)));
        const arg = action ? tail(reply.getUint32(4)) : '';
        const service = new DataView(this.get(block, 16).buffer);
        const name = (at) => text.decode(data.subarray(at + 1, at + 1 + data[at]));
        return {
            action,
            ...this.response(),
            arg,
            name: action === 'FILES' ? '' : name(12),
            target: action === 'FILES' ? '' : name(21),
            job: view.getUint32(4),
            input: action === 'RUN' || action === 'EXTERNAL' ? tail(view.getUint32(8)) : '',
            flag: service.getUint16(0) ? service.getUint32(12) : 0,
        };
    }
    response() {
        for (const service of this.get(loc('TRACE'), 6))
            if (service)
                this.note(service);
        const response = new DataView(this.get(loc('RESPONSE'), 16).buffer);
        const status = response.getUint32(0), size = response.getUint32(8);
        if (status === 10)
            throw Error('Use up to 458,747 ASCII characters');
        if (status === 9)
            throw Error('Missing %ENDOFPROGRAM or %ENDOFFILE');
        if (status === 4)
            throw Error('Invalid System 4 program file');
        if (status === 5)
            throw Error('Too many external entries');
        const message = size ? text.decode(this.get(response.getUint32(4), size)) : '';
        if (status === 1)
            throw Error(message);
        const changed = !!response.getUint32(12);
        return {
            message,
            changed,
            edit: status === 2,
            handled: this.get(loc('BRIDGE'), 1)[0] === 2,
        };
    }
    note(service) {
        this.calls.push(service);
        if (this.calls.length > 100)
            this.calls.shift();
    }
    call(service, name = '', other = '', mode = 2, pages = 16) {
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
            v.setUint32(param + 12, pages);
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
    buildProgram(name) {
        if (name) {
            this.put(workspaceAt, workspace(commandCaller(name)));
            this.put(loc('LINE'), Uint8Array.of(name.length, ...ascii.encode(name)));
        }
        this.enter(name ? 8 : 7);
        const ctl = loc('LINKCTL');
        const status = new DataView(this.get(loc('RESPONSE'), 4).buffer).getUint32(0);
        const reply = this.get(ctl, 40);
        const v = new DataView(reply.buffer);
        if (status === 6 && name)
            throw Error('Resident command space full');
        if (status === 7 || status === 8)
            throw Error((status === 7 ? 'Unresolved external ' : 'Ambiguous external ') +
                text.decode(reply.subarray(25, 25 + reply[24])));
        this.response();
        if (status)
            throw Error('Invalid or oversized linked object');
        return name ? v.getUint32(0) : { imageParent: this.process };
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
    read(name, snapshot = false) {
        this.connect(name, 2);
        try {
            const size = new DataView(this.get(windowAt, 4).buffer).getUint32(0);
            if (snapshot && this.get(block + 21, 1)[0] === 79) {
                if (size > 2 * segment)
                    throw Error('Invalid file length');
                const bytes = this.get(windowAt, size);
                let binary = '';
                for (let i = 0; i < size; i += 8192)
                    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
                return 'O' + btoa(binary);
            }
            if (size > sourceLimit + 1)
                throw Error('Invalid file length');
            return text.decode(this.get(windowAt + 4, size));
        }
        finally {
            this.call(170, name);
        }
    }
    write(name, content) {
        const data = ascii.encode(content);
        if (data.length > sourceLimit + 1)
            throw Error('File exceeds seven segments');
        const flag = this.call(162, name, '', 2, 16 * Math.ceil((data.length + 4) / segment));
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
