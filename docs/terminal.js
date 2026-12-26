import { Director, simple, sourceLimit } from './director.js?v=80af62580ede';
import { TimeShare, outcomes } from './timeshare.js?v=f9cefcbf157a';
import { unpack } from './imp-object.js?v=8357105b30a5';
import { checkCompilerSource } from './imp-self.js?v=d9cd7687a48a';
import { bciSource } from './bci.js?v=bfc8bb2a1e1e';
import { fileCommands } from './file-commands.js?v=25e2ef77c1c0';
import { prepareSource } from './compiler-port.js?v=96e33d2c7817';
import { packSource, unpackSource } from './program-file.js?v=9988420482e0';
import { buildSource } from './build-program.js?v=6bf64f84df79';
import { factory } from './terminal-factory.js?v=171d0a53b1ca';
const sources = {
    BCI: bciSource,
    FCMD: fileCommands,
    PREP: prepareSource,
    PACK: packSource,
    UNPACK: unpackSource,
    BUILD: buildSource,
};
export const interpreterCommands = Object.keys(sources)
    .map((key) => 'IMP ' + key + 'S,' + key + 'O')
    .concat('INSTALL BCIO');
export const systemSources = ['MINPERMS', 'ASSS', 'SYSGENS', 'CALLS'];
export const systemCommands = ['IMP ASSS,ASSO', 'IMP SYSGENS,SYSGENO', 'IMP CALLS,CALLO'];
export const banner = 'EDINBURGH MULTI-ACCESS SYSTEM';
const help = `Use IMP(SUM,SUMOBJ) or IMP SUM,SUMOBJ.
FILES                  List files
JOBS                   Show terminal and child jobs
NEW name               Enter source, finish with .END
EDIT name              Replace source, .CANCEL to abandon
LIST name              Print source
IMP source,object      Compile and save
ASSEMBLE MINPERMS      Stage MINPERM using ASSO
INSTALL object         Replace the interpreter
RUN object [input]     Load and execute
name(argument)         Call a compiled external routine
RENAME old,new         Change a file name
DESTROY name           Delete a file
LOGOFF                 End this session`;
function decodeLegacy(raw) {
    const { sections, links } = JSON.parse(raw);
    if (!Array.isArray(sections) || sections.length !== 5 || !Array.isArray(links))
        throw Error('Invalid object file');
    return {
        sections: sections.map((s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))),
        links,
    };
}
export class Terminal {
    user;
    machine;
    installed;
    systemImage;
    get guestVolume() {
        return this.systemImage !== undefined;
    }
    get director() {
        return this.machine;
    }
    get system() {
        return this.machine.system;
    }
    get customInterpreter() {
        return this.installed !== undefined || this.guestVolume;
    }
    phase = 'name';
    editing = '';
    lines = [];
    entered = 0;
    login = '';
    active;
    last;
    draft = '';
    revision = 0;
    constructor(volume, packaged = false, system, user = 'GUEST1') {
        this.user = user;
        const files = volume === undefined ? [] : JSON.parse(volume);
        if (Array.isArray(files) && files.at(-1)?.[0] === '#BCI') {
            const [, image] = files.pop();
            if (!packaged) {
                if (typeof image !== 'string' || image[0] !== 'B')
                    throw Error('Invalid interpreter snapshot');
                this.installed = image.slice(1);
            }
        }
        if (Array.isArray(files) && files.at(-1)?.[0] === '#SYS') {
            const [, image] = files.pop();
            if (!packaged) {
                if (typeof image !== 'string' || image[0] !== 'V')
                    throw Error('Invalid system snapshot');
                this.systemImage = image.slice(1);
            }
        }
        this.machine = new Director(system ?? new TimeShare(2048, 48, 64), volume === undefined ? factory : [], this.installed, this.systemImage);
        if (!Array.isArray(files) || files.length > 80)
            throw Error('Invalid volume');
        for (const entry of files) {
            if (!Array.isArray(entry) ||
                entry.length !== 2 ||
                typeof entry[1] !== 'string' ||
                !['S', 'O'].includes(entry[1][0]))
                throw Error('Invalid volume entry');
            const name = simple(entry[0]), value = entry[1];
            if (value.startsWith('S'))
                this.director.write(name, value);
            else if (value.startsWith('O{'))
                this.director.saveObject(name, decodeLegacy(value.slice(1)));
            else
                this.director.restoreObject(name, unpack(value.slice(1)));
        }
    }
    async importCompilerSource(bytes) {
        const source = new Uint8Array(bytes);
        await checkCompilerSource(source);
        if (this.phase !== 'command' || this.active)
            throw Error('Log in and wait for the command prompt');
        if (this.director.files().includes('IMP918S'))
            throw Error('IMP918S already exists');
        const result = this.director.saveSource('IMP918S', new TextDecoder().decode(source));
        this.revision++;
        return result;
    }
    importInterpreterSources() {
        return this.importSources(Object.fromEntries(Object.entries(sources).map(([key, value]) => [key + 'S', value])), 'BCI');
    }
    importSystemSources(files) {
        return this.importSources(Object.fromEntries(systemSources.map((k) => [k, files[k]])), 'System');
    }
    importSources(files, project) {
        if (this.phase !== 'command' || this.active)
            throw Error('Wait for the command prompt');
        const names = this.director.files(), added = [];
        for (const source of Object.keys(files)) {
            const key = source.slice(0, -1);
            if (names.includes(source) || (source !== 'MINPERMS' && names.includes(key + 'O')))
                throw Error(project + ' build files already exist for ' + key);
        }
        try {
            for (const [key, source] of Object.entries(files)) {
                this.director.saveSource(key, source);
                added.push(key);
            }
        }
        catch (error) {
            for (const name of added)
                this.director.call(163, name);
            throw error;
        }
        this.revision++;
        return added.join(', ') + ' saved';
    }
    snapshot(includeBoot = true) {
        const files = this.director.files().map((name) => [name, this.director.read(name, true)]);
        if (includeBoot && this.systemImage !== undefined)
            files.push(['#SYS', 'V' + this.systemImage]);
        if (includeBoot && this.installed !== undefined)
            files.push(['#BCI', 'B' + this.installed]);
        return JSON.stringify(files);
    }
    recover(snapshot) {
        const restored = new Terminal(snapshot);
        this.adopt(restored);
    }
    adopt(restored) {
        this.systemImage = restored.systemImage;
        this.machine = restored.director;
        this.installed = restored.installed;
        this.last = undefined;
    }
    async bootSystem() {
        if (this.phase !== 'command' || this.active)
            throw Error('Wait for the command prompt');
        if (this.director.command('ASSEMBLE MINPERMS') !== 'ASSEMBLE')
            throw Error('Rebuild the command interpreter to enable ASSEMBLE');
        await this.line('ASSEMBLE MINPERMS');
        const image = await this.director.generateSystem((job) => this.run(job));
        const files = JSON.parse(this.snapshot(false));
        const trial = new Terminal(JSON.stringify([...files, ['#SYS', 'V' + image]]));
        const result = trial.director.interpret('FILES');
        if (!result.handled ||
            result.action !== 'FILES' ||
            trial.director.command('IMP SUM,OBJ') !== 'IMP' ||
            trial.snapshot(false) !== JSON.stringify(files))
            throw Error('System volume boot check failed');
        this.adopt(trial);
        this.revision++;
        return 'Booted guest system volume · MINPERM, #CALL, #BCI and #IMP918';
    }
    restoreInterpreter() {
        if (this.phase !== 'command' || this.active)
            throw Error('Wait for the command prompt');
        this.recover(this.snapshot(false));
        this.revision++;
    }
    replaceInterpreter(name) {
        const backup = this.snapshot();
        try {
            const image = this.director.activateInterpreter();
            const listing = this.director.interpret('FILES');
            if (listing.action !== 'FILES' ||
                !listing.handled ||
                this.director.command('INSTALL ' + name) !== 'INSTALL')
                throw Error('Interpreter command check failed');
            this.installed = image;
            this.revision++;
            return name + ' installed as #BCI · ' + atob(image).length + ' file bytes';
        }
        catch (error) {
            this.recover(backup);
            throw Error('Previous interpreter restored. ' +
                (error instanceof Error ? error.message : String(error)));
        }
    }
    get prompt() {
        return { name: 'NAME:', password: 'PASSWORD:', command: ':', edit: '>' }[this.phase];
    }
    get editor() {
        return this.editing;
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
            if (job.parent) {
                while (job.parent.status === 'ready')
                    if (!this.system.runSlice())
                        throw Error('Parent stalled');
                const notice = this.director.completion();
                if (notice.id !== job.id || outcomes[notice.outcome - 1] !== job.status)
                    throw Error('Missing child completion');
            }
            if (job.guestCompiler && job.status === 'failed' && !job.error)
                this.director.compilerReport();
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
            if (this.login !== this.user)
                return 'INVALID NAME';
            if (line !== 'DEMO')
                return 'INVALID PASSWORD';
            this.phase = 'command';
            return 'PROCESS STARTED ' + new Date().toLocaleString('en-GB') + '\nType HELP for commands.';
        }
        if (this.phase === 'edit') {
            if (cmd !== '.END' && cmd !== '.CANCEL') {
                if (this.entered + line.length + 1 > sourceLimit || /[^\t -~]/.test(line))
                    throw Error('Use up to 458,747 ASCII characters');
                this.lines.push(line);
                this.entered += line.length + 1;
                return '';
            }
            const result = cmd === '.END'
                ? d.saveSource(this.editing, this.lines.join('\n') + '\n')
                : 'Edit cancelled';
            if (cmd === '.END')
                this.revision++;
            this.lines = [];
            this.entered = 0;
            this.draft = this.editing = '';
            this.phase = 'command';
            return result;
        }
        if (!cmd)
            return '';
        if (/^SYSGEN(?:\s|\(|$)/.test(cmd))
            d.forgetCommands();
        const { action, install, name, target, input, job: request, flag, message, changed, edit, handled, } = d.interpret(line);
        if (install && action === 'INSTALL')
            return this.replaceInterpreter(name);
        if (changed)
            this.revision++;
        if (edit) {
            this.draft = message;
            this.editing = name;
            this.phase = 'edit';
            return name + ' · enter source, then .END on a line of its own';
        }
        if (handled && !request)
            return message;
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
        }
        // Only a request accepted by the guest Director can launch a child.
        switch (request) {
            case 240: {
                const job = this.system.submit(name, d.compilerProgram());
                await this.run(job);
                const object = d.compilerReport(action === 'ASSEMBLE');
                if (action === 'ASSEMBLE')
                    return 'ASSS · ' + object.size + ' bytes staged';
                this.revision++;
                return (object.count +
                    ' STATEMENTS COMPILED SUCCESSFULLY\n' +
                    target +
                    ' · ' +
                    object.size +
                    ' object bytes');
            }
            case 241: {
                const job = this.system.submit(name, d.buildProgram(), input);
                await this.run(job);
                return job.output;
            }
            case 242: {
                return d.invoke(name, input, (job) => this.run(job));
            }
            default:
                if (flag === 4)
                    throw Error('Ambiguous external ' + name);
                throw Error('Unknown command · type HELP');
        }
    }
}
