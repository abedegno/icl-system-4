// Small cross-compiler for the integer subset used by the 9/18 emitters.
// Produce requests to PRR, PRX, PSI and PSS. Branch offsets are fixed up
// before the requests are passed to the previous generation.
import assert from 'node:assert/strict';
export function compileSubset(
  rows,
  { slot, base = 10, external = {}, call, origin = 0, switches = {} },
) {
  const requests = [],
    labels = new Map(),
    fixups = [],
    blocks = [];
  let pc = origin;
  function emit(...op) {
    requests.push(op);
    pc += op.length === 3 ? 2 : op.length === 6 ? 6 : 4;
    return op;
  }
  function mark(label) {
    assert.ok(!labels.has(label), String(label));
    labels.set(label, pc);
  }
  function jump(mask, label) {
    fixups.push([requests.length, label]);
    emit(0x47, mask, 0, base, 0);
  }
  function access(x, r, store = false, address = false) {
    const match = /^([A-Z][A-Z0-9]*)(?:\((.*)\))?$/.exec(x);
    if (!match) throw Error('Unsupported operand ' + x);
    const [, name, sub] = match;
    if (name === 'ADDR') return access(sub, r, false, true);
    let B,
      D,
      size,
      index = 0;
    if (name === 'SHORTINTEGER' || name === 'BYTEINTEGER' || name === 'INTEGER') {
      size = name === 'INTEGER' ? 4 : name === 'SHORTINTEGER' ? 2 : 1;
      expression(sub, r + 1);
      B = r + 1;
      D = 0;
    } else {
      const item = slot(name);
      if (item.reg) return emit(0x18, store ? item.reg : r, store ? r : item.reg);
      ({ B, D, size } = item);
      if (sub !== undefined) {
        index = r + 1;
        expression(sub, index);
        if (size > 1) emit(0x89, index, 0, 0, Math.log2(size));
        if (item.indirect) {
          emit(0x58, r + 2, 0, B, D);
          B = r + 2;
          D = 0;
        }
      }
    }
    if (size === 1 && !store && !address) emit(0x1b, r, r);
    const op = address
      ? 0x41
      : store
        ? { 1: 0x42, 2: 0x40, 4: 0x50 }[size]
        : { 1: 0x43, 2: 0x48, 4: 0x58 }[size];
    assert.ok(op && D >= 0 && D < 4096, x);
    emit(op, r, index, B, D);
  }
  function expression(x, r) {
    if (r > 5 && !(r === 6 && /^\w+$/.test(x))) throw Error('Expression too deep ' + x);
    for (const ops of [
      ['+', '-', '!'],
      ['*', '&'],
      ['<<', '>>'],
    ]) {
      let depth = 0;
      for (let i = x.length - 1; i > 0; i--) {
        if (x[i] === ')') depth++;
        if (x[i] === '(') depth--;
        const op = ops.find((o) => x.startsWith(o, i));
        if (!op || depth) continue;
        const right = x.slice(i + op.length);
        expression(x.slice(0, i), r);
        if (op.length === 2) {
          const opcode = op === '<<' ? 0x89 : 0x88;
          if (/^\d+$/.test(right)) emit(opcode, r, 0, 0, +right);
          else {
            expression(right, r + 1);
            emit(opcode, r, 0, r + 1, 0);
          }
        } else if (op === '*') {
          expression(right, r + 1);
          emit(0x18, 15, r);
          emit(0x1c, 14, r + 1);
          emit(0x18, r, 15);
        } else {
          expression(right, r + 1);
          emit({ '+': 0x1a, '-': 0x1b, '!': 0x16, '&': 0x14 }[op], r, r + 1);
        }
        return;
      }
    }
    if (x.startsWith('(') && x.endsWith(')')) return expression(x.slice(1, -1), r);
    if (/^X'[\dA-F]+'$/.test(x)) {
      const value = Number.parseInt(x.slice(2, -1), 16);
      emit(0x41, r, 0, 0, value >>> 24);
      for (const shift of [12, 0]) {
        emit(0x89, r, 0, 0, 12);
        emit(0x41, r + 1, 0, 0, (value >>> shift) & 4095);
        emit(0x16, r, r + 1);
      }
      return;
    }
    if (/^\d+$/.test(x)) {
      assert.ok(+x <= 4095);
      emit(0x41, r, 0, 0, +x);
      return;
    }
    access(x, r);
  }
  function condition(test, yes, label) {
    for (const op of ['%OR', '%AND']) {
      let depth = 0,
        split = -1;
      for (let i = 0; i < test.length; i++) {
        if (test[i] === '(') depth++;
        if (test[i] === ')') depth--;
        if (!depth && test.startsWith(op, i)) {
          split = i;
          break;
        }
      }
      if (split < 0) continue;
      const short = op === '%OR';
      const end = Symbol();
      condition(test.slice(0, split), short, short === yes ? label : end);
      condition(test.slice(split + op.length), yes, label);
      mark(end);
      return;
    }
    if (test.startsWith('(') && test.endsWith(')')) {
      let depth = 0,
        closed = 0;
      for (let i = 0; i < test.length; i++) {
        if (test[i] === '(') depth++;
        if (test[i] === ')' && !--depth) {
          closed = i;
          break;
        }
      }
      if (closed === test.length - 1) return condition(test.slice(1, -1), yes, label);
    }
    const chain = /^(\w+)(<=|=)(\w+)(<=|=)(\w+)$/.exec(test);
    if (chain)
      return condition(
        chain[1] + chain[2] + chain[3] + '%AND' + chain[3] + chain[4] + chain[5],
        yes,
        label,
      );
    const m = /^(.+?)(>=|<=|=|#|(?<!>)>(?!>)|(?<!<)<(?!<))(.+)$/.exec(test);
    if (!m) throw Error('Condition ' + test);
    expression(m[1], 1);
    expression(m[3], 2);
    emit(0x19, 1, 2);
    const mask = { '=': 8, '#': 7, '>': 2, '<': 4, '>=': 10, '<=': 12 }[m[2]];
    jump(yes ? mask : 15 ^ mask, label);
  }
  function statement(s) {
    if (!s || s.startsWith('!')) return;
    if (!s.startsWith('*'))
      s = s.replaceAll("M''''", '39').replace(/'(.)'/g, (_, c) => String(c.charCodeAt(0)));
    const cli = /^\*CLI_(\w+)\+(\d+),'(.)'$/.exec(s);
    if (cli) {
      const { B, D } = slot(cli[1]),
        imm = cli[3].charCodeAt(0);
      return emit(0x95, imm >> 4, imm & 15, B, D + Number(cli[2]));
    }
    const bc = /^\*BC_(\d+),<(\d+)>$/.exec(s);
    if (bc) return jump(Number(bc[1]), bc[2]);
    const label = /^(\w+):/.exec(s);
    if (label) {
      mark(label[1]);
      return statement(s.slice(label[0].length));
    }
    if (s === '%FINISH%ELSE%START') {
      const b = blocks.at(-1);
      assert.equal(b.type, 'if');
      const done = Symbol();
      jump(15, done);
      mark(b.end);
      b.end = done;
      b.type = 'else';
      return;
    }
    if (s === '%FINISH') {
      const b = blocks.pop();
      assert.ok(['if', 'else'].includes(b.type));
      mark(b.end);
      return;
    }
    const guarded = /^%(WHILE|UNTIL)(.+)%CYCLE$/.exec(s);
    if (guarded) {
      const loop = Symbol(),
        end = Symbol();
      mark(loop);
      if (guarded[1] === 'WHILE') condition(guarded[2], false, end);
      blocks.push({ type: 'loop', loop, end, until: guarded[1] === 'UNTIL' ? guarded[2] : null });
      return;
    }
    if (s === '%CYCLE') {
      const loop = Symbol(),
        end = Symbol();
      mark(loop);
      blocks.push({ type: 'loop', loop, end });
      return;
    }
    if (s === '%EXIT') {
      const loop = blocks.findLast((b) => b.type === 'loop');
      assert.ok(loop && !loop.id);
      jump(15, loop.end);
      return;
    }
    if (s.startsWith('%CYCLE')) {
      const [, id, start, step, end] = /^%CYCLE(\w+)=(.+?),(\d+),(.+)$/.exec(s);
      assert.ok(+step > 0);
      statement(id + '=' + start);
      const loop = Symbol();
      mark(loop);
      blocks.push({ type: 'loop', loop, id, step, end });
      return;
    }
    if (s === '%REPEAT') {
      const b = blocks.pop();
      assert.equal(b.type, 'loop');
      if (!b.id) {
        if (b.until) condition(b.until, false, b.loop);
        else jump(15, b.loop);
        mark(b.end);
        return;
      }
      statement(b.id + '=' + b.id + '+' + b.step);
      condition(b.id + '<=' + b.end, true, b.loop);
      return;
    }
    if (s === '%RETURN') return emit(7, 15, 7);
    if (s.startsWith('%IF') && s.endsWith('%START') && !s.includes('%THEN'))
      s = s.slice(0, -6) + '%THEN%START';
    const before = /^%(IF|UNLESS)(.+?)%THEN(.+)$/.exec(s);
    const after = /^(.+?)%(IF|UNLESS)(.+)$/.exec(s);
    if (before || after) {
      const [, mode, test, body] = before ?? [null, after[2], after[3], after[1]];
      const end = Symbol();
      condition(test, mode === 'UNLESS', end);
      if (body === '%START') blocks.push({ type: 'if', end });
      else {
        const [taken, otherwise] = body.split('%ELSE');
        for (const part of taken.split('%AND')) statement(part);
        if (otherwise) {
          const done = Symbol();
          jump(15, done);
          mark(end);
          statement(otherwise);
          mark(done);
        } else mark(end);
      }
      return;
    }
    // Lower indexed IMP switches to a bounds check and a branch table.
    const dispatch = /^->(\w+)\((.+)\)$/.exec(s);
    if (dispatch) {
      const [, table, sub] = dispatch;
      const arms = switches[table];
      assert.ok(arms, table);
      expression(sub, 1);
      emit(0x12, 1, 1);
      jump(4, 'UNSUPPORTED');
      emit(0x41, 2, 0, 0, Math.max(...Object.keys(arms).map(Number)));
      emit(0x19, 1, 2);
      jump(2, 'UNSUPPORTED');
      emit(0x89, 1, 0, 0, 2);
      emit(0x47, 15, 1, base, pc + 4);
      for (let i = 0; i <= Math.max(...Object.keys(arms).map(Number)); i++)
        jump(15, arms[i] ?? 'UNSUPPORTED');
      return;
    }
    if (s.startsWith('->')) return jump(15, s.slice(2));
    const register = /^\*\*(\d+),(.+)$/.exec(s);
    if (register) return expression(register[2], +register[1]);
    const mvc = /^\*MVC_(\d+)\((\d+),(\d+)\),(\w+)$/.exec(s);
    if (mvc) {
      const { B, D } = slot(mvc[4]);
      emit(0xd2, +mvc[2], +mvc[3], +mvc[1], B, D);
      return;
    }
    const assign = /^(.+?)(?:<-|=)(.+)$/.exec(s);
    if (assign) {
      expression(assign[2], 1);
      access(assign[1], 1, true);
      return;
    }
    const invoke = /^(\w+)(?:\((.+)\))?$/.exec(s);
    if (!invoke) throw Error('Statement ' + s);
    const args = invoke[2]?.split(',') ?? [];
    args.forEach((arg, i) => expression(arg, i + 1));
    call(invoke[1], emit, args.length);
  }
  for (const row of rows
    .join('\n')
    .replace(/%C\s*\n/g, '')
    .split('\n')) {
    const text = row.replace(/\s/g, '');
    if (text.startsWith('!')) continue;
    for (const part of text.split(';')) {
      if (part.startsWith('!')) break;
      statement(part);
    }
  }
  assert.equal(blocks.length, 0);
  for (const [i, label] of fixups) {
    const op = requests[i];
    if (labels.has(label)) op[4] = labels.get(label);
    else {
      assert.ok(Object.hasOwn(external, label), String(label));
      op[3] = 0;
      op[4] = external[label];
    }
  }
  return { requests, labels, pc };
}

export function encode(op) {
  const [code, r, x, b, d, last] = op;
  if (op.length === 3) return [code, r * 16 + x];
  if (op.length === 6)
    return [code, r - 1, x * 16 + (b >> 8), b & 255, d * 16 + (last >> 8), last & 255];
  return [code, r * 16 + x, b * 16 + (d >> 8), d & 255];
}
