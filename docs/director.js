import { Basefiles } from './basefiles.js?v=3fdb75fedaf9';
import { reportTo } from './compiler-port.js?v=1fd8b5105468';
import { workspace, loaderObject } from './program-file.js?v=e2ad40c06b6e';
import { loginSize } from './core.js?v=f6196021a563';
import { impiDirector } from './impi-runtime.js?v=ed77e7d5a6dd';
import { base, origin, unpack } from './imp-object.js?v=32f008e76478';
import { TimeShare } from './timeshare.js?v=a4960a066e0b';
import { index, editor, count, list, segment, objectAt, workspaceAt, } from './terminal-layout.js?v=a6c58adbf3ef';
import { interactiveAt, lateAt, impiAt, popAt, popSize, popSlot } from './terminal-layout.js?v=a6c58adbf3ef';
import { volume } from './terminal-volume.js?v=34976341b178';
export const sourceLimit = 7 * segment - 5;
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
    'INSTALL',
    'ASSEMBLE',
    'USERLIB', 'INSERTFILE', 'APPENDLIB', 'REMOVELIB', '', 'HASH', 'E',
];
const ascii = new TextEncoder();
const text = new TextDecoder();
const loc = (name) => volume.symbols[name];
const block = loc('BLOCK'), param = block + 12;
export function simple(name) {
    const n = name.toUpperCase();
    if (!/^[A-Z0-9]{1,8}$/.test(n))
        throw Error('Use one to eight letters or digits for a file name');
    return n;
}
// A replacement is a complete guest load module, including its file header.
// A separate interpreter installation overrides just the #BCI extent.
const bciCapacity = 16 + 180 * 256;
function checkInterpreter(bytes) {
    if (bytes.length < 16 ||
        bytes.length > bciCapacity ||
        bytes[0] !== 4 ||
        text.decode(bytes.subarray(1, 5)) !== '#BCI')
        throw Error('Invalid interpreter image');
    const header = new DataView(bytes.buffer, bytes.byteOffset, 16);
    if (header.getUint32(8) !== 1 || header.getUint32(12) !== bytes.length - 16)
        throw Error('Invalid interpreter header');
}
// SYSGEN writes five directory slots followed by the extent up to segment 30.
const firstFile = 1754112, directory = index + 24 * count, directorySize = 5 * 24;
const volumeSize = directorySize + 30 * segment - firstFile;
const staging = 1400000 - directorySize;
const librarySize = 48 + 2 * segment;
// Version 3 prepends the command directory slot and its 16 KiB module.
// Older saved packs retain their original contents, including omissions.
const commandSize = 24 + popSize;
const discSize = 16384;
const v3Size = volumeSize + librarySize + commandSize;
export function bootDisc(encoded) {
    if (encoded?.length !== 4 * Math.ceil((discSize + v3Size) / 3))
        return;
    const raw = unpack(encoded);
    if (raw.length !== discSize + v3Size)
        throw Error('Truncated system disc');
    return raw.subarray(0, discSize);
}
// Earlier volumes have no resident pack reader, so retain their legacy mount.
const packStart = staging - 4 - librarySize - commandSize;
function mountSystem(space, encoded, guest) {
    const packed = unpack(encoded);
    if ((packed.length === discSize + v3Size) !== guest)
        throw Error('System disc IPL required');
    const raw = guest ? packed.subarray(discSize) : packed;
    const extra = [0, librarySize, librarySize + commandSize].find(n => raw.length === volumeSize + n);
    if (extra === undefined)
        throw Error('Invalid system volume length');
    if (extra > librarySize) {
        const header = new DataView(raw.buffer, raw.byteOffset);
        if (header.getUint32(20) !== popAt || header.getUint32(16) !== 16 ||
            raw[0] !== 8 || text.decode(raw.subarray(1, 9)) !== '#POPBOOT' ||
            !raw.subarray(0, 9).every((b, i) => b === raw[24 + i]) || header.getUint32(36) !== popSize - 16)
            throw Error('Invalid #POPBOOT system file');
        if (!guest)
            space.set(raw.subarray(0, 24), popSlot);
        if (!guest)
            space.set(raw.subarray(24, commandSize), popAt);
    }
    if (extra) {
        const offset = extra - librarySize;
        // Validate the chain independently of any packaged library directory.
        const slots = new Uint8Array(48);
        const header = new DataView(slots.buffer);
        slots.set([8, ...ascii.encode('#IMPIOBJ')]);
        header.setUint16(10, directory + directorySize + 24);
        header.setUint32(16, 32);
        header.setUint32(20, impiAt);
        slots[33] = 1;
        header.setUint32(44, impiAt + segment);
        if (!slots.every((b, i) => raw[offset + i] === b))
            throw Error('Invalid library directory');
        if (!guest)
            space.set(raw.subarray(offset, offset + 48), directory + directorySize);
        if (!guest)
            space.set(raw.subarray(offset + 48, extra), impiAt);
    }
    const bytes = raw.subarray(extra);
    // Validate in file coordinates, before starting the login process.
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const fileOffset = (address) => directorySize + address - firstFile;
    const files = ['#PERM', '#CALL', '#BCI', '#IMP918'];
    for (const [i, addr] of [firstFile, 1787648, volume.bciAt, 28 * segment].entries()) {
        const e = i * 24;
        if (text.decode(bytes.subarray(e + 1, e + 1 + bytes[e])) !== files[i] ||
            v.getUint32(e + 20) !== addr ||
            v.getUint32(e + 16) !== (i === 3 ? 32 : 16))
            throw Error('Invalid system directory');
        if (i < 3 && !bytes.subarray(e, e + 9).every((b, j) => b === bytes[fileOffset(addr) + j]))
            throw Error('Invalid system file name');
    }
    if (v.getUint32(fileOffset(firstFile) + 12) !== 33280 ||
        v.getUint32(fileOffset(1787648) + 12) !== 352 ||
        v.getUint32(80) !== directory + 96 ||
        bytes[87] !== 79 ||
        bytes[105] !== 1 ||
        v.getUint32(116) !== 29 * segment ||
        v.getUint32(fileOffset(28 * segment)) <= segment ||
        v.getUint32(fileOffset(28 * segment)) > 2 * segment)
        throw Error('Invalid system file layout');
    checkInterpreter(bytes.subarray(fileOffset(volume.bciAt), fileOffset(volume.bciAt) + 16 + v.getUint32(fileOffset(volume.bciAt) + 12)));
    if (guest) {
        // One contiguous backing with the four-byte SYSGEN completion word skipped.
        space.set(raw.subarray(0, extra), packStart);
        space.set(bytes, staging);
    }
    else {
        space.set(bytes.subarray(0, directorySize), directory);
        space.set(bytes.subarray(directorySize), firstFile);
    }
}
export class Director {
    system;
    process;
    get cpu() {
        return this.system.cpu;
    }
    calls = [];
    constructor(system = new TimeShare(512, 24, 64), userBlocks = [], interpreter, systemImage, sints = '8d', names) {
        this.system = system;
        const space = new Uint8Array(loginSize);
        const pages = system.systemPages;
        if (pages)
            space.set(pages.subarray(0, 4096));
        for (const [at, data] of volume.blocks) {
            // The decoder and E share the later terminal supplement beyond POP-2.
            if (at === interactiveAt || at === lateAt || at === popAt + popSize || (!pages && (systemImage === undefined || at === 0)))
                space.set(unpack(data), at);
        }
        if (systemImage !== undefined) {
            const v = new DataView(space.buffer);
            for (let i = 0; i < count; i++)
                v.setUint32(index + 24 * i + 20, (48 + i) * segment);
            mountSystem(space, systemImage, !!pages);
        }
        else if (sints !== '8d') {
            space.fill(0, impiAt, impiAt + 2 * segment);
            space.set(unpack(sints === '8.5' ? volume.impi85 : volume.impi8e), impiAt);
        }
        for (const [at, data] of userBlocks)
            space.set(unpack(data), at);
        if (interpreter !== undefined) {
            const bytes = system.interpreterPrefix(unpack(interpreter));
            checkInterpreter(bytes);
            const at = pages ? staging + directorySize + volume.bciAt - firstFile : volume.bciAt;
            space.fill(0, at, at + bciCapacity);
            space.set(bytes, at);
        }
        space.set(system.activityDirector ?? impiDirector.bytes, system.activityStart + segment);
        const services = pages ? pages.slice(4096, 4096 + unpack(volume.services).length) : unpack(volume.services);
        // Populate this process's Director table before its first entry to MAIN.
        if (names) {
            if (names.length !== 8 || !/^[A-Z0-9]{6}$/.test(names[0]))
                throw Error('Invalid account');
            names.forEach((name, i) => {
                if (!/^[ -~]{0,15}$/.test(name))
                    throw Error('Invalid system file name');
                const at = loc('SYSNAMES') - loc('SUPERV') + 16 * i;
                services.fill(0, at, at + 16);
                services[at] = name.length;
                services.set(ascii.encode(name), at + 1);
            });
        }
        this.process = system.attachTerminal({ space, services });
        if (new DataView(this.get(loc('BOOTED'), 4).buffer).getUint32(0) !== 1) {
            if (this.system instanceof Basefiles)
                this.system.disconnect(this);
            throw Error('Terminal system volume failed to boot');
        }
    }
    compilerChanged() {
        return !!new DataView(this.get(loc('RESPONSE') + 12, 4).buffer).getUint32(0);
    }
    compilerReport(assembly = false, source = '') {
        const v = new DataView(this.get(reportTo, 16).buffer);
        const n = v.getUint32(0);
        if (n === 1)
            throw Error('File exceeds two segments');
        if (n === 2)
            throw Error('Invalid compiler output');
        if (n > 0 && n <= 180)
            throw Error(text.decode(this.get(reportTo + 16, n)).trim());
        if (assembly) {
            const deck = ['DIRS', 'SUPERS', 'BOOTS'].indexOf(source);
            const pop = source === 'POPRTS', runtime = source === 'PERMRTS' || deck >= 0;
            const intperm = source === 'INTPERMS';
            const size = intperm ? 1696 : runtime ? 8208 : 2936;
            const staged = new DataView(this.get(deck >= 0 ? 1099996 + deck * 10000 : intperm ? 253996 : runtime ? 245772 : pop ? 233468 : 229372, 8).buffer);
            if (v.getUint32(8) !== size || staged.getUint32(0) !== size ||
                staged.getUint32(4) !== (intperm || runtime || pop ? size : 1824))
                throw Error(source + ' was not staged');
        }
        else if (!this.response().changed)
            throw Error('Object save failed');
        return { count: v.getUint32(4), size: v.getUint32(8) };
    }
    completion() {
        const notice = new DataView(this.get(loc('NOTICE'), 8).buffer);
        return { id: notice.getUint32(0), outcome: notice.getUint32(4) };
    }
    async generateSystem(run) {
        // The generator borrows upper command storage. Drop cached commands
        // before using it and never leave those pages registered as code.
        this.forgetCommands();
        this.put(staging - 4, new Uint8Array(4));
        try {
            const request = this.interpret('SYSGEN()');
            if (request.job !== 242 || request.name !== 'SYSGEN')
                throw Error('Missing SYSGEN command');
            const output = await this.invoke(request.name, request.input, run);
            const version = new DataView(this.get(staging - 4, 4).buffer).getUint32(0);
            if (![1, 2, 3, 4].includes(version))
                throw Error(output || 'SYSGEN failed');
            const extra = [0, 0, librarySize, librarySize + commandSize, discSize + librarySize + commandSize][version];
            const bytes = new Uint8Array(volumeSize + extra);
            if (extra)
                bytes.set(this.get(staging - 4 - extra, extra));
            bytes.set(this.get(staging, volumeSize), extra);
            let raw = '';
            for (let i = 0; i < bytes.length; i += 32768)
                raw += String.fromCharCode(...bytes.subarray(i, i + 32768));
            return btoa(raw);
        }
        finally {
            this.forgetCommands();
        }
    }
    trialAvailable(available) {
        this.put(1528, Uint8Array.of(0, 0, 0, Number(available)));
    }
    baseRequest(service) {
        const m = new Uint8Array(32);
        new DataView(m.buffer).setUint16(0, service);
        if (service === 170)
            m.set([4, 35, 66, 67, 73], 12);
        const v = this.exchangeBlock(m);
        return { flag: v.getUint32(12), standard: v.getUint32(16), trial: v.getUint32(20),
            private: v.getUint32(24), available: !!m[28] };
    }
    stageBase(name) {
        return btoa(String.fromCharCode(...this.linkBase(name)));
    }
    linkBase(name) {
        const at = 1179648; // INSTALL ...,STAGE buffer also used by SYSGEN
        this.forgetCommands();
        // Director stages 181 complete blocks. Clear unused bytes before sharing.
        this.put(at, new Uint8Array(181 * 256));
        const request = this.interpret('INSTALL ' + simple(name) + ',STAGE');
        if (request.action !== 'INSTALL' || request.install)
            throw Error('Cannot stage basefile');
        const size = 16 + new DataView(this.get(at, 16).buffer).getUint32(12);
        if (size > bciCapacity)
            throw Error('Oversized basefile');
        const image = this.get(at, size);
        checkInterpreter(image);
        return image;
    }
    activateInterpreter() {
        this.forgetCommands();
        this.enter(11);
        if (new DataView(this.get(loc('BOOTED'), 4).buffer).getUint32(0) !== 1)
            throw Error('Interpreter failed its boot check');
        const bytes = this.get(volume.bciAt, bciCapacity);
        const image = bytes.subarray(0, 16 + new DataView(bytes.buffer).getUint32(12));
        checkInterpreter(image);
        return btoa(String.fromCharCode(...image));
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
        // MINPERM P13 needs temporary array descriptors and a command stack ceiling.
        const scratch = this.get(base + 900, 44);
        this.put(base + 940, Uint8Array.of(0, 1, 0, 0));
        const saved = this.get(0, 4096);
        const page = this.get(4096, 4096);
        const view = new DataView(page.buffer);
        view.setUint32(volume.runtime[hot ? 'CACHED' : 'NEWCMD'], address);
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
            this.put(base + 900, scratch);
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
    get awaitingLine() {
        return this.get(loc('RESPONSE') + 3, 1)[0] === 15;
    }
    enter(op) {
        if (this.awaitingLine)
            throw Error('Terminal awaiting a line');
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
    objectSlot() {
        const at = new DataView(this.get(1356, 4).buffer).getUint32(0);
        return at === 40 * segment && this.system.residentCommands
            ? { at, size: 3 * segment } : { at: objectAt, size: 2 * segment };
    }
    restoreObject(name, bytes) {
        const storage = this.objectSlot();
        if (bytes.length > storage.size)
            throw Error('Invalid System 4 program file');
        const size = new Uint8Array(4);
        new DataView(size.buffer).setUint32(0, bytes.length);
        this.put(loc('ACTUAL'), size);
        const slot = new Uint8Array(storage.size);
        slot.set(bytes);
        this.put(storage.at, slot);
        return this.exchange(6, name).changed;
    }
    compilerProgram() {
        // A stored compiler replaces the two COMREG-only transfers with code and data.
        const stored = new DataView(this.get(loc('RANGES') + 16, 4).buffer).getUint32(0) === origin;
        const large = new DataView(this.get(loc('RANGES') + 8, 4).buffer).getUint32(0) > 16025;
        return { imageParent: this.process, compiler: true, stored, large };
    }
    get userLibrary() {
        const raw = this.get(1310, 9);
        return text.decode(raw.slice(1, 1 + raw[0]));
    }
    clearLibrary() {
        this.put(1310, new Uint8Array(9));
    }
    prepareInterpreterLibrary(name) {
        const key = name ? ascii.encode(simple(name)) : new Uint8Array();
        this.put(loc('LINE'), Uint8Array.of(key.length, ...key));
        this.enter(16);
        this.response();
        if (this.get(loc('OBJVERSION'), 1)[0] !== 3)
            throw Error('Use a current system volume for IMPI libraries');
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
    commandLine(line) {
        const input = line.trim();
        if (input.length >= 768 || /[^\t -~]/.test(input))
            throw Error('Use up to 767 ASCII characters');
        this.put(loc('LINE'), ascii.encode(input + '\0'));
        return input;
    }
    interpret(line, execute = true) {
        const input = this.commandLine(line);
        this.enter(execute ? 2 : 1);
        return this.commandReply(input, execute);
    }
    // The browser yields between batches of P2 slices. Either terminal may
    // enqueue input during that wait. P2 selects the next runnable process.
    async scheduled(line) {
        if (this.awaitingLine)
            throw Error('Terminal awaiting a line');
        const input = this.commandLine(line);
        this.put(loc('OP'), Uint8Array.of(2));
        const job = this.process;
        this.system.resumeTerminal(job);
        while (job.status === 'ready') {
            await new Promise(resolve => setTimeout(resolve, 0));
            for (let n = 0; n < 80 && job.status === 'ready'; n++)
                if (!this.system.runSlice())
                    throw Error('Terminal stalled');
        }
        if (job.status !== 'input')
            throw Error(job.error || 'Terminal stopped');
        return this.commandReply(input, true);
    }
    commandReply(input, execute) {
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
    // Only the terminal key arrives from the browser. Director 220 owns
    // matching, consuming and returning the queue in the guest.
    get acceptsIdentifiers() {
        return this.awaitingLine && [5, 7, 8, 9].includes(this.get(1985024 + 7, 1)[0]);
    }
    queueIdentifier(name) {
        if (!this.acceptsIdentifiers)
            throw Error("No active interrupt poll");
        if (!/^[ -~]{2,15}$/.test(name))
            throw Error('Use 2 to 15 printable characters');
        const list = this.get(1987624, 160);
        let free = -1;
        for (let i = 0; i < 160; i += 20) {
            if (!list[i + 3]) {
                if (free < 0)
                    free = i;
            }
            else if (text.decode(list.slice(i + 5, i + 5 + list[i + 4])) === name)
                return;
        }
        if (free < 0)
            throw Error('Eight console interrupts pending');
        this.put(1987624 + free, Uint8Array.of(0, 0, 0, 1, name.length, ...ascii.encode(name)));
    }
    continueInput(line) {
        if (!this.awaitingLine)
            throw Error('No terminal input requested');
        if (line.length >= 768 || /[^\t -~]/.test(line))
            throw Error('Use up to 767 ASCII characters');
        this.put(loc('LINE'), ascii.encode(line + '\n'));
        this.system.wakeTerminal(this.process);
        return this.response();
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
        if (status === 14)
            throw Error('Missing or invalid #POPBOOT on this system volume');
        if (status === 13)
            throw Error('Expected an external routine');
        if (status === 12)
            throw Error('Interpreter must import BUILD');
        if (status === 6)
            throw Error('Invalid or oversized linked object');
        if (status === 7 || status === 8) {
            const id = this.get(1400, 9);
            throw Error((status === 7 ? 'Unresolved external ' : 'Ambiguous external ') +
                text.decode(id.subarray(1, id[0] + 1)));
        }
        const message = size ? text.decode(this.get(response.getUint32(4), size)) : '';
        if (status === 1)
            throw Error(message);
        const changed = !!response.getUint32(12);
        let prompt = '';
        if (status === 15) {
            const address = new DataView(this.get(loc('INPUT'), 4).buffer).getUint32(0);
            prompt = text.decode(this.get(address + 1, this.get(address, 1)[0]));
        }
        return {
            message,
            changed,
            install: status === 11,
            edit: status === 2,
            waiting: status === 15,
            prompt,
            handled: this.get(loc('BRIDGE'), 1)[0] === 2,
        };
    }
    note(service) {
        this.calls.push(service);
        if (this.calls.length > 100)
            this.calls.shift();
    }
    // Service 160/161 use an integer index and a counted 15-byte string.
    systemName(index, value) {
        const m = new Uint8Array(32), v = new DataView(m.buffer);
        const service = value === undefined ? 160 : 161;
        if (!Number.isInteger(index) || index < 0 || index > 7)
            throw Error('Invalid system name index');
        v.setUint16(0, service);
        v.setUint32(12, index);
        if (value !== undefined) {
            if (value.length > 15 || /[^ -~]/.test(value))
                throw Error('Invalid system file name');
            m[16] = value.length;
            m.set(ascii.encode(value), 17);
        }
        const reply = this.exchangeBlock(m);
        if (reply.getUint32(12))
            throw Error('Invalid system name request');
        return text.decode(m.subarray(17, 17 + m[16]));
    }
    // Service 172 leaves the matching directory address in local scratch.
    // Follow its links, including non-contiguous allocations. Never open the
    // parent's copy window or expose another file to the child.
    streamInput(name) {
        name = simple(name);
        const { pages, segment: connected } = this.fileInfo(name);
        if (connected || pages < 16 || pages > 112 || pages % 16)
            throw Error('Invalid file allocation');
        let slot = new DataView(this.get(loc('INFOHEAD'), 4).buffer).getUint32(0);
        if (!slot)
            throw Error('Incompatible file claim');
        const extents = [];
        for (let i = 0; i < pages / 16; i++) {
            const id = (slot - index) / 24;
            if (!Number.isInteger(id) || id < 0 || id >= count)
                throw Error('Invalid catalogue link');
            const entry = this.get(slot, 24);
            const view = new DataView(entry.buffer);
            if (!i) {
                if (entry[15] !== 83)
                    throw Error('Expected a text file');
                if (text.decode(entry.subarray(1, 1 + entry[0])) !== name)
                    throw Error('Wrong catalogue entry');
            }
            else if (entry[0] || !entry[9])
                throw Error('Invalid continuation');
            const address = view.getUint32(20);
            if (address !== (48 + id) * segment || extents.includes(address))
                throw Error('Invalid backing extent');
            extents.push(address);
            slot = view.getUint16(10);
        }
        if (slot)
            throw Error('Extra catalogue link');
        const header = this.get(extents[0], 5);
        const length = new DataView(header.buffer).getUint32(0);
        if (!length || length > pages * 4096 - 4 || header[4] !== 83)
            throw Error('Invalid text header');
        return { name, owner: this.process, extents };
    }
    // The parent holds the actual mode-3 connection. RECEIVE handles both
    // publication and cancellation when P2 delivers the completion notice.
    openOutput(name, replace) {
        name = simple(name);
        const control = new Uint8Array(10);
        control[0] = Number(replace);
        control[1] = name.length;
        control.set(ascii.encode(name), 2);
        this.put(loc('WRSTATUS'), control);
        this.enter(13);
        const [active, status] = this.get(loc('WRITING'), 2);
        if (status === 3)
            throw Error(name + ' already exists');
        if (status === 4)
            throw Error('Expected a single-segment text file');
        if (!active || status)
            throw Error('Cannot open output ' + name);
        return name;
    }
    abortOutput() {
        if (this.process.status === 'input' && this.get(loc('WRITING'), 1)[0])
            this.enter(12);
    }
    outputCommitted() {
        const [active, status] = this.get(loc('WRITING'), 2);
        if (active || status > 1)
            throw Error('Output disconnect failed');
        return status === 1;
    }
    fileInfo(name) {
        const m = new Uint8Array(32), key = ascii.encode(simple(name));
        new DataView(m.buffer).setUint16(0, 172);
        m[12] = key.length;
        m.set(key, 13);
        const v = this.exchangeBlock(m);
        if (v.getUint32(12))
            throw Error('File not found');
        return {
            segment: v.getUint32(16),
            pages: v.getUint32(20),
            mode: v.getUint32(24),
            vms: v.getUint32(28),
        };
    }
    exchangeBlock(m) {
        const v = new DataView(m.buffer);
        this.note(v.getUint16(0));
        this.put(block, m);
        this.enter(0);
        m.set(this.get(block, 32));
        return v;
    }
    call(service, name = '', other = '', mode = 2, pages = 16) {
        const m = new Uint8Array(32), v = new DataView(m.buffer), param = 12;
        v.setUint16(0, service);
        function put(at, key) {
            const n = key === '#IMPIOBJ' || key === '#POPBOOT' ? key : simple(key);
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
            v.setUint16(param + 16, this.system.windowFor(this.process) >>> 16);
            v.setUint16(param + 18, mode);
        }
        return this.exchangeBlock(m).getUint32(param);
    }
    catalogueChanges() {
        return new DataView(this.get(loc('CHANGES'), 4).buffer).getUint32(0);
    }
    buildProgram(name) {
        if (name) {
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
        return name ? v.getUint32(0) : { imageParent: this.process, basefile: v.getUint32(0) & 0xe0 };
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
    get hasImpi() {
        return this.get(directory + directorySize, 1)[0] === 8;
    }
    interpreterFile(name) {
        if (name !== '#IMPIOBJ')
            throw Error('Unknown system library');
        this.connect(name, 2);
        try {
            const size = new DataView(this.get(this.system.windowFor(this.process), 4).buffer).getUint32(0);
            if (size < 16 || size > 2 * segment)
                throw Error('Invalid IMPI file length');
            return this.get(this.system.windowFor(this.process), size);
        }
        finally {
            if (this.call(170, name))
                throw Error('IMPI disconnect failed');
        }
    }
    read(name, snapshot = false) {
        this.connect(name, 2);
        try {
            const size = new DataView(this.get(this.system.windowFor(this.process), 4).buffer).getUint32(0);
            if (this.get(block + 21, 1)[0] === 76) {
                if (size !== 4096)
                    throw Error('Invalid library file');
                if (!snapshot)
                    throw Error('Expected a text file');
                return 'L' + btoa(String.fromCharCode(...this.get(this.system.windowFor(this.process), size)));
            }
            if (snapshot && this.get(block + 21, 1)[0] === 79) {
                if (size > this.objectSlot().size)
                    throw Error('Invalid file length');
                const bytes = this.get(this.system.windowFor(this.process), size);
                let binary = '';
                for (let i = 0; i < size; i += 8192)
                    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
                return 'O' + btoa(binary);
            }
            if (size > sourceLimit + 1)
                throw Error('Invalid file length');
            return text.decode(this.get(this.system.windowFor(this.process) + 4, size));
        }
        finally {
            this.call(170, name);
        }
    }
    restoreLibrary(name, page) {
        const v = new DataView(page.buffer, page.byteOffset, page.length);
        const hashed = page.length === 4096 && v.getUint32(4) === 0x4c483735;
        if (page.length !== 4096 || v.getUint32(0) !== 4096 || (hashed ? v.getUint32(8) > 16 :
            v.getUint32(4) !== 0x4c343735 ||
                v.getUint32(8) > 126 || v.getUint32(12) > 5))
            throw Error('Invalid library file');
        const key = (at) => {
            if (!page[at] || page[at] > 8)
                throw Error('Invalid library name');
            simple(text.decode(page.slice(at + 1, at + 1 + page[at])));
        };
        if (hashed) {
            for (let i = 0; i < v.getUint32(8); i++)
                key(32 + i * 16);
            for (let p = 288; p < 4096; p += 16) {
                if (!page[p] || page[p] === 255)
                    continue;
                key(p);
                if (page[p + 9] === 1)
                    continue;
                const file = v.getUint32(p + 12);
                if (page[p + 9] !== 2 || file < 288 || file > 4080 || file % 16 ||
                    page[file + 9] !== 1 || !page[file] || page[file] === 255)
                    throw Error('Invalid library cell');
            }
        }
        else {
            for (let i = 0; i < v.getUint32(12); i++)
                key(16 + i * 9);
            for (let i = 0; i < v.getUint32(8); i++) {
                key(64 + i * 32);
                key(76 + i * 32);
            }
        }
        if (this.call(162, name))
            throw Error('Cannot restore library');
        this.connect(name, 3);
        this.put(this.system.windowFor(this.process), page);
        if (this.call(170, name))
            throw Error('Cannot close library');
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
            this.put(this.system.windowFor(this.process), header);
            this.put(this.system.windowFor(this.process) + 4, data);
        }
        finally {
            this.call(170, name);
        }
    }
}
