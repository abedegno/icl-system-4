# Checking the 4/75 against the RCA Spectra 70/46

On a 4/75, interrupt weight 72 tells the supervisor that the clock has fired. On an RCA 70/46 it reports a paging error. The machines share a way of switching processor states, but the wrong interrupt table would send the scheduler down the wrong path.

I used English Electric’s [Central Processor Models 4-70/75, PS 4.10.70][icl] as the authority for the emulator. The comparison is with the March 1968 reissue of RCA’s [70/46 Processor Reference Manual, 70-46-601][rca]. Page numbers below count PDF pages from the cover. These checks compare software with the published design. No trace from a physical Edinburgh machine was available.

## Address conversion

| Feature | RCA 70/46 | System 4/75 |
| --- | --- | --- |
| Virtual address | Direct bit, five segment bits, six page bits and twelve displacement bits. Two segment bits must be zero. | Eight segment bits, four page bits and twelve displacement bits after relocation. |
| Translation | Nine bits select one of 512 halfwords in translation memory. | Up to 256 segment entries, each pointing to a table of 16 page entries. Eight recent translations are kept in associative memory. |
| Page size | 4,096 bytes or a 2,048-byte half page. | 4,096 bytes. |
| Control | ISR bit 13 enables 70/46 mode. The address D bit selects direct access when permitted. | With paging fitted and enabled, ISR bit 22 selects paging in P1 or P2. P3 and P4 cannot page. |
| Missing page | An unusable translation requests the paging queue interrupt. | Page turning bypasses the flag register and mask scan. |

Compare [RCA Figure 2][fig], [address formation][addr] and [ISR controls][isr] with [4/75 mode selection][mode] and [§19.1.3 through §19.2.4][vm]. The RCA figure labels 512 locations. The text on PDF p. 14 specifies 512 halfwords, 1,024 bytes in total.

The [table walker](src/paging.ts) checks the segment limit on a miss. An absent page raises a page turn. A present entry with the wrong page number raises an address error. Both can now be tested with the same four-byte load. The address error saves the next counter with length code 2. Page turning saves the instruction’s starting address for retry.

### Reading the last eight translations

The 4/75 [page usage example][cells] gives a practical way of testing the replacement order. A supervisor loads the eight cells with unused values, stores one cell to invalidate all eight, then loads the pages it expects a program to use. Reading the cells back after the run reveals which pages were most recent.

The test loads pages 1 and 2, touches page 1, then stores nine words. It gets six old markers, page 2, page 1 and the first marker again. The payload survives invalidation. The next translation must consult the tables. The test executes LSP and SSP with [addresses 128–255][lsp]. Any address in that range selects the least recently used cell. A transfer wraps from 255 to 0. The low eight bits of the scratchpad address select the starting location.

### Eight page turns for one instruction

[PS 4.10.70 §19.2.4.2][turn] describes the worst case for Execute. The test puts EX at virtual 0x0FFE, its MVC at 0x2FFE, the destination at 0x4FFE and the source at 0x6FFE. Each spans two absent pages.

On each fault the test installs just the missing page. P4 R5 identifies it, P4 R4 supplies the P3 entry address and the P1 counter stays at 0x0FFE. A pending masked clock flag survives every turn. No destination bytes change during the eight retries. Attempt nine copies all four bytes and advances to 0x1002.

### Why the terminal moved

[Section 19.1.3][vm] excludes operand addresses 0–71 decimal from translation. Instruction fetches, including those through EX, still translate. The [processor](src/states.ts) now adds the [relocation base][reloc] before making that distinction. LA results and saved counters stay relative.

This exposed two assumptions in the reconstruction. The terminal used to overwrite its initial branch at zero. P2 now starts it at 512 with the console wait already installed at zero. In a self-build, the original [IMP compiler’s switch table code](docs/imp918s.txt#L2133-L2142) also supplied COMPILER as the fourth argument to LPUT. With a zero relocation base, the port read physical low memory. Six bytes in the fourth section differed from the reference.

The [time-sharing model](src/timeshare.ts) starts P1 at relocation base 0x10000. The first used segment table entry is at physical 0x3B004. [IMPI and IMPIP](IMPI-PROCESS.md#one-virtual-address-space) use base 0x810000 with the same table. [PAGETURN2](src/core.ts) subtracts the fixed start of the login allocation (0x10000) to find the backing page, preserving the distinction between the two ranges. Both bases are local choices. A test puts different values at physical and process byte 1 and checks which one IC reads. The standalone paging demonstration still uses a zero base.

## Interrupts and state transitions

The [RCA priority table][priority] and the [4/75 table][weights] both assign weights in steps of four, starting at the least significant flag. Power failure and machine check select P4. Other defined causes select P3.

| Cause | RCA weight | 4/75 weight |
| --- | ---: | ---: |
| Power failure / machine check | 0 / 4 | 0 / 4 |
| Selector channel 2 (RCA) or channel 2 (4/75) | 40 | 16 |
| Elapsed time clock | 64 | 72 |
| Console request | 68 | 76 |
| Paging error / paging queue | 72 / 76 | Address error 92 for invalid mappings, separate unweighted page turn for absence |
| Supervisor call / privileged operation | 80 / 84 | 80 / 84 |
| Fixed-point overflow / program test | 120 / 124 | 120 / 124 |

[The 4/75 scratchpad layout][banks] places P1 through P4 general registers at hexadecimal words 60, 40, 20 and 00. Several P3 and P4 registers double as control registers. The floating-point registers occupy words 70–77. Unassigned scratchpad words read as zero.

The [tests](test.mjs) cover all four direct PC destinations, indirect return, same-state entry, and all 32 priority positions with lower-priority flags still pending. This last check injects raw bits. It does not exercise 32 physical interrupt sources. Further tests distinguish the following paths.

* A PC with Program Test clear checks the target mask. If an interrupt intervenes the new handler records the intended target in its interrupted-state identifier.
* With Program Test set the first instruction runs before scanning. A waiting clock beats the test request. The test request survives for the next eligible scan.
* The program mask can suppress fixed-point overflow at source. If permitted there but blocked by the interrupt mask, the completed arithmetic result and pending flag both survive.

See [RCA automatic interrupt and Program Control diagrams][rpc], [4/75 interrupt selection][pc] and [Usercode SPM][spm].

## Reproduce the checks

```sh
npm test
node --test --test-name-pattern='4/75' test.mjs
node verify-paged.mjs --async --terminal
```

The last command runs the compiler and a second job with a terminal attached. In this run the compiler took 63,775,243 instructions, 3,938 page turns and 8,412 clock interrupts. The whole system serviced 4,179 channel interrupts. All five sections (112,048 bytes), the entry point and 87 link records matched the bootstrap compiler. The terminal stored the result as IMP918, compiled a second program with it and printed `Rebuilt IMP`. See also the [two runs without a terminal](EMAS.md#repeating-the-self-build).

[Storage and channels](STORE.md) covers reservation keys, injected parity errors and arbitration between simultaneous requests. Remaining limits include electrical timing, power failures, the engineer’s paging-disable switch and complete arithmetic exception coverage. The clock is an instruction budget. The trace tests establish architectural results at instruction boundaries. They cannot establish microcycle timing or the production Edinburgh supervisor’s policy. A masked fault before opcode fetch stops the emulator when no next instruction is known.

[rca]: https://bitsavers.trailing-edge.com/pdf/rca/spectra70/model46/70-46-601_70-46_RefMan_Mar68.pdf#page=1
[fig]: https://bitsavers.trailing-edge.com/pdf/rca/spectra70/model46/70-46-601_70-46_RefMan_Mar68.pdf#page=16
[addr]: https://bitsavers.trailing-edge.com/pdf/rca/spectra70/model46/70-46-601_70-46_RefMan_Mar68.pdf#page=22
[isr]: https://bitsavers.trailing-edge.com/pdf/rca/spectra70/model46/70-46-601_70-46_RefMan_Mar68.pdf#page=28
[priority]: https://bitsavers.trailing-edge.com/pdf/rca/spectra70/model46/70-46-601_70-46_RefMan_Mar68.pdf#page=31
[rpc]: https://bitsavers.trailing-edge.com/pdf/rca/spectra70/model46/70-46-601_70-46_RefMan_Mar68.pdf#page=39
[icl]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=1
[mode]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=34
[vm]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=107
[cells]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=111
[lsp]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=161
[turn]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=114
[reloc]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=30
[weights]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=51
[banks]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=47
[pc]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=56
[spm]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf#page=163
