import { buildMk2, examples, objectRecords } from './skimp-mk2.js?v=c590fae8a0cd';
const el = (id) => document.getElementById(id);
const status = el('session');
const buttons = Array.from(document.querySelectorAll('button'));
async function bytes(path) {
    const response = await fetch(path);
    if (!response.ok)
        throw Error('Missing ' + path);
    return new Uint8Array(await response.arrayBuffer());
}
const text = async (path) => new TextDecoder().decode(await bytes(path));
async function prepare() {
    const [modules, asss, minperm, grammar, interpreter] = await Promise.all([
        Promise.all(Array.from('abcde', k => bytes('skimp/skimp' + k + 's.txt'))),
        text('asss.txt'), text('minperms.txt'), text('skimp/mk2/grammar.txt'), text('skimp/mk2/skimpai.imp'),
    ]);
    const compile = buildMk2(modules, asss, minperm, interpreter);
    for (const button of buttons) {
        button.disabled = false;
        button.onclick = async () => {
            buttons.forEach(b => b.disabled = true);
            const name = button.value;
            const run = name === 'HANOI' || name === 'TEST';
            const input = name === 'HANOI' ? el('line').value + '\n' : run ? '' : undefined;
            const trace = el('trace').checked;
            el('execution').hidden = !run;
            el('tables').hidden = run;
            el('output').textContent = '';
            status.textContent = 'Compiling ' + name;
            el('listing').textContent = el('phrases').textContent = '';
            try {
                const path = 'skimp/mk2/' + name;
                const deck = await text(path + '.in');
                const result = compile(name, deck, grammar, examples.get(name), input, trace);
                el('output').textContent = result.output;
                el('listing').textContent = result.listing;
                el('phrases').textContent = result.phrases;
                const actual = objectRecords(result.listing);
                const expected = (await text(path + '.records.txt')).trim().split('\n');
                const mismatch = expected.findIndex((record, i) => actual[i] !== record);
                const report = mismatch >= 0 ? 'First difference at record ' + (mismatch + 1)
                    : actual.length !== expected.length ? 'Additional records'
                        : actual.length + ' object records match Appendix ' + (name === 'TEST' ? '3' : '1');
                status.textContent = name + ' · ' + report + ' · ' + result.steps.toLocaleString('en-GB') + ' steps';
            }
            catch (error) {
                status.textContent = String(error) + (name === 'HANOI' ? ' Check the input and final zero.' : '');
            }
            finally {
                buttons.forEach(b => b.disabled = false);
            }
        };
    }
    buttons[0].click();
}
prepare().catch(error => status.textContent = String(error));
