import { hex } from './machine.js?v=fc316383a1d6';
import { assemble } from './usercode.js?v=67946da953fd';
import { initialLoad, readChain, caw } from './ipl.js?v=257fe2c3a187';
// New Usercode for the cold-load path in SPS B1. Addresses, table layout,
// scratch space and the four-record disc format are experimental.
export const entry = 0x2400, newstart = 0x2800, deposit = 0x2000;
const loader = `RELOADER BALR 10,0
BASE EQU *
 USING BASE,10
 MVC 62(32,10),94(10)
 LA 1,CHAIN
 ST 1,72
 SDV 288,0
 BC 7,FAIL
 CLC 88(8,0),54(10)
 BC 7,FAIL
 LA 2,NEWSTART
 BCR 15,2
FAIL IDL 0,0`;
// The first chain ends after loading RELOADER. Start again from index,
// discarding records 1 and 2 in scratch before reading the two MAIN blocks.
const layout = ` ORG 56
 DC X'2000246048010000'
 ORG 64
CHAIN DS 4D
 DC X'0500260040000018'
 DC X'A500262040000080'
 DC X'A500280040000010'
 DC X'A500281000000030'
 DROP 10
 ORG 1024`;
// E1.1 describes INITIAL publishing table addresses in Deposit. Only
// three empty single-word stand-ins and that handoff are modelled here.
const supervisor = `NEWSTART BALR 10,0
MAIN EQU *
 USING MAIN,10
 BAL 14,INITIAL
 ORG 1040
INITIAL L 3,DEST
 LA 4,SERVICE
 LA 5,DEVICES
 LA 6,PARAM
 STM 4,6,0(3)
FINISH EQU *
 ORG 1072
DEST DC F'8192'
SERVICE DC F'0'
DEVICES DC F'0'
PARAM DC F'0'`;
export const source = [loader, layout, supervisor].join('\n');
const image = assemble(source);
export const stop = entry + image.symbols.get('FINISH');
const lines = source.split('\n').filter((line) => !/^\w* (EQU|USING|ORG|DS|DC|DROP) /.test(line));
export const instructions = new Map(image.instructions.map((pos, i) => [entry + pos, lines[i]]));
export function systemDisc() {
    const boot = new Uint8Array(24), v = new DataView(boot.buffer);
    v.setUint32(0, entry);
    v.setUint32(8, 0xa5000000 | entry);
    v.setUint32(12, 128);
    return [boot, image.bytes.slice(0, 128), image.bytes.slice(1024, 1040), image.bytes.slice(1040)];
}
export function* coldBoot(cpu, records, selector = 0x120) {
    yield* initialLoad(cpu, records, selector);
    const v = new DataView(cpu.memory.buffer);
    let pending;
    cpu.startDevice = (device) => {
        if (device !== selector)
            return 3;
        if (pending !== undefined)
            return 2;
        const word = v.getUint32(caw);
        if (word % 8 || word + 8 > cpu.memory.length)
            return 1;
        pending = word;
        return 0;
    };
    try {
        while (cpu.pc !== stop) {
            if (cpu.steps >= 64)
                throw Error('Supervisor instruction limit');
            const pc = cpu.pc, line = instructions.get(pc);
            if (!line)
                throw Error('Unexpected instruction address ' + hex(pc, 6));
            if (pc === entry + image.symbols.get('FAIL'))
                throw Error('RELOADER returned to operator control (CC ' + cpu.cc + ')');
            cpu.step();
            if (cpu.pc === stop)
                cpu.startDevice = undefined;
            yield {
                title: hex(pc, 6) + ' · ' + line,
                detail: cpu.pc === stop
                    ? 'INITIAL stored the three table addresses in Deposit.'
                    : cpu.pc === newstart
                        ? 'RELOADER transferred control to NEWSTART.'
                        : pending !== undefined
                            ? 'Channel accepted the chain at ' + hex(pending, 6) + '.'
                            : 'Next instruction at ' + hex(cpu.pc, 6) + '.',
            };
            // Run the accepted transfer to completion before the next CPU instruction.
            if (pending !== undefined) {
                yield* readChain(cpu, records, selector, pending);
                pending = undefined;
            }
        }
    }
    finally {
        cpu.startDevice = undefined;
    }
}
