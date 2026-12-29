// Experimental text service subset for the archived ECMI05 interpreters.
// All service entries run in paged P1. The register link is IMP 9/18's.
import { initialiseActivity } from './imp8.js?v=21896aab4af2';
import { impiDirector } from './impi-runtime.js?v=9a5dcbe39671';
import { compileArchive, start } from './imp-self.js?v=b69fc7c8c63c';
import { gla } from './imp-object.js?v=2d85f2095a6c';
import { support, runtime, keyboard, output, names } from './edinburgh-support.js?v=09fc763cea73';
const services = new Map(Object.entries({
    'S#COMREG': 'COMREG', 'S#SIGNAL': 'SIGNAL', 'S#IOCP': 'IOCP', 'S#INT': 'INT',
    'S#READ': 'READNUM', READSTRI: 'READSTR', DEFINE: 'DEFINE', SMADDR: 'SMADDR',
    TIME: 'TIME', CPUTIME: 'CPU', PROMPT: 'PROMPT',
    NEWSMFIL: 'BACK', CLOSESTR: 'BACK', CLEAR: 'BACK', PERMITFI: 'BACK', 'S#SVC': 'BACK',
}));
function standaloneLogo(d, version) {
    const source = d.read(version === '27' ? 'OLDLOGOS' : 'AI2LOG72');
    if (source[0] !== 'S')
        throw Error('Expected LOGO source file');
    return compileArchive(new TextEncoder().encode(source.slice(1)));
}
// The resident terminal reads the object compiled by the login's IMP.
// Relocation and construction of the service image remain host work.
function prepareLogo(d, version) {
    const encoder = new TextEncoder();
    const dict = d.read(version === '27' ? 'OLDNAMES' : 'LOGNAM72');
    if (dict[0] !== 'S' || dict.length > 65536)
        throw Error('Expected LOGO dictionary file');
    const obj = d.system.residentCommands ? d.library('LOGOBJ') : standaloneLogo(d, version);
    const links = obj.links.filter(l => l.kind !== 15);
    const entries = new Map(links.filter(l => l.kind === 12 && l.name !== 'I#PERM').map(l => [l.name, 0]));
    const { cpu, v } = start({ ...obj, links }, 8388608, entries, 0x20000);
    for (const ref of obj.links) {
        if (ref.kind === 15)
            v.setUint32(gla + ref.offset, 0xf00000);
        if (ref.kind !== 12 || ref.name === 'I#PERM')
            continue;
        v.setUint32(gla + ref.offset, runtime);
        v.setUint32(gla + ref.offset + 8, runtime + support.symbols.get(services.get(ref.name) ?? 'FAIL'));
    }
    cpu.memory.set(support.bytes, runtime);
    cpu.memory.set(encoder.encode(dict.slice(1)), names);
    return cpu.memory;
}
export function guestEdinburgh(d, version) {
    const pop = version === 'pop2', owner = d.process, system = d.system;
    const encoder = new TextEncoder();
    if (owner.status !== 'input')
        throw Error('Login busy');
    const program = system.activitySpace(owner);
    if (pop) {
        // CREATEP transfers the guest's five ranges into this empty activity.
        initialiseActivity(program, system.activityDirector);
    }
    else {
        const m = prepareLogo(d, version);
        initialiseActivity(program, system.activityDirector);
        program.set(m.subarray(0, 0x10000));
        program.set(m.subarray(0x11000, 0x220000), 0x11000);
        program.set(system.cpu.memory.subarray(0x3200, 0x3230), 0x3200);
        new DataView(program.buffer, program.byteOffset).setUint32(0x3214, 0x20000);
    }
    const job = system.interactive(pop ? 'POP2' : version === '27' ? 'OLDLOGO' : 'AI2LOGO', { program, director: system.activityDirector ?? impiDirector.bytes, transferImage: pop }, owner);
    async function run(dispatch, text = '') {
        if (job.status === 'input') {
            const bytes = encoder.encode(text);
            if (!bytes.length)
                system.transfer(job, runtime + support.symbols.get('DONE'), Uint8Array.of(1), true);
            const bounds = new DataView(new ArrayBuffer(8));
            bounds.setUint32(0, keyboard);
            bounds.setUint32(4, keyboard + bytes.length);
            system.transfer(job, keyboard, bytes, true);
            system.transfer(job, runtime + support.symbols.get('NEXT'), new Uint8Array(bounds.buffer), true);
            system.resumeTerminal(job);
        }
        await dispatch(job);
        if (job.status === 'finished') {
            if (pop && text)
                throw Error('POP2 ended before returning to the prompt');
            return { output: '', prompt: '' };
        }
        if (job.status !== 'input')
            throw Error(job.error || job.status);
        const end = new Uint8Array(4);
        system.transfer(job, 3400, end);
        const size = new DataView(end.buffer).getUint32(0) - output;
        if (size < 0 || size > 4096)
            throw Error('Invalid output');
        const bytes = new Uint8Array(size);
        system.transfer(job, output, bytes);
        new DataView(end.buffer).setUint32(0, output);
        system.transfer(job, 3400, end, true);
        const field = new Uint8Array(16);
        system.transfer(job, runtime + support.symbols.get('MESSAGE'), field);
        return { output: new TextDecoder().decode(bytes), prompt: new TextDecoder().decode(field.slice(1, 1 + field[0])) };
    }
    return { run, job };
}
