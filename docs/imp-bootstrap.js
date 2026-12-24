// Cross-compile selected Release 9/18 paths with static storage and no live user registers.
// The driver checks the exact archive revision before selecting these line numbers.
export function bootstrap(compiler, includeStorageEmitters = false) {
    const source = compiler.split(/\r?\n/);
    const line = (n) => source[n - 1].split(/;\s*!/)[0].replace(/\s/g, '');
    const out = [];
    const emit = (...ops) => out.push(...ops.map((op) => '    ' + op));
    const mark = (name) => out.push(name + ' EQU *');
    const variables = new Set([
        'I',
        'J',
        'Q',
        'CA',
        'PPCURR',
        'HIT',
        'WORD',
        'HALFWORD',
        'N',
    ]);
    const slots = { PCONST: 'WORD', PLANT: 'HALFWORD', PPJ: 'N' };
    const links = {
        PRR: 14,
        PRX: 14,
        PSI: 14,
        PSS: 14,
        PCONST: 13,
        PLANT: 13,
        PPJ: 12,
        SETPERMBASE: 12,
        TEXTOUT: 11,
        TEXTTEXT: 15,
    };
    // Source expressions used by the selected routines. All scratch values are fullwords.
    function expr(s, r = 1) {
        if (r > 9)
            throw Error('Expression too deep');
        for (const group of [['!'], ['+', '-'], ['<<', '>>']]) {
            let depth = 0;
            for (let i = s.length - 1; i > 0; i--) {
                if (s[i] === ')')
                    depth++;
                if (s[i] === '(')
                    depth--;
                const op = group.find((x) => s.startsWith(x, i));
                if (depth || !op)
                    continue;
                expr(s.slice(0, i), r);
                const right = s.slice(i + op.length);
                if (op === '<<' || op === '>>') {
                    if (!/^\d+$/.test(right))
                        throw Error(s);
                    emit((op === '<<' ? 'SLL ' : 'SRL ') + r + ',' + right);
                }
                else {
                    expr(right, r + 1);
                    emit((op === '!' ? 'OR ' : op === '+' ? 'AR ' : 'SR ') + r + ',' + (r + 1));
                }
                return;
            }
        }
        if (s.startsWith('(') && s.endsWith(')'))
            return expr(s.slice(1, -1), r);
        if (/^X'[A-F0-9]{2,8}'$/.test(s))
            return void emit('L ' + r + ",=F'" + (parseInt(s.slice(2, -1), 16) | 0) + "'");
        if (/^-?\d+$/.test(s))
            return void emit(Number(s) < 0 ? 'L ' + r + ",=F'" + s + "'" : 'LA ' + r + ',' + s);
        if (/^ADDR\(.+\)$/.test(s)) {
            const sub = s.slice(5, -1);
            const array = /^(A|CODE)\((.+)\)$/.exec(sub);
            if (!array)
                return void emit('LA ' + r + ',' + sub);
            expr(array[2], r);
            if (array[1] === 'A')
                emit('SLL ' + r + ',1');
            emit('LA ' + r + ',' + array[1] + '(' + r + ')');
            return;
        }
        if (/^A\(.+\)$/.test(s)) {
            expr('ADDR(' + s + ')', r);
            emit('LH ' + r + ',0(' + r + ')');
            return;
        }
        if (/^BYTEINTEGER\(.+\)$/.test(s)) {
            expr(s.slice(12, -1), r + 1);
            emit('SR ' + r + ',' + r, 'IC ' + r + ',0(' + (r + 1) + ')');
            return;
        }
        if (!/^[A-Z][A-Z0-9]*$/.test(s))
            throw Error('Unsupported expression ' + s);
        variables.add(s);
        emit('L ' + r + ',' + s);
    }
    function statement(s) {
        if (!s)
            return;
        const encode = /^(PRR|PRX)\((.+)\)$/.exec(s);
        if (encode) {
            const fields = ['OPCODE', 'R1', 'R2', 'B', 'D'];
            encode[2].split(',').forEach((arg, i) => statement(fields[i] + '=' + arg));
            emit('BAL 14,' + encode[1]);
            return;
        }
        const call = /^(PPJ|PLANT|PCONST|SETPERMBASE|TEXTOUT)(?:\((.+)\))?$/.exec(s);
        if (call) {
            const [, name, arg] = call;
            if (name === 'TEXTOUT' && arg !== '0')
                throw Error(s);
            if (slots[name]) {
                expr(arg);
                emit('ST 1,' + slots[name]);
            }
            emit('BAL ' + links[name] + ',' + name);
            return;
        }
        if (s.startsWith('**1,')) {
            expr(s.slice(4));
            return;
        }
        if (s.startsWith('*MVC_')) {
            emit(s.slice(1).replace('_', ' '));
            return;
        }
        if (s === 'CODEOUT%IFPPCURR>=256') {
            const label = 'SKIP' + out.length;
            emit('L 1,PPCURR', "C 1,=F'256'", 'BL ' + label);
            emit('BAL 10,FLUSH');
            mark(label);
            return;
        }
        const assignment = /^(.+?)(?:<-|=)(.+)$/.exec(s);
        if (!assignment)
            throw Error('Unsupported statement ' + s);
        const [, lhs, rhs] = assignment;
        expr(rhs);
        if (/^[A-Z][A-Z0-9]*$/.test(lhs)) {
            variables.add(lhs);
            emit('ST 1,' + lhs);
            return;
        }
        if (lhs.startsWith('CODE(')) {
            expr('ADDR(' + lhs + ')', 2);
            emit('STC 1,0(2)');
            return;
        }
        const dest = /^(SHORTINTEGER|BYTEINTEGER)\((.+)\)$/.exec(lhs);
        expr(dest ? dest[2] : 'ADDR(' + lhs + ')', 2);
        emit((dest?.[1] === 'BYTEINTEGER' ? 'STC' : 'STH') + ' 1,0(2)');
    }
    function lines(first, last = first) {
        for (let n = first; n <= last; n++)
            for (const s of line(n).split(';'))
                statement(s);
    }
    function routine(n) {
        const name = /^%ROUTINE([A-Z]+)/.exec(line(n))?.[1];
        if (!name || !links[name])
            throw Error('Unknown routine at ' + n);
        mark(name);
        return () => emit('BR ' + links[name]);
    }
    // Use the compiler's emitters without the optional load/store combining pass.
    const rr = routine(794);
    lines(795, 799);
    rr();
    const rx = routine(806);
    lines(825, 830);
    rx();
    if (includeStorageEmitters) {
        const si = routine(832);
        lines(833, 838);
        si();
        const ss = routine(840);
        lines(841);
        emit('L 1,N', 'LTR 1,1', 'BZ STORELENGTH');
        statement(line(842).split('%UNLESS')[0]);
        mark('STORELENGTH');
        lines(843, 848);
        ss();
    }
    mark('ASCEND');
    lines(1504);
    emit('BR 15');
    mark('GENERAL');
    lines(1491, 1493);
    // Specialise ENTER JUMP to a known, reachable label in the same code segment.
    const mask = /ENTERJUMP\((\d+),LAB,0\)/.exec(line(1498))[1];
    statement("PRX(X'47'," + mask + ',0,I,KK)');
    emit('BR 15');
    // CIOCP builds the operation selector. The driver supplies the external vector.
    mark('IOSELECT');
    lines(6811);
    emit('BR 15');
    mark('SYMBOL');
    lines(6679); // MINPERM P14 emits R1 repeated R2 times.
    emit('BR 15');
    mark('WRITEINT');
    lines(6712);
    emit('BR 15');
    mark('INIT');
    lines(355, 357);
    emit('BR 15');
    // One BEGIN block, KKK=1, LAST INST=0. End via the compiler's STOP call.
    mark('FINISH');
    statement(line(3908).split('%IF')[0]);
    emit('BR 15');
    const base = routine(911);
    lines(912);
    base();
    const word = routine(786);
    lines(788, 792);
    word();
    const half = routine(779);
    lines(781, 784);
    half();
    const jump = routine(8162);
    // No intermediate registers to spill or forget across these calls.
    lines(8165, 8166);
    lines(8170);
    jump();
    const text = routine(4741);
    lines(4749);
    statement(line(4750).split('%THEN')[1].split('%ELSE')[0]);
    lines(4756, 4757);
    const [start, step, limit] = line(4758).slice(6).split(',');
    const index = start.split('=')[0];
    statement(start);
    mark('COPY');
    lines(4759, 4761);
    statement(index + '=' + index + '+' + step);
    expr(limit);
    emit('C 1,' + index, 'BNL COPY');
    text();
    // The host supplies I and Q at a verified opening quote. One physical line per literal.
    const scan = routine(8348);
    lines(8350, 8351);
    lines(8353);
    mark('SCAN');
    lines(8355);
    emit('L 1,I', 'C 1,QU', 'BC 7,CHAR');
    lines(8357);
    expr(line(8358).slice(3).split('#')[0]);
    emit('C 1,QU', 'BC 7,QUOTED');
    mark('CHAR');
    lines(8360, 8361);
    statement(line(8362).split('%ELSE')[1]);
    emit('L 1,J', "C 1,=F'256'", 'BNL BADTEXT', 'B SCAN');
    mark('QUOTED');
    lines(8365, 8366);
    scan();
    mark('PRINT');
    statement(line(4665).split(';')[1]);
    emit('BR 15');
    for (const name of variables)
        out.push(name + ' DS F');
    out.push('A EQU 2048', 'CODE EQU 2500', 'FLUSH EQU 4090', 'BADTEXT EQU 4092', ' LTORG', ' END');
    return out.join('\n');
}
