import { StateMachine } from './states.js?v=4cb6e44dfc8b';
import { initialLoad, startChain, readChain } from './ipl.js?v=52b40eba7e08';
// Local record container. No knowledge of the guest's service numbers,
// commands, code addresses, page maps or process state is needed to run.
export class System729 {
    disc;
    cpu = new StateMachine({ bytes: new Uint8Array(), codeEnd: -1 }, 0xc0000);
    output = [];
    printer = [];
    input = [];
    transfers = [];
    waiting = false;
    view = new DataView(this.cpu.memory.buffer);
    constructor(disc) {
        this.disc = disc;
        const cpu = this.cpu;
        const records = [
            disc.subarray(0, 24),
            disc.subarray(24, 280),
            disc.subarray(280, 65816),
            disc.subarray(65816, 131352),
        ];
        for (const event of initialLoad(cpu, records, 288))
            void event;
        cpu.startDevice = (selector) => {
            if (selector === 288) {
                const c = startChain(cpu);
                if (!c)
                    return 1;
                for (const event of readChain(cpu, records, selector, c.at, c.key))
                    void event;
                return 0;
            }
            if (selector === 289 || selector === 290) {
                const page = this.view.getUint32(2048);
                const at = 0x21000 + page * 4096;
                if (at + 4096 > disc.length)
                    throw Error('Missing disc page ' + page);
                this.transfers.push(selector === 289 ? page : -page);
                return cpu.store.transfer({
                    selector,
                    address: this.view.getUint32(2052),
                    direction: selector === 289 ? 'in' : 'out',
                    data: disc.subarray(at, at + 4096),
                }).error
                    ? 3
                    : 0;
            }
            if (selector === 291) {
                const line = this.input.shift();
                if (line === undefined) {
                    this.waiting = true;
                    return 2;
                }
                const data = new Uint8Array(128);
                const bytes = new TextEncoder().encode(line);
                if (bytes.length > 80)
                    throw Error('Line too long');
                data[0] = bytes.length;
                data.set(bytes, 1);
                return cpu.store.transfer({ selector, address: 0x38080, data, direction: 'in' }).error
                    ? 3
                    : 0;
            }
            if (selector === 292 || selector === 293) {
                const data = new Uint8Array(128);
                if (cpu.store.transfer({ selector, address: 0x38100, data, direction: 'out' }).error)
                    return 3;
                (selector === 292 ? this.output : this.printer).push(new TextDecoder().decode(data.slice(1, 1 + data[0])));
                return 0;
            }
            return 3;
        };
    }
    run(...lines) {
        this.input.push(...lines);
        this.waiting = false;
        const start = this.output.length;
        for (let budget = 2000000; !this.waiting; budget--) {
            const pc = this.cpu.pc, state = this.cpu.state;
            this.cpu.step();
            if (!budget || (this.cpu.pc === pc && this.cpu.state === state))
                throw Error('Stopped in P' + state + ' at ' + pc.toString(16));
        }
        return this.output.slice(start);
    }
}
