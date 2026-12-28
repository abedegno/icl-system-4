import { counter, prepareReaders, runReaders, compilerMachine, compilePair, examples } from './shared-run.js?v=fec537294bd0';
const run = document.querySelector('#run');
const compile = document.querySelector('#compile');
const status = document.getElementById('status');
const results = document.getElementById('results');
const hex = (address) => address ? address.toString(16).toUpperCase().padStart(6, '0') : '—';
function showSources(sharedCompiler) {
    document.getElementById('title').textContent = sharedCompiler ? 'IMP sources' : 'MANAGR.COUNT';
    document.getElementById('file').textContent = sharedCompiler ? 'MANAGR.#IMP918' : 'MANAGR.COUNTO';
    document.getElementById('source').textContent = sharedCompiler
        ? examples.map(({ name, source }, i) => 'GUEST' + (i + 1) + '  IMP ' + name + ',' + name + 'O\n' + source).join('\n\n')
        : counter;
}
showSources(true);
compile.onclick = () => start(true);
run.onclick = () => start(false);
async function start(sharedCompiler) {
    run.disabled = compile.disabled = true;
    showSources(sharedCompiler);
    status.textContent = 'Compiling on the guest…';
    results.textContent = sharedCompiler ? 'Starting two compiler jobs…' : 'MANAGR  IMP COUNT,COUNTO';
    try {
        const response = await fetch('shared475.json', { cache: 'no-cache' });
        if (!response.ok)
            throw Error('Could not load the shared program interpreter');
        const { bci } = await response.json();
        const history = [];
        const update = async (readers, slices) => {
            if (history.at(-1) !== readers)
                history.push(readers);
            status.textContent = readers + ' connected · ' + slices + ' slices';
            await new Promise(resolve => setTimeout(resolve, 16));
        };
        let report;
        let trial;
        if (sharedCompiler) {
            trial = await compilePair(compilerMachine(bci), examples, update);
            report = trial.rows.map(r => r.name + 'O   ' + r.count + ' statements   ' + r.size + ' bytes').join('\n');
        }
        else {
            const machine = await prepareReaders(bci);
            report = machine.listing;
            results.textContent = report + '\n\nGUEST1  R(COUNTO)\nGUEST2  R(COUNTO)';
            trial = await runReaders(machine, update);
        }
        results.textContent = [
            report,
            '',
            'Login    Code    GLA     Output',
            ...trial.rows.map((r, i) => 'GUEST' + (i + 1) + '   ' + hex(r.code) + '  ' + hex(r.physical) + '  ' + r.output.trim()),
            '',
            'Readers    ' + history.join(' → '),
            'Shared file page reads    ' + trial.reads,
            'Shared file page writes   ' + trial.writes,
            'Alternating runs of shared code   ' + trial.turns,
        ].join('\n');
        status.textContent = 'Run complete';
    }
    catch (error) {
        status.textContent = 'Run stopped';
        results.textContent = error instanceof Error ? error.message : String(error);
    }
    finally {
        run.disabled = compile.disabled = false;
    }
}
