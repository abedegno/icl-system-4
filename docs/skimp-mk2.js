import { fileRequests } from './skimp-fdp.js?v=1dd1cd9c756b';
import { readInteger } from './skimp-read.js?v=956155e7f274';
import { compileArchive, start } from './imp-self.js?v=b69fc7c8c63c';
import { base, gla, origin, linkObject } from './imp-object.js?v=2d85f2095a6c';
import { installResolution } from './imp-resolution.js?v=830fa25e0ee2';
import { systemCode } from './system-code.js?v=c07930373879';
import { assemble } from './usercode.js?v=bed5334e4773';
import { drainOutput } from './emas-stream.js?v=537daa8bebbd';
const support = 524288, stack = 131072, source = 3000000, grammar = 3100000;
const listing = 4000000, phrases = 4100000, capacity = 65536;
const aiStack = 262144, data = 3200000, terminal = 5000000;
const services = new Map([
    ['OPENINPU', 'OPEN'], ['S#READ', 'NUMBER'], ['S#IOCP', 'IOCP'], ['DEFINE', 'DEFINE'], ['SETMARGI', 'MARGINS'], ['CLOSESTR', 'CLOSE'],
]);
// A fixed four-file job. DEFINE checks the counted names installed by the
// loader. Only the sequence of operations used by SKIMPAS and SKIMPAI is supported.
// Preserve quotes in the input decks. June 1974 symbol reconstruction would
// consume them as erase characters, destroying the Mk II keyword dictionary.
const library = systemCode('mk2Library', ` USING 0,12
BACK LM 7,14,28(11)
 BR 15
FAIL SVC 255
EOF SVC 255
DEFINE CLI 72(11),49
 BE DEF1
 CLI 72(11),50
 BE DEF2
 CLI 72(11),51
 BE DEF3
 CLC 64(18,11),NAME4
 BNE FAIL
 MVI D4,1
 B BACK
DEF1 LA 7,NAME1
 LA 8,64(11)
 SR 9,9
 IC 9,0(7)
 LA 9,1(9)
CMPNAME CLC 0(1,7),0(8)
 BNE FAIL
 LA 7,1(7)
 LA 8,1(8)
 BCT 9,CMPNAME
 MVI D1,1
 CLI PAGED,1
 BE PIN
 B BACK
DEF2 CLC 64(13,11),NAME2
 BNE FAIL
 MVI D2,1
 B BACK
DEF3 CLC 64(17,11),NAME3
 BNE FAIL
 MVI D3,1
 B BACK
NAME1 DS 18C
NAME2 DS 13C
NAME3 DS 17C
NAME4 DS 18C
D1 DS C
D2 DS C
D3 DS C
D4 DS C
CURIN DS C
CUROUT DS C
SRC DC F'${source}'
SRCEND DS F
GRAM DC F'${grammar}'
GRAMEND DS F
STARTG DC F'${grammar}'
BEGIN DC F'6000000'
OUT DC F'${listing}'
 DC F'${listing + capacity}'
PSL DC F'${phrases}'
 DC F'${phrases + capacity}'
OUTM DC F'1'
 DC F'80'
CLOSE CLI 67(11),3
 BNE FAIL
 CLI CURIN,0
 BNE FAIL
 MVC GRAM(4),STARTG
 B BACK
MARGINS CLI 67(11),2
 BNE FAIL
 CLI CUROUT,2
 BNE FAIL
 MVC OUTM(8),68(11)
 B BACK
IOCP CLI 67(11),8
 BE INPUT
 CLI 67(11),9
 BE OUTPUT
 CLI 67(11),1
 BE GETCHAR
 CLI 67(11),2
 BE GETCHAR
 CLI 67(11),7
 BE STRING
 CLI 67(11),3
 BE SYMBOL
 CLI 67(11),5
 BNE FAIL
SYMBOL L 8,3400
 C 8,3404
 BNL FAIL
 MVC 0(1,8),71(11)
 LA 8,1(8)
 ST 8,3400
 B BACK
STRING L 7,68(11)
 SR 9,9
 IC 9,0(7)
 L 8,3400
 LTR 9,9
 BZ BACK
LOOP C 8,3404
 BNL FAIL
 MVC 0(1,8),1(7)
 LA 8,1(8)
 LA 7,1(7)
 BCT 9,LOOP
 ST 8,3400
 B BACK
INPUT MVC CURIN(1),71(11)
 CLI PHASE,2
 BNE NORMAL
 CLI CURIN,1
 BE BACK
 CLI CURIN,2
 BNE FAIL
 CLI OPENED,1
 BNE FAIL
 B BACK
NORMAL EQU *
 CLI CURIN,0
 BE BACK
 CLI CURIN,1
 BNE IGRAM
 CLI D1,1
 BNE FAIL
 B BACK
IGRAM CLI CURIN,3
 BNE FAIL
 CLI D3,1
 BNE FAIL
 B BACK
GETCHAR LA 7,OBJ
 CLI CURIN,2
 BE TAKE
 LA 7,POS
 CLI PHASE,2
 BNE DEFAULT
 CLI CURIN,1
 BNE FAIL
 B TAKE
DEFAULT LA 7,SRC
 CLI CURIN,1
 BE TAKE
 CLI CURIN,3
 BNE FAIL
 LA 7,GRAM
TAKE L 8,0(7)
 C 8,4(7)
 BNL EOF
 SR 1,1
 IC 1,0(8)
 CLI 67(11),2
 BE BACK
 LA 8,1(8)
 ST 8,0(7)
 B BACK
OUTPUT CLI PHASE,2
 BNE COMPILER
 CLI 71(11),1
 BNE FAIL
 MVI CUROUT,1
 B BACK
COMPILER CLI CUROUT,0
 BE SWITCH
 CLI CUROUT,4
 BNE FAIL
 LA 7,PSL
 BAL 14,DRAIN
SWITCH MVC 3400(4),BEGIN
 MVC CUROUT(1),71(11)
 CLI CUROUT,2
 BNE OGRAM
 CLI D2,1
 BNE FAIL
 B BACK
OGRAM CLI CUROUT,4
 BNE FAIL
 CLI D4,1
 BNE FAIL
 B BACK
* SKIMPAI lines 28-30 and 114. Read OUT.lis on 2, then select 1
* for program data. The first job's stream 1 was the source deck.
OPEN CLI PHASE,2
 BNE FAIL
 CLI 67(11),2
 BNE FAIL
 CLC 68(8,11),FNAME
 BNE FAIL
 MVI OPENED,1
 CLI PAGED,2
 BE PIN
 B BACK
FNAME DC X'074F55542E6C6973'
OPENED DS C
PHASE DS C
AIREGS DS 4F
ENTRY DS F
CONSOLE DC F'${terminal}'
 DC F'${terminal + capacity}'
OBJ DC F'${listing}'
OBJEND DS F
WHICH DC F'0'
POS DC F'${data}'
ENDIN DS F
NUMBER CLI PHASE,2
 BNE FAIL
 CLI CURIN,1
 BNE FAIL
${readInteger('EOF')}
EXIT CLI PAGED,0
 BNE PEXIT
 CLI PHASE,2
 BE DONE
 CLI CUROUT,2
 BNE FAIL
 LA 7,OUT
 BAL 14,DRAIN
 CLI PHASE,1
 BNE DONE
 MVC OBJEND(4),OUT
 MVI PHASE,2
 MVC 3400(8),CONSOLE
 L 14,ENTRY
 LA 15,40
 LM 10,13,AIREGS
 BR 14
DONE B 40
${drainOutput}
* Map the selected S-file directly. Its count includes the type byte.
PIN MVC REQ+4(9),KEY
 MVI REQ+3,7
 BAL 3,FDP
 L 8,VIEW
 CLI 4(8),83
 BNE FAIL
 L 9,0(8)
 A 9,FOUR
 AR 9,8
 LA 8,5(8)
 CLI PAGED,2
 BE PAI
 STM 8,9,SRC
 B BACK
PAI STM 8,9,OBJ
 B BACK
* Director disconnect, then publish the compiler output via mode 3.
PEXIT MVI REQ+3,2
 BAL 3,FDP
 CLI PAGED,2
 BE DONE
 CLI CUROUT,2
 BNE FAIL
 MVC REQ+4(9),OUTKEY
 MVI REQ+3,162
 MVI REQ+27,16
 BAL 3,FDP
 MVI REQ+3,1
 MVI REQ+27,3
 XC VIEW(4),VIEW
 BAL 3,FDP
 L 8,VIEW
 MVC 0(16,8),HEADER
 LA 9,16(8)
 ST 9,OUT
 A 8,HEADER+8
 ST 8,OUT+4
 LA 7,OUT
 BAL 14,DRAIN
 L 8,VIEW
 L 9,OUT
 SR 9,8
 ST 9,0(8)
 MVI REQ+3,2
 BAL 3,FDP
 MVC 3400(4),BEGIN
 B DONE
KEY DS 9C
OUTKEY DC X'064D4B324F55540000'
${fileRequests}`);
function link(modules, entry = 'SKIMP') {
    const symbols = new Map();
    const externals = new Map();
    for (const [name, label] of services) {
        symbols.set(name, { kind: 11, address: support, data: gla, entry: support + library.symbols.get(label) });
    }
    for (const { code, data, sections, links } of modules) {
        const size = sections[1].length + sections[4].length;
        if (size > 12288 || sections[0].length + sections[3].length > 65536)
            throw Error('Mk II module exceeds its slot');
        for (const { kind, offset, name, extra } of links) {
            if (kind !== 11 && kind !== 14)
                continue;
            if (symbols.has(name) || offset < 0 ||
                (kind === 11 ? offset >= sections[0].length : offset + (extra ?? 4) > size))
                throw Error('Invalid definition ' + name);
            symbols.set(name, { kind, address: code, data, entry: (kind === 11 ? code : data) + offset, size: extra });
        }
    }
    for (const [name, def] of symbols)
        if (def.kind === 11)
            externals.set(name, 0);
    // The existing single-object loader handles local relocation and I#PERM.
    const local = modules.map(o => ({ ...o, links: o.links.filter(l => ![11, 14, 15].includes(l.kind)) }));
    const { cpu, v } = start(local[0], 8388608, externals, stack);
    for (const o of local.slice(1))
        linkObject(cpu, o, externals, stack, o.code, o.data);
    for (const o of modules) {
        for (const { kind, offset, name, extra } of o.links) {
            if ((kind !== 12 && kind !== 15) || name === 'I#PERM')
                continue;
            const def = symbols.get(name);
            const at = o.data + offset;
            if (!def || def.kind !== kind - 1 || offset < 0 || offset + (kind === 12 ? 12 : 4) > o.sections[1].length)
                throw Error('Invalid reference ' + name);
            if (kind === 15) {
                if (extra !== def.size)
                    throw Error('Incompatible data size ' + name);
                // The two array addresses differ by the lower bound times element size.
                v.setUint32(at, def.entry + v.getInt32(at));
            }
            else {
                v.setUint32(at, def.address);
                v.setUint32(at + 4, def.data);
                v.setUint32(at + 8, def.entry);
            }
        }
    }
    const command = symbols.get(entry);
    if (command?.kind !== 11)
        throw Error('Missing entry ' + entry);
    cpu.pc = command.entry;
    cpu.regs[10] = command.address;
    cpu.regs[13] = command.data;
    cpu.regs[15] = 40;
    return { cpu, v, ai: symbols.get('SKIMPAI') };
}
// Mechanical IMP77 -> IMP 9/18 source conventions for the 30 Oct 1979
// listing. Keep multi-line string constants intact when folding case.
export function skimpai918(original) {
    return original
        .replace(/%for (.*) %cycle/g, '%cycle $1')
        .replace('%repeat %until bn=0', '  %if bn=0 %then %exit\n    %repeat')
        .replace(/16_([A-F0-9]+)/g, "X'$1'")
        .replace(/2_([01]+)/g, (_, bits) => String(parseInt(bits, 2)))
        .replace(/\\{1,2}(?=s\(efad\))/g, '**')
        .replace('  open input', '  %externalroutinespec open input(%integer stream,%string(63) filename)\n  open input')
        .replace('%endofprogram', '%end\n%endoffile')
        .replace(/"[^"]*"|[a-z]+/g, word => word.startsWith('"') ? word : word.toUpperCase());
}
function setup(m, v, name) {
    const at = (key) => support + library.symbols.get(key);
    m.set(library.bytes, support);
    const counted = (a, s) => m.set([s.length, ...new TextEncoder().encode(s)], a);
    [name, 'OUT', 'SKIMPPS', 'SKIMPPSL'].forEach((file, i) => counted(at('NAME' + (i + 1)), 'STREAM0' + (i + 1) + ',' + file));
    v.setUint32(3404, 6000000 + capacity);
    v.setUint32(base + 24, 0x47f00000 + 3800);
    v.setUint32(3796, support);
    m.set(assemble(' L 12,3796\n BC 15,' + library.symbols.get('EXIT') + '(12)').bytes, 3800);
    return { m, at, counted };
}
// Build one activity only. The terminal mounts the selected input and
// reserves the compiler output before the login enters the paged image.
export function mk2Activity(files, high, agency, name, ps, input, trace = false, options = '') {
    const interpret = input !== undefined;
    if (!/^[A-Z0-9]{1,8}$/.test(name))
        throw Error('Invalid Mk II file name');
    if (files.length !== (interpret ? 1 : 5) || ps.length > 4096 || (input?.length ?? 0) > 4096)
        throw Error('Invalid Mk II job');
    const modules = files.map((file, i) => ({
        ...compileArchive(interpret ? new TextEncoder().encode(skimpai918(new TextDecoder().decode(file))) : file),
        code: origin + i * 65536, data: gla + i * 12288,
    }));
    const { cpu, v } = link(modules, interpret ? 'SKIMPAI' : 'SKIMP');
    if (cpu.pc !== origin)
        throw Error('Unexpected Mk II entry offset');
    const { m, at, counted } = setup(cpu.memory, v, interpret ? 'OUT' : name);
    // P28/P29 from the same assembled MINPERM used by the login's IMPI.
    if (!high[112] || !high[116])
        throw Error('Missing MINPERM string resolution');
    m.set(high.subarray(112, 120), base + 112);
    m.set(high.subarray(944, 1320), base + 944);
    m[at('PAGED')] = interpret ? 2 : 1;
    v.setUint32(at('AGENT'), agency);
    counted(at('KEY'), name);
    v.setUint32(40, 0x0afd0a02);
    if (interpret) {
        counted(stack + 64, trace ? '/TR OUT' : 'OUT');
        m[at('PHASE')] = 2;
        m.set(new TextEncoder().encode(input), data);
        v.setUint32(at('ENDIN'), data + input.length);
    }
    else {
        const arg = name + ',OUT' + options;
        if (arg.length > 63)
            throw Error('Mk II argument too long');
        counted(stack + 64, arg);
        m.set(ps, grammar);
        v.setUint32(at('GRAMEND'), grammar + ps.length);
    }
    return m;
}
export function buildMk2(files, asss, minperm, interpreter) {
    if (files.length !== 5)
        throw Error('Expected SKIMPAS through SKIMPES');
    const modules = files.map((file, i) => ({
        ...compileArchive(file), code: origin + i * 65536, data: gla + i * 12288,
    }));
    const aiModule = interpreter && {
        ...compileArchive(new TextEncoder().encode(skimpai918(interpreter))),
        code: origin + 5 * 65536, data: gla + 5 * 12288,
    };
    return (name, deck, ps, options = '', input, trace = false) => {
        const arg = name + ',OUT' + (options ? ',' + options : '');
        if (!/^[A-Z]{4,5}$/.test(name) || arg.length > 63 || /[^A-Z,]/.test(options))
            throw Error('Expected four- or five-letter deck name and upper-case options');
        const { cpu, v, ai } = link(input !== undefined && aiModule ? [...modules, aiModule] : modules);
        const { m, at, counted } = setup(cpu.memory, v, name);
        installResolution(m.subarray(base, base + 4096), asss, minperm);
        counted(stack + 64, arg);
        if (input !== undefined) {
            if (!ai || ai.kind !== 11)
                throw Error('Missing SKIMPAI entry');
            if (input.length > 4096 || /[^ -~\n]/.test(input))
                throw Error('Invalid SKIMPAI data');
            counted(aiStack + 64, trace ? '/TR OUT' : 'OUT');
            m[at('PHASE')] = 1;
            [ai.address, aiStack, base, ai.data].forEach((value, i) => v.setUint32(at('AIREGS') + i * 4, value));
            v.setUint32(at('ENTRY'), ai.entry);
            m.set(new TextEncoder().encode(input), data);
            v.setUint32(at('ENDIN'), data + input.length);
        }
        for (const [addr, text, end] of [[source, deck, 'SRCEND'], [grammar, ps, 'GRAMEND']]) {
            if (text.length > capacity || /[^\x20-\x7e\n]/.test(text))
                throw Error('Invalid Mk II input');
            m.set(new TextEncoder().encode(text), addr);
            v.setUint32(at(end), addr + text.length);
        }
        const fail = at('FAIL'), eof = at('EOF');
        while (!cpu.done) {
            if (cpu.pc === eof)
                throw Error('Unexpected EOF on stream ' + m[at('CURIN')]);
            if (cpu.pc === fail)
                throw Error('Unsupported Mk II stream operation ' + v.getUint32(cpu.regs[11] + 64));
            if (cpu.steps >= 10000000)
                throw Error('Mk II step limit');
            cpu.step();
        }
        const read = (addr, end) => new TextDecoder().decode(m.subarray(addr, v.getUint32(at(end))));
        const output = ai ? new TextDecoder().decode(m.subarray(terminal, v.getUint32(3400))) : '';
        return { output, listing: read(listing, 'OUT'), phrases: read(phrases, 'PSL'), steps: cpu.steps };
    };
}
export const examples = new Map([
    ['TESTL', 'LEX,ANAL'], ['TESTE', 'EXPR'], ['TESTT', 'TAGS'], ['HANOI', ''],
]);
export function objectRecords(text) {
    return text.split('\n').filter(line => /^ *\d+\$/.test(line)).map(line => line.replaceAll(' ', ''));
}
