import { SharedProgram } from './shared-program.js?v=295ce2dbecef';
import { residentTerminal, counter, prepareReaders, runReaders, compilerMachine, compilePair, examples } from './shared-run.js?v=9d9464658e65';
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
    results.textContent = sharedCompiler ? 'Starting two login sessions…' : 'MANAGR  IMP COUNT,COUNTO';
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
            'Login    PID   Code    GLA     Output',
            ...trial.rows.map((r, i) => 'GUEST' + (i + 1) + '   ' + String(r.id).padEnd(6) + hex(r.code) + '  ' + hex(r.physical) + '  ' + r.output.trim()),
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
const openUsers = document.querySelector('#start-users');
const both = document.querySelector('#both');
const live = document.getElementById('live');
openUsers.onclick = async () => {
    openUsers.disabled = true;
    live.textContent = 'Starting EMAS-A…';
    try {
        const response = await fetch('shared475.json', { cache: 'no-cache' });
        if (!response.ok)
            throw Error('Missing shared BASEFILE');
        const { bci } = await response.json();
        const site = new SharedProgram(16);
        const template = document.querySelector('#console');
        const users = examples.map(({ name, source }, i) => {
            const user = 'GUEST' + (i + 1);
            const tty = residentTerminal(site, bci, user, [[name, 'S' + source + '\n']]);
            const deck = template.content.firstElementChild.cloneNode(true);
            const field = deck.querySelector('input');
            const log = deck.querySelector('pre');
            const label = deck.querySelector('label');
            const button = deck.querySelector('button');
            const key = deck.querySelector('.opkey');
            key.onclick = () => {
                if (site.interrupt(tty.director.process))
                    key.disabled = true;
            };
            deck.querySelector('strong').textContent = user;
            field.id = label.htmlFor = 'line-' + user;
            log.setAttribute('aria-label', user + ' output');
            const refresh = () => {
                label.textContent = tty.prompt;
                field.type = tty.phase === 'password' ? 'password' : 'text';
                deck.querySelector('span').textContent = tty.director.process.record ? 'PID ' + tty.director.process.id : 'Logged off';
            };
            const send = async (line) => {
                if (field.disabled)
                    return;
                button.disabled = field.disabled = true;
                key.disabled = tty.phase !== 'command' || !/^(IMP|RUN|RR?)(?:\s|\()/i.test(line.trim());
                both.disabled = true;
                log.textContent += tty.prompt + ' ' + (tty.phase === 'password' ? '' : line) + '\n';
                try {
                    const reply = await tty.line(line);
                    if (reply)
                        log.textContent += reply + '\n';
                }
                catch (error) {
                    log.textContent += String(error) + '\n';
                }
                finally {
                    refresh();
                    log.scrollTop = log.scrollHeight;
                    key.disabled = true;
                    button.disabled = field.disabled = false;
                    update();
                }
            };
            deck.querySelector('form').onsubmit = async (event) => {
                event.preventDefault();
                const line = field.value;
                field.value = '';
                await send(line);
                field.focus();
            };
            return { tty, deck, name, send, field, log, refresh };
        });
        function update() {
            both.disabled = users.some(u => u.field.disabled || u.tty.phase !== 'command');
            live.textContent = site.readersOf('BASEFILE') + ' BASEFILE readers · ' + site.slices + ' CPU slices';
        }
        for (const u of users) {
            await u.tty.line(u.tty.user);
            await u.tty.line('DEMO');
            u.log.textContent = 'Try IMP(' + u.name + ',OBJ) then RUN(OBJ)\n';
            u.refresh();
        }
        document.getElementById('consoles').replaceChildren(...users.map(u => u.deck));
        both.onclick = async () => { await Promise.all(users.map(u => u.send('IMP(' + u.name + ',OBJ)'))); };
        update();
    }
    catch (error) {
        openUsers.disabled = false;
        live.textContent = String(error);
    }
};
