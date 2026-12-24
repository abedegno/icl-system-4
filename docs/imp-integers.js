export function integerBlock({ recognise, invoke, set, position, storage, ioVector }) {
    const arrays = new Map();
    const slots = new Map();
    const initialised = new Set();
    const loops = [];
    let started = false;
    function word(i) {
        if (i >= 100)
            throw Error('USERSTR exhausted');
        return storage + i * 4;
    }
    function slot(name) {
        const address = slots.get(name);
        if (address === undefined)
            throw Error('Undeclared integer ' + name);
        return address;
    }
    function instruction(op, a, b, base = 0, disp = 0) {
        if (disp < 0 || disp > 4095)
            throw Error('Displacement out of range');
        set('OPCODE', op);
        set('R1', a);
        set('R2', b);
        set('B', base);
        set('D', disp);
        invoke(op < 64 ? 'PRR' : 'PRX');
    }
    const load = (r, d) => instruction(0x58, r, 0, 13, d);
    const store = (r, d) => instruction(0x50, r, 0, 13, d);
    function constant(r, n) {
        if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647)
            throw Error('Integer out of range');
        if (Math.abs(n) <= 4095) {
            instruction(0x41, r, 0, 0, Math.abs(n));
            if (n < 0)
                instruction(0x13, r, r);
            return;
        }
        // Construct larger constants without relying on the 24-bit address mask.
        instruction(0x41, r, 0, 0, n >>> 24);
        for (const shift of [12, 0]) {
            instruction(0x89, r, 0, 0, 12);
            instruction(0x41, 4, 0, 0, (n >>> shift) & 4095);
            instruction(0x16, r, 4);
        }
    }
    // Each subexpression leaves its result in R1. Spill left operands in USERSTR.
    function expression(source) {
        const tokens = source.match(/[A-Z][A-Z0-9]*|\d+|\/\/|\S/g) ?? [];
        let i = 0;
        function parse(min, depth) {
            const atom = tokens[i++];
            if (!atom)
                throw Error('Missing operand');
            if (atom === '(') {
                parse(0, depth);
                if (tokens[i++] !== ')')
                    throw Error('Expected closing parenthesis');
            }
            else if (atom === '-' || atom === '+') {
                if (/^\d+$/.test(tokens[i]))
                    constant(1, Number(atom + tokens[i++]));
                else {
                    parse(3, depth);
                    if (atom === '-')
                        instruction(0x13, 1, 1);
                }
            }
            else if (/^\d+$/.test(atom))
                constant(1, Number(atom));
            else if (arrays.has(atom)) {
                const { offset, last } = arrays.get(atom);
                if (tokens[i++] !== '(')
                    throw Error('Expected array subscript');
                parse(0, depth);
                if (tokens[i++] !== ')')
                    throw Error('Expected closing parenthesis');
                // Unsigned bounds check via two signed comparisons. P23 is the 1D subscript fault entry.
                instruction(0x12, 1, 1);
                instruction(0x47, 4, 0, 12, 23 * 4);
                constant(2, last);
                instruction(0x19, 1, 2);
                instruction(0x47, 2, 0, 12, 23 * 4);
                instruction(0x1b, 2, 2);
                instruction(0x43, 2, 1, 10, offset);
                instruction(0x18, 1, 2);
            }
            else {
                const address = slot(atom);
                if (!initialised.has(atom))
                    throw Error('Uninitialised integer ' + atom);
                load(1, address);
            }
            while (i < tokens.length) {
                const op = tokens[i];
                const prec = op === '*' || op === '//' ? 2 : op === '+' || op === '-' ? 1 : -1;
                if (prec < min)
                    break;
                i++;
                const temp = word(slots.size + depth);
                store(1, temp);
                parse(prec + 1, depth + 1);
                instruction(0x18, 2, 1);
                load(1, temp);
                if (op === '*')
                    instruction(0x1c, 0, 2);
                else if (op === '//') {
                    // Release 9/18 SW(20). Sign extend R0 into the dividend pair R0:R1.
                    instruction(0x18, 0, 1);
                    instruction(0x8e, 0, 0, 0, 32);
                    instruction(0x1d, 0, 2);
                }
                else
                    instruction(op === '+' ? 0x1a : 0x1b, 1, 2);
            }
        }
        parse(0, 0);
        if (i !== tokens.length)
            throw Error('Unexpected token ' + tokens[i]);
    }
    function statement(raw) {
        const line = raw.toUpperCase();
        const array = /^%CONSTBYTEINTEGERARRAY\s+([A-Z][A-Z0-9]*)\(0:(\d+)\)\s*=\s*(.+)$/i.exec(raw);
        if (array) {
            const name = array[1].toUpperCase(), last = Number(array[2]);
            if (started || slots.has(name) || arrays.has(name) || last > 1023)
                throw Error('Invalid array ' + name);
            const data = [];
            for (const item of array[3].split(',')) {
                const m = /^(?:'(.)'|(\d+))(?:\((\d+)\))?$/.exec(item.trim());
                if (!m)
                    throw Error('Invalid byte constant ' + item);
                const value = m[1] ? m[1].charCodeAt(0) : Number(m[2]), count = Number(m[3] ?? 1);
                if (value > 255 || count < 1 || count > last + 1 - data.length)
                    throw Error('Invalid byte array data');
                for (let n = 0; n < count; n++)
                    data.push(value);
            }
            if (data.length !== last + 1)
                throw Error('Wrong array length');
            if (data.length % 2)
                data.push(0);
            const offset = position() + 4;
            arrays.set(name, { offset, last });
            instruction(0x47, 15, 0, 10, offset + data.length);
            for (let j = 0; j < data.length; j += 2) {
                set('HALFWORD', data[j] * 256 + data[j + 1]);
                invoke('PLANT');
            }
            return true;
        }
        const decl = /^(%INTEGER)\s+(.+)$/.exec(line);
        if (decl) {
            recognise(decl[1], [1441]);
            if (started)
                throw Error('Declaration after executable statement');
            for (const item of decl[2].split(',')) {
                const name = item.trim();
                if (!/^[A-Z][A-Z0-9]*$/.test(name) || slots.has(name) || arrays.has(name))
                    throw Error('Invalid or duplicate integer ' + name);
                slots.set(name, word(slots.size));
            }
            return true;
        }
        started = true;
        const cycle = /^(%CYCLE)\s+([A-Z][A-Z0-9]*)\s*=\s*([+-]?\d+)\s*,\s*([+-]?\d+)\s*,\s*([+-]?\d+)$/.exec(line);
        if (cycle) {
            recognise(cycle[1], [2649]);
            const name = cycle[2], address = slot(name);
            if (loops.some((loop) => loop.name === name))
                throw Error('Active cycle variable ' + name);
            const [first, step, end] = cycle.slice(3).map(Number);
            // MINPERM aliases TVC1 to CPLRERR. Check the same domain as the IBM routine.
            const count = (end - first) / step;
            if (!step || !Number.isInteger(count) || count < 0)
                throw Error('Invalid cycle bounds');
            constant(1, first);
            loops.push({ name, target: position(), step, end });
            store(1, address);
            initialised.add(name);
            return true;
        }
        if (line === '%REPEAT') {
            recognise(line, [2657]);
            const loop = loops.pop();
            if (!loop)
                throw Error('Unmatched %repeat');
            load(1, slot(loop.name));
            constant(2, loop.step);
            constant(3, loop.end);
            set('CREG', 1);
            set('BREG', 2);
            set('I', 10);
            set('KK', loop.target);
            invoke(loop.step > 0 && loop.end + loop.step <= 2147483647 ? 'ASCEND' : 'GENERAL');
            return true;
        }
        const assign = /^([A-Z][A-Z0-9]*)\s*=\s*(.*)$/.exec(line);
        if (assign) {
            const name = assign[1], address = slot(name);
            if (loops.some((loop) => loop.name === name))
                throw Error('Assignment to active cycle variable ' + name);
            expression(assign[2]);
            store(1, address);
            initialised.add(name);
            return true;
        }
        const read = /^READSYMBOL\s*\(\s*([A-Z][A-Z0-9]*)\s*\)$/.exec(line);
        if (read) {
            const name = read[1];
            if (loops.some((loop) => loop.name === name))
                throw Error('Read into active cycle variable');
            set('N', 1);
            invoke('IOSELECT');
            instruction(0x98, 12, 14, 13, ioVector);
            instruction(0x05, 15, 14);
            store(1, slot(name));
            initialised.add(name);
            return true;
        }
        const print = /^PRINTSYMBOL\s*\((.+)\)$/.exec(line);
        if (print) {
            expression(print[1]);
            constant(2, 1);
            invoke('SYMBOL');
            return true;
        }
        const write = /^WRITE\s*\((.+),\s*(\d+)\s*\)$/.exec(line);
        if (write) {
            const width = Number(write[2]);
            if (width > 127)
                throw Error('WRITE width exceeds 127');
            expression(write[1]);
            constant(2, width);
            invoke('WRITEINT');
            return true;
        }
        return false;
    }
    return {
        statement,
        slots,
        finish() {
            if (loops.length)
                throw Error('Missing %repeat');
        },
    };
}
