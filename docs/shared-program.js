import { signal475 } from './signal475.js?v=80d291779917';
// A separate two-login machine. The pack holds public PACKOBJ files and one-page indexes.
// The local file-store channel uses the same frame allocator as BASEFILE.
import { TimeShare } from './timeshare.js?v=a4960a066e0b';
import { SharedFrames } from './basefile-rdu.js?v=038bb0e0380d';
import { code, directorSource, interrupts220 } from './terminal-boot.js?v=e5e5ead4b207';
import { assemble } from './usercode.js?v=3d4d7360d753';
import { q, route, routeAt } from './runq.js?v=4ba127867f48';
import { timePage } from './core.js?v=f6196021a563';
import { supervisor, faultAt, signalWeight, consoleRequest, directorCounter } from './paged-imp.js?v=2f3c3bd49058';
import { flags } from './states.js?v=454b9ff94a0a';
import { AddressError } from './paging.js?v=551191824a37';
import { acpAt, installMarch } from './impi-start475.js?v=0b420eb2178d';
import { rduFault } from './basefile-director.js?v=0d7a5d4f836a';
import { index, count, segment, lateAt, catalogue, slotSize } from './terminal-layout.js?v=a6c58adbf3ef';
class ProgramPages extends SharedFrames {
    segments = [];
    blockPage(block) {
        const offset = block % segment;
        return this.segments[block >>> 16].subarray(offset, offset + 4096);
    }
}
// 1976 Guide p.35 gives names and extents. Virtual placement is local.
export const baseGLA = 131 * segment, commandRegisters = baseGLA + 3072;
const directory = 0x31000, alias = 0x39000;
export const programBase = 44 * 65536;
const compilerSlot = 28 * segment;
export const compilerBase = 44 * segment;
const first = 40 * segment;
const entrySize = 32;
// Directory entry: counted name, two start segments, extent and file class.
// The Director checks the caller's whole interval against its own existing
// connections. The other reader is free to choose a different address.
// Connect before the first instruction of the command interpreter.
// WAITIMP is unused. RECEIVE still handles the return from an activity.
// Only compiler logins reserve three segments. Keep PUBLIC and the
// eight-byte allocation map outside both the object and the file window.
const objectHelpers = assemble(directorSource
    .replace('LA 2,512', 'LA 2,768').replace('LA 2,64', 'LA 2,96') +
    interrupts220, undefined, 8192);
const serviceSource = directorSource
    .replace('LIBFOUND MVC NAMESOUT+9(9),120(4)\n B SUBMIT', 'LIBFOUND MVC NAMESOUT+9(9),120(4)\n B LIBPLAN')
    .replace(' MVI OP,10\n B POLL', ' B OPENBASE')
    .replace(/RECEIVE STM[\s\S]*? ORG 704/, `RECEIVE STM 1,2,NOTICE
 CLI WRITING,0
 BNE WRDONE
 B ENTRY
MAKEB2 MVC PARAM(8),BNAME
 MVI PARAM+15,16
 MVI BLOCK+1,162
 BAL 15,SERVICE
 CLI PARAM+3,0
 BNE BOOTFAIL
 MVC PARAM(8),BNAME
 MVI PARAM+17,131
 MVI PARAM+19,3
 B BCONNECT
 ORG 704`)
    .replace(' ORG 640', `MAKEB XC BLOCK(32),BLOCK
 B MAKEB2
BNAME DC X'0753532342474C41'
 ORG 640`)
    .replace(/WAITIMP STM[\s\S]*?IMPREG DS 16F/, `IMPREG EQU *
OPENBASE XC BLOCK(32),BLOCK
 MVC PARAM(16),BASENAME
 MVI PARAM+17,230
 MVI PARAM+19,6
 MVI BLOCK+1,169
 BAL 15,SERVICE
 CLI PARAM+3,0
 BNE BOOTFAIL
 B MAKEB
BCONNECT MVI BLOCK+1,169
 BAL 15,SERVICE
 CLI PARAM+3,0
 BNE BOOTFAIL
 MVI OP,10
 B POLL
BASENAME DC X'0F4D414E4147522E4241534546494C45'`)
    .replace(' LH 11,BLOCK\n LA 12,240', ' LH 11,BLOCK\n B PUBPROG\nNORMAL LA 12,240') + interrupts220 + `
 ORG 6000
PUBPROG CLI WEIGHT+3,0
 BNE SIG218
 CLI BLOCK+1,218
 BE SIG218
 CLI PARAM,7
 BNE SIXNAME
 LA 6,BGLAFILE
 CLC PARAM(8),0(6)
 BE PRIVATE
 B PUBTEST
SIXNAME CLI PARAM,6
 BE PRIVTEST
PUBTEST CLI BLOCK+1,169
 BE LOOKPUB
 CLI BLOCK+1,170
 BNE NORMAL
LOOKPUB CLI PARAM,8
 BNH NORMAL
 L 6,SHAREDIR
PUBNEXT CLI 0(6),0
 BE PUBMISS
 CLC PARAM(16),0(6)
 BE PUBFOUND
 LA 6,32(6)
 B PUBNEXT
PUBMISS CLI BLOCK+1,169
 BE THREE
 B TWO
PUBFOUND LR 5,6
 A 5,READER
 CLI BLOCK+1,169
 BE OPENPUB
 CLI 16(5),0
 BE TWO
 XC PARAM+4(4),PARAM+4
 MVC PARAM+7(1),16(5)
 MVI 16(5),0
 MVC PARAM+8(4),20(6)
 B OK
OPENPUB LH 2,PARAM+18
 LA 3,6
 CR 2,3
 BNE INVALID
 LH 2,PARAM+16
 L 3,24(6)
 CR 2,3
 BL INVALID
 L 3,28(6)
 LR 4,2
 A 4,20(6)
 CR 4,3
 BH INVALID
 CLI 16(5),0
 BNE FIVE
 L 7,SHAREDIR
CHECKSEG CLI 0(7),0
 BE CLAIM
 LR 8,7
 A 8,READER
 CLI 16(8),0
 BE MORESEG
 SR 9,9
 IC 9,16(8)
 CR 9,4
 BNL MORESEG
 A 9,20(7)
 CR 9,2
 BH OCCUPIED
MORESEG LA 7,32(7)
 B CHECKSEG
OCCUPIED LA 4,6
 B REPLY
CLAIM STC 2,16(5)
 MVC PARAM+4(4),20(6)
 B OK
SHAREDIR DC F'233472'
READER DS F
* Private subsystem files have dedicated entries in the user directory.
PRIVTEST LA 6,GLAFILE
 CLC PARAM(7),0(6)
 BE PRIVATE
 LA 6,STKFILE
 CLC PARAM(7),0(6)
 BE PRIVATE
 LA 6,LIBFILE
 CLC PARAM(7),0(6)
 BNE PUBTEST
PRIVATE L 7,8(6)
 CLI BLOCK+1,162
 BE PFMAKE
 CLI 0(7),0
 BE THREE
 CLI BLOCK+1,165
 BE PFGROW
 CLI BLOCK+1,172
 BE PFINFO
 CLI BLOCK+1,169
 BE PFCON
 CLI BLOCK+1,170
 BE PFDIS
 B INVALID
PFMAKE CLI 0(7),0
 BNE THREE
 L 4,PARAM+12
 B PFSIZE
PFGROW L 4,PARAM+12
 LTR 4,4
 BNH INVALID
 A 4,16(7)
 BC 14,PFSIZE
 B INVALID
PFSIZE LTR 4,4
 BNH INVALID
 C 4,16(6)
 BH SEVEN
 LR 5,4
 CLI 24(6),2
 BE PFCOPY
 SRL 5,4
 LR 8,5
 SLL 8,4
 CR 8,4
 BNE INVALID
PFCOPY MVC 0(8,7),0(6)
 MVI 15(7),83
 ST 4,16(7)
 MVC 20(4,7),12(6)
 ST 4,PARAM+4
 STC 5,25(6)
 B OK
SEVEN LA 4,7
 B REPLY
PFCON CLI 20(6),0
 BNE FIVE
 CLC PARAM+16(4),21(6)
 BNE INVALID
 MVI 20(6),1
 SR 4,4
 IC 4,25(6)
 ST 4,PARAM+4
 B OK
PFDIS CLI 20(6),0
 BE TWO
 MVI 20(6),0
 SR 4,4
 IC 4,22(6)
 ST 4,PARAM+4
 SR 4,4
 IC 4,25(6)
 ST 4,PARAM+8
 B OK
PFINFO XC PARAM+4(16),PARAM+4
 MVC PARAM+8(4),16(7)
 CLI 20(6),0
 BE OK
 MVC PARAM+6(2),21(6)
 MVC PARAM+15(1),24(6)
 MVI PARAM+19,1
 B OK
 DS 0F
GLAFILE DC X'06535323474C4100'
 DC F'8192'
 DC F'8650752'
 DC F'192'
 DC X'0000840003000000'
STKFILE DC X'0653532353544B00'
 DC F'8216'
 DC F'9437184'
 DC F'128'
 DC X'0000900003000000'
LIBFILE DC X'065353234C494200'
 DC F'8240'
 DC F'8519680'
 DC F'1'
 DC X'0000820002000000'
BGLAFILE DC X'0753532342474C41'
 DC F'8264'
 DC F'${baseGLA}'
 DC F'16'
 DC X'0000830003000000'
* P3 saved the counter and P1 registers before Director entry.
FAIL EQU INVALID
ARGS EQU BLOCK
SIG218 CLI LEVELS+3,0
 BNE LOADSIG
 MVI HASLAST,0
 MVI OPKEY,0
LOADSIG MVC SIGTAIL(16),BLOCK+16
 B SERVICE218
${signal475(true)}
 DS 0D
ZERO DC X'0000000000000000'
WEIGHT DS F
OPKEY DS C
 DS 0F
DUMP DS 26F
LIBPLAN LA 6,244
 CR 11,6
 BE MARCH
 LA 6,248
 CR 11,6
 BNE SUBMIT
MARCH L 6,ACPTABLE
 MVC RANGES(60),0(6)
 B SUBMIT
ACPTABLE DC F'${acpAt}'
SIGEND EQU *
`;
const services = assemble(serviceSource, undefined, 8192);
// A single-file trial. Keep the other late subsystem's address map intact.
function privateServices(window) {
    // SRM Z3.3.2-3. Keep the metering extension in the private trial's
    // unused Director space, with all existing service offsets unchanged.
    // The late login has no #BCI overlay. After connecting SS#BGLA,
    // enter the first word of the code area with its address in R10.
    // Preserve the low-page offsets used by the other terminal services.
    const trial = assemble(serviceSource
        // In the extended late-A layout only 128 and 129 are available
        // before SS#LIB. Reject a larger request before allocating slots.
        .replace('LA 5,112', window === 128 ? 'LA 5,32' : 'LA 5,112')
        .replace(' LA 3,BCINAME', ' B OPENBASE')
        .replace(/ CLI LOADED,1[\s\S]*?LOADED DS 1C/, ` L 0,BGLAPTR
 BCR 15,10
 ORG 192
BGLAPTR DC F'8585216'
 DS 4C
INIT DC F'2097168'
LOADED DS 1C`)
        .replace(' B PUBPROG', ' B TIMECALL')
        .replace(' ORG 6000', ` ORG 5880
TIMECALL CLI BLOCK+1,214
 BE METERCALL
 CLI BLOCK+1,215
 BNE PUBPROG
 L 4,PARAM
 LTR 4,4
 BC 12,INVALID
 C 4,MAXSEC
 BH INVALID
 LR 5,4
 M 4,THOUSAND
 A 5,MILLIS
 ST 5,DEADLINE
 B OK
MAXSEC DC F'7199'
THOUSAND DC F'1000'
MILLIS DS F
TURNS DS F
DEADLINE DS F
 ORG 6000`)
        .replace('SIGEND EQU *', `SIGEND EQU *
METERCALL L 6,DIR
 LA 7,80
 SR 4,4
METERNEXT CLI 9(6),0
 BE UNUSEDPG
 LA 4,16(4)
UNUSEDPG LA 6,24(6)
 BCT 7,METERNEXT
 ST 4,PARAM+8
 MVC PARAM+4(4),TURNS
 L 4,MILLIS
 B REPLY
METEREND EQU *`)
        .replaceAll('MVI PARAM+17,32', `MVI PARAM+17,${window}`)
        .replace('MVI PARAM+17,230', 'MVI PARAM+17,32')
        .replace('LH 4,PARAM+16\n LA 5,32', `LH 4,PARAM+16\n LA 5,${window}`)
        .replace('LA 4,32\n ST 4,PARAM+4', `LA 4,${window}\n ST 4,PARAM+4`)
        .replace('MVI PARAM+7,32', `MVI PARAM+7,${window}`), undefined, 8192);
    if (trial.symbols.get('METEREND') - trial.symbols.get('SUPERV') > 4096)
        throw Error('Private meter overflow');
    for (const [label, at] of services.symbols)
        if (trial.symbols.get(label) !== at)
            throw Error('Director layout changed at ' + label);
    return trial;
}
const offset = (name) => services.symbols.get(name) - services.symbols.get('SUPERV');
// SWITCH3 enters at +2 for a hardware weight and +0 on clock return.
// Both Director entry paths share the same physical service frame.
export const commandFaultSource = ` SR 15,15
 BALR 12,0
HERE EQU *
 USING HERE,12
 L 14,ROOT
 CLI ${supervisor.k('ACTIVE') - supervisor.k('SWITCH3')}(14),0
 BNE REJECT
 L 13,CURRENT
 L 13,0(13)
 CLI 126(13),2
 BE ACTIVITY
 L 13,FRAME
 CLI ${offset('LEVELS') + 3}(13),0
 BE REJECT
 LTR 15,15
 BNE POST
 CLI ${offset('OPKEY')}(13),0
 BE CONTINUE
 LA 15,128
 CLI ${offset('OPKEY')}(13),132
 BNE POST
 MVI ${offset('OPKEY')}(13),0
 LA 15,132
POST ST 15,${offset('WEIGHT')}(13)
 ST 2,${offset('DUMP') + 4}(13)
 SSP 96(16),${offset('DUMP') + 8}(13)
 LA 12,${supervisor.k('HERE') - supervisor.k('SWITCH3')}(14)
 B ${supervisor.k('CALL') - supervisor.k('SWITCH3')}(14)
ACTIVITY L 13,ACTFRAME
 LTR 15,15
 BNE ACTPOST
 CLI ${consoleRequest}(13),0
 BE CONTINUE
 LA 15,128
ACTPOST ST 15,${signalWeight}(13)
 ST 2,${directorCounter}(13)
 LA 12,${supervisor.k('HERE') - supervisor.k('SWITCH3')}(14)
 B ${supervisor.k('CALL') - supervisor.k('SWITCH3')}(14)
CURRENT DC F'${q('CURRENT')}'
ACTFRAME DC F'${supervisor.dirFrame}'
REJECT LTR 15,15
 BNE FATAL
CONTINUE PC 3582(11),6
FATAL B ${supervisor.k('FAIL') - supervisor.k('SWITCH3')}(14)
ROOT DC F'${supervisor.k('SWITCH3')}'
FRAME DC F'${supervisor.dirFrame}'
* TERMSVC uses the console Director's counter. Keep CHILD's PCWORD
* for the separate activity Director. R12 still addresses SWITCH3.
 DROP 12
LOGIN CLI 126(14),1
 BNE ${supervisor.k('FAIL') - supervisor.k('HERE')}(12)
 BALR 14,0
LOCAL EQU *
 USING LOCAL,14
 LA 15,252
 CR 13,15
 BE RESUME
 LA 15,254
 CR 13,15
 BNE WAITTTY
 L 15,PCADDR
 ST 2,0(15)
 SSP 96(16),4(15)
 B ${supervisor.k('CALL') - supervisor.k('HERE')}(12)
RESUME L 15,PCADDR
 MVC ${supervisor.k('SAVED') - supervisor.k('HERE')}(4,12),0(15)
 B ${supervisor.k('RETURNP1') - supervisor.k('HERE')}(12)
WAITTTY L 14,${supervisor.k('CURPTR') - supervisor.k('HERE')}(12)
 L 14,0(14)
 B ${supervisor.k('INTERACTIVE') - supervisor.k('HERE')}(12)
PCADDR DC F'${supervisor.dirFrame + offset('DUMP') + 4}'`;
const commandFault = assemble(commandFaultSource);
export class SharedProgram extends TimeShare {
    privateBase;
    store;
    editorPages = 0;
    basefile;
    // Optional late-1970s Director pack. Its code connections are physical
    // disc offsets written by P2 in the shared control page, one per reader.
    indexed;
    libraryWindows = false;
    indexFrames = 0x4e000;
    prepareIndex(space, director, user, reader, slot) {
        throw Error('Missing disc Director');
    }
    textSize = 0;
    standardSize = 0;
    standardReaders = new Set();
    usingStandard = false;
    retained;
    // Retain only the Director directory, export index and allocated backing
    // segments. Never carry the old address space, stack or connected window.
    retainCatalogue(job, user) {
        if (!this.privateBase || !this.privateBase.startsWith(user + '.') || job.status !== 'input')
            throw Error('Expected a stopped private trial login');
        const names = offset('SYSNAMES');
        if (new TextDecoder().decode(job.terminal.subarray(names + 1, names + 7)) !== user)
            throw Error('Wrong catalogue owner');
        this.flush(job);
        const bytes = job.memory;
        const blocks = [];
        const capture = (at, n) => blocks.push([at, bytes.subarray(at, at + n)]);
        capture(index, 24 * count);
        capture(catalogue, slotSize * count);
        for (let i = 0; i < count; i++) {
            const at = index + i * 24;
            if (bytes[at] || bytes[at + 9])
                capture((48 + i) * segment, segment);
        }
        const selected = new TextDecoder().decode(job.terminal.subarray(names + 17, names + 17 + job.terminal[names + 16]));
        this.retained = { user, selected, blocks };
    }
    // Single-extent object installed by the previous login. Read its own
    // directory entry and disk address before starting the new process.
    retainedBase(name) {
        const kept = this.retained;
        if (!kept || name !== kept.selected || !/^(TOAL|NEXT|LAST)BASE$/.test(name))
            throw Error('Wrong private basefile');
        const object = this.retainedObject(name);
        const id = kept.user + '.' + name;
        if (id !== this.privateBase) {
            if (this.occupied.size || this.readersOf('BASEFILE'))
                throw Error('BASEFILE still connected');
            this.basefile.unmount();
            this.textSize = 0;
            this.privateBase = id;
            this.cpu.memory.set(new TextEncoder().encode(String.fromCharCode(id.length) + id), this.baseSlot);
        }
        return object;
    }
    retainedObject(name) {
        const kept = this.retained;
        const parts = new Map(kept.blocks), entries = parts.get(index);
        for (let p = 0; p < entries.length; p += 24) {
            if (new TextDecoder().decode(entries.subarray(p + 1, p + 1 + entries[p])) !== name)
                continue;
            const disk = new DataView(entries.buffer, entries.byteOffset + p, 24).getUint32(20);
            const data = parts.get(disk);
            if (entries[p + 15] !== 79 || disk !== (48 + p / 24) * segment || !data || data[4] !== 79)
                break;
            const length = new DataView(data.buffer, data.byteOffset).getUint32(0);
            if (length < 56 || length > segment)
                break;
            return data.subarray(0, length);
        }
        throw Error('Missing private catalogue object');
    }
    view475;
    manager;
    occupied = new Set();
    files = [];
    compiler;
    reader(job) { return job.terminal[offset('READER') + 3]; }
    get baseSlot() { return directory + this.files.length * entrySize; }
    readersOf(name) {
        if (name === 'MANAGR.BASEFILE' && this.privateBase)
            return Number(!!this.cpu.memory[this.baseSlot + 48]) + Number(!!this.cpu.memory[this.baseSlot + 49]);
        if (name === 'BASEFILE')
            return Number(!!this.cpu.memory[this.baseSlot + 16]) + Number(!!this.cpu.memory[this.baseSlot + 17]);
        const file = this.files.find(f => f.name === name);
        if (!file)
            return 0;
        const p = directory + file.slot + 16;
        return Number(!!this.cpu.memory[p]) + Number(!!this.cpu.memory[p + 1]);
    }
    collect(job) {
        super.collect(job);
        if (!this.extent || !job.resident)
            return;
        const reader = this.reader(job);
        for (const f of this.files)
            this.cpu.memory[directory + f.slot + 16 + reader] = 0;
        this.cpu.memory[this.baseSlot + 16 + reader] = 0;
        if (this.privateBase)
            this.cpu.memory[this.baseSlot + 48 + reader] = 0;
        this.standardReaders.delete(reader);
        this.occupied.delete(reader);
    }
    // The last possible SS#STK segment is 151. Only the scratch range
    // above it is reusable during an interpreter command.
    get activityStart() { return 152 * segment; }
    get residentCommands() { return this.extent > 0; }
    get extent() { return this.store.segments.length * segment; }
    get mountedBase() { return this.extent ? this.privateBase : undefined; }
    get fileWindow() { return this.fileSegment * segment; }
    windowFor(job) {
        return this.standardReaders.has(this.reader(job)) ? 32 * segment : this.fileWindow;
    }
    fileSegment;
    serviceImage;
    constructor(frames = 8, privateBase, systemDisc, wide = false, resident = false) {
        super(1024, 23, 0, { extraBank: true }, systemDisc, resident);
        this.privateBase = privateBase;
        this.indexed = !!systemDisc;
        let baseSegment = privateBase ? 32 : 230, baseBlock = 0;
        this.fileSegment = privateBase ? (wide ? 128 : 33) : 32;
        this.serviceImage = privateBase ? privateServices(this.fileSegment) : services;
        const { cpu } = this;
        const { memory, paging } = cpu;
        const view = this.view475 = new DataView(memory.buffer);
        const disc = this.store = new ProgramPages(cpu, frames);
        const base = this.basefile = new ProgramPages(cpu, this.indexed ? 14 : 16, 64);
        if (!resident) {
            if (commandFault.bytes.length > 256)
                throw Error('P3 trap gate overflow');
            memory.set(commandFault.bytes, faultAt);
            if (offset('SIGEND') > 4096)
                throw Error('Director 218 overflow');
            const login = faultAt + commandFault.symbols.get('LOGIN');
            memory.set(assemble(` B ${login - 0x2802}(11)`).bytes, supervisor.k('TERMSVC'));
            // Relocate the P2 activity boundary in this installation only.
            const first = this.activityStart / segment, bias = first + 1;
            const router = (name) => {
                const at = route.symbols.get(name);
                if (at === undefined)
                    throw Error('Rebuild system-code.js for ' + name);
                return routeAt + at;
            };
            view.setUint32(router('CONSOLE'), view.getUint32(router('NORMAL')));
            memory[router('ACTBIAS') + 1] = bias;
            memory[router('NOTTTY') + 1] = bias;
            memory[q('DROPFRAME') + 1] = bias;
            memory[q('DROPBOUND') + 1] = first;
            view.setUint32(router('HIGHPTE'), timePage(first * 16 + 16));
            view.setUint32(router('LOWSIZE'), 255 * segment);
            view.setUint32(q('INITIAL'), view.getUint32(q('INITIAL')) | flags.divide | flags.address | flags.fixedOverflow);
            if (q('VALID') + rduFault.bytes.length > q('INSTALL'))
                throw Error('Shared channel overlap');
            memory.set(rduFault.bytes, q('VALID'));
        }
        const map = (at, frame) => view.setUint32(timePage(at >>> 12), supervisor.present(at >>> 12, frame));
        const clear = (at) => view.setUint32(timePage(at >>> 12), 0);
        let connection = 0;
        // In the resident kit Director owns one word per logical segment.
        const masterSlot = (reader, seg) => 0x34000 + reader * 4096 + 512 + seg * 4;
        // Late-A only. P2 supplies a second physical block for a 32-page
        // connection. A file's two catalogue slots need not be adjacent.
        const continuation = () => wide && connection ? view.getUint32(connection + (resident ? 4 : 8)) : 0;
        const channel = cpu.startDevice;
        // Only the selected process has live PTEs. Recheck the Director's
        // connection byte on a hit too, including a reconnect in this slice.
        const bindings = new Map();
        cpu.startDevice = selector => {
            if (selector !== 296 || cpu.state !== 2)
                return channel(selector);
            const at = view.getUint32(q('FAULT'));
            const editor = (at >>> 16) === (lateAt >>> 16) && (this.editorPages & (1 << ((at >>> 12) & 15)));
            const second = (at >>> 16) === 33 && continuation();
            if (editor || second || (at >>> 16 === baseSegment && (connection || this.textSize || this.standardSize))) {
                if (connection && !editor)
                    baseBlock = view.getUint32(connection);
                const frame = base.fault((editor ? segment : second || baseBlock) + at % segment, old => {
                    if (old >= baseBlock && old < baseBlock + segment)
                        clear(baseSegment * segment + old - baseBlock);
                    else if (continuation() && old >= continuation() && old < continuation() + segment)
                        clear(33 * segment + old - continuation());
                    else if (old >= segment && old < 2 * segment)
                        clear(lateAt + old - segment);
                    paging.flush();
                });
                map(at, frame);
                return 0;
            }
            const block = bindings.get(at >>> 16);
            if (block === undefined)
                return 1;
            const frame = disc.fault(block + at % segment, old => {
                for (const [seg, start] of bindings)
                    if (old >= start && old < start + segment)
                        clear(seg * segment + old - start);
                paging.flush();
            });
            map(at, frame);
            return 0;
        };
        this.mapResident = job => {
            if (!this.extent)
                return () => { };
            const reader = this.reader(job);
            const alternate = this.standardReaders.has(reader);
            connection = this.indexed && !alternate ? (resident ? masterSlot(reader, 32) : directory + 3840 + reader * 4) : 0;
            baseBlock = connection ? view.getUint32(connection) : alternate ? 2 * segment : 0;
            baseSegment = privateBase && !alternate ? 32 : 230;
            if (privateBase && !alternate) {
                const at = (key) => this.serviceImage.symbols.get(key) - this.serviceImage.symbols.get('SUPERV');
                const state = new DataView(job.terminal.buffer, job.terminal.byteOffset);
                const ms = Math.floor(job.cpuNs / 1e6);
                state.setUint32(at('MILLIS'), ms);
                state.setUint32(at('TURNS'), job.pageTurns);
                const end = state.getUint32(at('DEADLINE'));
                if (end && ms >= end && state.getUint32(offset('LEVELS')) && !job.terminal[offset('OPKEY')]) {
                    job.terminal[offset('OPKEY')] = 132;
                    state.setUint32(at('DEADLINE'), 0);
                }
            }
            const extent = connection ? segment : alternate ? this.standardSize : this.textSize;
            const slot = this.baseSlot + (alternate ? 32 : 0);
            const files = this.files;
            const position = (f) => {
                const seg = memory[directory + f.slot + 16 + reader];
                return seg;
            };
            function unmap(seg) {
                for (let p = 0; p < segment; p += 4096)
                    clear(seg * segment + p);
            }
            function bind(seg, block) {
                if (bindings.get(seg) === block)
                    return;
                if (bindings.has(seg)) {
                    unmap(seg);
                    paging.flush();
                }
                bindings.set(seg, block);
                for (let p = 0; p < segment; p += 4096) {
                    const frame = disc.frame(block + p);
                    if (frame !== undefined)
                        map(seg * segment + p, frame);
                }
            }
            if (!resident && job.resident)
                map(alias, directory);
            // Reserve the last two frames for the common Director file indexes.
            if (!resident && connection)
                for (let p = 0; p < 8192; p += 4096)
                    map(0x48000 + p, this.indexFrames + p);
            for (let p = 0; p < extent && (!connection || baseBlock); p += 4096) {
                const frame = base.frame(baseBlock + p);
                if (frame !== undefined)
                    map(baseSegment * segment + p, frame);
            }
            const extra = continuation();
            if (extra)
                for (let p = 0; p < segment; p += 4096) {
                    const frame = base.frame(extra + p);
                    if (frame !== undefined)
                        map(33 * segment + p, frame);
                }
            for (let p = 0; p < 16; p++)
                if (this.editorPages & (1 << p)) {
                    const frame = base.frame(segment + p * 4096);
                    if (frame !== undefined)
                        map(lateAt + p * 4096, frame);
                }
            for (const f of files) {
                const start = position(f);
                if (start)
                    for (let i = 0; i < f.size / segment; i++)
                        bind(start + i, f.block + i * segment);
            }
            paging.guard = (at, write) => {
                if (resident && job.resident && ((at >>> 12) === 0x34 || (connection && (at >>> 16) === 2))) {
                    if (!memory[supervisor.k('ACTIVE')])
                        throw new AddressError('Protected Director page');
                    if ((at >>> 16) === 2 && (at >>> 12) !== 0x20 && (at >>> 12) !== 0x24)
                        throw new AddressError('Unallocated master page');
                    if (write && (at >>> 12) === 0x34)
                        throw new AddressError('Read-only Director instructions');
                }
                if (job.resident && ((at >>> 12) === (alias >>> 12) || (at >>> 12) === 16 || (connection && at >= 0x48000 && at < 0x4c000))) {
                    if (!memory[supervisor.k('ACTIVE')])
                        throw Error('Protected Director page');
                }
                const seg = at >>> 16;
                if (seg === first + 1 && at % segment < 4096)
                    throw new AddressError('Protected activity Director');
                if (seg === lateAt / segment && (this.editorPages & (1 << ((at >>> 12) & 15)))) {
                    if (write)
                        throw new AddressError('Read-only editor code');
                    return;
                }
                if (wide && connection && seg === 33) {
                    if (write || !continuation())
                        throw new AddressError('No writable BASEFILE continuation');
                    return;
                }
                if (seg === baseSegment) {
                    if (write || (connection && !view.getUint32(connection)) || memory[slot + 16 + reader] !== baseSegment || at % segment >= extent)
                        throw Error('Read-only ' + (privateBase ?? 'MANAGR.BASEFILE'));
                    return;
                }
                // Late-A account pack. P2 alone selects the extent and grants access.
                if (this.libraryWindows && connection && seg >= 222 && seg < 230) {
                    const extent = view.getUint32(resident ? masterSlot(reader, seg) : directory + 3856 + reader * 32 + (seg - 222) * 4);
                    if (write || !extent)
                        throw new AddressError('No shared read connection at ' + at);
                    bind(seg, extent);
                    return;
                }
                if (seg >= 130 && seg < 152) {
                    const start = seg <= 131 ? seg : seg < 144 ? 132 : 144;
                    const slot = job.directorFrame + offset(seg === 130 ? 'LIBFILE' : seg === 131 ? 'BGLAFILE' : seg < 144 ? 'GLAFILE' : 'STKFILE');
                    if (!memory[slot + 20] || seg - start >= memory[slot + 25] || (seg === 130 && at % segment >= 4096))
                        throw new AddressError('Outside private subsystem file at ' + at);
                    return;
                }
                if (this.compiler ? seg < 44 || seg >= 46 : seg < 40 || seg >= 48)
                    return;
                if (!write)
                    for (const f of files) {
                        const start = position(f);
                        if (start && seg >= start && seg < start + f.size / segment) {
                            bind(seg, f.block + (seg - start) * segment);
                            return;
                        }
                    }
                throw Error('Shared program connection violation at ' + at + ' from ' + cpu.pc + ' write ' + write);
            };
            return () => {
                paging.guard = undefined;
                if (!resident && job.resident)
                    clear(alias);
                if (!resident && connection)
                    for (let p = 0; p < 8192; p += 4096)
                        clear(0x48000 + p);
                unmap(baseSegment);
                if (wide && connection)
                    unmap(33);
                for (let p = 0; p < 16; p++)
                    if (this.editorPages & (1 << p))
                        clear(lateAt + p * 4096);
                for (const seg of bindings.keys())
                    unmap(seg);
                bindings.clear();
            };
        };
    }
    interrupt(job) {
        if (job.status !== 'ready' || !job.terminal[offset('LEVELS') + 3] || job.terminal[offset('OPKEY')])
            return false;
        job.terminal[offset('OPKEY')] = 65;
        return true;
    }
    // Private program files have a four-word header and no distribution prefix.
    mountPrivate(text) {
        if (!this.privateBase || this.textSize || text.length > segment)
            throw Error('Invalid private mount');
        this.usingStandard = false;
        this.installText(text, 0);
    }
    installText(text, which) {
        const size = text.length;
        const current = which ? this.standardSize : this.textSize;
        if (!current) {
            const page = new Uint8Array(segment);
            page.set(text);
            this.basefile.segments[which] = page;
            if (which)
                this.standardSize = size;
            else
                this.textSize = size;
        }
        else if (size !== current || !text.every((b, i) => b === this.basefile.segments[which][i]))
            throw Error('BASEFILE version mismatch');
    }
    // Split the distribution envelope before installing the private volume.
    // Only the ordinary #BCI file is subject to its 180-block limit.
    interpreterPrefix(bytes) {
        this.usingStandard = !!this.privateBase && bytes[5] === 1;
        if (!this.extent || bytes[5] !== 1)
            return bytes;
        const header = new DataView(bytes.buffer, bytes.byteOffset, 16);
        const prefix = header.getUint16(6), size = header.getUint32(12) - prefix;
        if (!prefix || size < 1 || size > segment || bytes.length !== 16 + prefix + size)
            throw Error('Missing shared BASEFILE');
        const text = bytes.subarray(16 + prefix);
        this.installText(text, this.usingStandard ? 2 : 0);
        bytes.fill(0, 5, 8);
        header.setUint32(12, prefix);
        return bytes.subarray(0, 16 + prefix);
    }
    attachTerminal(image) {
        const namesAt = code.symbols.get('SYSNAMES') - code.symbols.get('SUPERV');
        if (!this.extent) {
            if (this.manager)
                throw Error('Finish the manager session first');
            image.services.set(new TextEncoder().encode('MANAGR'), namesAt + 1);
            return this.manager = super.attachTerminal({ ...image, fullSpace: true });
        }
        if (!(this.usingStandard ? this.standardSize : this.indexed || this.textSize))
            throw Error('Missing shared BASEFILE');
        const late = new DataView(image.space.buffer, lateAt, 8);
        const mask = late.getUint32(0) === 0x4c415445 ? late.getUint16(6) : 0;
        const firstEditor = !this.basefile.segments[1];
        if (firstEditor) {
            this.editorPages = mask;
            this.basefile.segments[1] = new Uint8Array(segment);
        }
        if (mask !== this.editorPages)
            throw Error('Editor page layout mismatch');
        const pages = this.basefile.segments[1];
        for (let p = 0; p < 16; p++)
            if (mask & (1 << p)) {
                const pos = p * 4096, bytes = image.space.subarray(lateAt + pos, lateAt + pos + 4096);
                if (firstEditor)
                    pages.set(bytes, pos);
                else if (!bytes.every((b, i) => b === pages[pos + i]))
                    throw Error('Editor version mismatch');
                bytes.fill(0);
            }
        const reader = this.occupied.has(0) ? 1 : 0;
        if (this.occupied.has(reader))
            throw Error('Both program reader slots are occupied');
        const directorCode = this.usingStandard ? services : this.serviceImage;
        const user = new TextDecoder().decode(image.services.subarray(namesAt + 1, namesAt + 7));
        if (this.privateBase && !this.usingStandard) {
            const sfi = image.services.subarray(namesAt, namesAt + 32);
            const name = (at) => new TextDecoder().decode(sfi.subarray(at + 1, at + 1 + sfi[at]));
            if (!this.indexed && name(0) + '.' + name(16) !== this.privateBase)
                throw Error('Wrong private basefile selection');
            const view = new DataView(image.space.buffer, image.space.byteOffset);
            const start = code.symbols.get('CONTINUE');
            image.space.set(directorCode.bytes.subarray(start, code.symbols.get('LOADED')), start);
            for (const label of ['WINDOW', 'CONNECTED'])
                view.setUint32(code.symbols.get(label), this.fileSegment * segment);
            // Both are low-page routines. Copy through the segment operand
            // following the parameter block setup, including WRCONNECT's DSNO.
            for (const label of ['MOUNT', 'WRCONNECT']) {
                const at = code.symbols.get(label);
                image.space.set(directorCode.bytes.subarray(at, at + 20), at);
            }
        }
        const p2 = directorCode.bytes.subarray(directorCode.symbols.get('SUPERV'));
        const director = new Uint8Array(this.indexed ? 4096 : p2.length);
        director.set(p2);
        new DataView(director.buffer).setUint32(offset('READER'), reader);
        const names = offset('SYSNAMES');
        director.set(image.services.subarray(namesAt, namesAt + 128), names);
        // The compiler pack has no public indexes. USERLIB builds named
        // indexes in the login catalogue. The published pack is read-only.
        image.space[15503] = Number(!!this.compiler);
        if (this.compiler)
            image.space.fill(0, compilerSlot, compilerSlot + 2 * segment);
        if (this.compiler) {
            installMarch(image.space);
            // Leave segments 44 and 45 for the shared compiler. AI2LOG72
            // needs three contiguous segments for its packed object.
            const view = new DataView(image.space.buffer, image.space.byteOffset);
            view.setUint32(1356, 40 * segment);
            view.setUint32(1360, 43 * segment);
            view.setUint32(1372, 43 * segment + 1024);
            image.space.set(objectHelpers.bytes.subarray(384, 512), 384);
        }
        // The disc DIRS deck starts BOOT with BAL 7,PACKIN. Preserve that
        // call to scatter the system files before mounting the first one.
        for (const [start, end] of [[this.indexed ? 516 : 512, 704], [768, 848]])
            image.space.set(directorCode.bytes.subarray(start, end), start);
        if (this.privateBase && !this.usingStandard)
            image.space.set(this.cpu.memory.subarray(this.baseSlot, this.baseSlot + 16), directorCode.symbols.get('BASENAME'));
        if (this.indexed && !this.usingStandard) {
            this.view475.setUint32(directory + 3840 + 4 * reader, 0);
            this.prepareIndex(image.space, director, user, reader, this.baseSlot - directory);
        }
        if (this.usingStandard)
            this.standardReaders.add(reader);
        const job = super.attachTerminal({ space: image.space, services: director, fullSpace: true });
        if (this.retained?.user === user) {
            for (const [at, part] of this.retained.blocks)
                this.transfer(job, at, part, true);
            this.retained = undefined;
        }
        this.occupied.add(reader);
        return job;
    }
    // Retain the actual backing segments across logout. No file extraction,
    // host linker or second executable image is needed to start a reader.
    publish(owner, ...names) {
        if (!this.compiler || this.occupied.size !== 1 || owner.status !== 'input' ||
            this.jobs[owner.id - 1]?.current !== owner || this.readers)
            throw Error('Manager must have exclusive access');
        this.manager = owner;
        this.mount(...names);
    }
    mount(...names) {
        const owner = this.manager;
        if (!owner || owner.status !== 'input' || !names.length || new Set(names).size !== names.length)
            throw Error('Expected a stopped manager and distinct public files');
        this.flush(owner);
        const bytes = owner.memory, dir = new DataView(bytes.buffer, bytes.byteOffset);
        let object = programBase, library = first;
        const parts = [], files = [];
        for (const name of names) {
            const compiler = name === '#IMP918';
            if (!compiler && !/^[A-Z0-9]{1,8}$/.test(name))
                throw Error('Invalid file name');
            let slot = index;
            const limit = index + 24 * count;
            if (compiler)
                slot = limit + 72;
            else
                for (; slot < limit; slot += 24) {
                    if (bytes[slot] === name.length && new TextDecoder().decode(bytes.subarray(slot + 1, slot + 1 + name.length)) === name)
                        break;
                }
            const lib = bytes[slot + 15] === 76;
            if (!compiler && (slot === limit || (!lib && bytes[slot + 15] !== 79)))
                throw Error('Public object missing');
            const pages = dir.getUint32(slot + 16);
            if (pages !== 16 && pages !== 32)
                throw Error('Unexpected extent');
            const size = pages * 4096, block = parts.length * segment;
            if (lib)
                library += size;
            else
                object += size;
            if (library > programBase || object > 48 * segment)
                throw Error('Public segment limit');
            files.push({ name, lib, block, size, slot: files.length * entrySize });
            if (compiler) {
                if (names.length !== 1 || bytes[slot] !== name.length ||
                    new TextDecoder().decode(bytes.subarray(slot + 1, slot + 1 + name.length)) !== name ||
                    dir.getUint32(slot + 20) !== compilerSlot || pages !== 32)
                    throw Error('Expected the two-segment system compiler');
                for (let i = 0; i < size; i += segment)
                    parts.push(bytes.subarray(compilerSlot + i, compilerSlot + i + segment));
            }
            else {
                for (let i = 0; i < pages; i += 16) {
                    if (slot < index || slot >= limit || (slot - index) % 24)
                        throw Error('Invalid file chain');
                    const start = dir.getUint32(slot + 20);
                    if (start !== (48 + (slot - index) / 24) * segment)
                        throw Error('Invalid backing address');
                    parts.push(bytes.subarray(start, start + segment));
                    slot = dir.getUint16(slot + 10);
                }
                if (slot)
                    throw Error('Invalid file chain');
            }
            const length = new DataView(parts[block >>> 16].buffer, parts[block >>> 16].byteOffset).getUint32(0);
            if (length < 64 || length > size)
                throw Error('Invalid program length');
        }
        this.endTerminal(owner);
        this.manager = undefined;
        this.store.unmount();
        this.store.segments.length = 0;
        this.compiler = undefined;
        this.files = files;
        this.store.segments.push(...parts);
        this.cpu.memory.fill(0, directory, directory + 4096);
        const at = this.baseSlot;
        const name = this.privateBase ?? 'MANAGR.BASEFILE';
        if (name.length > 15)
            throw Error('Base name too long');
        this.cpu.memory.set(new TextEncoder().encode(String.fromCharCode(name.length) + name), at);
        this.view475.setUint32(at + 20, 1);
        this.view475.setUint32(at + 24, this.privateBase ? 32 : 230);
        this.view475.setUint32(at + 28, this.privateBase ? this.fileSegment : 231);
        if (this.privateBase) {
            this.cpu.memory.set(new TextEncoder().encode('\x0fMANAGR.BASEFILE'), at + 32);
            this.view475.setUint32(at + 52, 1);
            this.view475.setUint32(at + 56, 230);
            this.view475.setUint32(at + 60, 231);
        }
        for (const f of files) {
            if (f.name === '#IMP918')
                this.compiler = f;
            const id = new TextEncoder().encode('MANAGR.' + f.name);
            const p = directory + f.slot;
            this.cpu.memory[p] = id.length;
            this.cpu.memory.set(id, p + 1);
            this.view475.setUint32(p + 20, f.size / segment);
            this.view475.setUint32(p + 24, f.lib ? 40 : 44);
            this.view475.setUint32(p + 28, f.lib ? 44 : f === this.compiler ? 46 : 48);
        }
    }
    get readers() {
        return this.files.reduce((n, f) => n + this.readersOf(f.name), 0);
    }
    connected(job) {
        return this.files.some(f => this.cpu.memory[directory + f.slot + 16 + this.reader(job)] !== 0);
    }
}
