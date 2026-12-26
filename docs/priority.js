import { Control, dep } from './control4.js?v=f13443a73d0e';
import { placeIMP, put } from './resident.js?v=9c6f05aff377';
const s = 38144, request = 38208, answer = 38240;
export class MainQueue {
    control;
    unit;
    v;
    later;
    constructor(object, control = new Control(false), profile = 'EMAP') {
        this.control = control;
        this.later = profile === 'MAIN-Q';
        const { cpu } = control;
        this.v = new DataView(cpu.memory.buffer);
        this.unit = placeIMP(cpu.memory, object, 16384);
        for (const records of control.media.values())
            records[3].set(cpu.memory.subarray(16384, 32768));
        // P3 saves the address of SWITCH3. E2.1 pp.88–89 calls for a
        // return towards P1 so a pending channel flag can take the interrupt.
        put(cpu.memory, 13312, ` PC 4(11),4
SWITCH3 L 12,32(11)
 MVC 64(32,12),40(11)
 MVI 3(12),1
 PC 4(11),4
 ORG 32
 DC F'${s}'
 ORG 40
 DC F'${this.later ? 6 << 16 : 6}'
 ORG 80
TEST SSP 35(1),112(9)
 TM 115(9),16
 BC 8,100(9)
 PC 100(9),6
 ORG 100
 BCR 15,10
 ORG 120
 PC 120(9),6
 IDL 0,0`);
        if (control.boot(5) !== 'READY')
            throw Error('Could not load the MAIN image');
        this.reset();
    }
    reset() {
        this.v.setInt32(s + 20, 0);
        this.v.setInt32(s + 24, 0);
        this.event(0, Number(this.later));
        this.route(6, 0);
    }
    get count() {
        return this.v.getInt32(38308);
    }
    event(op, id = 0) {
        const { cpu } = this.control, { unit, v } = this;
        v.setInt32(s, op);
        v.setInt32(s + 4, id);
        cpu.monitor(13312);
        cpu.regs[11] = 13312;
        cpu.scratch[32] = 16;
        cpu.scratch[34] = 13312 + 124;
        cpu.scratch[38] = op === 2 ? 13312 + 80 : unit.code;
        cpu.bank(2)[9] = 13312;
        cpu.bank(2).set([unit.code, unit.stack, unit.perm, unit.global], 10);
        cpu.step();
        const before = cpu.steps;
        while (cpu.pc !== unit.perm + 24) {
            if (cpu.state === 3 && cpu.pc === 13316)
                this.control.trace.push('P3 SWITCH3 · channel 2');
            if ((cpu.state !== 2 && cpu.state !== 3) || cpu.paged || cpu.steps - before > 500000)
                throw Error('P2 dispatch failed');
            cpu.step();
        }
        const error = v.getInt32(s + 12);
        if (error)
            throw Error('MAIN error ' + error);
        if (v.getInt32(s + 16))
            this.control.protect(v.getInt32(s + 16));
        const number = v.getInt32(s + 8);
        if (number)
            return {
                number,
                block: cpu.memory.slice(answer, answer + 32),
                value: v.getInt32(answer + 12),
            };
    }
    route(id, rank) {
        this.v.setInt32(s + 32, rank === 'process' ? 3 : rank);
        this.event(7, id);
    }
    post(block) {
        if (block.length !== 32)
            throw Error('Expected 32 bytes');
        this.control.cpu.memory.set(block, request);
        this.event(1);
    }
    send(id, source = 0, value = 0, extra = 0) {
        const block = new Uint8Array(32), v = new DataView(block.buffer);
        v.setUint16(this.later ? 0 : 2, id);
        v.setUint16(this.later ? 4 : 6, source);
        v.setInt32(12, value);
        v.setInt32(16, extra);
        this.post(block);
    }
    inhibit(id) {
        this.event(4, id);
    }
    uninhibit(id) {
        this.event(5, id);
    }
    take(id) {
        return this.event(3, id);
    }
    deliver(id) {
        if (this.later)
            throw Error('EMAP receipt format required');
        return this.event(8, id);
    }
    confirm(id) {
        if (this.later)
            throw Error('EMAP receipt format required');
        this.event(9, id);
    }
    dispatch() {
        const next = this.event(2);
        if (this.v.getInt32(s) === 1)
            return this.dispatch();
        if (!next) {
            const { cpu } = this.control;
            cpu.bank(2)[9] = 13312;
            cpu.loadProgramCounter(13312 + 120);
            cpu.step();
        }
        return next;
    }
    // Local transducer inputs. E2.6 gives no numeric overload thresholds.
    clock(seconds, jobs, overload) {
        if (this.later)
            throw Error('Alarm numbers belong to EMAP');
        this.v.setInt32(s + 20, seconds);
        this.v.setInt32(s + 24, Number(overload));
        this.v.setInt32(s + 28, jobs);
        this.event(6);
    }
    // The caller supplies the configured recovery destination. Appendix 1
    // assigns a range, but no individual number for DISCSTART.
    restart(service) {
        const { d, action } = this.control;
        if (action !== 'DISCSTART')
            throw Error('No DISCSTART request');
        this.reset();
        this.send(service, 0, d.getUint8(dep.cause), d.getInt32(dep.detail));
    }
}
