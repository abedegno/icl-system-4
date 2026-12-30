import { guestSkimp, guestMk2, residentMk2Sources, mk2Files, checkMk2 } from './skimp-guest.js?v=24fb7362382c';
import { verifySkimp } from './skimp.js?v=9c2b404959c8';
import { guestEdinburgh } from './logo-guest.js?v=db1a9cf8239c';
import { openImpi } from './imp8.js?v=b31ed7274153';
import { Director, bootDisc, simple, sourceLimit } from './director.js?v=831bb1ca7318';
import { TimeShare, outcomes } from './timeshare.js?v=708884fc97eb';
import { unpack } from './imp-object.js?v=32f008e76478';
import { checkCompilerSource } from './imp-self.js?v=ce96ae6bdd59';
import { bciSource } from './bci.js?v=7e018e6b8648';
import { fileCommands } from './file-commands.js?v=79468e880ebd';
import { prepareSource } from './compiler-port.js?v=1fd8b5105468';
import { packSource, unpackSource } from './program-file.js?v=e2ad40c06b6e';
import { buildSource } from './build-program.js?v=586ff4233288';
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
export const systemSources = [
    'MINPERMS', 'ASSS', 'SYSGENS', 'CALLS', 'POPLDS', 'POPRTS', 'PERMRTS', 'BASEFS',
    'INTPERMS', 'SINTS', 'INTSYSS', 'INTEXTS', 'NEWEDS', 'PDIAGS', 'VAGRENS', 'UTILITS',
    'I8EXTS', 'I8LOADS', 'IMP918S', 'DIRS', 'SUPERS', 'BOOTS',
];
export function systemFile(name, version) {
    const alternate = version === '8e' && ['SINTS', 'INTSYSS', 'I8EXTS', 'I8LOADS'].includes(name);
    return name.toLowerCase() + (alternate ? '-8e' : '') + '.txt';
}
export function buildCommands(version) {
    return [
        ...interpreterCommands.slice(0, -1),
        'IMP IMP918S,SYS918', 'IMP ASSS,ASSO', 'IMP SYSGENS,SYSGENO', 'IMP CALLS,CALLO', 'IMP POPLDS,POPLDO',
        'IMP BASEFS,BASEFO', 'IMP I8LOADS,I8LOADO',
        version === '8e' ? 'IMP(SINTS,SINTR,LPUTOPT)' : 'IMP(SINTS,SINTR,LPUT)',
        'IMP(INTSYSS,INTSYSR,LPUT)', 'IMP(INTEXTS,INTEXTR,LPUT)', 'IMP(NEWEDS,NEWEDR,LPUT)',
        'IMP(PDIAGS,PDIAGR,LPUT)', 'IMP(VAGRENS,VAGRENR,LPUT)', 'IMP(UTILITS,UTILITR,LPUT)',
        version === '8e' ? 'IMP(I8EXTS,I8EXTR,LPUT)' : 'IMP(I8EXTS,I8EXTR,LPUTMON)',
    ];
}
export const systemCommands = buildCommands('8d');
export const banner = 'EDINBURGH MULTI-ACCESS SYSTEM';
const standardNames = ['MANAGR.BASEFILE', '', 'SS#LIB', 'SS#LIB', 'MANAGR.BASELIB', '', ''];
const help = `Use IMP(SUM,SUMOBJ) or IMP SUM,SUMOBJ.
POP2                   After IMP POP2V11S,POP2OBJ. Return with .END
E(old/new)             ECCE 2.1. E(old) replaces old on %C. G reads a line
CHECK(in/out)          Check IMP. Omit /out for terminal diagnostics
SOAP(in/out)           Format IMP. Use /.TT to preview
LAYOUT(in/out)         Set a document ending in a line containing $E
E78(old/new)           June 1978 ECCE. %C saves
PEEP(file)             Inspect text with P. %C returns
RECAP                  Inspect recent supplement output
AML                    Try WRITE(2+3) then %FINISH
CONFER                 Enter grammar and dictionary. E exits at >
DSKCLC                 DESK-CALC. Try WRITE(SQRT(2)) then %FINISH
.ECCE in,out,deck      Feed a command file to E
.SKIMP HANOI           Mk II to MK2OUT (.SKIMP TEST REPLACE for the monitor deck)
.SKIMPAI 3 1 3 0       Run MK2OUT (optional /TR before the input)
.SKIMPS                Compile SKIMPI to SKIMPO (.SKIMPS REPLACE to overwrite)
.SKIMPAIS 10           Assemble and run SKIMPO with input 10
IMPI                   Enter IMP 8, finish with %ENDOFPROGRAM
IMP(source,obj,MON)    Keep diagnostics for a compiled external routine
IMPI(,obj)             Load an external routine from an object file (8d)
USERLIB(name)          Select or create a library for commands, RUN and IMPI (8d)
INSERTFILE(obj)        Register an object file in the current index
APPENDLIB(name)        Search this index after the current entries
REMOVELIB(name)        Detach an appended index
USERLIB()              Clear the selection
VAGRANCY               Analyse the last IMPI routine trace (8d and 8e)
VAGRANCY(name)         Save the report in a new text file
VAGRANCY(name,REPLACE) Replace a single-segment text file
IMPI(/name)            Reserve NAME for SELECTOUTPUT(9) or $SENDTO NAME (8e or 8.5)
IMPIP(prog/name)       Run PROG with output stream 9 assigned to NAME
                       Add ,REPLACE after NAME to overwrite text
IMPIP(name)            Feed a text file to IMP 8
FAULTS(name)           Extract diagnostics from a listing
PAGE(name)             Paginate a text file and display printer output
FILES                  List files
JOBS                   Show terminal and child jobs
NEW name               Enter source, finish with .END
EDIT name              Replace source, .CANCEL to abandon
LIST name              Print source
IMP source,obj[,list]  Compile and save. Use a new name for the listing.
ASSEMBLE MINPERMS      Stage MINPERM using ASSO
ASSEMBLE INTPERMS      Stage the IMP 8 interpreter PERM
ASSEMBLE PERMRTS       Stage the shared PERM services
ASSEMBLE POPRTS        Stage the POP-2 runtime
INSTALL object         Replace the interpreter
RUN object [input]     Load and execute
name(argument)         Call a compiled external routine
RENAME old,new         Change a file name
DESTROY name           Delete a file
#LISTSFI               Inspect Director system file names
#SETBASE(object)       Select a private interpreter for the next login
#NEWBASE               Select MANAGR.NEWBASE and MANAGR.NEWLIB
#BASE                  Return to the standard subsystem at next login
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
    sints;
    site;
    machine;
    savedFiles;
    pendingStack;
    privateImage;
    privateError;
    selection;
    runningPrivate = false;
    get privateBase() { return this.runningPrivate; }
    shared;
    installed;
    systemImage;
    get guestVolume() {
        return this.systemImage !== undefined;
    }
    get director() {
        return this.machine;
    }
    get system() {
        return this.site ?? this.machine.system;
    }
    get customInterpreter() {
        return this.runningPrivate || this.installed !== undefined || this.guestVolume;
    }
    outputName;
    get pendingOutput() {
        return this.outputName;
    }
    edinburgh;
    languagePrompt = '';
    interpreter;
    impPrompt = '';
    async converse(text) {
        if (text.length > 65536 || /[^\x00-\x7f]/.test(text))
            throw Error('IMPI accepts up to 65,535 ASCII characters per line');
        this.phase = 'command';
        try {
            const reply = await this.interpreter.exchange(text, (job) => this.run(job));
            this.impPrompt = reply.prompt;
            if (!reply.done)
                this.phase = 'impi';
            if (reply.done && this.outputName && this.director.outputCommitted()) {
                this.revision++;
                return reply.output + this.outputName + ' saved';
            }
            if (reply.printer !== undefined)
                return reply.printer + '\n' + reply.output;
            return reply.output;
        }
        finally {
            if (this.phase !== 'impi') {
                this.interpreter = undefined;
                if (this.outputName)
                    this.director.abortOutput();
                this.outputName = undefined;
            }
        }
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
    constructor(volume, packaged = false, system, user = 'GUEST1', sints = '8d', site) {
        this.user = user;
        this.sints = sints;
        this.site = site;
        this.shared = !!system;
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
        if (Array.isArray(files) && files.at(-1)?.[0] === '#SFI') {
            const entry = files.pop();
            if (!packaged) {
                const names = JSON.parse(entry[1]);
                if (!Array.isArray(names) || names.length !== standardNames.length ||
                    names.some(n => typeof n !== 'string' || !/^[ -~]{0,15}$/.test(n)))
                    throw Error('Invalid system names');
                this.selection = names;
            }
        }
        let stack = 2;
        if (system?.residentCommands && files.at(-1)?.[0] === '#STACK') {
            stack = Number(files.pop()[1]);
            if (!Number.isInteger(stack) || stack < 2 || stack > 8)
                throw Error('Invalid stack option');
        }
        if (site) {
            if (system || this.installed || this.systemImage)
                throw Error('Use a fresh basefile site');
            this.savedFiles = volume === undefined ? undefined : JSON.stringify(files);
            site.register(this);
            return;
        }
        this.machine = new Director(system ?? new TimeShare(2048, 48, 64, {}, bootDisc(this.systemImage)), system?.residentCommands ? this.options(stack) : volume === undefined ? factory : [], this.installed, this.systemImage, sints, system && !system.residentCommands ? undefined : [user, ...(this.selection ?? standardNames)]);
        this.restoreFiles(files);
    }
    options(stack) {
        return [[15504, btoa(String.fromCharCode(0, 0, 0, stack))]];
    }
    nextStack() {
        if (this.pendingStack !== undefined)
            return this.pendingStack;
        const bytes = new Uint8Array(4);
        this.system.transfer(this.director.process, 15504, bytes);
        return bytes[3];
    }
    restoreFiles(files) {
        if (!Array.isArray(files) || files.length > 80)
            throw Error('Invalid volume');
        for (const entry of files) {
            if (!Array.isArray(entry) ||
                entry.length !== 2 ||
                typeof entry[1] !== 'string' ||
                !['S', 'O', 'L'].includes(entry[1][0]))
                throw Error('Invalid volume entry');
            const name = simple(entry[0]), value = entry[1];
            if (value.startsWith('S'))
                this.director.write(name, value);
            else if (value.startsWith('L'))
                this.director.restoreLibrary(name, unpack(value.slice(1)));
            else if (value.startsWith('O{'))
                this.director.saveObject(name, decodeLegacy(value.slice(1)));
            else
                this.director.restoreObject(name, unpack(value.slice(1)));
        }
    }
    startBase() {
        const names = this.selection ?? standardNames;
        const name = names[0];
        // A resident login may already have connected this exact private file.
        if (this.system.mountedBase && (name === 'MANAGR.BASEFILE' || this.system.mountedBase === this.user + '.' + name))
            return;
        let image = this.installed;
        const local = name !== 'MANAGR.BASEFILE' && name !== 'MANAGR.NEWBASE' && name !== '#BCI';
        if (this.site) {
            if (local && !this.privateImage)
                throw this.privateError ?? Error('Private basefile missing');
            if (name === 'MANAGR.NEWBASE' && !this.site.trial)
                throw Error('MANAGR.NEWBASE missing');
            this.machine = new Director(this.site, this.savedFiles === undefined ? factory : [], local ? this.privateImage : undefined, undefined, this.sints, [this.user, ...names]);
            try {
                this.restoreFiles(JSON.parse(this.savedFiles ?? '[]'));
                if (this.director.command('FILES') !== 'FILES')
                    throw Error('Invalid basefile');
            }
            catch (error) {
                this.site.disconnect(this.director);
                throw error;
            }
            this.last = undefined;
            this.runningPrivate = local;
            this.privateImage = this.privateError = undefined;
            return;
        }
        if (local)
            image = this.director.stageBase(name);
        if (name === 'MANAGR.NEWBASE')
            throw Error('MANAGR.NEWBASE missing');
        const files = JSON.parse(this.snapshot(false));
        files.push(['#SFI', JSON.stringify(names)]);
        if (this.systemImage)
            files.push(['#SYS', 'V' + this.systemImage]);
        if (image)
            files.push(['#BCI', 'B' + image]);
        const next = new Terminal(JSON.stringify(files), false, undefined, this.user, this.sints);
        if (next.director.command('FILES') !== 'FILES')
            throw Error('Invalid basefile');
        this.machine = next.director;
        this.last = undefined;
        this.runningPrivate = local;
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
    async importMk2(files) {
        const sources = {};
        for (const key of Object.keys(mk2Files)) {
            await checkMk2(key, files[key]);
            sources[key] = new TextDecoder().decode(files[key]);
        }
        if (this.phase !== 'command' || this.active)
            throw Error('Wait for the command prompt');
        const names = this.director.files();
        if (this.system.residentCommands)
            Object.assign(sources, residentMk2Sources(sources));
        const added = [];
        try {
            for (const [name, source] of Object.entries(sources)) {
                if (names.includes(name)) {
                    if ((!this.system.residentCommands && name === 'HANOI') || name.startsWith('TEST'))
                        continue;
                    throw Error(name + ' already exists');
                }
                this.director.saveSource(name, source);
                added.push(name);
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
    async importSkimp(files, source) {
        await verifySkimp(files);
        if (this.phase !== 'command' || this.active)
            throw Error('Wait for the command prompt');
        const names = this.director.files();
        const added = [];
        try {
            for (const key of ['skimps', 'skimpps', 'skimpais']) {
                const bytes = files[key];
                const name = key.toUpperCase();
                if (names.includes(name))
                    throw Error(name + ' already exists');
                // Preserve SKIMPS's original EM byte, which the editor rejects.
                this.director.write(name, 'S' + new TextDecoder().decode(bytes));
                added.push(name);
            }
            if (!names.includes('SKIMPI')) {
                this.director.saveSource('SKIMPI', source);
                added.push('SKIMPI');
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
    importPop2(files) {
        return this.importSources(files, 'POP2');
    }
    importLogo(files) {
        return this.importSources(files, 'LOGO');
    }
    importInterpreterSources() {
        return this.importSources(Object.fromEntries(Object.entries(sources).map(([key, value]) => [key + 'S', value])), 'BCI');
    }
    async importSystemSources(files) {
        if (this.sints === '8.5')
            throw Error('No March 1978 SYSGEN recipe');
        const names = this.director.files();
        for (const cmd of buildCommands(this.sints).slice(interpreterCommands.length - 1)) {
            const output = cmd.split(',')[1];
            if (names.includes(output))
                throw Error('System build files already exist for ' + output);
        }
        const members = new Map(systemSources.map(k => [k, files[k]]));
        await checkCompilerSource(new TextEncoder().encode(files.IMP918S));
        // The standalone compiler exercise may have already loaded this listing.
        if (names.includes('IMP918S')) {
            if (this.director.read('IMP918S') !== 'S' + files.IMP918S)
                throw Error('Existing IMP918S differs from the archive');
            members.delete('IMP918S');
        }
        return this.importSources(Object.fromEntries(members), 'System');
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
                // SINTS contains two NULs in the archived listing. Preserve them.
                if (project === 'System' && key === 'SINTS')
                    this.director.write(key, 'S' + source);
                else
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
        const files = this.pendingStack !== undefined || this.site && !this.machine?.process.record
            ? JSON.parse(this.savedFiles ?? '[]') : this.director.files().filter(name => !(this.system.residentCommands && name.startsWith('SS#'))).map((name) => [name, this.director.read(name, true)]);
        if (includeBoot && this.system.residentCommands)
            files.push(['#STACK', String(this.nextStack())]);
        if (includeBoot && this.selection)
            files.push(['#SFI', JSON.stringify(this.selection)]);
        if (includeBoot && this.systemImage !== undefined)
            files.push(['#SYS', 'V' + this.systemImage]);
        if (includeBoot && this.installed !== undefined)
            files.push(['#BCI', 'B' + this.installed]);
        return JSON.stringify(files);
    }
    recover(snapshot) {
        const restored = new Terminal(snapshot, false, undefined, this.user, this.sints);
        this.adopt(restored);
    }
    adopt(restored) {
        this.systemImage = restored.systemImage;
        this.machine = restored.director;
        this.installed = restored.installed;
        this.selection = restored.selection;
        this.runningPrivate = restored.runningPrivate;
        this.last = undefined;
    }
    async bootSystem() {
        if (this.sints === '8.5')
            throw Error('No March 1978 SYSGEN recipe');
        if (this.site)
            throw Error('Use the standalone terminal for SYSGEN');
        if (this.phase !== 'command' || this.active)
            throw Error('Wait for the command prompt');
        if (this.director.command('ASSEMBLE MINPERMS') !== 'ASSEMBLE')
            throw Error('Rebuild the command interpreter to enable ASSEMBLE');
        this.director.forgetCommands();
        await this.line('ASSEMBLE DIRS');
        await this.line('ASSEMBLE SUPERS');
        await this.line('ASSEMBLE BOOTS');
        await this.line('ASSEMBLE INTPERMS');
        await this.line('ASSEMBLE PERMRTS');
        await this.line('ASSEMBLE POPRTS');
        await this.line('ASSEMBLE MINPERMS');
        this.director.forgetCommands();
        await this.line('INSTALL BCIO,STAGE');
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
        return ((this.system.systemPages ? 'IPL 120 · Supervisor and Director loaded from disc\n' : '') +
            'Booted guest system volume · MINPERM, #CALL, #BCI and #IMP918' +
            (this.director.hasImpi ? ' · #IMPIOBJ' : ''));
    }
    restoreInterpreter() {
        if (this.site)
            throw Error('Use #BASE on this machine');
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
            this.runningPrivate = false;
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
        return { data: this.languagePrompt, ecce: this.languagePrompt, pop2: this.languagePrompt, logo: this.languagePrompt, impi: this.impPrompt, name: 'NAME:', password: 'PASSWORD:', command: ':', edit: '>' }[this.phase];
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
            if (job.interactive && job.status === 'input')
                return;
            const caller = job.activityOwner ?? job.parent;
            if (caller) {
                while (caller.status === 'ready')
                    if (!this.system.runSlice())
                        throw Error('Parent stalled');
                const notice = this.director.completion();
                if (job.basefile)
                    this.revision += this.director.catalogueChanges();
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
    get canInterrupt() {
        if (this.phase === 'ecce')
            return this.director.acceptsIdentifiers;
        return !!this.interpreter && ['IMPI', 'IMPIP'].includes(this.interpreter.job.name) &&
            (this.phase === 'impi' || this.active === this.interpreter.job);
    }
    async interrupt(identifier) {
        if (this.phase === 'ecce') {
            this.director.queueIdentifier(identifier.toUpperCase());
            return '';
        }
        if (!this.canInterrupt)
            throw Error('No active IMPI console');
        const wake = this.interpreter.interrupt(identifier.toUpperCase());
        if (wake && this.phase === 'impi')
            return this.converse('');
        return '';
    }
    stop() {
        if (this.active?.status === 'ready')
            this.system.control(this.active, 'cancel');
    }
    async language(line, pop = false) {
        const d = this.director;
        if (/[^\x00-\x7f]/.test(line) || line.length >= 4096)
            throw Error('Use a short ASCII line');
        const cmd = line.trim().toUpperCase();
        const entering = !this.edinburgh;
        const session = this.edinburgh ??= guestEdinburgh(d, pop ? 'pop2' : cmd === '.OLDLOGO' ? '27' : '72');
        try {
            const result = await session.run(job => this.run(job), entering || cmd === '.END' ? '' : line + '\n');
            this.languagePrompt = result.prompt;
            return result.output;
        }
        finally {
            if (session.job.status === 'input')
                this.phase = session.job.name === 'POP2' ? 'pop2' : 'logo';
            else {
                this.phase = 'command';
                this.edinburgh = undefined;
            }
        }
    }
    async line(line) {
        if (this.active)
            throw Error('Process busy');
        const cmd = line.trim().toUpperCase();
        const d = this.director;
        if (this.phase === 'ecce' || this.phase === 'data') {
            try {
                const reply = d.continueInput(line);
                if (reply.changed)
                    this.revision++;
                this.languagePrompt = reply.prompt;
                return reply.message;
            }
            finally {
                if (!d.awaitingLine)
                    this.phase = 'command';
            }
        }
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
            if (this.pendingStack !== undefined) {
                this.machine = new Director(this.system, this.options(this.pendingStack), this.installed, undefined, this.sints, [this.user, ...standardNames]);
                this.restoreFiles(JSON.parse(this.savedFiles));
                this.pendingStack = undefined;
            }
            if (this.selection || this.site) {
                try {
                    this.startBase();
                }
                catch (e) {
                    if (!this.selection)
                        throw e;
                    const failed = this.selection[0];
                    this.selection[0] = 'MANAGR.BASEFILE';
                    this.selection[4] = 'MANAGR.BASELIB';
                    this.revision++;
                    return 'Cannot start ' + failed + ' (' + String(e) + '). Log in again for the standard basefile.';
                }
            }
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
        if (this.phase === 'impi') {
            // A session owns just one persistent destination. A different
            // stream would disappear with the interpreter's private files.
            const send = /^\$SEND\s*TO\s*([A-Z][A-Z0-9]*)$/.exec(cmd);
            if (send && (!this.interpreter?.sendToEnabled() || send[1] !== this.outputName)) {
                if (this.outputName && this.interpreter?.sendToEnabled())
                    throw Error('This session reserved ' + this.outputName + '. Use $SENDTO ' + this.outputName);
                if (this.outputName)
                    throw Error('$SENDTO requires the separate SINTS 8e volume');
                throw Error('Reserve the file at startup with IMPI(/' + send[1] + ') before using $SENDTO');
            }
            return this.converse(line + '\n');
        }
        if (this.edinburgh)
            return this.language(line);
        if (this.system.residentCommands) {
            if (cmd === '.AI2LOGO')
                return this.language(line);
            if (cmd === 'HELP')
                return [
                    'IMP AI2LOG72,LOGOBJ   .AI2LOGO   (finish with .END)',
                    'R PROG(INPUT/OUTPUT)   At DATA: type .EOF for end of input',
                    'IMPI   (finish with %ENDOFPROGRAM)   POP2   (finish with .END)',
                    'FILES   NEW name   EDIT name   LIST name   E(name)   LOGOFF',
                    'IMP(source,object[,listing])   RUN(object)   R(object)   RR(entry)',
                    'RR(entry,parameters)   INSERTFILE(object)   REMOVEFILE(object)   LIST SS#LIST',
                    'PARM(MAP,NOLIST,NOENTRIES)   OPTION(?)   OPTION(STACK=2) to OPTION(STACK=8)',
                ].join('\n');
            if (!(this.system.mountedBase && /^#(?:BASE|LISTSFI|SETBASE)(?:\(|$)/.test(cmd)) && /^(?:INSTALL|ASSEMBLE|SYSGEN)(?:\s|\(|$)|^[.#]/.test(cmd))
                throw Error('Use the standard terminal for that command');
        }
        if (cmd === '.OLDLOGO' || cmd === '.AI2LOGO')
            return this.language(line);
        // Local terminal extensions. Leave guest command lookup alone.
        const mk2 = /^\.SKIMP ([A-Z0-9]{1,8})((?:,(?:NO)?(?:LEX|ANAL|EXPR|COND|TAGS))*)( REPLACE)?$/.exec(cmd);
        if (mk2) {
            if (mk2[1] === 'MK2OUT')
                throw Error('Choose a source file other than MK2OUT');
            const response = await guestMk2(d, mk2[1], !!mk2[3], undefined, false, job => this.run(job), mk2[2]);
            this.revision++;
            return response;
        }
        const ai = /^\.SKIMPAI( \/TR)?(?: (.*))?$/i.exec(line.trim());
        if (ai) {
            const input = (ai[2] ?? '') + '\n';
            if (/[^ -~\n]/.test(input))
                throw Error('Use ASCII input');
            return guestMk2(d, 'MK2OUT', false, input, !!ai[1], job => this.run(job));
        }
        if (cmd === '.SKIMPS' || cmd === '.SKIMPS REPLACE' || /^\.SKIMPAIS(?: |$)/.test(cmd)) {
            const interpret = cmd.startsWith('.SKIMPAIS');
            const value = interpret ? line.trim().slice(10) : '';
            if (/[^ -~]/.test(value))
                throw Error('Use ASCII input');
            const result = await guestSkimp(d, interpret, cmd === '.SKIMPS REPLACE', value + '\n', job => this.run(job));
            if (!interpret)
                this.revision++;
            return result;
        }
        if (!cmd)
            return '';
        if (cmd.startsWith('#')) {
            if (this.shared && !this.system.mountedBase)
                throw Error('Use a standalone terminal for basefile trials');
            d.trialAvailable(this.site ? d.baseRequest(246).available : false);
        }
        if (/^SYSGEN(?:\s|\(|$)/.test(cmd)) {
            if (this.sints === '8.5')
                throw Error('No March 1978 SYSGEN recipe');
            d.forgetCommands();
        }
        const { action, install, name, target, input, job: request, flag, message, changed, edit, handled, waiting, prompt, } = this.system.residentCommands ? await d.scheduled(line)
            : d.interpret(cmd === '.POP2' ? 'POP2' : line);
        if (waiting || action === 'E') {
            if (changed)
                this.revision++;
            if (waiting)
                this.phase = action === 'E' ? 'ecce' : 'data';
            this.languagePrompt = prompt;
            return message;
        }
        // Guest code can call Director 161 without going through HASHCOMMAND.
        // Capture the final selection before releasing this process.
        if (action === 'HASH' || (action === 'LOGOFF' && this.site)) {
            const names = standardNames.map((_, i) => d.systemName(i + 1));
            if (names.some((n, i) => n !== (this.selection ?? standardNames)[i])) {
                this.selection = names;
                this.revision++;
            }
            if (action === 'HASH')
                return message.trimEnd();
        }
        if (install && this.site)
            throw Error('Use a private basefile or a manager installation');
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
        if (this.system.residentCommands && !request) {
            if (action === 'IMP') {
                const object = d.compilerReport();
                return object.count + ' STATEMENTS COMPILED SUCCESSFULLY\n' + target + ' · ' + object.size + ' object bytes';
            }
            if (!action)
                return message;
        }
        if (handled && !request)
            return message;
        switch (action) {
            case 'USERLIB':
            case 'INSERTFILE':
            case 'APPENDLIB':
            case 'REMOVELIB': return message;
            case 'HELP':
                return d.hasImpi ? help : help.replace(/^(IMPI|VAGRANCY|FAULTS|PAGE).*\n/gm, '');
            case 'LOGOFF':
                d.clearLibrary();
                d.forgetCommands();
                if (this.site) {
                    this.savedFiles = this.snapshot(false);
                    const name = this.selection?.[0];
                    if (name && !name.startsWith('MANAGR.')) {
                        try {
                            this.privateImage = this.site.preparePrivate(this, name);
                        }
                        catch (error) {
                            this.privateError = error;
                        }
                    }
                    this.site.disconnect(d);
                    this.runningPrivate = false;
                }
                if (this.system.residentCommands) {
                    this.savedFiles = this.snapshot(false);
                    this.pendingStack = this.nextStack();
                    this.system.endTerminal(d.process);
                }
                this.phase = 'name';
                this.login = '';
                return 'PROCESS STOPPED\n\n' + banner;
            case 'JOBS':
                return [
                    'JOB  NAME      STATE       P1 STEPS   FAULTS',
                    ...[...this.system.jobs, ...this.system.activities].map((j) => {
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
        if (this.system.residentCommands && (request === 240 || request === 241))
            throw Error('Unexpected child request in the resident subsystem');
        // Only a request accepted by the guest Director can launch a child.
        switch (request) {
            case 240: {
                const job = this.system.submit(name, d.compilerProgram());
                try {
                    await this.run(job);
                }
                catch (error) {
                    // A failed compile can still have committed the diagnostic listing.
                    if (job.status === 'failed' && d.compilerChanged())
                        this.revision++;
                    throw error;
                }
                const object = d.compilerReport(action === 'ASSEMBLE', name);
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
            case 244:
            case 245:
            case 246:
            case 247:
            case 248: {
                const command = ['IMPI', 'VAGRANCY', 'FAULTS', 'PAGE', 'IMPIP'][request - 244];
                let argument = input.toUpperCase();
                let destination = '';
                // Explicit local binding. Keep the original guest argument intact.
                const writer = command === 'IMPI' || command === 'IMPIP';
                const replace = (writer || command === 'VAGRANCY') && argument.endsWith(',REPLACE');
                if (replace)
                    argument = argument.slice(0, -8);
                if (writer && argument.includes('/')) {
                    const slash = argument.indexOf('/');
                    destination = simple(argument.slice(slash + 1));
                    argument = argument.slice(0, slash);
                }
                if (command === 'VAGRANCY' && argument && argument !== '.TT')
                    destination = simple(argument);
                if (replace && !destination)
                    throw Error('Missing output name');
                const source = request >= 246
                    ? d.streamInput(command === 'IMPIP' ? argument.split(',')[0] : argument)
                    : undefined;
                if (destination && source?.name === destination)
                    throw Error('Input and output must differ');
                let external = false;
                if (command === 'IMPI' && argument.includes(',')) {
                    if (this.sints === '8.5')
                        throw Error('March IMPI has no user library loader');
                    const parts = argument.split(',');
                    if (parts.length !== 2 || !/^[1-9]?$/.test(parts[0]))
                        throw Error('Use IMPI(,object) or IMPI(size,object)');
                    d.prepareInterpreterLibrary(simple(parts[1]));
                    external = true;
                    argument = parts[0];
                }
                else if (command === 'IMPI' && this.sints === '8d' && d.userLibrary) {
                    d.prepareInterpreterLibrary('');
                    external = true;
                }
                const file = this.system.residentCommands && writer && target === '#IMPIOBJ'
                    ? undefined : d.interpreterFile(target);
                if (destination)
                    this.outputName = d.openOutput(destination, replace);
                try {
                    this.interpreter = openImpi(file, argument, this.system, d.process, command, source, this.outputName, external);
                }
                catch (error) {
                    if (this.outputName)
                        d.abortOutput();
                    this.outputName = undefined;
                    throw error;
                }
                return this.converse('');
            }
            case 249:
                if (input)
                    throw Error('POP2 currently accepts no startup file');
                return this.language(line, true);
            case 242: {
                return d.invoke(name, input, (job) => this.run(job));
            }
            default:
                if (flag === 4)
                    throw Error('Ambiguous external ' + name);
                if (cmd === 'POP2' || cmd === '.POP2')
                    throw Error('Compile with IMP POP2V11S,POP2OBJ first and check library selection');
                throw Error('Unknown command · type HELP');
        }
    }
}
