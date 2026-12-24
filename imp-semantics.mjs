import { lower } from './imp-functions.mjs';
// Record-driven lexical scopes and relocations for the inline portion of IMP 9/18.
// Each routine is a separate R10-relative section. IDL marks every gap where
// high-level IMP has no translation yet. Never execute straight across a gap.
import assert from 'node:assert/strict';
const sizes = [0, 4, 4, 1, 2, 8];
const align = (n, k) => Math.ceil(n / k) * k;
const widths = [0, 2, 4, 4, 4, 4, 6, 6];
export function analyse(records, names, { native = false, layoutOnly = false } = {}) {
  const scopes = [],
    sections = [],
    global = { B: 13, next: 108 };
  let scope;
  function open(line, name, block = false) {
    const parent = scope;
    const section = block ? parent.section : { name, line, size: 0, parts: [] };
    if (!block) sections.push(section);
    scope = {
      line,
      name,
      parent,
      section,
      labels: new Map(),
      vars: new Map(),
      frame: block
        ? { B: parent.frame.B, next: parent.frame.next + 12 }
        : { B: parent ? parent.frame.B - 1 : 9, next: 64 },
    };
    scopes.push(scope);
  }
  function define(id, size, frame = scope.frame, extra = {}) {
    assert.ok(names[id] && size, scope.line + ' ' + names[id]);
    assert.ok(!scope.vars.has(id), 'duplicate ' + names[id] + ' ' + scope.line);
    const D = align(
      frame.next,
      extra.fixed ? 8 : extra.lower !== undefined ? 4 : Math.min(size, 8),
    );
    frame.next = D + size;
    scope.vars.set(id, { name: names[id], B: frame.B, D, size, ...extra });
  }
  function group(a, p, size, frame, extra) {
    const count = a[p++];
    for (let i = 0; i < count; i++) define(a[p++], size, frame, extra);
    return p;
  }
  function part(r, size, type, bytes) {
    const sec = scope.section;
    r.pc = sec.size;
    r.size = size;
    r.kind = type;
    r.bytes = bytes;
    sec.parts.push(r);
    sec.size += size;
  }
  for (const r of records) {
    const a = r.record,
      [line, alt] = a;
    if (alt === 12) open(line, 'BEGIN' + line, !!scope);
    if (alt === 9) {
      let p = a[2] === 5 ? 7 : 5;
      if (a[p++] === 1) continue;
      open(line, names[a[p++]]);
      while (a[p++] === 1) {
        if (a[p] === 4) p = group(a, p + 2, 4);
        else {
          assert.equal(a[p++], 2);
          const type = a[p++],
            size = sizes[type];
          const ref = a[p++] === 2;
          p = group(a, p, ref ? 4 : size, scope.frame, { ref, width: size, type });
        }
        if (a[p] === 1) {
          p++;
          assert.equal(a[p], 1);
        }
      }
      assert.equal(p, a.length);
    }
    r.scope = scope;
    if (alt === 8) {
      if (a[2] !== 4) {
        const sec = scope.section;
        // A normal first-level routine restores the caller's saved R8–R15.
        // Preserve explicit machine returns. A label on %END targets the epilogue.
        const tailLabel = [...scope.labels.values()].some((x) => x.D === sec.size);
        if (
          sec.line === scope.line &&
          scope.frame.B === 8 &&
          sec.parts.length &&
          (tailLabel ||
            (sec.parts.every((x) => x.kind !== 'gap') &&
              !(sec.parts.at(-1).kind === 'inline' && sec.parts.at(-1).record[4] === 7)))
        ) {
          r.ops = [
            [0x98, 8, 15, 8, 32],
            [7, 15, 15],
          ];
          part(r, 6, 'return');
        }
        scope = scope.parent;
      }
      continue;
    }
    if (alt === 7) {
      let p = a[2] === 6 ? 5 : 3;
      const width = sizes[a[2]] ?? a[4] + 1;
      if (a[p++] === 1)
        group(a, p + 1, a[p] === 2 ? 4 : width, scope.frame, {
          ref: a[p] === 2,
          width,
          type: a[2],
        });
      else {
        // Fixed arrays have a descriptor before the data. Dynamic arrays
        // use 12 bytes per dimension plus four, then 16-byte array heads.
        p += 2;
        for (;;) {
          const count = a[p++],
            ids = a.slice(p, p + count);
          p += count;
          const fixed = a[p++] === 1;
          let length = 0,
            lower = 0,
            dimensions = 0;
          if (fixed) {
            assert.equal(a[p++], 1);
            lower = (a[p] === 2 ? -1 : 1) * a[p + 3];
            length = a[p + 7] - lower + 1;
            p += 8;
          } else {
            // Bound expressions have a marker giving the expression length.
            for (;;) {
              dimensions++;
              for (let j = 0; j < 2; j++) {
                p += 1 + a[p + 1];
                if (a[p++] === 1) {
                  assert.equal(a[p++], 2);
                  assert.equal(a[p++], 2);
                  assert.equal(a[p++], 1);
                  p += 2;
                  assert.equal(a[p++], 2);
                  assert.equal(a[p++], 2);
                }
              }
              if (a[p++] !== 1) break;
            }
          }
          if (!fixed) scope.frame.next += 12 * dimensions + 4;
          // Specialise the fixed-array path at 1915–1967 with UNASS off.
          const room = 4096 - scope.frame.next - (scope.frame.B === 9 ? 1536 : 1024);
          const local = fixed && count * length * width <= room;
          for (const id of ids)
            define(id, local ? 16 + length * width : 16, scope.frame, {
              width,
              lower,
              fixed: local,
            });
          scope.frame.next = align(scope.frame.next, 4);
          if (a[p++] !== 1) break;
          assert.equal(a[p++], 1);
        }
        assert.equal(p, a.length, line + ' ' + p);
      }
    }
    if (alt === 17) {
      const size = sizes[a[4]] ?? a[6] + 1;
      let p = a[4] === 6 ? 7 : 5;
      if (a[p++] === 2) define(a[p], 4, global, { width: size });
      else
        while (p < a.length) {
          const next = p + a[p];
          group(a, p + 1, size, global, { type: a[4] });
          p = next;
          if (a[p++] !== 1) break;
        }
    }
    if (alt === 4 || (alt === 1 && a[3] === 1 && a[2] === 8 && a[10] === 1 && a.length === 11)) {
      // LAB LOOK distinguishes numeric labels and hashed names by bit 14.
      const key = alt === 4 ? a[2] : 16384 + a[5];
      assert.ok(!scope.labels.has(key), 'duplicate label ' + line);
      scope.labels.set(key, { D: scope.section.size, line });
      continue;
    }
    if (native && r.control) {
      r.ops = r.control.ops;
      if (r.control.kind === 'finish') {
        r.pc = scope.section.size;
        r.size = 0;
        continue;
      }
      part(
        r,
        r.ops.reduce((n, op) => n + (op.length === 3 ? 2 : 4), 0),
        r.control.kind,
      );
    } else if (native && r.dispatch.status === 'ASSIGNED') {
      const bytes = r.dispatch.bytes;
      part(r, bytes.length, 'expression', bytes);
    } else if ((native ? r.dispatch.status === 'INLINE' : alt === 24) && a[2] === 3)
      part(r, widths[a[3]], 'inline');
    else if ([1, 2, 3, 5, 6, 14, 24].includes(alt)) {
      if (!layoutOnly) r.ops = lower(r, variable, names);
      if (r.ops)
        part(
          r,
          r.ops.reduce((sum, op) => sum + (op.length === 3 ? 2 : 4), 0),
          'expression',
        );
      else part(r, 2, 'gap', [128, 0]);
    }
  }
  assert.equal(scope, undefined);
  const refs = [];
  function variable(s, id, optional = false) {
    for (let t = s; t; t = t.parent) if (t.vars.has(id)) return t.vars.get(id);
    if (optional) return;
    throw Error('unbound ' + names[id] + ' in ' + s.name + ' ' + s.line);
  }
  function resolve(r, p, record = true) {
    // CUCS at 3367–3409. No USING directive occurs in this source.
    const a = r.record,
      form = a[p++];
    let B, D, target;
    if (form === 2) {
      const key = a[p + 1] + (a[p] - 1) * 16384;
      p += 2;
      const hit = r.scope.labels.get(key);
      assert.ok(hit, 'label ' + (key >= 16384 ? names[key - 16384] : key) + ' line ' + a[0]);
      B = 10;
      D = hit.D;
      target = hit.line;
    } else {
      if (form === 1) {
        const info = variable(r.scope, a[p++]);
        ({ B, D } = info);
        target = info.name;
      } else {
        assert.equal(form, 3);
        B = 10;
        D = r.pc;
        target = '*';
      }
      const sign = a[p++];
      if (sign !== 3) D += (sign === 1 ? 1 : -1) * a[p++];
    }
    assert.ok(D >= 0 && D < 4096, 'range ' + target + ' ' + D + ' ' + a[0]);
    const destination = B === 10 ? r.scope.section.parts.find((x) => x.pc === D) : undefined;
    if (record)
      refs.push({
        line: a[0],
        section: r.scope.section.line,
        pc: r.pc,
        form,
        next: p,
        target,
        B,
        D,
        translated:
          destination?.dispatch?.status === 'ASSIGNED' || !!destination?.control || undefined,
        landsOn: destination?.kind ?? (B === 10 ? 'boundary' : 'storage'),
      });
    return { B, D, p };
  }
  return { scopes, sections, variable, resolve, refs };
}
