import { counter, prepareReaders, runReaders } from './shared-run.js?v=f1210f68783b';
const run = document.querySelector('#run');
const status = document.getElementById('status');
const results = document.getElementById('results');
document.getElementById('source').textContent = counter;
const hex = (address) => address ? address.toString(16).toUpperCase().padStart(6, '0') : '—';
run.onclick = async () => {
    run.disabled = true;
    status.textContent = 'Compiling on the guest…';
    results.textContent = 'MANAGR  IMP COUNT,COUNTO';
    try {
        const response = await fetch('shared475.json', { cache: 'no-cache' });
        if (!response.ok)
            throw Error('Could not load the shared program interpreter');
        const machine = await prepareReaders((await response.json()).bci);
        results.textContent = machine.listing + '\n\nGUEST1  R(COUNTO)\nGUEST2  R(COUNTO)';
        const history = [];
        const trial = await runReaders(machine, async (readers, slices) => {
            if (history.at(-1) !== readers)
                history.push(readers);
            status.textContent = readers + ' connected · ' + slices + ' slices';
            await new Promise(resolve => setTimeout(resolve, 16));
        });
        results.textContent = [
            machine.listing,
            '',
            'Login    Code    GLA     Output',
            ...trial.rows.map((r, i) => 'GUEST' + (i + 1) + '   ' + hex(r.code) + '  ' + hex(r.physical) + '  ' + r.output),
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
        run.disabled = false;
    }
};
