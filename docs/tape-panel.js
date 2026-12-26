import { assemble, emasOperations } from './usercode.js?v=f4890f68e759';
import { diagnosticPages, dumpRecords, supervisorRecords, runTape, tapeBytes, tapeRecords, } from './tape.js?v=bbb73d3f1047';
import { hex } from './machine.js?v=72ccbd984772';
const get = (id) => document.getElementById(id);
const paper = get('paper'), state = get('state'), metrics = get('metrics');
const buttons = Array.from(document.querySelectorAll('button[data-run]'));
const download = get('download');
let link = '';
function fail(error) {
    state.textContent = 'Stopped';
    paper.textContent = String(error);
}
async function source(name) {
    const r = await fetch(name + '.txt');
    if (!r.ok)
        throw Error('Cannot read ' + name);
    return r.text();
}
async function init() {
    const [as, mag, dump] = await Promise.all(['asss', 'magipls', 'dumpsrce'].map(source));
    const ops = emasOperations(as);
    const m = assemble(mag, ops), d = assemble(dump, ops);
    function run(id) {
        const dumping = id.startsWith('dump'), old = id === 'old';
        const kib = id === 'dump768' ? 768 : 1024;
        const records = dumping ? dumpRecords(d) : supervisorRecords(m, old, diagnosticPages());
        const bytes = tapeBytes(records);
        const result = runTape(tapeRecords(bytes), kib, (cpu) => {
            if (dumping) {
                cpu.regs[7] = 0x12345678;
                for (let i = 0; i < cpu.memory.length; i++)
                    cpu.memory[i] = ((i >> 12) + 17 * i) & 255;
            }
        });
        const { cpu, tape, completions, addressErrors } = result;
        const lines = [(dumping ? 'DUMPSRCE' : 'MAGIPLS') + '    LOAD 210    ' + kib + ' KiB', ''];
        if (dumping) {
            const pages = tape.records.slice(3, -1);
            const trailer = tape.records.at(-1);
            lines.push('Preserved pages 0 and 1', 'Read program backwards into 001000', pages.length + ' core records × 4,096 bytes', trailer.length.toLocaleString('en-GB') + ' bytes of scratchpad and keys', 'Saved P3 R7   ' + hex(new DataView(trailer.buffer).getUint32(156), 8), 'Weight 92     ' + addressErrors + ' address interrupts', 'TDV           ' + tape.polls + ' tests', '', tape.unloaded ? 'Tape rewound and unloaded' : 'Tape still mounted');
        }
        else {
            const start = cpu.regs[14];
            lines.push(old
                ? '26-byte chapter header · 4,120-byte blocks'
                : 'No chapter header · 4,096-byte blocks', 'Channel completions   ' + completions, 'First page            003000', 'Translation tables    001600', '', ...[11, 12, 13, 14].map((n) => 'P2 R' + n + '    ' + hex(cpu.regs[n], 6)), '', 'P2 entry  ' + hex(start, 6), 'Diagnostic stored ' + cpu.store.view.getUint32(0x4010) + ' at 004010');
        }
        lines.push('Stopped in P' + cpu.state + ' at ' + hex(cpu.pc, 6));
        paper.textContent = lines.join('\n');
        paper.scrollTop = 0;
        metrics.textContent =
            cpu.steps.toLocaleString('en-GB') +
                ' instructions · ' +
                tape.log.length +
                ' channel commands';
        get('trace').textContent = [
            'CCW     OP FL  BUFFER  COUNT  GAP',
            ...tape.log.map((c) => [
                hex(c.at, 6),
                hex(c.command),
                hex(c.flags),
                ' ' + hex(c.target, 6),
                String(c.length).padStart(6),
                String(c.position).padStart(4),
            ].join(' ')),
        ].join('\n');
        if (link)
            URL.revokeObjectURL(link);
        const out = dumping ? tapeBytes(tape.records) : bytes;
        download.href = link = URL.createObjectURL(new Blob([out.buffer], { type: 'application/octet-stream' }));
        download.download = id + '.tap';
        download.textContent = dumping ? 'Download completed dump' : 'Download diagnostic tape';
        download.hidden = false;
        state.textContent = dumping ? 'Unloaded' : 'P2 idle';
    }
    for (const b of buttons) {
        b.disabled = false;
        b.onclick = () => {
            for (const k of buttons)
                k.disabled = true;
            state.textContent = 'Running';
            download.hidden = true;
            setTimeout(() => {
                try {
                    run(b.dataset.run);
                }
                catch (e) {
                    fail(e);
                }
                finally {
                    for (const k of buttons)
                        k.disabled = false;
                }
            }, 20);
        };
    }
    state.textContent = 'Ready';
    paper.textContent =
        'MAGIPLS     ' +
            m.instructions.length +
            ' instructions assembled\nDUMPSRCE    ' +
            d.instructions.length +
            ' instructions assembled\n\nChoose a tape format or a core size below.';
}
init().catch(fail);
