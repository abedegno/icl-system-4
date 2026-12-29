import { activityBase } from './core.js?v=f6196021a563';
import { mk2Activity, skimpai918 } from './skimp-mk2.js?v=547a0fe36cce';
import { initialiseActivity, bootstrapPages } from './imp8.js?v=21896aab4af2';
import { impiDirector, impiRuntime } from './impi-runtime.js?v=9a5dcbe39671';
import { skimpActivity, verifySkimpFile } from './skimp.js?v=836cc8ad31b9';
const encoder = new TextEncoder();
export const mk2Files = {
    SKIMPAS: 'skimpas.txt',
    SKIMPBS: 'skimpbs.txt',
    SKIMPCS: 'skimpcs.txt',
    SKIMPDS: 'skimpds.txt',
    SKIMPES: 'skimpes.txt',
    SKIMPAI: 'mk2/skimpai.imp',
    MK2PS: 'mk2/grammar.txt',
    HANOI: 'mk2/HANOI.in',
    TEST: 'mk2/TEST.in',
    TESTL: 'mk2/TESTL.in',
    TESTE: 'mk2/TESTE.in',
    TESTT: 'mk2/TESTT.in',
};
// The resident loader can compile each member separately. Keep the
// original interpreter alongside its mechanically translated 9/18 edition.
export function residentMk2Sources(sources) {
    return {
        SKIMPPS: sources.MK2PS,
        AIS918: skimpai918(sources.SKIMPAI),
        HDATA: '3 1 3 0\n',
        HDVS: `%BEGIN
%EXTERNALROUTINESPEC DEFINE(%STRING(63) S)
%EXTERNALROUTINESPEC SKIMPAI(%STRING(63) S)
DEFINE("STREAM01,HDATA")
SELECT INPUT(1)
SKIMPAI("OUT")
%ENDOFPROGRAM
`,
    };
}
export const hanoiCommands = [
    ...Array.from('ABCDE', x => 'IMP SKIMP' + x + 'S,SKIMP' + x + 'O'),
    'RR(SKIMP,HANOI,OUT)',
    'IMP AIS918,AIO',
    'IMP HDVS,HDVO',
    'RUN HDVO',
];
const hashes = {
    SKIMPAS: '2b46183860d818b50b95fba32d9ff3ebb7e5a537b0ca70a8a70e43aac746bbd3',
    SKIMPBS: 'bf6f75ded9b47ed236ff606598fead895ef4a400cb8b06d55cc1098a15175112',
    SKIMPCS: '7d1ef363441a16bc227969375c9f3dba5a8b4bfc7382d094de03e6ff18b7e96f',
    SKIMPDS: '8292192a8ecce5aef2ae327a3c450ed065f333da714d8ee9867b81394fcab622',
    SKIMPES: '69b0e433b3c4d1865fadb3127ce8d796e968151f6688f6b9ff2600aeabd012d7',
    SKIMPAI: '9dc13534e9551a50443b3c363193bf18c2db3c979171f78042a7f6e076158ed7',
    MK2PS: '413e4a8cdcc7f5ef1a37969014244c7d7f207326efa47633a2d3823e75556714',
};
export async function checkMk2(key, bytes) {
    if (key === 'HANOI' || key === 'TEST' || key === 'TESTL' || key === 'TESTE' || key === 'TESTT')
        return;
    const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes));
    if (Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('') !== hashes[key])
        throw Error('Unexpected Mk II source ' + key);
}
const agency = 393216 + impiRuntime.symbols.get('AGENCY');
function read(d, name) {
    const file = d.read(name);
    if (file[0] !== 'S')
        throw Error('Expected text in ' + name);
    return encoder.encode(file.slice(1));
}
export async function guestMk2(d, name, replace, input, trace, dispatch, options = '') {
    const interpret = input !== undefined;
    const sources = [];
    const names = interpret ? ['SKIMPAI'] : ['SKIMPAS', 'SKIMPBS', 'SKIMPCS', 'SKIMPDS', 'SKIMPES', 'MK2PS'];
    for (const key of names) {
        const bytes = read(d, key);
        await checkMk2(key, bytes);
        sources.push(bytes);
    }
    const ps = interpret ? new Uint8Array() : sources.pop();
    const high = bootstrapPages(d.interpreterFile('#IMPIOBJ')).subarray(4096);
    const m = mk2Activity(sources, high, agency, name, ps, input, trace, options);
    return execute(d, m, interpret ? 'SKIMPAI' : 'SKIMP', name, interpret ? '' : 'MK2OUT', replace, dispatch);
}
export async function guestSkimp(d, interpret, replace, data, dispatch) {
    const key = interpret ? 'skimpais' : 'skimps';
    const source = read(d, key.toUpperCase());
    const grammar = interpret ? new Uint8Array() : read(d, 'SKIMPPS');
    await verifySkimpFile(key, source);
    if (!interpret)
        await verifySkimpFile('skimpps', grammar);
    const m = skimpActivity(source, grammar, encoder.encode(data), interpret, agency);
    return execute(d, m, interpret ? 'SKIMPAIS' : 'SKIMPS', interpret ? 'SKIMPO' : 'SKIMPI', interpret ? '' : 'SKIMPO', replace, dispatch);
}
async function execute(d, m, command, source, output, replace, dispatch) {
    const owner = d.process, system = d.system;
    if (owner.status !== 'input')
        throw Error('Login busy');
    const input = d.streamInput(source);
    m.set(system.cpu.memory.subarray(0x3200, 0x3230), 0x3200);
    new DataView(m.buffer).setUint32(0x3214, 0x20000);
    if (output)
        d.openOutput(output, replace);
    try {
        const program = owner.memory.subarray(activityBase);
        initialiseActivity(program, system.activityDirector);
        program.set(m.subarray(0, 0x10000));
        // The fifth module starts four 64 KiB slots beyond origin.
        program.set(m.subarray(0x11000, 0x240000), 0x11000);
        program.set(m.subarray(3000000, 3004096), 3000000);
        program.set(m.subarray(3100000, 3104096), 3100000);
        program.set(m.subarray(3200000, 3204096), 3200000);
        program.set(m.subarray(5000000, 5004096), 5000000);
        const job = system.interactive(command, { program, director: system.activityDirector ?? impiDirector.bytes }, owner);
        const disc = job.temporary;
        disc.mountInput(job.terminal, input.name, input.extents.length, offset => system.cataloguePage(job, input.extents[offset >>> 16] + (offset & 65535)));
        if (output) {
            job.terminal.set(encoder.encode(String.fromCharCode(output.length) + output), impiDirector.symbols.get('WRKEY'));
            disc.output = (offset, write) => system.outputPage(job, offset, write);
        }
        try {
            await dispatch(job);
        }
        catch (error) {
            if (error instanceof Error && error.message === 'Supervisor request rejected') {
                if (command === 'SKIMPAI')
                    throw Error(error.message + '. Check MK2OUT and the input, including the final zero for HANOI.');
                if (command === 'SKIMP')
                    throw Error(error.message + '. Check ' + source + ' for a final %ENDOFPROGRAM and newline.');
            }
            throw error;
        }
        if (job.status !== 'input')
            throw Error(job.error || command + ' ended before normal close. Check the input and file format.');
        let bytes;
        try {
            const pointer = new Uint8Array(4);
            system.transfer(job, 3400, pointer);
            const size = new DataView(pointer.buffer).getUint32(0) - 6000000;
            if (size < 0 || size > 1000000)
                throw Error('Invalid SKIMP terminal extent');
            bytes = new Uint8Array(size);
            system.transfer(job, 6000000, bytes);
        }
        finally {
            system.resumeTerminal(job);
            await dispatch(job);
        }
        if (output && !d.outputCommitted())
            throw Error(output + ' was not closed');
        return output ? output + ' saved' : new TextDecoder().decode(bytes);
    }
    finally {
        if (output)
            d.abortOutput();
    }
}
