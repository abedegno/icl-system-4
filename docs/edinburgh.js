// Standalone 4/75 laboratory. The host supplies the external service boundary.
import { Display42, fromReal, toReal } from './gt42.js?v=db46882a598a';
import { compileArchive, start } from './imp-self.js?v=f0c1713a5932';
import { base, gla, origin } from './imp-object.js?v=13a143d520dd';
export const hashes = {
    ai2log72: '0b814df86f459f5b88a85888b15eead75063075584e027fc02976f2709759081',
    lognam72: '9356fd4d264d819cb75e9e2d782bb54b8195fbcb498b698252939ca52eaf6918',
    oldlogos: 'e7a0138cadcaa9e2b1eab9e0a1ff9354127f1d4a34fdfb7d88ba260b44f0c87c',
    oldnames: '6848f604832800e1898c67592a16f5568ffa7439ee91ba18406e6e72fa83f068',
    pop2v11s: '983ad6e3a08b8dcedf78047c5c858f2d328534e17cb56434cdf89a6581b13d97',
    probe: '33983a4ca3176a2297041edcfb688dc397296b241bac01012825118f34410312',
};
export function required(mode) {
    if (mode === 'logo72')
        return ['ai2log72', 'lognam72'];
    if (mode === 'logo')
        return ['oldlogos', 'oldnames'];
    if (mode === 'probe')
        return ['pop2v11s', 'probe'];
    return ['pop2v11s'];
}
export const filename = (key) => 'ecmi05/' + (key === 'probe' ? 'pop2-probe.imp' : key + '.txt');
const decode = (bytes) => new TextDecoder('latin1').decode(bytes);
function compile(mode, source, probe) {
    if (mode === 'probe') {
        // A separate test build calls the original SAVE and EXECUTE. Never
        // substitute it for a failed startup or manufacture a POPSET dictionary.
        const insert = decode(source).indexOf('    STREAMMAX = STREAM0\nRESTART:');
        if (insert < 0)
            throw Error('Unknown POP2 initialisation sequence');
        if (!probe)
            throw Error('Missing diagnostic code');
        const copy = new Uint8Array(source.length + probe.length);
        copy.set(source.subarray(0, insert));
        copy.set(probe, insert);
        copy.set(source.subarray(insert), insert + probe.length);
        source = copy;
    }
    return compileArchive(source);
}
function load(object) {
    const exports = object.links.filter(x => x.kind === 11);
    const graphics = object.links.filter(x => x.kind === 15);
    const links = object.links.filter(x => x.kind !== 11 && x.kind !== 15);
    const services = new Map();
    for (const { kind, name } of links)
        if (kind === 12 && name !== 'I#PERM')
            services.set(name, 4000 + services.size * 4);
    // INDEX42 in 7.2 requires a larger private area below the stack.
    const { cpu, v } = start({ ...object, links }, 8388608, services, 65536);
    const display = new Display42();
    for (const ref of graphics)
        v.setUint32(gla + ref.offset, display.bind(v, ref.name, 0x5300 + ref.offset));
    // The external entry POP2 begins at offset zero. Resolve EVENT to its
    // own Usercode definition in this object, including the call to P20.
    for (const entry of exports) {
        for (const ref of links.filter(l => l.kind === 12 && l.name === entry.name)) {
            v.setUint32(gla + ref.offset, origin);
            v.setUint32(gla + ref.offset + 8, origin + entry.offset);
        }
    }
    cpu.regs[15] = 40; // Return from an external command to the standalone stop.
    const traps = new Map([...services].map(([name, at]) => [base + at, name]));
    return { cpu, v, traps, display };
}
// The two LOGO dictionaries use IMP quoted strings (including doubled apostrophes and
// embedded newlines), one short real, then byte or short integer fields.
function namesFile(bytes) {
    let text = decode(bytes);
    function take(pattern) {
        const match = pattern.exec(text);
        if (!match)
            throw Error('Unexpected dictionary field near ' + text.slice(0, 32));
        text = text.slice(match[0].length);
        return match[1];
    }
    return {
        string() { return take(/^\s*'((?:''|[^'])*)'/).replaceAll("''", "'"); },
        number(v, ref) {
            const token = take(/^\s*([0-9.]+)/);
            const at = ref & 0xffffff;
            if (token === '0.9' && ref >>> 24 === 2)
                v.setUint32(at, 0x40e66666);
            else if (ref >>> 24 === 17 && Number(token) <= 32767)
                v.setInt16(at, Number(token));
            else if (ref >>> 24 === 9 && Number(token) <= 255)
                v.setUint8(at, Number(token));
            else
                throw Error('Unsupported numeric field in LOGO dictionary');
        },
        close() { if (text.trim())
            throw Error('Incomplete dictionary read'); },
    };
}
export function runEdinburgh(mode, files, popset) {
    if (!['logo', 'logo72', 'pop2', 'probe'].includes(mode))
        throw Error('Expected logo, logo72, pop2 or probe');
    // A test stream only. No part of POPSET11 is known to have survived.
    // K = newline terminates each direct value. R adds the cell address.
    if (mode === 'probe')
        popset = new TextEncoder().encode('NIL!0R\n+_96000001\n*_98000001\n');
    const [source] = required(mode);
    const object = compile(mode, files[source], files.probe);
    const { cpu, v, traps, display } = load(object);
    const r = cpu.regs, m = cpu.memory;
    const dictionary = mode === 'logo72' ? 'LOGNAM72' : 'OLDNAMES';
    const data = files.oldnames ?? files.lognam72;
    const names = data && namesFile(data);
    const channels = new Map();
    const calls = new Set();
    let stream = 0, position = 0, terminal = '', prompt = '', ended = false;
    const cursor = 6000000;
    function string(at) {
        at &= 0xffffff;
        return decode(m.subarray(at + 1, at + 1 + m[at]));
    }
    function put(at, s) {
        if (s.length > at >>> 24)
            throw Error('String field overflow');
        at &= 0xffffff;
        m[at] = s.length;
        m.set(new TextEncoder().encode(s), at + 1);
    }
    function run(line = '') {
        if (ended)
            throw Error('Session ended');
        if (/[^\x00-\x7f]/.test(line))
            throw Error('Expected ASCII input');
        terminal += line;
        let output = '';
        const limit = cpu.steps + 5000000;
        function drain() {
            const end = v.getUint32(3400);
            if (end < cursor || end > 6004096)
                throw Error('Invalid MINPERM output extent');
            output += decode(m.subarray(cursor, end));
            v.setUint32(3400, cursor);
        }
        function result(status) {
            drain();
            ended = status !== 'input';
            return { status, output, prompt, steps: cpu.steps };
        }
        while (!cpu.done) {
            if (cpu.steps >= limit)
                throw Error('Instruction limit');
            const name = traps.get(cpu.pc);
            if (!name) {
                if (cpu.pc === base + 1500)
                    throw Error('Unsupported PERM call');
                cpu.step();
                continue;
            }
            drain();
            calls.add(name);
            const f = r[11], ret = r[15] & 0xffffff;
            const arg = (i) => v.getInt32(f + 64 + i * 4);
            const a = arg(0), b = arg(1);
            const parameter = () => string(f + 64);
            switch (name) {
                case 'S#IOCP':
                    if (a === 8)
                        stream = b;
                    else if (a === 5 || a === 3)
                        output += String.fromCharCode(b & 255);
                    else if (a === 7)
                        output += string(b);
                    else if ([1, 2, 4, 18].includes(a)) {
                        const consume = a === 1 || a === 4;
                        if (stream === 15 && channels.get('ST15') === 'ECMI05.POPSET11') {
                            if (!popset)
                                return result('missing POPSET11');
                            // One EM end marker. ITEMISE maps ISO 25 to SYMEND.
                            if (position > popset.length)
                                throw Error('POPSET11 exhausted');
                            r[1] = position === popset.length ? 25 : popset[position];
                            if (consume)
                                position++;
                        }
                        else if (stream === 0) {
                            if (!terminal.length)
                                return result('input');
                            r[1] = terminal.charCodeAt(0);
                            if (consume)
                                terminal = terminal.slice(1);
                        }
                        else
                            throw Error('Unsupported input stream ' + stream);
                    }
                    else
                        throw Error('Unsupported IOCP ' + a);
                    break;
                case 'TESTINT':
                    r[1] = 0;
                    break; // standalone console has no pending interrupt
                case 'PROMPT':
                    prompt = parameter();
                    break;
                case 'DEFINE': {
                    const [ch, file] = parameter().split(',');
                    channels.set(ch, file);
                    break;
                }
                case 'CLEAR':
                    channels.delete(parameter());
                    break;
                case 'CLOSESTR':
                    if (a !== 2 || !names)
                        throw Error('Unsupported stream close');
                    names.close();
                    break;
                case 'S#READ':
                case 'READSTRI':
                    if (!names || stream !== 2 || channels.get('ST02') !== 'ECMI05.' + dictionary)
                        throw Error('Expected ' + dictionary + ' on stream 2');
                    if (name === 'S#READ')
                        names.number(v, a);
                    else
                        put(a, names.string());
                    break;
                case 'S#OUTFIL':
                    if (parameter() !== 'POPTEMP' || arg(4) !== -262144 || arg(5) !== 262144)
                        throw Error('Unexpected POP2 work file');
                    v.setUint32(arg(7), 0x400000);
                    v.setUint32(arg(8), 0);
                    break;
                case 'NEWSMFIL':
                    if (!['AI2LGSTK,376831', 'LOGOSTK,376831'].includes(parameter()))
                        throw Error('Unsupported work file');
                    break;
                case 'SMADDR': {
                    const file = channels.get('SM0' + a);
                    const stack = file === 'AI2LGSTK' || file === 'LOGOSTK';
                    if (!stack && file !== 'LOGODIR' && file !== 'LOGOFILE')
                        throw Error('Unsupported mapped file');
                    r[1] = stack ? 0x400000 : 0x480000;
                    v.setUint32(b, stack ? 376831 : 4096);
                    break;
                }
                case 'S#COMREG':
                    if (a !== 16)
                        throw Error('Unsupported COMREG ' + a);
                    r[1] = 0x5000;
                    v.setUint32(0x5000, 0x5100);
                    m.set(new TextEncoder().encode('ECMI05'), 0x5100);
                    break;
                // Fixed clock, empty directory and no asynchronous interrupts.
                case 'PERMITFI':
                    if (parameter() !== 'LOGODIR,ECMI05,8')
                        throw Error('Unsupported file permission');
                    break;
                case 'S#SIGNAL':
                    if (a !== 0)
                        throw Error('Unsupported recovery request');
                    v.setInt32(arg(3), 0);
                    break;
                case 'S#SVC':
                    if (v.getUint16(a) !== 215)
                        throw Error('Unsupported Director request');
                    break;
                case 'TIME':
                    r[1] = 0x5200;
                    put(0x08005200, '00.00.00');
                    break;
                case 'CPUTIME':
                    cpu.fp[1] = 0n;
                    break;
                case 'S#FINFO': {
                    const file = parameter();
                    if (file !== 'NOFILE' && file !== 'ECMI50.GT42')
                        throw Error('Unsupported claim ' + file);
                    m.fill(0, arg(5), arg(5) + 36);
                    v.setInt32(arg(6), file === 'NOFILE' ? 1 : 0);
                    break;
                }
                case 'LOAD42':
                    if (parameter() !== 'ECMI05.EXEC26')
                        throw Error('Unknown GT42 executive');
                    display.active = true;
                    break;
                case 'SET42':
                case 'MODE42':
                case 'LBR':
                case 'RBR': break;
                case 'CLEAR42':
                    display.clear();
                    break;
                case 'VECORPOI':
                    display.vector(a, b, arg(2), arg(3));
                    break;
                case 'CH3':
                    display.word(a);
                    break;
                case 'S#INT':
                case 'S#INTPT':
                case 'S#FRACPT':
                case 'I#SIN':
                case 'I#COS':
                case 'I#SQRT': {
                    const x = fromReal(v.getBigUint64(f + 64));
                    if (name === 'S#INT')
                        r[1] = Math.sign(x) * Math.floor(Math.abs(x) + 0.5);
                    else if (name === 'S#INTPT')
                        r[1] = Math.trunc(x);
                    else if (name === 'S#FRACPT')
                        cpu.fp[1] = toReal(x - Math.trunc(x));
                    else
                        cpu.fp[1] = toReal(name === 'I#SIN' ? Math.sin(x) : name === 'I#COS' ? Math.cos(x) : Math.sqrt(x));
                    break;
                }
                default: throw Error('Unimplemented external ' + name);
            }
            for (let i = 7; i <= 14; i++)
                r[i] = v.getInt32(f + 4 * i);
            cpu.pc = ret;
        }
        return result('returned');
    }
    return { run, display, calls, statements: object.count, sizes: object.sizes };
}
