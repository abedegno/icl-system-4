import { Machine } from './machine.js?v=72ccbd984772';
import { integerBlock } from './imp-integers.js?v=b9195aa338e6';
export const programStart = 3000;
function check(ok) {
    if (!ok)
        throw Error('Invalid compiler or runtime state');
}
function equal(a, b) {
    if (a !== b)
        throw Error('Unexpected machine state ' + a + ' (expected ' + b + ')');
}
export function createImp(compiler, perm, matcher) {
    const parser = new Machine(matcher);
    const addressOf = (name) => {
        const address = perm.symbols.get(name);
        if (address === undefined)
            throw Error('Missing MINPERM symbol ' + name);
        return address;
    };
    function recognise(input, alternatives) {
        const keyword = input.replace(/\s/g, '').toUpperCase();
        if (!/^%[A-Z]+$/.test(keyword) || keyword.length > 100)
            throw Error('Expected IMP keyword');
        parser.memory.fill(0, 3700, 3900);
        parser.memory.set([...keyword.slice(1)].map((c) => c.charCodeAt(0) | 128), 3700);
        parser.regs[6] = 3700;
        parser.regs[7] = -2118;
        parser.regs[15] = 4094;
        for (const alt of alternatives) {
            parser.regs[1] = alt * 2;
            parser.pc = 3900;
            for (let i = 0; i < 6 && parser.pc !== 4094; i++) {
                if (parser.pc === matcher.symbols.get('MISS'))
                    throw Error('Grammar mismatch ' + input);
                parser.step();
            }
            equal(parser.pc, 4094);
        }
        if (parser.regs[6] !== 3700 + keyword.length - 1)
            throw Error('Trailing keyword text ' + input);
    }
    function compile(source) {
        const before = parser.steps;
        const c = new Machine(compiler), d = new DataView(c.memory.buffer), sym = (n) => {
            const address = compiler.symbols.get(n);
            if (address === undefined)
                throw Error('Missing compiler symbol ' + n);
            return address;
        };
        const set = (n, v) => d.setInt32(sym(n), v), get = (n) => d.getInt32(sym(n));
        const bytes = [];
        function flush() {
            const size = get('PPCURR');
            check(size >= 0 && size <= 258);
            bytes.push(...c.memory.slice(sym('CODE'), sym('CODE') + size));
            equal(bytes.length, get('CA'));
            set('PPCURR', 0);
        }
        function invoke(name) {
            c.pc = sym(name);
            c.regs[13] = c.regs[14] = c.regs[15] = 4094;
            while (c.pc !== 4094) {
                if (c.steps > 250000)
                    throw Error('Compiler step limit');
                if (c.pc === sym('BADTEXT'))
                    throw Error('Unterminated text or more than 255 bytes');
                if (c.pc === sym('FLUSH')) {
                    flush();
                    c.pc = c.regs[10] & 0xffffff;
                    continue;
                }
                if (!compiler.instructions.includes(c.pc))
                    throw Error('Compiler PC ' + c.pc);
                c.step();
            }
        }
        // Host selects the alternatives for this single-block subset.
        const physical = source
            .trim()
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter((s) => s && !s.startsWith('!'));
        const lines = [];
        for (const line of physical) {
            if (/^%CONSTBYTEINTEGERARRAY\b/i.test(lines.at(-1) ?? '') && lines.at(-1).endsWith(','))
                lines[lines.length - 1] += line;
            else
                lines.push(line);
        }
        recognise(lines.shift() ?? '', [2744]);
        recognise(lines.pop() ?? '', [2706, 1594]);
        const statements = [{ offset: 0, text: '%begin' }];
        invoke('INIT');
        const block = integerBlock({
            recognise,
            invoke,
            set,
            position: () => get('CA'),
            ioVector: addressOf('UIOCPREF') + 4 - addressOf('USERGLA'),
            storage: addressOf('USERSTR') - addressOf('USERGLA'),
        });
        for (const line of lines) {
            statements.push({ offset: get('CA'), text: line });
            if (block.statement(line))
                continue;
            const quote = line.search(/['"]/);
            if (quote < 0)
                throw Error('Expected quoted text');
            recognise(line.slice(0, quote), [2605]);
            const arg = line.slice(quote);
            if (arg.length > 512 || /[^\x20-\x7e]/.test(arg))
                throw Error('Unsupported text ' + line);
            c.memory.fill(0, 2048, 2400);
            c.memory.fill(0, 3000, 3514);
            c.memory.set(Uint8Array.from(arg, (c) => c.charCodeAt(0)), 3000);
            set('I', arg.charCodeAt(0));
            set('Q', 3000);
            set('P', 0);
            set('R', 0);
            invoke('TEXTTEXT');
            if (!get('HIT') || get('Q') !== 3000 + arg.length)
                throw Error('Unexpected text after closing quote');
            invoke('PRINT');
        }
        block.finish();
        statements.push({ offset: get('CA'), text: '%endofprogram' });
        invoke('FINISH');
        flush();
        return {
            bytes: Uint8Array.from(bytes),
            statements,
            grammarSteps: parser.steps - before,
            steps: c.steps,
            slots: block.slots,
        };
    }
    function* run(bytes, stream = '', slots = new Map()) {
        let reads = 0, divisions = 0;
        const c = new Machine(perm), v = new DataView(c.memory.buffer), r = c.regs;
        const sym = addressOf, start = programStart, io = 4080;
        if (bytes.length > io - start)
            throw Error('Program too large for mapped memory');
        c.memory.set(bytes, start);
        c.pc = start;
        r[10] = start;
        r[11] = sym('WKSTART');
        r[13] = sym('USERGLA');
        const vector = sym('IOCPEP');
        v.setInt32(vector, sym('BASE'));
        v.setInt32(vector + 4, r[13]);
        v.setInt32(vector + 8, io);
        c.memory.copyWithin(sym('UIOCPREF') + 4, vector, vector + 12);
        let output = '', calls = 0;
        let loopTests = 0, backEdges = 0;
        while (c.steps < 100000) {
            const pc = c.pc;
            if (pc === sym('P23'))
                throw Error('Array subscript out of range');
            if (pc !== io)
                yield { cpu: c, output, reads, calls, loopTests, backEdges, divisions };
            if (pc >= start && c.memory[pc] === 0x1d)
                divisions++;
            const loop = pc >= start &&
                (c.memory[pc] === 0x87 || (c.memory[pc] === 0x47 && c.memory[pc + 1] === 0x70));
            if (loop)
                loopTests++;
            if (c.pc === io) {
                if (r[0] === 1) {
                    if (reads >= stream.length)
                        throw Error('End of input');
                    r[1] = stream.charCodeAt(reads++);
                    c.pc = r[15] & 0xffffff;
                    continue;
                }
                equal(r[0], 7);
                const at = r[1] & 0xffffff;
                check(at === sym('TIME') || (at >= start && at + c.memory[at] < start + bytes.length));
                if (output.length > 4096)
                    throw Error('Output limit');
                output += String.fromCharCode(...c.memory.subarray(at + 1, at + 1 + c.memory[at]));
                calls++;
                c.pc = r[15] & 0xffffff;
                continue;
            }
            if (c.pc === sym('P6')) {
                equal(r[15] & 0xffffff, start + bytes.length);
                c.step();
                equal(c.pc, sym('TOJCL'));
                const values = Object.fromEntries([...slots].map(([name, offset]) => [name, v.getInt32(sym('USERGLA') + offset)]));
                return {
                    cpu: c,
                    output,
                    calls,
                    steps: c.steps,
                    loopTests,
                    backEdges,
                    reads,
                    divisions,
                    values,
                };
            }
            if (c.done || c.pc === sym('TOJCL'))
                throw Error('Unexpected exit at ' + c.pc);
            c.step();
            if (loop && c.pc < pc)
                backEdges++;
        }
        throw Error('Runtime step limit');
    }
    function execute(bytes, stream = '', slots = new Map()) {
        const iterator = run(bytes, stream, slots);
        for (;;) {
            const frame = iterator.next();
            if (frame.done) {
                const { cpu, ...result } = frame.value;
                return result;
            }
        }
    }
    return { compile, run, execute, addressOf };
}
