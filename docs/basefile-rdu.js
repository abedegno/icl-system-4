const page = 4096;
// The shared frame pool is also used by the public program experiment.
// Backing pages can belong to different guest file segments.
export class SharedFrames {
    cpu;
    slots = [];
    clock = 0;
    reads = 0;
    writes = 0;
    evictions = 0;
    faults = 0;
    constructor(cpu, capacity, firstFrame = 32) {
        this.cpu = cpu;
        if (!Number.isInteger(capacity) || capacity < 4 || capacity > 16)
            throw Error('Choose 4 to 16 shared frames');
        for (let i = 0; i < capacity; i++)
            this.slots.push({ address: (firstFrame + i) * page, block: -1, used: 0, dirty: false });
        const touch = cpu.paging.touch;
        cpu.paging.touch = (at, write) => {
            touch(at, write);
            const slot = this.slots[(at >>> 12) - firstFrame];
            if (slot) {
                slot.used = ++this.clock;
                if (write)
                    slot.dirty = true;
            }
        };
    }
    io(slot, direction) {
        const data = this.blockPage(slot.block);
        const result = this.cpu.store.transfer({ selector: 296, address: slot.address, data, direction });
        if (result.error)
            throw Error('Shared page transfer failed');
        if (direction === 'in')
            this.reads++;
        else
            this.writes++;
        slot.dirty = false;
    }
    // Called only after the last reader of a read-only pack has left.
    unmount() {
        if (this.slots.some(slot => slot.dirty))
            throw Error('Dirty public file');
        for (const slot of this.slots)
            slot.block = -1;
        this.reads = this.writes = this.evictions = this.faults = 0;
    }
    flush() {
        for (const slot of this.slots)
            if (slot.dirty)
                this.io(slot, 'out');
    }
    frame(block) {
        return this.slots.find(s => s.block === block)?.address;
    }
    backing(block) {
        const at = this.frame(block);
        return at === undefined ? this.blockPage(block)
            : this.cpu.memory.subarray(at, at + page);
    }
    fault(block, unmap) {
        this.faults++;
        const hit = this.frame(block);
        if (hit !== undefined)
            return hit;
        const slot = this.slots.find(s => s.block < 0) ??
            this.slots.reduce((a, b) => a.used < b.used ? a : b);
        if (slot.block >= 0) {
            if (slot.dirty)
                this.io(slot, 'out');
            unmap(slot.block);
            this.evictions++;
        }
        slot.block = block;
        try {
            this.io(slot, 'in');
        }
        catch (error) {
            slot.block = -1;
            throw error;
        }
        slot.used = ++this.clock;
        return slot.address;
    }
}
// Local RDU2 pack. Page zero indexes private GLAs in pages 1..15.
// The executable extents start at pages 16 and 32. Each has a GLA
// template on its thirteenth page.
export class BaseRdu extends SharedFrames {
    data = new Uint8Array(48 * page);
    blockPage(block) {
        return this.data.subarray(block, block + page);
    }
}
