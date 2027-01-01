import { q } from './runq.js?v=4ba127867f48';
import { base } from './imp-object.js?v=32f008e76478';
import { start } from './imp-self.js?v=9516940c5f54';
import { assemble } from './usercode.js?v=3d4d7360d753';
// Small, statically linked IMP units. The normal application loader uses
// addresses beyond physical core. Give each unit a private stack and PERM.
export const mainCode = 0x2a000, mainPerm = mainCode + 0x3000;
export function placeIMP(mem, object, code, global = code + 4096, stack = code + 8192, perm = code + 12288, codeExtent = 4096) {
    const [body, globals, , shared, data] = object.sections;
    if (code < 0 ||
        perm + 4096 > mem.length ||
        body.length + shared.length > codeExtent ||
        (code + codeExtent > global && global + 4096 > code) ||
        globals.length + data.length > 4096)
        throw Error('Resident IMP extent');
    const { cpu } = start(object, 2097152);
    mem.set(cpu.memory.subarray(base, base + 4096), perm);
    mem.set(body, code);
    mem.set(shared, code + body.length);
    mem.set(globals, global);
    mem.set(data, global + globals.length);
    const view = new DataView(mem.buffer, mem.byteOffset, mem.byteLength);
    const sections = [code + body.length, global + globals.length, code, global];
    for (const { kind, name, offset } of object.links) {
        const p = global + offset;
        if (kind === 12 && name === 'I#PERM') {
            view.setUint32(p, perm);
            view.setUint32(p + 4, global);
            view.setUint32(p + 8, perm);
        }
        else if (kind === 16) {
            view.setUint32(p, 1);
            view.setUint32(p + 4, stack + 4096);
        }
        else if (kind >= 18 && kind <= 21)
            view.setUint32(p, view.getUint32(p) + sections[kind - 18]);
        else
            throw Error('Unknown resident link ' + kind + ' ' + name);
    }
    return { code, global, stack, perm };
}
export function protectMain(sys) {
    if (sys.capacity > 33)
        throw Error('Frames overlap resident MAIN');
    // P2 owns MAIN, P3 owns CONTROL. Keep the common page tables at key zero.
    const { cpu } = sys;
    const init = q('INITIAL') + 4;
    cpu.memory[init] = (cpu.memory[init] & 0xf0) | 1;
    if (cpu.state === 2)
        cpu.paging.key = 2;
    cpu.scratch[37] = (cpu.scratch[37] & 0xf0ffffff) | 0x02000000;
    cpu.scratch[41] = (cpu.scratch[41] & 0xf0ffffff) | 0x03000000;
    for (let p = mainCode; p < 0x30000; p += 512)
        cpu.store.storageKey(p, false, p >= 0x2f000 ? 0x30 : 0x20);
}
export function put(mem, at, source) {
    const obj = assemble(source);
    mem.set(obj.bytes, at);
    return obj;
}
