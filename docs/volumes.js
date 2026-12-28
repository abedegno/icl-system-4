// Read-only analysis of Edinburgh archives. Source references in VOLUMES.md.
import { tapeRecords } from './tape.js';
function check(ok, reason) {
    if (!ok)
        throw Error(reason);
}
const view = (a) => new DataView(a.buffer, a.byteOffset, a.byteLength);
function field(a, offset, max, min = max) {
    const n = a[offset];
    check(n >= min && n <= max && offset + 1 + n <= a.length, 'Invalid IMP string at byte ' + offset);
    const s = String.fromCharCode(...a.subarray(offset + 1, offset + 1 + n));
    check(/^[ -~]*$/.test(s), 'Non-printable field at byte ' + offset);
    return s;
}
export function header(a) {
    check(a.length === 4096, 'Expected one header page');
    const v = view(a), tape = field(a, 0, 6), owner = field(a, 7, 6), name = field(a, 14, 11, 1), date = field(a, 30, 8), time = field(a, 39, 8, 0), type = field(a, 48, 8, 1), system4 = type.endsWith('4/75'), chapter = v.getInt32(60), pages = v.getInt32(64), fsys = v.getInt32(68);
    check(/^[A-Z0-9]{6}$/.test(tape) && (time.length === 8 || (system4 && !time)), 'Invalid serial or time');
    check(chapter > 0 && chapter <= 4095 && pages >= 1 && pages <= 4096 && fsys >= -1 && fsys <= 99, 'Invalid chapter, page count or file system');
    return { tape, owner, name, date, time, type, system4, chapter, pages, fsys };
}
function label(a) {
    const raw = String.fromCharCode(...a.subarray(0, 10));
    if (raw.startsWith('VOL1'))
        return raw.slice(4);
    if (raw.startsWith('\xe5\xd6\xd3\xf1'))
        return Array.from(a.subarray(4, 10), (b) => b >= 240 && b <= 249
            ? String.fromCharCode(b - 192)
            : b >= 193 && b <= 201
                ? String.fromCharCode(b - 128)
                : b >= 209 && b <= 217
                    ? String.fromCharCode(b - 135)
                    : b >= 226 && b <= 233
                        ? String.fromCharCode(b - 143)
                        : '?').join('');
}
export function scan(records, flat = false) {
    const files = [];
    const candidates = [];
    const systemAreas = [];
    const labels = [];
    const rejected = [];
    let serial;
    for (let i = 0; i < records.length; i++) {
        const a = records[i];
        if (!a)
            continue;
        const id = a.length === 80 || a.length === 264 ? label(a) : undefined;
        if (id !== undefined) {
            serial = id;
            labels.push({ record: i, tape: id });
            // FCHECKTAPE skips the first chapter on EST/NRS. Later continuation
            // reels can begin with an ordinary TFHF, so require the full geometry.
            if (/^(EST|NRS)[A-Z0-9]{3}$/.test(id) && records[i + 1] === null) {
                const start = i + 2;
                let end = start;
                while (records[end]?.length === 4096)
                    end++;
                const pages = end - start;
                if ((pages === 0x500 || pages === 0x800) && records[end] === null) {
                    let ordinary = false;
                    try {
                        header(records[start]);
                        ordinary = true;
                    }
                    catch {
                        /* no TFHF */
                    }
                    if (!ordinary) {
                        systemAreas.push({
                            tape: id,
                            start,
                            pages,
                            layout: pages === 0x500 ? '20R size' : '1U size',
                        });
                        i = end - 1;
                    }
                }
            }
            continue;
        }
        if (a.length === 80 && records[i + 1]?.length === 4120) {
            let j = i + 1;
            while (records[j]?.length === 4120)
                j++;
            candidates.push({ record: i, layout: 'Wight chapter', blocks: j - i - 1 });
            i = j - 1;
            continue;
        }
        if (a.length !== 4096)
            continue;
        const split = records[i - 1] === null && records[i + 1] === null && records[i + 2]?.length === 4096;
        if (split) {
            let j = i + 2;
            while (records[j]?.length === 4096)
                j++;
            candidates.push({ record: i, layout: 'Report 5 figure 2', blocks: j - i - 2 });
        }
        if (a[0] !== 6 || a[7] !== 6)
            continue;
        let info;
        try {
            info = header(a);
        }
        catch (e) {
            rejected.push({ record: i, reason: String(e) });
            continue;
        }
        const start = i + (split ? 2 : 1), end = start + info.pages, issues = [];
        if (serial !== undefined && info.tape !== serial)
            issues.push('Volume label mismatch');
        if (!flat && i > 0 && records[i - 1] !== null)
            issues.push('Missing leading tape mark');
        if (end > records.length || records.slice(start, end).some((r) => r?.length !== 4096))
            issues.push('Missing or short data');
        if (!flat && records[end] !== null)
            issues.push('Missing trailing tape mark');
        files.push({
            record: i,
            start,
            layout: flat ? 'flat' : split ? 'split' : 'contiguous',
            info,
            issues,
        });
        if (!issues.length)
            i = end - 1;
    }
    return { labels, systemAreas, candidates, files, rejected };
}
export function media(a, flat = false) {
    check(!flat || a.length % 4096 === 0, 'Partial flat page');
    const records = flat
        ? Array.from({ length: a.length / 4096 }, (_, i) => a.subarray(i * 4096, (i + 1) * 4096))
        : tapeRecords(a);
    return { records, report: scan(records, flat) };
}
export function archive(a) {
    const v = view(a), owner = field(a, 32, 6), start = v.getUint32(8), end = v.getUint32(60) || a[39] * 512;
    check(field(a, 40, 11, 1) === '#ARCH' &&
        v.getUint32(4) === 128 &&
        v.getUint32(0) >= 128 &&
        v.getUint32(0) <= start &&
        start % 4 === 0 &&
        start < end &&
        end <= a.length &&
        (end - start) % 32 === 0, 'Invalid #ARCH boundaries');
    let sum = 0;
    for (let i = 0; i < end; i += 2)
        if (i !== 84 && i !== 86)
            sum = (sum + v.getUint16(i)) & 65535;
    const entries = [];
    for (let i = start; i < end; i += 32) {
        const name = field(a, i, 11, 0);
        if (!name || name === '.NULL')
            continue;
        const tsn = v.getUint32(i + 12), pages = v.getUint16(i + 16), d = v.getUint16(i + 18), type = a[i + 27], chapter = v.getUint32(i + 28);
        check(tsn > 0 && tsn < 36 ** 6 && pages > 0 && type <= 1 && chapter > 0 && chapter <= 4095, 'Invalid descriptor at byte ' + i);
        const date = [d & 31, (d >> 5) & 15, 70 + (d >> 9)]
            .map((n) => String(n).padStart(2, '0'))
            .join('/');
        entries.push({
            offset: i,
            owner,
            name,
            tape: tsn.toString(36).toUpperCase().padStart(6, '0'),
            pages,
            date,
            type,
            chapter,
        });
    }
    return {
        owner,
        fsys: a[52],
        stored: v.getUint32(84),
        computed: sum,
        checksumOK: sum === v.getUint32(84),
        entries,
    };
}
export function backupTapes(a) {
    const v = view(a), p = v.getUint32(4);
    check(p >= 16 && p + 4104 <= a.length, 'Short BTAPENEW');
    const first = v.getUint32(p), last = v.getUint32(p + 4), entries = [];
    check(first < 256 && last < 256, 'Invalid tape list pointers');
    for (let i = first; i !== last; i = (i + 1) % 256) {
        const at = p + 8 + i * 16;
        entries.push({ slot: i, tape: field(a, at, 6), date: field(a, at + 7, 8) });
    }
    return { first, last, entries };
}
export function backupUsers(a) {
    const v = view(a), count = v.getInt32(36), end = v.getUint32(0);
    check(v.getUint32(4) === 32 &&
        v.getUint32(12) === 3 &&
        count >= 0 &&
        end === 60 + 708 * count &&
        end <= a.length, 'Invalid INDEXBACKUP');
    return {
        fsys: v.getInt32(32),
        date: field(a, 40, 8),
        time: field(a, 49, 8),
        users: Array.from({ length: count }, (_, i) => field(a, 60 + i * 708, 6)),
    };
}
// Byte-level search for exports in which tape framing and alignment were lost.
// Only report offsets. A valid header says nothing about the next 4096 bytes.
export function hunt(a) {
    const headers = [], indexes = [];
    for (let i = a.indexOf(6); i >= 0 && i + 4096 <= a.length; i = a.indexOf(6, i + 1)) {
        if (a[i + 7] !== 6 || a[i + 30] !== 8)
            continue;
        try {
            headers.push({ offset: i, info: header(a.subarray(i, i + 4096)) });
        }
        catch {
            continue;
        }
    }
    const tag = new TextEncoder().encode('#ARCH');
    for (let i = a.indexOf(5); i >= 0; i = a.indexOf(5, i + 1)) {
        if (i < 40 || !tag.every((b, k) => a[i + 1 + k] === b))
            continue;
        const offset = i - 40;
        try {
            const { owner, checksumOK, entries } = archive(a.subarray(offset));
            indexes.push({ offset, owner, checksumOK, count: entries.length });
        }
        catch {
            continue;
        }
    }
    return { headers, indexes };
}
// EUCS FTP LIST transcripts. The numeric column is preserved verbatim as a
// number. Its interpretation as a byte offset is a testable hypothesis.
export function ftpCatalogue(bytes) {
    const lines = new TextDecoder('latin1').decode(bytes).split(/\r?\n/);
    const entries = [];
    let complete = false;
    for (const line of lines) {
        if (/^226 LIST complete/.test(line)) {
            complete = true;
            break;
        }
        if (!/^[-d]/.test(line))
            continue;
        const m = /^([-d][rwx-]{9})\s+(\d+)\s+(\S+)\s+(\S+)\s+(\d+)\s+(\w{3})\s+(\d+)\s+(\d{4})\s+(.+)$/.exec(line);
        if (!m)
            throw Error('Unrecognised FTP entry');
        const [, mode, id, user, group, length, month, day, year, name] = m;
        const base = name.replace(/\[\d+\]$/, '');
        const directory = mode.startsWith('d');
        entries.push({
            mode,
            id: Number(id),
            user,
            group,
            length: Number(length),
            directory,
            date: [day, month, year].join(' '),
            name,
            base,
            expectedNext: Number(id) + 96 + 4 * Math.ceil((base.length + 1) / 4),
        });
    }
    check(entries.length > 0, 'No FTP entries');
    const ordered = entries.slice().sort((a, b) => a.id - b.id);
    const deviations = [];
    for (let i = 1; i < ordered.length; i++) {
        const { id, expectedNext } = ordered[i - 1], actual = ordered[i].id;
        if (actual !== expectedNext)
            deviations.push({ id, expectedNext, actual });
    }
    const files = entries.filter((e) => !e.directory);
    return {
        complete,
        files: files.length,
        directories: entries.length - files.length,
        bytes: files.reduce((n, f) => n + f.length, 0),
        adjacent: entries.length - 1 - deviations.length,
        deviations,
        entries,
    };
}
// A read-only transcription of the successful MAG5S positioning path, operating
// on the same tape records as Tape4. No System 4 channel opcodes are inferred.
export class ArchiveDrive {
    serial;
    position = 0;
    chapter = 0;
    records = [];
    moves = [];
    constructor(serial) {
        this.serial = serial;
        check(/^[A-Z0-9]{6}$/.test(serial), 'Bad serial');
    }
    get request() {
        return 'Load MT ' + this.serial + ' no ring';
    }
    mount(records) {
        const first = records[0];
        if (!first ||
            ![80, 264].includes(first.length) ||
            label(first) !== this.serial ||
            records[1] !== null)
            throw Error('Expected matching VOL1 and tape mark');
        this.records = records;
        this.position = 0;
        this.chapter = 0;
        this.moves.length = 0;
        this.seek(1);
    }
    seek(target) {
        check(this.records.length > 0 && Number.isInteger(target) && target > 0 && target <= 4095, 'Invalid chapter request');
        if (target === this.chapter)
            return;
        const delta = target - this.chapter;
        let p = this.position;
        const steps = delta < 0 ? [delta - 1, 1] : [delta];
        for (const count of steps) {
            for (let n = 0; n < Math.abs(count); n++) {
                if (count < 0) {
                    do {
                        p--;
                    } while (p >= 0 && this.records[p] !== null);
                    check(p >= 0, 'Before label');
                }
                else {
                    const mark = this.records.indexOf(null, p);
                    check(mark >= 0 && (mark === 0 || this.records[mark - 1] !== null), 'End of tape');
                    p = mark + 1;
                }
            }
        }
        check(!!this.records[p], 'Missing chapter');
        this.moves.push(...steps);
        this.chapter = target;
        this.position = p;
    }
    readPage(chapter) {
        this.seek(chapter);
        const b = this.records[this.position];
        if (!b || b.length !== 4096)
            throw Error('Expected page');
        this.position++;
        return Uint8Array.from(b);
    }
    restore(entry) {
        check(entry.tape === this.serial, 'Wrong volume');
        this.mount(this.records);
        const info = header(this.readPage(entry.chapter));
        check(info.tape === entry.tape &&
            info.chapter === entry.chapter &&
            info.owner === entry.owner &&
            info.name === entry.name &&
            info.pages === entry.pages &&
            info.date === entry.date, 'Catalogue mismatch');
        const pages = Array.from({ length: info.pages }, () => this.readPage(entry.chapter));
        check(this.records[this.position] === null, 'Missing end of chapter');
        return { info, pages };
    }
}
