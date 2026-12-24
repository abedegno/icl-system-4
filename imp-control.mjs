import { lower } from './imp-functions.mjs';
// Decode a subset of 9/18 analysis records into System 4 emitter requests.
// Branch addresses are fixed only after the final section layout is known.
import assert from 'node:assert/strict';
import { compileSubset } from './imp-subset.mjs';

const unsupported = Symbol();
function requireForm(ok) {
  if (!ok) throw unsupported;
}
export const vectors = { FAULT: 0, GETLINE: 4, CONSTLIST: 8, PNAME: 12, TEXTTEXT: 16 };
const arities = { FAULT: 2, GETLINE: 0, CONSTLIST: 0, PNAME: 0, TEXTTEXT: 0 };
const masks = [0, 8, 10, 2, 7, 12, 4];
const areas = new Set([
  'DISPLACEMENT',
  'CONSTFIND',
  'CNAME',
  'PNAME',
  'COMPARE',
  'READLINE',
  'BEGIN8575',
]);

export function prepareControl(records, seed, model, names) {
  const registers = new Map();
  const get = (scope, id) => model.variable(scope, id, true) ?? registers.get(scope)?.get(id);
  for (const [i, { record: a }] of records.entries()) {
    const scope = seed[i].scope;
    if (!scope || !areas.has(scope.name)) continue;
    if (a[1] === 21 && a[3] === 1) {
      if (!registers.has(scope)) registers.set(scope, new Map());
      registers.get(scope).set(a[2], { reg: a[4] });
    }
    if (records[i].dispatch.status === 'ASSIGNED' || records[i].control) continue;
    const slots = new Map();
    const compile = (...rows) =>
      compileSubset(rows, {
        slot(n) {
          requireForm(slots.has(n));
          return slots.get(n);
        },
        call(n, emit, count) {
          requireForm(Object.hasOwn(vectors, n) && count === arities[n]);
          // Section harness linkage. Argument words in R1 and R2, R15 returns.
          emit(0x45, 15, 0, 12, vectors[n]);
        },
      }).requests;
    let p = 0;
    function take(...values) {
      for (const x of values) requireForm(a[p++] === x);
    }
    function atom(id, sub) {
      const n = names[id];
      if (n === 'BYTEINTEGER' && sub !== undefined) return 'BYTEINTEGER(' + sub + ')';
      const x = get(scope, id);
      requireForm(x);
      if (sub !== undefined) {
        requireForm(x.fixed && [1, 2, 4].includes(x.width));
        const D = x.D + 16 - x.lower * x.width;
        requireForm(D >= 0 && D <= 4095);
        slots.set(n, { B: x.B, D, size: x.width });
        return n + '(' + sub + ')';
      }
      requireForm(
        x.reg === 6 ||
          (!x.ref &&
            x.lower === undefined &&
            [1, 2, 4].includes(x.size) &&
            [1, 3, 4].includes(x.type) &&
            x.D < 4096),
      );
      slots.set(n, x);
      return n;
    }
    function name(depth = 0) {
      const id = a[p++];
      let sub;
      if (a[p] === 1) {
        p++;
        sub = expr(depth + 1);
        take(2);
      } else take(2);
      take(2);
      return atom(id, sub);
    }
    function expr(depth = 0) {
      requireForm(depth <= 1);
      take(1);
      const end = p + a[p] + 1;
      p++;
      take(4);
      let text = '',
        first = true;
      for (;;) {
        if (a[p] === 1) {
          p++;
          text += name(depth);
        } else {
          take(2, 1, 0);
          const value = a[p++];
          requireForm(value >= 0 && value < 4096);
          text += value;
          take(2);
        }
        if (first) {
          requireForm(p + 1 === end);
          first = false;
        }
        if (a[p] === 2) {
          p++;
          break;
        }
        take(1);
        const op = a[p++];
        requireForm(op === 2 || op === 3);
        text += op === 2 ? '+' : '-';
      }
      return text;
    }
    function comparison(polarity = a[p++]) {
      requireForm([1, 2].includes(polarity));
      take(1);
      const left = expr();
      const mask = masks[a[p++]];
      requireForm(mask);
      const right = expr();
      take(2, 3);
      return {
        ops: [...compile('**1,' + left, '**2,' + right), [0x19, 1, 2]],
        mask: polarity === 1 ? mask : 15 ^ mask,
      };
    }
    function plan() {
      if (a[1] === 1 && a[3] === 2 && a[4] === 1 && a[2] === 4) {
        const key = a[5];
        requireForm(scope.labels.has(key));
        p = 6;
        let c = { ops: [], mask: 15 };
        if (a[p] === 2) {
          p++;
          c = comparison();
        } else take(4);
        requireForm(p === a.length);
        return { kind: 'branch', ops: [...c.ops, [0x47, c.mask, 0, 10, 0]], key };
      }
      if (a[1] === 5) {
        p = 2;
        const polarity = a[p++];
        p++;
        const c = comparison(polarity);
        requireForm(p === a[3] + 3 && polarity === 1);
        const rest = a.slice(p).join(',');
        const start = rest === '2';
        const callee = names[a[p + 4]];
        const call = arities[callee] === 0 && rest === '3,8,1,4,' + a[p + 4] + ',2,2,2,2,1';
        requireForm(start || call);
        // Only simple blocks with no intervening nested block or ELSE.
        let j = i + 1;
        while (seed[j]?.scope === scope && ![5, 14].includes(seed[j].record[1])) j++;
        requireForm(
          seed[j]?.scope === scope &&
            seed[j].record.join(',') === [seed[j].record[0], 14, 3].join(','),
        );
        const finish = records[j];
        if (call) c.ops.push([0x47, 15 ^ c.mask, 0, 10, 0], ...compile(callee));
        c.ops.push([0x47, call ? 15 : 15 ^ c.mask, 0, 10, 0]);
        finish.control = { kind: 'finish', ops: [] };
        return { kind: 'condition', ops: c.ops, finish, call: call ? callee : undefined };
      }
      if (a[1] === 2 && a[2] === 1 && seed[i + 2]?.record[1] === 3 && seed[i + 2].scope === scope) {
        p = 3;
        const id = name(),
          initial = expr(),
          step = expr(),
          end = expr();
        requireForm(p === a.length && step === '1' && slots.get(id).size === 4);
        const init = compile(id + '=' + initial);
        const repeat = compile(id + '=' + id + '+1', '**1,' + id, '**2,' + end);
        records[i + 2].control = {
          kind: 'repeat',
          ops: [...repeat, [0x19, 1, 2], [0x47, 12, 0, 10, 0]],
          body: records[i + 1],
        };
        return { kind: 'cycle', ops: init, repeat: records[i + 2] };
      }
      requireForm(a[1] === 1 && a[2] === a.length - 3 && a.at(-1) === 4);
      // Short integer functions with the R7 frame used by CONSTFIND.
      if (a[3] === 5 && ['CONSTFIND', 'DISPLACEMENT'].includes(scope.name)) {
        p = 4;
        take(2);
        let ops;
        if (a[p + 2] === 2) {
          take(1, 7, 2, 2, 1, 0);
          const value = a[p++];
          requireForm(value >= 0 && value < 4096);
          take(2, 2);
          ops = [
            [0x41, 1, 0, 0, value],
            [0x13, 1, 1],
          ];
        } else ops = compile('**1,' + expr());
        take(4);
        requireForm(p === a.length);
        return { kind: 'result', ops: [...ops, [0x98, 4, 15, 7, 16], [7, 15, 15]] };
      }
      requireForm(a[3] === 1);
      const marker = a[4] + 4;
      if (a[marker] === 2) {
        const n = names[a[5]];
        requireForm(Object.hasOwn(vectors, n));
        p = 6;
        const args = [];
        if (a[p] === 1) {
          do {
            p++;
            args.push(expr());
          } while (a[p] === 1);
          take(2);
        } else take(2);
        take(2, 2, 2, 4);
        requireForm(p === a.length && args.length === arities[n]);
        return {
          kind: 'call',
          ops: compile(n + (args.length ? '(' + args.join(',') + ')' : '')),
          call: n,
        };
      }
      p = 5;
      const lhs = name();
      requireForm(p === marker);
      take(1, 2);
      const rhs = expr();
      take(2, 4);
      requireForm(p === a.length);
      return {
        kind: lhs.includes('(') || rhs.includes('(') ? 'array' : 'move',
        ops: compile(lhs + '=' + rhs),
      };
    }
    try {
      const c = plan();
      if (!lower(seed[i], model.variable, names)) records[i].control = c;
    } catch (e) {
      if (e !== unsupported) throw e;
    }
  }
  // Avoid adding a branch to a trap. Removing one candidate can make a
  // different jump unsupported, so follow the dependencies to a fixed point.
  const original = new Map(records.map((r, i) => [r, seed[i]]));
  const byRecord = new Map(seed.map((s, i) => [s, records[i]]));
  let changed;
  do {
    changed = false;
    for (const [i, r] of records.entries()) {
      const c = r.control;
      if (!c) continue;
      if (
        c.repeat &&
        !c.repeat.control.body.control &&
        c.repeat.control.body.dispatch.status !== 'ASSIGNED'
      ) {
        delete c.repeat.control;
        delete r.control;
        changed = true;
        continue;
      }
      if (c.key === undefined && !c.finish) continue;
      const s = seed[i].scope;
      const offset = c.finish ? original.get(c.finish).pc : s.labels.get(c.key).D;
      const dest = s.section.parts.find(
        (t) => t.pc >= offset && byRecord.get(t).control?.kind !== 'finish',
      );
      if (
        !dest ||
        (dest.kind === 'gap' &&
          !byRecord.get(dest).control &&
          byRecord.get(dest).dispatch.status !== 'ASSIGNED' &&
          !lower(dest, model.variable, names))
      ) {
        if (c.finish) delete c.finish.control;
        delete r.control;
        changed = true;
      }
    }
  } while (changed);
}

export function fixControl(records) {
  const counts = {};
  for (const r of records) {
    const c = r.control;
    if (!c) continue;
    counts[c.kind] = (counts[c.kind] ?? 0) + 1;
    const last = c.ops.at(-1);
    if (c.key !== undefined) last[4] = r.scope.labels.get(c.key).D;
    if (c.finish) {
      last[4] = c.finish.pc;
      if (c.call) c.ops.at(-3)[4] = r.pc + r.size;
    }
    if (c.body) last[4] = c.body.pc;
    for (const op of c.ops)
      if (op[0] === 0x47) {
        assert.ok(op[4] >= 0 && op[4] < 4096);
        const target = r.scope.section.parts.find((part) => part.pc === op[4]);
        assert.ok(target && target.kind !== 'gap', 'Untranslated branch from ' + r.record[0]);
      }
  }
  return counts;
}
