import { prepareSkimp } from './skimp.js?v=e706d9a20315';
const el = (id) => document.getElementById(id);
const editor = el('editor');
const data = el('line');
const status = el('session');
const bytes = async (name) => {
    const file = await fetch('skimp/' + name);
    if (!file.ok)
        throw Error('Missing ' + name);
    return new Uint8Array(await file.arrayBuffer());
};
function visible(text) {
    // Display only, after both guest stages have stopped.
    return text.replaceAll('\0', '␀').replaceAll('\f', '␌').replace(/ +$/gm, s => '·'.repeat(s.length));
}
async function boot() {
    const [skimps, skimpps, skimpais, answer, sum, hanoi] = await Promise.all(['skimps.txt', 'skimpps.txt', 'skimpais.txt', 'answer.in', 'sum.in', 'hanoi.in'].map(bytes));
    status.textContent = 'Building with IMP 9/18';
    const run = await prepareSkimp({ skimps, skimpps, skimpais });
    function clear() {
        for (const key of ['result', 'raw', 'listing', 'metrics', 'raw-size', 'listing-size'])
            el(key).textContent = '';
        status.textContent = 'Ready';
    }
    function load(source, value) {
        editor.value = new TextDecoder().decode(source);
        data.value = value;
        clear();
    }
    el('answer').onclick = () => load(answer, '');
    el('sum').onclick = () => load(sum, '10');
    el('hanoi').onclick = () => load(hanoi, '3 1 3 0');
    el('enter').onclick = () => {
        clear();
        try {
            const result = run(editor.value.endsWith('\n') ? editor.value : editor.value + '\n', data.value + '\n');
            status.textContent = result.output.includes('STOPPED AT') ? 'Stopped' : 'Check listing';
            el('result').textContent = visible(result.output);
            el('metrics').textContent = result.steps.toLocaleString('en-GB') + ' instructions after IMP compilation';
            for (const id of ['raw', 'listing']) {
                el(id).textContent = visible(result[id]);
                el(id + '-size').textContent = result[id].length + ' bytes';
                el(id).scrollTop = el(id).scrollHeight;
            }
        }
        catch (error) {
            status.textContent = 'Stopped';
            el('result').textContent = String(error);
        }
    };
    for (const item of document.querySelectorAll('button, textarea, input'))
        item.removeAttribute('disabled');
    load(answer, '');
}
void boot().catch(error => { status.textContent = String(error); });
