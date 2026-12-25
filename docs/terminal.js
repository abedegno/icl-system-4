import { commandCaller } from './linkage.js?v=835d6dc00754';
import { Director, simple } from './director.js?v=48e65cee4fc8';
import { TimeShare } from './timeshare.js?v=326e9ef8e85a';
import { images } from './imp-images.js?v=c0b670b686fb';
export const banner = 'EDINBURGH MULTI-ACCESS SYSTEM';
const help = `Use IMP(SUM,SUMOBJ) or IMP SUM,SUMOBJ.
FILES                  List files
JOBS                   Show terminal and child jobs
NEW name               Enter source, finish with .END
EDIT name              Replace source, .CANCEL to abandon
LIST name              Print source
IMP source,object      Compile and save
RUN object [input]     Load and execute
name(argument)         Call a compiled external routine
RENAME old,new         Change a file name
DESTROY name           Delete a file
LOGOFF                 End this session`;
// Compact local envelope for the five original sections and their relocation
// records. The loader consumes these bytes without recompiling any source.
function encode(object) {
    return ('O' +
        JSON.stringify({
            sections: object.sections.map((b) => btoa(String.fromCharCode(...b))),
            links: object.links,
        }));
}
function decode(raw) {
    if (raw[0] !== 'O')
        throw Error('An object file is required');
    const { sections, links } = JSON.parse(raw.slice(1));
    if (!Array.isArray(sections) || sections.length !== 5 || !Array.isArray(links))
        throw Error('Invalid object file');
    return {
        sections: sections.map((s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))),
        links,
    };
}
function entries(object) {
    return object.links.filter((l) => l.kind === 11).map((l) => l.name);
}
export class Terminal {
    system = new TimeShare(512, 24, 64);
    director = new Director(this.system);
    phase = 'name';
    editing = '';
    lines = [];
    login = '';
    active;
    last;
    draft = '';
    revision = 0;
    constructor(volume) {
        const files = volume === undefined
            ? [
                ['SUM', images.examples.squares],
                ['HELLO', images.examples.hello],
                ['CHECK', images.examples.checksum],
            ].map(([name, s]) => [name, 'S' + s])
            : JSON.parse(volume);
        if (!Array.isArray(files) || files.length > 80)
            throw Error('Invalid volume');
        for (const entry of files) {
            if (!Array.isArray(entry) ||
                entry.length !== 2 ||
                typeof entry[1] !== 'string' ||
                !['S', 'O'].includes(entry[1][0]))
                throw Error('Invalid volume entry');
            this.director.write(simple(entry[0]), entry[1], entry[1][0] === 'O' ? entries(decode(entry[1])) : []);
        }
    }
    snapshot() {
        return JSON.stringify(this.director.files().map((name) => [name, this.director.read(name)]));
    }
    get prompt() {
        return { name: 'NAME:', password: 'PASSWORD:', command: ':', edit: '>' }[this.phase];
    }
    get editor() {
        return this.editing;
    }
    source(name) {
        const raw = this.director.read(name);
        if (raw[0] !== 'S')
            throw Error('Source file required');
        return raw.slice(1);
    }
    // Director resolves each user reference. Collect each file once even
    // when two routines import each other. P1 does the actual relocation.
    link(main, selected) {
        const modules = new Map();
        const pending = [main];
        for (const object of pending) {
            for (const { kind, name } of object.links) {
                if ((kind !== 12 && kind !== 13) || name === 'I#PERM' || name === 'S#IOCP')
                    continue;
                if (name.includes('#'))
                    throw Error('Unsupported IMP ' + name);
                const key = selected ?? this.director.resolve(name, kind === 13);
                if (!key)
                    continue;
                selected = undefined;
                if (modules.has(key))
                    continue;
                const library = decode(this.director.read(key));
                if (!entries(library).includes(name))
                    throw Error('Unresolved external ' + name);
                modules.set(key, library);
                pending.push(library);
            }
        }
        return modules.size || main.links.some((l) => l.kind === 13)
            ? { ...main, libraries: [...modules.values()] }
            : main;
    }
    async run(job) {
        this.active = this.last = job;
        try {
            while (job.status === 'ready') {
                const end = performance.now() + 18;
                do {
                    if (!this.system.runSlice())
                        throw Error('No runnable process');
                } while (job.status === 'ready' && performance.now() < end);
                if (job.status === 'ready')
                    await new Promise((r) => setTimeout(r, 0));
            }
            if (job.resident && job.status === 'input' && !job.error)
                return;
            if (job.status !== 'finished')
                throw Error(job.error || 'Process stopped');
        }
        finally {
            this.active = undefined;
        }
    }
    stop() {
        if (this.active?.status === 'ready')
            this.system.control(this.active, 'cancel');
    }
    async line(line) {
        if (this.active)
            throw Error('Process busy');
        const cmd = line.trim().toUpperCase();
        const d = this.director;
        if (this.phase === 'name') {
            this.login = cmd;
            this.phase = 'password';
            return '';
        }
        if (this.phase === 'password') {
            this.phase = 'name';
            if (this.login !== 'GUEST1')
                return 'INVALID NAME';
            if (line !== 'DEMO')
                return 'INVALID PASSWORD';
            this.phase = 'command';
            return 'PROCESS STARTED ' + new Date().toLocaleString('en-GB') + '\nType HELP for commands.';
        }
        if (this.phase === 'edit') {
            if (cmd !== '.END' && cmd !== '.CANCEL') {
                if (this.lines.join('\n').length + line.length + 2 > 16000 || /[^\t -~]/.test(line))
                    throw Error('Use up to 16,000 ASCII characters');
                this.lines.push(line);
                return '';
            }
            if (cmd === '.END') {
                d.write(this.editing, 'S' + this.lines.join('\n') + '\n');
                this.revision++;
            }
            const result = cmd === '.END' ? this.editing + ' saved' : 'Edit cancelled';
            this.lines = [];
            this.draft = this.editing = '';
            this.phase = 'command';
            return result;
        }
        if (!cmd)
            return '';
        const { action, name, target, input, job: request, flag } = d.interpret(line);
        switch (action) {
            case 'HELP':
                return help;
            case 'LOGOFF':
                d.forgetCommands();
                this.phase = 'name';
                this.login = '';
                return 'PROCESS STOPPED\n\n' + banner;
            case 'JOBS':
                return [
                    'JOB  NAME      STATE       P1 STEPS   FAULTS',
                    ...this.system.jobs.map((j) => {
                        const state = j.waiting ? 'page wait' : j.status === 'input' ? 'input wait' : j.status;
                        const name = j.resident ? 'TERMINAL' : j.name;
                        return (String(j.id).padEnd(5) +
                            name.padEnd(10) +
                            state.padEnd(11) +
                            String(j.userInstructions).padStart(9) +
                            String(j.faults).padStart(9));
                    }),
                ].join('\n');
            case 'FILES':
                return (d
                    .listing()
                    .map((name) => {
                    const raw = d.read(name);
                    return name.padEnd(10) + (raw[0] === 'O' ? 'OBJECT' : 'SOURCE') + '    16 pages';
                })
                    .join('\n') || 'No files');
            case 'NEW':
            case 'EDIT': {
                if (action === 'NEW' && d.files().includes(name))
                    throw Error('File already exists');
                this.draft = action === 'EDIT' ? this.source(name) : '';
                this.editing = name;
                this.phase = 'edit';
                return name + ' · enter source, then .END on a line of its own';
            }
            case 'LIST':
                return this.source(name);
            case 'RENAME': {
                if (flag)
                    throw Error(flag === 4 ? 'File already exists' : 'Cannot rename ' + name);
                this.revision++;
                return name + ' renamed ' + target;
            }
            case 'DESTROY': {
                if (flag)
                    throw Error('Cannot destroy ' + name);
                this.revision++;
                return name + ' destroyed';
            }
        }
        // Only a request accepted by the guest Director can launch a child.
        switch (request) {
            case 240: {
                const source = name;
                if (d.files().includes(target) && d.read(target)[0] !== 'O')
                    throw Error('Object would overwrite source');
                const job = this.system.submit(source, this.source(source), '', true);
                job.compileOnly = true;
                await this.run(job);
                const object = job.result;
                d.write(target, encode(object), entries(object));
                this.revision++;
                return (object.count +
                    ' STATEMENTS COMPILED SUCCESSFULLY\n' +
                    target +
                    ' · ' +
                    object.sizes[5] +
                    ' object bytes');
            }
            case 241: {
                const object = decode(d.read(name));
                if (entries(object).length)
                    throw Error('Invoke the external routine by name');
                const job = this.system.submit(name, this.link(object), input);
                await this.run(job);
                return job.output;
            }
            case 242: {
                return d.invoke(name, input, () => this.link(commandCaller(name), target), (job) => this.run(job));
            }
            default:
                if (flag === 4)
                    throw Error('Ambiguous external ' + name);
                throw Error('Unknown command · type HELP');
        }
    }
}
