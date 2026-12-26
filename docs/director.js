import { reportTo } from './compiler-port.js?v=44c0da9a532a';
import { workspace, loaderObject } from './program-file.js?v=9988420482e0';
import { base, origin, unpack } from './imp-object.js?v=28ed70b6e809';
import { TimeShare } from './timeshare.js?v=c081fda7b0ef';
import { index, editor, count, list, segment, windowAt, objectAt, workspaceAt, } from './terminal-layout.js?v=22e32eee0ec5';
import { volume } from './terminal-volume.js?v=bf7c43613df2';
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
function mountSystem(space, encoded) {
    if (encoded.length !== 4 * Math.ceil(volumeSize / 3))
        throw Error('Invalid system volume length');
    const bytes = unpack(encoded);
    if (bytes.length !== volumeSize)
        throw Error('Truncated system volume');
    space.set(bytes.subarray(0, directorySize), directory);
    space.set(bytes.subarray(directorySize), firstFile);
    const v = new DataView(space.buffer);
    const files = ['#PERM', '#CALL', '#BCI', '#IMP918'];
    for (const [i, addr] of [firstFile, 1787648, volume.bciAt, 28 * segment].entries()) {
        const e = directory + i * 24;
        if (text.decode(space.subarray(e + 1, e + 1 + space[e])) !== files[i] ||
            v.getUint32(e + 20) !== addr ||
            v.getUint32(e + 16) !== (i === 3 ? 32 : 16))
            throw Error('Invalid system directory');
        if (i < 3 && !space.subarray(e, e + 9).every((b, j) => b === space[addr + j]))
            throw Error('Invalid system file name');
    }
    if (v.getUint32(firstFile + 12) !== 33280 ||
        v.getUint32(1787648 + 12) !== 352 ||
        v.getUint32(directory + 80) !== directory + 96 ||
        space[directory + 87] !== 79 ||
        space[directory + 105] !== 1 ||
        v.getUint32(directory + 116) !== 29 * segment ||
        v.getUint32(28 * segment) <= segment ||
        v.getUint32(28 * segment) > 2 * segment)
        throw Error('Invalid system file layout');
    checkInterpreter(space.subarray(volume.bciAt, volume.bciAt + 16 + v.getUint32(volume.bciAt + 12)));
}
export class Director {
    system;
    process;
    get cpu() {
        return this.system.cpu;
    }
    calls = [];
    constructor(system = new TimeShare(512, 24, 64), userBlocks = [], interpreter, systemImage) {
        this.system = system;
        const space = new Uint8Array(128 * segment);
        for (const [at, data] of volume.blocks) {
            if (systemImage === undefined || at === 0)
                space.set(unpack(data), at);
        }
        if (systemImage !== undefined) {
            const v = new DataView(space.buffer);
            for (let i = 0; i < count; i++)
                v.setUint32(index + 24 * i + 20, (48 + i) * segment);
            mountSystem(space, systemImage);
        }
        for (const [at, data] of userBlocks)
            space.set(unpack(data), at);
        if (interpreter !== undefined) {
            const bytes = unpack(interpreter);
            checkInterpreter(bytes);
            space.fill(0, volume.bciAt, volume.bciAt + bciCapacity);
            space.set(bytes, volume.bciAt);
        }
        this.process = system.attachTerminal({ space, services: unpack(volume.services) });
        if (new DataView(this.get(loc('BOOTED'), 4).buffer).getUint32(0) !== 1)
            throw Error('Terminal system volume failed to boot');
    }
    compilerReport(assembly = false) {
        const v = new DataView(this.get(reportTo, 16).buffer);
        const n = v.getUint32(0);
        if (n === 1)
            throw Error('File exceeds two segments');
        if (n === 2)
            throw Error('Invalid compiler output');
        if (n > 0 && n <= 180)
            throw Error(text.decode(this.get(reportTo + 16, n)).trim());
        if (assembly) {
            if (v.getUint32(8) !== 2936 || new DataView(this.get(229372, 4).buffer).getUint32(0) !== 2936)
                throw Error('MINPERM was not staged');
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
            if (new DataView(this.get(staging - 4, 4).buffer).getUint32(0) !== 1)
                throw Error(output || 'SYSGEN failed');
            const bytes = this.get(staging, volumeSize);
            let raw = '';
            for (let i = 0; i < bytes.length; i += 32768)
                raw += String.fromCharCode(...bytes.subarray(i, i + 32768));
            return btoa(raw);
        }
        finally {
            this.forgetCommands();
        }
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
        return {
            message,
            changed,
            install: status === 11,
            edit: status === 2,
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
        return this.exchangeBlock(m).getUint32(param);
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
