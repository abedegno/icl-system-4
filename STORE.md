# Storage and channels on the System 4/75

[Open the operator panel](https://abedegno.github.io/icl-system-4/ipl.html#store) and select **Step** to follow the [diagnostic](src/store-demo.ts) one event at a time. **Next switch** advances to a change of processor state. **Finish** runs to the return to P1.

The diagnostic is a new test program. The addresses below are hexadecimal. Interrupt weights and data values are decimal.

| Event | What to look for |
| --- | --- |
| P3 sets key 3 with SSK and starts P1 with key 2 | P1 has 42 in register 1. The word at 000800 contains 17. |
| P1 tries to store 42 | P3 receives address error 92. The word still contains 17. |
| P1 resumes and loads the word containing 000A01 | An injected parity error sends control to P4 with weight 4. The status is E0000000. |
| Two channels compete for even words at 000C00 and 000C08 | Channel 3 has the higher service priority. Its byte arrives first. |
| Both completions are pending when the processor checks for interrupts | Channel 1 gets weight 12 and channel 3 gets weight 20. P3 handles them in that order and returns to P1. |

## What the manuals specify

The main source is English Electric’s *Central Processor Models 4-70/75*, PS 4.10.70. Links point to scan pages. The [4/75 Hardware Summary][summary] independently describes the protection comparison and read/write markers. This matters because the detailed manual qualifies part of its discussion of reads by model.

### Reservation keys

[Sections 3.4–3.5][keys] describe protection in physical store. [Processor state][state] supplies the four-bit key on a state change. The channel obtains its own key from the [channel address word][caw]. A read sets a marker regardless of key. A write requires equal keys unless either comparison field is zero. Reserved low store has a separate restriction even for key zero.

[SSK and ISK][instructions] are privileged instructions. The low byte holds the key in the high nibble and write and read markers in bits of value 8 and 4. ISK leaves the other three bytes of the register alone. Each 512-byte block has even and odd word halves. Address bit 29 selects odd-only operation. With the reservation key control indicator set from ISR bit 23, the operation covers eight consecutive blocks starting at the selected block. ISK combines the selected fields by logical OR.

[Store](src/store.ts) defaults to a reserved extent of 1,024 bytes. The other settings are 2,048, 4,096 and 8,192. Ordinary CPU stores can address the first 96 bytes subject to key comparison. Channel input has a special path for the first 24 bytes of IPL. Hardware status writes have their own path. Software must keep the first block’s comparison key zero.

[Paging](src/paging.ts) checks the physical destination after translation. The emulator rolls back a failed CPU store for repeatable tests. A late hardware failure could leave an uncertain result. Channel input can leave a partial record. The test crossing a key boundary preserves the first two bytes and reports two outstanding. That residual is an emulator convention where the [status description][status] leaves the count uncertain.

### Parity

[Main store][parity] and [scratch store][scratch] report different causes in the [machine-check status][machine]. The emulator marks bad bytes with `store.injectParity(address)` and bad scratch words with `cpu.injectScratchParity(word)`. A normal deposit supplies fresh parity even if the data stays the same. A read checks the containing word. [Processor state handling](src/states.ts) records the cause even when the interrupt is masked. The tests include instruction fetch, translation tables, integer and floating-point registers.

The [channel status byte][checks] distinguishes program check (20), protection check (10), data check (08) and control check (04), in hexadecimal. Bad input substitutes FF for the affected byte. Output preserves the data and reports the error. The [IPL reader](src/ipl.ts) checks control words separately from the data they describe.

### Competing requests

The manual gives separate rules for [store access][access], [channel service][priority] and [interrupt recognition][interrupt]. The distinction explains the last two steps of the demonstration.

* `issue` queues a transfer. The configured accessway, rank, trunk and device determine service order. Equal routes keep submission order.
* `window` can grant two channels opposite word halves and two CPU requests to available halves in the same window. A channel wins a conflict with the CPU in the same half of a 256 KiB module. A blocked second channel keeps its place. Each admitted channel moves at most one word.
* Completion sets a pending flag. At an instruction boundary the processor selects an enabled interrupt by weight and writes the channel status word at 000058. Further completions on the same channel keep its request pending.

## Limits of the reconstruction

The panel wiring is illustrative. The Edinburgh installation’s routing and supervisor key assignments remain unverified. The reconstructed guest ordinarily uses key zero. IPL and page staging use synchronous transfers. The time-sharing experiment still schedules disc and drum completions in software. The CPU normally offers one request at a time. A dedicated test supplies paired CPU requests to exercise the four-access case.

The model counts grants and conflicts without simulating electrical timing. Parity faults are injected. The checks cover selected scratch accesses, not every internal control path. Direct host edits to memory bypass the checks. Use `deposit` or `putWord` to refresh parity. Device-specific end conditions, a complete multiplexor and data chaining remain outside the model.

Run `npm test` for the full suite, then `node verify-paged.mjs --async --terminal` to rebuild IMP under paging and execute a program with the rebuilt compiler. The rebuild checks compatibility. The individual fault tests in [test.mjs](test.mjs) check the hardware rules.

[summary]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-75%20hardware%20summary%20%28checked%29.pdf#page=16
[keys]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=40
[state]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=32
[caw]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=70
[instructions]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=169
[status]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=85
[parity]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=39
[scratch]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=45
[machine]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=58
[checks]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=81
[access]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=37
[priority]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=88
[interrupt]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=56
