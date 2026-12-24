// Host implementations of the IMP parts of COMPARE. Positions are byte offsets
// in READ LINE output. A failed match must leave the parser free to backtrack.
export function literal(s) {
  const match =
    /^(M|X|B|K|R)?'((?:[^']|'')*)'|^"((?:[^"]|"")*)"|^(?:\d+\.?\d*|\.\d+)(?:@[+-]?\d+)?/.exec(s);
  if (!match) return;
  const [raw, prefix, single, double] = match;
  const n = raw.length;
  if (single === undefined && double === undefined) {
    const value = Number(raw.replace('@', 'e'));
    if (Number.isInteger(value) && value <= 2147483647) return { n, value };
    // IBM long hexadecimal floating point, normalised base 16.
    let fraction = value,
      exponent = 64;
    if (!Number.isFinite(value)) return;
    while (fraction >= 1) {
      fraction /= 16;
      exponent++;
    }
    while (fraction > 0 && fraction < 1 / 16) {
      fraction *= 16;
      exponent--;
    }
    return { n, real: (BigInt(exponent) << 56n) | BigInt(Math.trunc(fraction * 2 ** 56)) };
  }
  const str = double !== undefined ? double.replaceAll('""', '"') : single.replaceAll("''", "'");
  if (prefix === 'R' && /^(?:[A-F0-9]{8}){1,2}$/.test(str))
    return { n, real: BigInt('0x' + str.padEnd(16, '0')) };
  if (prefix === 'M' || !prefix) {
    if (!prefix && (double !== undefined || str.length > 1)) return { n, str };
    if (str.length > 4) return;
    return { n, value: [...str].reduce((a, c) => (a << 8) | c.charCodeAt(0), 0) };
  }
  const radix = { B: 2, K: 8, X: 16 }[prefix];
  if ({ B: /^[01]{1,32}$/, K: /^[0-7]{1,11}$/, X: /^[0-9A-F]{1,8}$/ }[prefix]?.test(str))
    return { n, value: parseInt(str, radix) | 0 };
}

export function list(s, width) {
  const values = [];
  let n = 0;
  for (;;) {
    const sign = s[n] === '-' ? -1 : 1;
    if (/[+-]/.test(s[n])) n++;
    const item = literal(s.slice(n));
    let field;
    if (width < 0) {
      if (item?.str === undefined || item.str.length > -width) return;
      field = Buffer.alloc(1 - width);
      field[0] = item.str.length;
      field.write(item.str, 1, 'latin1');
    } else if (item?.value === undefined) return;
    n += item.n;
    const repeat = /^\((\d+)\)/.exec(s.slice(n));
    const copies = repeat ? Number(repeat[1]) : 1;
    if (!copies || copies + values.length > 8192) return;
    if (repeat) n += repeat[0].length;
    const value = field ?? item.value * sign;
    if ((width === 1 && (value < 0 || value > 255)) || (width === 2 && Math.abs(value) > 65535))
      return;
    for (let i = 0; i < copies; i++) values.push(value);
    if (s[n] !== ',') break;
    n++;
    if (s[n] === '\n') n++;
  }
  if (width < 0) return { data: Buffer.concat(values), n, count: values.length };
  const data = Buffer.alloc(width * values.length);
  values.forEach((x, i) => data.writeUIntBE((x >>> 0) % 2 ** (8 * width), i * width, width));
  return { data, n, count: values.length };
}
