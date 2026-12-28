// Experimental companion to POP2V11S. All positions below are zero-based.
// Run with node reconstruct-popset.mjs > docs/ecmi05/popset11-reconstructed.txt
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

export function reconstruct(source) {
  const cells = Array(214).fill('_CP'); // private, UNASS, keeps later offsets intact
  const names = new Set();
  function put(i, name, value, address = false) {
    assert.equal(cells[i], '_CP');
    if (name) {
      // SETUP packs eight six-bit characters into two words.
      const key = name.slice(0, 8);
      assert(!names.has(key), 'Duplicate packed name ' + key);
      names.add(key);
    }
    cells[i] = name + (address ? '!' : '_') + value;
  }

  // UNDEF is initialised to WORDMIN+16. ZERO is FALSE+1. TRUE is inferred.
  put(0, 'NIL', '0R', true);
  put(1, 'UNDEF', '0R', true);
  put(2, 'TERMIN', '0R', true);
  put(3, '', 'FFFFFFFFP', true); // opening context for GET0
  put(4, 'FALSE', '10_0', true);
  put(5, 'TRUE', '10_8');

  // C() labels and comments. The parser class and next-state masks are
  // hypotheses from GET, NEXT and D(). INITSTATE permits too much syntax.
  const syntax = [
    'NONOP','NONMAC','(','(%','[','[%','"','LAMBDA','IF','LOOPIF',']','$','COMMENT',null,
    '.','->',',',';',':','=>','FUNCTION','MACRO','OPERATION','VARS','SECTION','CANCEL',
    'RETURN','GOTO','ELSE','ELSEIF','AND','OR','THEN','SWITCH','EXIT','CLOSE','%]','%)',
    ')','END','ENDSECTION','GOON'
  ];
  const classes = {6:83, 8:84, 9:85, 10:86, 11:87, 12:88, 20:85, 21:'AA', 44:'B3'};
  const states = {
    6:'FFFFFF06', 10:'FFFFFF04', 12:'FFFFFF02', 13:'FFFFEF09', 18:'FFFFFF0E',
    26:'FFFFEF08', 27:'FFFFEF08', 28:'7FFFEF08', 29:'FFFFEF09', 31:'FFFFFF07',
    33:'FFFFFF05', 44:'253FFF00'
  };
  syntax.forEach((name, offset) => {
    if (!name) return;
    const i = offset + 6;
    assert(source.includes('C(' + i + '):'));
    const type = classes[i] ?? (i >= 20 ? 'B2' : '89');
    put(i, name, type + '_' + (states[i] ?? 'FFFFFF00'),
      [7,8,10,12,13,16,20,21,23,24,25,26,27,28,40,41,44,45,47].includes(i));
  });

  // Quoted X() comments identify primitives. SETUP adds the opcode for S/T.
  // 1968 Papers, scan pp. 42, 44 and 57. VARBIT remains set for operators.
  const precedence = {'::':2, '<>':2, '^':3, '*':4, '/':4, '//':4, '+':5, '-':5,
    '=':7, '<':7, '>':7, '<=':7, '>=':7};
  for (const [, hex, name] of source.matchAll(/^X\(X'([0-9A-F]+)'\):\s*!"([^"]+)"/gm)) {
    const i = parseInt(hex, 16);
    // ISO TO POP discards backslash in the inequality comment at 91.
    if (i < 0x30 || i >= 0xb8 || i === 0x91) continue;
    const type = (0x10 | (precedence[name] ?? 0)).toString(16).toUpperCase();
    const suffix = ['CHARIN','CHAROUT'].includes(name) ? 'T' : 'S';
    put(i, name, type + '_0' + suffix, ['COMPILE','+','-'].includes(name));
  }

  // Proposed boundary after IDENTFN. Class table initialisation needs eight
  // adjacent cells. The FN position is overwritten with FUNCTION at startup.
  put(184, '', 'CP', true);
  const tail = 'SYNTAX COMPOUND INTEGER REAL FN PAIR WORD STRING STRIP REF IN OUT EDIT CUCHARIN CUCHAROUT PROGLIST DEBUG DEBSP';
  tail.split(' ').forEach((name, j) => {
    put(185+j, name, j >= 13 ? '10_0' : '0R', !['REAL','FN','PAIR','WORD','STRING','REF'].includes(name));
  });
  assert.equal(cells.filter(c => c.includes('!')).length, 40);
  return cells.join('\n') + '\n';
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  process.stdout.write(reconstruct(readFileSync(new URL('./docs/ecmi05/pop2v11s.txt', import.meta.url), 'ascii')));
