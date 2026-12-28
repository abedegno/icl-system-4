# Can the emulator boot EMAS?

The browser runs Edinburgh IMP programs with a small set of reconstructed services. I have yet to find a complete System 4 boot image or matching source set for the supervisor, Director and command interpreter.

## Which machine?

[Edinburgh’s account](https://informatics.ed.ac.uk/icsa/research-highlights/history/emas) places EMAS on the ICL System 4/75 by 1971. The supervisor managed the machine, Director provided services within each virtual machine and the command interpreter ran above that. [Whitfield and Wight’s 1973 description](https://doi.org/10.1093/comjnl/16.4.331) is the starting point for reconstructing those interfaces.

The archive directories contain programs for several machines. I used the source headers, instructions, target-specific includes and build notes to identify each candidate.

| Material | What survives | Relevance to System 4 |
| --- | --- | --- |
| [ERCC07 user files](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/) | [IMP 9/18](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/imp918s.txt), [assembler](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/asss.txt) and [MINPERM](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/minperms.txt) | We have exercised their System 4 code. The 2900 directory name describes where they survived. |
| [Kent EMAS 2 source set](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/readme.txt) | [Loader](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/chopsupe/), [supervisor](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/supervisor/), [Director](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/director/) and [subsystem](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/) including [CLI33S](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/cli33s.imp) | Bob Eager dates this snapshot to about August 1986 and identifies its target as the ICL 2900. Useful for tracing service names and responsibilities. |
| [ISUP4S](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/isup4s.txt) | Supervisor with IBM page-zero and COMF370 includes | Its header identifies EMAS/370 version 1A. The 4 in the filename is misleading. |
| [SUP22S](https://history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/sup22s.txt) | Supervisor with entry SUP29 and ID 22F | Its console banner identifies EMAS 2900. |
| [EMAS4#MUNG](https://history.dcs.ed.ac.uk/archive/os/emas/users/ecmi02/emas4%23mung.txt) | A collection of teaching files including ELIZA | The filename turned up in the [user file index](https://history.dcs.ed.ac.uk/archive/os/emas/users/index.txt). Its contents do not establish a System 4 boot path. |

## Original system sources

David Rees reported keeping a printed copy of **Director 714, 30 June 1972**. See the [archive evidence and open questions](PRESERVATION.md) and [173-unit fidelity audit](EMAP-INDEX.md).

[Harry Whitfield’s recollections](https://www.gtoal.com/history.dcs.ed.ac.uk/history/HarryWhitfield/index.html) identify a July 1970 System 4-75 EMAS reference manual, **EMAP/41.5/0028**, and reference copies of the source and system made in December 1970. The reference copies are a concrete target for an archive enquiry. I have no evidence of their present location or condition.

## Initial program load

The [EMAP System Program Specification](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=29) has a September 1969 cover and RELOADER sheets dated 10 October 1968. PDF pages 29–30 give an unusually precise search target. RELOADER was a separate Usercode component with rudimentary P3 and P4 interrupt routines. On an operator load it expected the supervisor immediately after itself on the selected medium. It set up a channel command chain to read the supervisor, then entered NEWSTART. On a dynamic reload the old supervisor supplied the location through Deposit.

[Figure 1 on PDF page 24](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=24) puts RELOADER after reserved core and Deposit. The experiment uses hexadecimal 2400, the end of that tentative allocation. The drawing alone cannot establish the production entry address. D. J. Rees describes loading from a replaceable disc in [EMAS Report 2, paragraph 31](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt). A [September 1971 reference manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf) also survives.

### Five-instruction addition test

1. The [4-70 and 4-75 CPU manual, §7.2.3](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=91) specifies reset and a chained 24-byte read into address zero. The [operator panel](https://abedegno.github.io/icl-system-4/ipl.html) selects channel 1, device 20 hexadecimal. The first command overwrites itself. The channel fetches the next command at byte 8.
2. The [4-75 hardware summary, PDF pages 40–49](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-75%20hardware%20summary%20%28checked%29.pdf#page=40) describes the replaceable disc control unit. Command 05 reads the initial record on cylinder and head zero. Two A5 commands in our record read eight bytes each to 2400 and 2408.
3. The [channel formats, PDF pages 70–81](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=70) describe the command and status words. The test checks successful completion at hexadecimal 58, then loads the program counter from the first word. The five instructions add 40 and 2 and store the result at 2410.

[The channel model](src/ipl.ts) accepts ordered data fields. It requires a zero interrupt status word and supports command chaining only. It stops on missing, short or oversized transfers. The IPL reader completes each chain synchronously and records channel status. It omits physical tracks and rotational timing. Both demonstration discs contain new records. I have yet to locate RELOADER itself or a matching supervisor image.

### Reconstructed cold start

Choose **Load supervisor** in the [operator panel](https://abedegno.github.io/icl-system-4/ipl.html). The [Usercode](src/reloader.ts) implements one possible cold start. All addresses below are hexadecimal and lengths are decimal.

| Disc record | Bytes | IPL destination | RELOADER destination |
| --- | ---: | --- | --- |
| Entry words and channel command | 24 | 000000 | 002600 (scratch) |
| RELOADER and command template | 128 | 002400 | 002620 (scratch) |
| NEWSTART | 16 | | 002800 |
| INITIAL and data | 48 | | 002810 |

RELOADER copies four channel commands to 002440 and stores that address at 000048. It executes `SDV 288,0` for device 120 hex. The [hardware summary, PDF pages 29 and 36](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-75%20hardware%20summary%20%28checked%29.pdf#page=29) describes Start Device and its condition codes. Edinburgh’s [assembler tables](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/asss.txt) give opcode 9C and format 6. Using those tables produced the same bytes as the emulator’s built-in assembler table.

The second chain deliberately starts again at index. [PDF pages 48–49](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-75%20hardware%20summary%20%28checked%29.pdf#page=48) describe how the first command affects positioning. Reading the first two records into scratch space avoids assuming that a new channel operation resumes at the next record. This is a design choice for this experiment. The 1968 specification does not give the original command words.

The emulator completes the accepted chain before executing the next CPU instruction. RELOADER checks the condition code and compares all eight bytes of channel status with `20 00 24 60 48 01 00 00`. Checking the next command address catches an early end to a chain even when the last read succeeded. The wrong-device example branches to FAIL, where the emulator returns control to the operator. A missing block stops the channel directly.

[Section E1.1, PDF pages 85–86](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=85) says NEWSTART called INITIAL, which set up the Service Table, Central Device List and Parameter Table and put key table addresses in Deposit. In the test supervisor INITIAL stores 002834, 002838 and 00283C at 002000, 002004 and 002008. The three tables are empty one-word placeholders. Their addresses and order are experimental. The run stops after 17 instructions, before PROTECT or SETUP. It omits dynamic reload, interrupt routines and the rest of MAIN.

## Operator failure and recovery

The [CONTROL4 trial](CONTROL4.md) uses a larger Supervisor image with an operator dump, dynamic reload and the [P2 queue dispatcher](docs/prioritys.txt). The original IPL panel below retains the smaller single-process trace so that the instructions can be stepped individually.

## Restarting one process

The default [operator panel](https://abedegno.github.io/icl-system-4/ipl.html) runs a longer experiment. It models an operator reload after a normal shutdown. The specification distinguishes this from creating a system from scratch. Process 1 is a new test program. Its number, service calls and disc format are local choices.

| Step | What the specification says | What the emulator runs |
| --- | --- | --- |
| INITIAL and [SETUP, D7](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=70) | SETUP calculates the priority list length from Deposit, calls PROTECT and enters PRIORITY by Program Control. | P2 writes the list bounds. P3 subtracts them and divides by four to get four entries. |
| [PROTECT, D3](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=63) | The recovery procedure depends on the cause of the reload. Item 5 covers a normal shutdown. | The test assigns byte 5 to this case. PROTECT sets the restart parameter and queues DISCSTART. Other causes stop here. |
| [PRIORITY, E2.1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=88) | MAIN dispatches services in priority order and returns via SWITCH3 when the lists are empty. | One four-slot list and a two-entry service table suffice. The supervisor scans the list again after each service. |
| [DISCSTART, E11.2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=195) | Check the volumes, reconstruct processes via CREATOR2 and send restart messages to their Directors. | Check one volume label, enqueue CREATOR2, validate one saved ID and entry address, copy its image and clear the restart flag. |
| [SWITCH3, D1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=58) | Pseudo-weight 128 requests process entry. Interrupts from P1 return to CONTROL3. | PLENTRY sets up non-privileged P1. Service call 1 resumes the test process. Call 2 ends the experiment in P3. |

### What executes

The [new Usercode](src/process.ts) extends the loader to five commands. The synthetic records contain 24 bytes of IPL data, 160 bytes of RELOADER, two supervisor blocks of 16 and 496 bytes, and a 64-byte process record. For simplicity the loader stages that last record at 003000 during the same disc operation. CREATOR2 copies the 48 bytes following its header to 003200 only after validation. All addresses are hexadecimal.

After 108 instructions P1 starts executing. At 003206 it issues SVC 1. P3 saves the return address 003208 in the P1 counter and handles the request. On return, P1 adds 2 to the 40 in its own R1 and stores the result at 003220. SVC 2 brings control back to P3. The experiment stops after 148 instructions. Changing the saved operand on disc from 40 to 41 changes the result to 43.

### State changes and interrupts

See the [comparison with the RCA Spectra 70/46](PROCESSOR.md) for the processor tests and the differences between the two machines.

[The processor model](src/states.ts) uses the [scratchpad layout in PS 4.10.70, PDF pages 47–48](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=47). The four states have separate general registers. P3 registers overlap the control words for P1, P2 and P3. This is why the revised loader uses R11–R13 for temporary values.

[Program Control](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf#page=136) saves its operand as the outgoing instruction address. Direct PC selects a state. Indirect PC takes the interrupted state identifier from the current interrupt status register. [Supervisor Call](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf#page=162) records its argument in the issuing state and requests an interrupt. The processor saves the address following SVC.

The [interrupt controller, PDF pages 51–57](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=51) selects the highest priority enabled flag. In the clock example the harness requests a tick just as P1 issues SVC 1. The clock wins with weight 72. SVC stays pending until the attempted return to P1, when the processor re-enters P3 with weight 80. No P1 instruction runs between the two handlers. The clock run takes 158 instructions and produces the same result.

The tests exercise masked requests, P4 machine-check entry, suppression of a privileged device instruction in P1 and rejection of invalid restart data. The interrupt model works at instruction boundaries. This restart uses synchronous device transfers and an injected clock. A [separate diagnostic](STORE.md) exercises storage keys, machine checks and competing channels. The test omits active storage reconciliation, Director, message replay, multi-process scheduling and console access.

## Paged IMP

[Run the experiment](https://abedegno.github.io/icl-system-4/paged.html). IMP 9/18 compiles the source on the existing compiler machine. The TypeScript loader relocates the resulting object and stages its pages, MINPERM and data in reserved memory. The [job machine](src/paged-imp.ts) has 256 KiB of physical memory. It performs the disc restart described above, with a different launcher and P1 paging enabled. It enters the compiled code at virtual address 1E8480.

### The first instruction faults twice

The [4/75 processor specification, §19](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=106) divides a 24-bit virtual address into an eight-bit segment, four-bit page number and 12-bit offset. [The table walker](src/paging.ts) reads the segment table base and limit from P4 R0. It checks page availability and the page number stored in the entry. The eight most recently used translations form the associative memory. Channel transfers continue to use absolute addresses.

For **Sum of squares**, the first instruction fetch needs page 1E8. The P3 handler runs and P2 copies 4,096 bytes into a frame, then updates the page table. Retrying the instruction now needs page 006 for global data. Further faults bring in the stack, PERM vectors and low-memory routines. The program finishes with five page faults.

[Section 19.2.4, PDF pages 114–115](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=114) gives page turning its own interrupt path. The processor saves the start address of the instruction, records the missing virtual page in P4 R5 and enters P3 at the address in P4 R4. The normal interrupt flag register is unchanged. The emulator buffers writes and restores registers on a fault. Tests cover a move spanning two non-contiguous frames and a partially executed multiple-register load.

[PAGEFLT, section D2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=61) describes handing the request to MAIN. The reconstruction takes the no-other-interrupts path. TypeScript selects a preassigned frame and supplies the transfer parameters. The P2 Usercode loop moves sixteen 256-byte blocks and installs the entry. Backing storage is RAM. There is no page replacement, dirty-page writeback, simulated disc latency or contention between jobs.

### Director calls

[Director’s introduction](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=233) describes a protected part of the process address space. [SWITCH1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=238) dispatches service requests. Here P3 maps a Director page at virtual 010000, saves the user counter and re-enters P1 in Director code. Director handles single-character reads and writes and counted strings, then calls P3 to remove the mapping and restore the user counter. The host clears cached translations when the mapping changes. The original MINPERM formatter supplies the text for WRITE.

The SVC numbers are local choices. 3 enters Director, 4 returns and 2 ends the job. This version has a 512-character ASCII input stream, a 2,048-byte output buffer, a 16 KiB code and shared-data limit and a 50,000-instruction job budget. It omits file connections, the service permissions database, process accounting, terminal login and the command interpreter. It is an emulator experiment with no security isolation guarantee.

### Reproducible runs

The two ERCS07 sources below survive in the archive’s EMAS 2900 directory. Both ran unchanged. Their survival there does not establish an original System 4 date. Counts start at the loader and exclude compilation. Faulted attempts are retried and only completed instructions count.

| Example | Code bytes | Instructions | Director calls | Output |
| --- | ---: | ---: | ---: | --- |
| [PRSTRING](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/qfiles5apr_prstring.txt) | 72 | 678 | 2 | HELLO and a newline |
| [WRITEINT](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/qfiles5apr_writeint.txt) | 104 | 960 | 4 | 1024 and −1024 on separate lines |
| [Sum of squares](examples/squares.imp) | 104 | 925 | 2 | Sum of squares = 385 |
| [Check letters](examples/checksum.imp) | 248 | 1,712 | 16 | GF for EXAMP002290QZ9 |

## Time sharing

The [operator console](https://abedegno.github.io/icl-system-4/console.html) runs the compiler itself as a paged P1 process. Each job starts with a private compiler image. When compilation succeeds, the host linker loads the object with MINPERM and the job rejoins the queue to run it. A self-build ends with a comparison against the packaged compiler.

### Choosing the next process

[SWITCH3](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=60) handles clock expiry in the EMAP specification. [CPUGIVE, E7.1, pages 153–154](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=153) describes saving the P1 registers, usually returning the current process to the tail of the queue and loading the process at its head. The time slice varied with the queue and had a half-second upper bound.

The [P3 interrupt handler](src/paged-imp.ts) checks the interrupt weight. A supervisor call has weight 80. A clock interrupt has weight 72. When TIMELEFT reaches zero, SWITCH3 transfers control to [CPUGIVE in P2](src/runq.ts). The operator can pause at WAIT. With no command pending, the next instruction sequence takes the head of the queue without asking the host for a process number.

CPUGIVE saves P1’s mask, status, counter, pending flags, sixteen general registers, four floating-point registers and Director return state. It appends the outgoing record to the tail. P2 unlinks the next record, restores the registers, arms the clock and returns via P3. A pending supervisor call can interrupt that return before P1 executes another instruction.

The emulator uses an instruction clock. P2 counts the runnable jobs including the one selected. It divides twice the configured limit by that count, rounds down and clamps the result between one instruction and the limit. P2 then caps that slice at the remaining strobe time for the selected process. For example, with a 5,000-instruction slice limit and strobe, three fresh jobs each receive 3,333 instructions. Each has 1,667 left before its first sample, even if another job finishes. The remaining budget lives at offset 44 in each statistics record. This is an approximation to the policy in E7.1. It omits the historical timing, metering and job categories.

### Inspecting the queue

| Physical address (hex) | Contents |
| --- | --- |
| 3400–35FF | P2 routing, Director page selection and activity admission |
| 3600 | P3 SWITCH3 and supervisor call gate |
| 3800 | P2 CPUGIVE, queue operations, clock and operator command words |
| 3E40 | P2 parent registration, storage release and termination |
| 4200–4FFF | 28 process records of 128 bytes each |
| 6000–6FFF | Terminal Director frame |
| 7000–7FFF | Page transfer buffer |
| 8000–8FFF | Activity or program Director frame |
| 9000–38FFF | Up to 48 pageable frames |
| 3B000–3B3FF | Segment table, entry zero unused |
| 3C000–3FFBF | 255 page tables of 64 bytes each |

Each process record begins with the address of its successor and the job number. A zero link ends the list. The [operator console](docs/console.html) reads those links to display the run order. Hold and cancel unlink a job. Admission and resume append it. For a new process the [host](src/timeshare.ts) requests a slot. To resume an existing one it supplies the record address. System 4 instructions update HEAD, TAIL and CURRENT.

The [Usercode manual, §§6.6.2–3, PDF pages 134–135](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf#page=134) specifies LSP (D8) and SSP (D0). The length field encodes one less than the word count. The scheduler uses words 32–35 and 96–111. Addresses 128–255 access the eight associative cells in order of recency. Special behaviour when loading the executing state’s counter remains outside this model.

One [regression test](test.mjs) stops at WAIT after a clock interrupt and steps the CPU alone. It checks the next process number, counter, floating-point register and time grant before P2 maps the new address space. Another interrupts a job inside Director after a single instruction, runs a second job to completion and resumes the first.

### Creating a process

The [P2 queue code](src/runq.ts) accepts local operation 7 at WAIT. CREATEP scans the 28 process records for a zero job number. A compiler handing over to its own program keeps its existing record. INITREC clears the saved state, copies the job number and initial P1 control words and sets up the statistics area. Terminal jobs enter at decimal 512. Only after setup does P2 branch to APPEND.

For a terminal RUN, [BUILD](src/build-program.ts) prepares five triples at decimal 1152 in the parent. Each gives a source address, a child address and a byte count. The ranges contain the patched loader, the tables, the staged sections, the low page and MINPERM. While the terminal sleeps, SETUP reads the 60-byte plan and transfers each range in blocks of up to 4 KiB through the physical buffer at X7000.

* SDV 292 reads from the parent at register 4. The current bytes may be in a frame, on the drum or on disc.
* SDV 293 writes to the new child at register 5. Register 7 holds the transfer length. P2 advances both addresses.
* On a failed transfer P2 returns 1 in ARG. A full table returns zero. Neither path publishes a record or changes the queue.

These device numbers, the plan and the routines are reconstructions. TypeScript supplies the job number, process entry stub, backing memory, console and device emulation. The [tests](test.mjs) fill all 28 slots, reuse a cancelled slot and interrupt a multi-page transfer before admission.

### Process termination and parent notification

A terminal can wait for one child at a time. On admission, REGISTER saves the parent’s record address and job number at offsets 32 and 36 of the child’s statistics block. It writes the expected child number at offset 40 of the parent’s block. The terminal’s wait byte changes from 3 (console input) to 4 (waiting for a child).

In the time-sharing emulator a program exits through SVC 2. [P3](src/paged-imp.ts) sends control to TERMINATE in [P2](src/runq.ts). RETIRE discards private frames and page mappings. With queued paging enabled it issues SDV 294 to cancel outstanding reads, drop completed buffers and release drum sites. Only then does it clear the 128-byte process record. A held job keeps its record and saves dirty pages so it can resume.

P2 checks the parent’s identity, wait byte and expected child number before waking it. NOTIFY writes the child number to saved register 1 and the outcome to register 2. It sets the saved counter to decimal 640 and appends the parent to the run queue. The [terminal’s P1 routine](src/terminal-boot.ts) stores the two words and returns to its console wait. The child’s slot can be reused before the terminal runs.

| R2 | Outcome |
| --- | --- |
| 1 | Finished |
| 2 | Failed |
| 3 | Cancelled |

These conventions are local reconstructions. TypeScript catches emulator faults and accepts cancellation requests. Both paths request the same P2 retirement routine with an explicit outcome. The standalone operator console and self-build still use host readout at the MINPERM return. The host emulates SDV 294, releases backing arrays, checks the terminal’s receipt and reports errors. A command running inside the terminal uses its saved command frame for recovery because it has no child record.

The [regressions](test.mjs) trace SVC 2 through P3 and P2, reuse the freed slot before the parent receives the result, and cancel a page read with two terminals present. They also check that a failed compilation or an unresolved dynamic call leaves the terminal ready for another command.

### Sharing core

The [P2 memory routines](src/core.ts) share a 256 KiB machine with up to 48 pageable frames of 4 KiB. The EMAP specification separates a process’s core residence from the transfer of individual pages. The reconstruction uses those responsibilities as follows.

- [PAGETURN2, E8.3](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=160) reads the fault address from scratchpad word 5. It checks the process extent and selects a free frame. Under pressure it reuses the least recently referenced frame across all jobs. TOCORE fetches the page and installs its page table entry before P3 retries the interrupted instruction.
- [COREMEM, E8.6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=167) samples the use bit of each resident page at the end of a process strobe period. It shifts the bit into the history and prunes a page if none of the masked bits are set. The default mask selects the last eight periods. A shorter slice unmaps the process without ageing its pages. The display counts these separately from evictions caused by a full machine.
- [CORETAKE, E8.4](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=163) saves the remaining frames on hold or before reading compiler output. [FROMCORE, E8.5](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=165) writes back modified pages. DISCARD releases private pages on exit, failure or cancellation.
- MAPCORE reinstalls the selected job’s mappings. Virtual page 16 belongs to Director during an application service call. The compiler uses the same address for ordinary data. The tests check that restoring a compiler job keeps a single copy of that page.

The frame table starts at hexadecimal 39000. Each 32-byte entry records its owner, virtual and physical addresses, page table entry address and value, use history, reference timestamp and flags. The host models reference and change signals, including accesses through the translation cache. P2 makes the replacement decisions.

The eight-sample window, global replacement policy and device selectors are local choices. Sixteen MVC instructions move a page between its frame and the buffer at hexadecimal 7000. The [host](src/timeshare.ts) clears the translation cache, attaches terminal buffers and restarts the monitor for compiler handoff or fault recovery.

### Channel 2 and active storage

[TOACTIVE, E9.2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=174) checks which pages are already in active storage, requests transfers and puts the process back on a queue when its transfers complete. [FROMACTIVE, E9.4](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=179) describes moving pages back to immediate storage. The emulator represents active storage with a small drum shared by all jobs. Each process image serves as its own area of disc.

1. On a fault, [P2](src/core.ts) checks the address, records it in the process’s statistics area and executes SDV 291. CPUGIVE saves the process, removes its mappings and leaves it off the run queue. Its resident pages remain eligible for replacement.
2. The [device model](src/storage.ts) queues reads in arrival order. A page already on the drum costs 300 simulated ticks at submission. A miss costs 1,200. These figures make overlap visible and have no calibration to the physical equipment. If the queue of runnable jobs empties, simulated time advances to the next completion.
3. Channel 2 requests interrupt weight 16, following the [processor specification, PDF page 52](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=52). [SWITCH3](src/paged-imp.ts) can interrupt a running P1 job or enter from the P2 idle path. The handler links the waiting process at the tail of the run queue and returns to the interrupted state.
4. On the next dispatch P2 chooses a frame and uses SDV 289 to collect the completed page. A private transfer buffer protects the result if another read reuses the drum site. MAPCORE installs the entry and P1 retries the instruction.

Process record byte 125 holds the wait state. Zero means no request, one means a page read is pending, two means the page is ready for collection and three means the terminal is waiting for input. Holding or cancelling a job withdraws outstanding requests before the record can be reused.

The host implements the serial read queue and replaces the least recently used drum site. Dirty pages go to the drum synchronously via SDV 290 and reach disc on replacement, hold or compiler handoff. The experiment omits physical channel command chains for paging, shared pages, historical bulk movers, rotation and seek timing. The synchronous option bypasses the drum and connects SDV 289 and 290 directly to the process image.

### Repeating the self-build

Run `npm run verify:async` or `npm run verify:paged` with Node.js 22. Both runs use 48 frames and a 5,000-instruction ceiling. A second job compiles and prints `Hello!` while IMP 9/18 compiles its own 9,420 lines. The table counts the compiler job alone, including supervisor work charged to it.

| Mode | Instructions | Clock interrupts | Page faults | Evictions | Pruned | Writebacks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Queued reads, 64 drum pages | 63,781,204 | 8,412 | 3,938 | 232 | 3,659 | 1,678 |
| Synchronous | 62,385,236 | 9,594 | 4,789 | 175 | 4,579 | 1,891 |

Across both jobs in the queued run, 3,724 reads hit the drum and 264 required disc access. Each of the 3,988 requests generated a channel interrupt. Of these, 47 interrupted P1. The remaining completions arrived at scheduler boundaries. The processor completed 13,993 P1 instructions with another job’s read pending. Counts vary with the workload. A page wait ends the current turn early and the next dispatch starts a fresh grant.

The result matched the packaged compiler across all 112,048 bytes, the entry point and 87 link records. The SHA-256 of the 102,080-byte code section was `99e10f4f4ff08b5d22b4fd2c7b077a4ac6e5be86877c3a743ef6a572122729b9`. Both builds descend from the same bootstrap.

## Messages and disc recovery

[Message recovery](RECOVERY.md) runs a two-process experiment with non-paged P2 MAIN on this scheduler. Two cooperating processes exchange 32-byte blocks through MAIN. A simulated power cut clears the queues, leaving the sender’s master record to drive replay. The [two-terminal machine](MULTI.md) uses this same resident MAIN source and an IMP file Director. The standalone terminal below retains its own Director and volume.

## Terminal and file services

The [terminal](https://abedegno.github.io/icl-system-4/terminal.html) follows the [September 1971 login dialogue](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=24) and uses the [default colon prompt](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=82). The [naming rules](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=15) describe six-character user names and simple file names of up to eight characters. This demonstration has one public account, GUEST1, and accepts letters and digits in simple file names. Anyone using the same browser profile can see the files. Use only the demonstration password DEMO.

### A resident terminal process

The [basefile trial](SYSTEM-GENERATION.md#repeating-the-trial) runs MANAGR and GUEST1 on one time-sharing machine. The [resident Director](src/basefile-director.ts) holds the public file connections until logoff and checks the reader counts before replacing the default interpreter. The guest resolves addresses at installation. On login the interpreter reads [reports 1 and 6](SYSTEM-GENERATION.md#from-login-to-the-first-command) through Director 217. Each account keeps its own base GLA on the remountable pack for the public interpreter.

The [reconstructed IMP command interpreter](src/bci.ts), IMP 9/18 and the application share one [time-sharing machine](src/timeshare.ts). Job 1 exists from initialisation until the browser reloads the terminal page. Logging off ends the demonstration login session. The terminal returns to the name prompt with its process record intact. A reload starts a fresh machine and restores the saved files.

### Booting the terminal

The [offline build](make-terminal-volume.mjs) compiles the reconstructed interpreter and its five libraries with IMP 9/18. It lays out the loader records, symbols, sections and destination space in a resident module. A separate [build step](make-system-code.mjs) assembles the fixed Usercode listings and saves their bytes, instruction addresses and symbol tables. These files are generated from the project sources. The boot protocol and system file formats are local reconstructions.

The host mounts the low-page bootstrap, Director service code, directory and backing blocks. The interpreter area at 2,000,000 and MINPERM area at 1,750,000 start empty. P2 starts the terminal at [BOOT](src/terminal-boot.ts), decimal 512. The console wait is already installed at zero. BOOT uses Director 169 and 170 to connect and disconnect three files in turn.

| System file | Purpose |
| --- | --- |
| `#PERM` | Supplies the command low page, MINPERM, the loader template and the runtime page pairs for applications and both compiler listing sizes. |
| `#CALL` | Supplies a compiled command caller and the offset of its dynamic reference. |
| `#BCI` | Supplies the interpreter and its libraries. The System 4 loader installs the sections, applies relocations, binds references and enters MAIN. |
| `#IMP918` | Supplies a recovery compiler on demand if the user volume has no IMP918. |
| `#IMPIOBJ` | The [8e terminal](docs/terminal.html?imp=8e) installs a separate library for [`$SENDTO`](IMP8.md#saving-procedures-with-sendto). The default library supplies the [IMP 8d interpreter](IMP8.md#how-the-terminal-reaches-impi), [IMPIP, FAULTS and PAGE](IMP8.md#reading-terminal-files) and [VAGRANCY](IMP8.md#running-the-original-vagrancy-analyser) on demand. Two backing segments start at 1,617,920, the upper limit for new resident command allocations. |
| `#POPBOOT` | The [POP-2 command bootstrap](EDINBURGH.md#how-pop-2-starts-from-the-system-volume) occupies 16 KiB at 1,966,080. Its directory entry starts at 10,280. The interpreter object and dictionary belong to the login. |

The system directory follows the 80 user entries. Only read connections and disconnects can reach it. System files consume no user slots and stay out of FILES. Alongside user files, the browser can save a generated volume as `#SYS` and a later interpreter installation as `#BCI`. The build boots a guest to create the initial user volume through SAVE and PACKOBJ. The recovery compiler and the initial user compiler share the same published bytes and occupy independent backing segments on the machine.

The interpreter acknowledges operation 10 at decimal 1520. Missing boot files, mismatched names or failure to reach the interpreter prevent a successful boot. Only after the interpreter returns does the terminal execute SVC 253, a local convention for waiting on the console. P3 checks the terminal flag at process record byte 126 and sets byte 125 to three. [CPUGIVE](src/runq.ts) saves the registers and unmaps the process without putting it back on the run queue. The saved counter points to the next instruction at address 2. The record stays allocated, but other jobs can reuse the terminal’s physical frames.

A new request wakes the process through the ordinary P2 queue. The host transfers bytes only while the terminal is asleep, using the current copy in a frame, on the drum or in the disc image. The [Usercode caller](src/terminal-boot.ts) enters the IMP program with registers 10–13 set to the entry point, stack frame, MINPERM and global area. The program returns via MINPERM to address 40. The terminal issues any outstanding request and goes back to sleep. File routines can call Director and resume inside IMP several times before that return.

### Replacing the interpreter

`INSTALL` is an experiment with the reconstructed interpreter. The browser copies six IMP source texts into the user directory on request. The running interpreter can then compile its own source and five libraries using ordinary IMP commands. The [guest linker](src/build-program.ts) follows external references from BCIO through the directory. It requires a static reference to BUILD in the root object and rejects missing or ambiguous definitions.

For an installation, BUILD lays out a resident image at decimal 2,000,000. It checks that code and globals fit below segment 32 and that the initialised part fits in 46,080 bytes. It writes a 16-byte header with the IMP string `#BCI`, version 1 at offset 8 and payload length at offset 12, followed by the loader, link tables and staged sections.

After invalidating cached commands, the host requests operation 11. [System 4 Usercode](src/terminal-boot.ts) copies 181 blocks of 256 bytes into the reserved system file, clears the loaded and boot flags and re-enters BOOT in the same terminal process. Ordinary file commands still have read-only access to the system directory.

The host keeps a snapshot before activation. It checks the boot acknowledgement, runs FILES and checks that the replacement can parse INSTALL. Failure restarts the terminal from the snapshot, including any previous replacement. These checks cannot establish that every command works. On success the browser saves the complete guest file as a separate snapshot entry. Reloading mounts it over the packaged file before boot. The packaged volume remains available for recovery.

`npm run verify:bci` runs the [replacement test](verify-bci.mjs) with the thirteen host helpers disabled by the cold boot test. It changes DIR to CAT, installs the interpreter, reloads it and rebuilds it again. The test compares both builds byte for byte. The test also breaks the boot acknowledgement, checks rollback and runs SUM before and after restoring the packaged interpreter.

### Generating a system volume

IMP 9/18 compiles the [archived assembler](docs/asss.txt) as ASSO in 1,266 statements and produces a 19,224-byte object. The source matches the [Edinburgh copy](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/asss.txt) byte for byte (SHA-256 `ac41bed927fefff6286522339dbea8e6d022966a41375b1e1de729edd126d3da`). The earlier [handwritten subset](docs/assmins.txt) is retained for comparison.

`ASSEMBLE MINPERMS` passes [P. Stephens’s SIM2 listing](docs/minperms.txt) to ASSO through the compiler job. COMREG 46 points at a file with a 24-byte header. The port preserves columns and case, implements counted string output and saves the code address before LPUT processes it. The return path checks the section lengths and MINPERM header, then stages 2,936 bytes including initialised data beyond PEND at address 229376. Before patching, these match the [offline assembly](src/usercode.ts) with SHA-256 `5fb40930ffcdd4e8d0a51790947b44bea43b975401fb94b97a6891c750d2a405`. The port accepts three specific layouts. It does not export arbitrary Usercode objects.

#### Rebuilding the shared runtime

`ASSEMBLE PERMRTS` puts an 8,208-byte file at 245776, clear of the BASELIB and user indexes. After the 16-byte ASSS header, the first 4 KiB page contains the shared high-memory routines. The second holds the RUN loader and code for the four environments. [SYSGEN](docs/sysgens.txt) fills the table of 64 page displacements and combines these routines with MINPERMS.

| Environment | Changes to the shared code |
| --- | --- |
| Command | Entry and return through the BCI, warm and cold calls, paged output |
| RUN | Program termination, paged output, BASEFILE call and its three IMP routines |
| Ordinary compiler | LPUT adapter for ASSS, listing writer and compiler exit, 128 KiB listing limit |
| Large compiler | Same code with a 2,000,000-byte listing limit |

The later terminal’s PERMRTS also assembles a listing return routine at low offset 2500. SYSGEN copies its 120-byte area into both compiler environments. The 729 compiler port remains separate.

[PERMRTS](docs/permrts.txt) is a reconstruction. The array service at P13 adapts [MINPERMS](docs/minperms.txt) lines 176–206 and 219–250 with local limits. The registration routine at P20 adapts [IBM PERM 9/7](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/ibm_iperm97s.txt) lines 642–676. Its presence here does not establish that Edinburgh used this routine on the 4/75. The LPUT buffers, compiler exit, retained CSS bootstrap helper, loader and service handoffs follow the emulator’s existing port. The archived assembler and MINPERMS are unchanged.

The [BASEFS](docs/basefs.txt) build uses BLIST, BRENAME and BDESTROY so a saved BASEFO cannot compete with the command interpreter’s exports during INSTALL. SYSGEN checks the specific PACKOBJ layout and installs LIST, RENAME and DESTROY in the RUN workspace. Six bytes of scratch data after counted names in the initial image become zero padding. The names and executable bytes are unchanged.

The existing system must run the compiler, assembler and SYSGEN. Once the command has been linked, SYSGEN can construct `#PERM`, `#POPBOOT` and [#IMPIOBJ](IMP8.md#rebuilding-impi-in-the-guest) without reading their installed backing files. The offline build still provides the initial machine. [Edinburgh’s installation procedure](SYSTEM-GENERATION.md) distinguished the system RDU from files owned by MANAGR. Here a single browser snapshot holds both areas. The reconstructed generation command is specific to this terminal experiment. The first compiler job needs a working IMP918 or #IMP918.

#### Generating the recovery compiler

After the BCI build, `IMP IMP918S,SYS918` runs IMP 9/18 on the [archived listing](docs/imp918s.txt). The compiler reads the original end-of-program directive and emits five sections totalling 112,048 bytes. The waiting guest command writes the 113,648-byte program file through [PACKOBJ](src/program-file.ts). The working compiler remains available for the rest of the build.

SYSGEN follows the two catalogue slots of SYS918. It checks the file size, section offsets, seven-list header, S#GO entry and references to S#COMREG, S#LPUT and I#PERM before installing the unrelocated program in segments 28 and 29. These checks recognise this particular build. They cannot detect arbitrary code corruption. The name SYS918, installation checks and recovery arrangement are local reconstruction choices. No matching Edinburgh executable has been recovered. The browser supplies the source kit, issues the build commands and attaches the resulting media.

#### Building the POP-2 command

`ASSEMBLE POPRTS` stages a second 2,936-byte listing at 233472. Its 16-byte header describes 2,920 bytes of code with empty GLAP and link sections. [POPRTS](docs/poprts.txt) contains the reconstructed services, register entry, low-page bridges and output routines. The resolution overlay uses lines 335–434 of MINPERMS with local base definitions. Its addresses and the service addresses in [POPLDS](docs/poplds.txt) must agree with the published layout.

The guest compiles POPLDS with IMP 9/18. SYSGEN reads the resulting PACKOBJ file, checks the main entry and the reference to I#PERM, supplies the stack limit and applies two type 20 code relocations. It places code at 12832 and globals at 16928 in the eventual activity. The linker accepts only this structure. The high page starts with the newly assembled command PERM page. SYSGEN overlays the two resolution branches, resolution routine and symbol writer. The directory, offsets, linking procedure and service implementations are reconstruction choices.

Version 3 of the reconstructed volume starts at 1,252,348 in command storage. It adds a 24-byte directory entry and 16,384 bytes for `#POPBOOT` before the version 2 IMPI directory and library at 1,268,756. The completion word at 1,399,876 records the version. The browser can still mount earlier volumes with their original contents. A version 1 or 2 volume has no POP-2 bootstrap.

SYSGEN writes 120 directory bytes at 1,399,880 and a 211,968-byte extent at 1,400,000 in command storage. The terminal flushes cached commands before using that space. The boot addresses in the directory refer to the final locations starting at 1,754,112.

| File | Built by SYSGEN |
| --- | --- |
| `#PERM` | Places the assembled listing in the command, program and two compiler environments. Adds the guest-assembled loader, runtime and compiler supports and the guest-compiled BASEFILE module. |
| `#CALL` | Converts the compiled [four-statement caller](docs/calls.txt) to loader format. The conversion assumes this specific section layout and five links. It zeroes the unused byte following the counted I#PERM name that held an A in the packaged file. |
| `#BCI` | Takes the newly linked candidate at 1,179,648. The running interpreter stays in place until trial boot. |
| `#POPBOOT` | Builds a fresh directory entry and module from POPLDO, the two staged assemblies and the common PERM high page. |
| `#IMPIOBJ` | Builds two directory entries and a library from the new PERM pages, the S#INT service, assembled INTPERMS, eight compiler outputs and the guest-linked I8LOADO. |
| `#IMP918` | Installs the new SYS918 program file, including the original compiler’s relocation information. |

#### Staging the BCI

The six IMP compilations produce BCIO, FCMDO, PREPO, PACKO, UNPACKO and BUILDO. The local `INSTALL BCIO,STAGE` option calls the same guest [BUILD](src/build-program.ts) routine as INSTALL. The running BCI copies the linked loader, tables and staged sections out of the workspace without entering the replacement. SYSGEN checks the name, header and size and writes the new file. Changing the DIR alias to CAT in BCIS therefore takes effect at trial boot.

#### Version 4 system disc

Three new Usercode decks adapt the existing reconstruction to the [Edinburgh assembler](docs/asss.txt). The short labels, fixed offsets and layout below belong to this experiment. They do not describe a recovered EMAS 729 disc. The original [1969 design](CONTROL4.md) and the separate 729 experiment are unchanged.

| Deck | Staged at | Contents |
| --- | ---: | --- |
| [DIRS](docs/dirs.txt) | 1,100,000 | Terminal low page, first-entry mount, terminal Director and ordinary program services |
| [SUPERS](docs/supers.txt) | 1,110,000 | P3 gate, P2 queue and paging code, routing and processor fault entry |
| [BOOTS](docs/boots.txt) | 1,120,000 | IPL record, RELOADER, startup process and activity Director |

The first 16,384 bytes of the 376,000-byte image are ordered data fields on the emulated system disc. SYSGEN preserves the BASEPORT area between the two parts of the run queue. The remaining 359,616 bytes hold the six system files and their directory entries. Only the RDU uses the IPL channel. The manager files are attached as virtual backing storage.

| Disc offset | Bytes | Real address (hex) | Purpose |
| ---: | ---: | --- | --- |
| 0 | 24 | 000000 | Initial counter, status and Read Data command |
| 24 | 176 | 002400 | RELOADER and chain template |
| 200 | 16 | 002800 | NEWSTART |
| 216 | 496 | 002810 | SETUP and INITIAL |
| 712 | 64 | 003000 | Startup process record and restart code |
| 776 | 3,320 | 003300 | Resident Supervisor through 003FF7 |
| 4,096 | 12,288 | 009000 | Terminal low page, terminal and program services, activity Director |

The [IPL channel](src/ipl.ts) reads the first two fields. RELOADER issues SDV to device 120 hex and reads from index again. It checks the final channel status before branching to NEWSTART. The [time-sharing machine](src/timeshare.ts) retains the transfer pages before assigning the frames to the pager. On first entry PACKIN in DIRS copies the directory slots and file bodies to their working locations. Re-entering BOOT after INSTALL skips PACKIN. Earlier versions still use their original mount path.

The emulator supplies the initial working machine, record boundaries, configuration and cross-module addresses, virtual storage backing, devices and console. It still initialises process structures and supplies activity-specific support such as the IMPI runtime. The activity Director itself comes from BOOTS. The browser sequences commands, validates the image and restores user files. The trial machine runs FILES and parses an IMP command before the browser adopts it. A failed trial leaves the old system mounted.

#### Repeating the build

[`npm run verify:system`](verify-system.mjs) starts without the packaged POP-2 and IMPI files. It edits the candidate BCI, removes the user compiler, erases all six old files in a disposable machine at the last point each can be discarded and checks the generated files. The host assembler, compiler and linking shortcuts are trapped. [Disc checks](verify-system-disc.mjs) break each channel chain in turn and exercise the version 3 fallback.

After cold boot the test removes the previous build outputs and withdraws all packaged system blocks. It recompiles the complete kit with the new #IMP918 and compares the entire second snapshot with the first. The remaining tests exercise POP-2, IMPI, VAGRANCY, BASEFILE, 8e $SENDTO and failed builds.

### Interactive IMP child

[IMPI and IMPIP](IMPI-PROCESS.md) use the terminal's process number and P2 slot. Byte 126 changes from 1 (terminal) to 2 (interactive execution) and back. The statistics byte at +23 distinguishes a returning activity from a standalone interactive job. The activity Director handles SFI, [temporary files](IMP8.md#the-iicode-work-file) and the 8d loader's read-only object connections. The command subsystem and IMPI occupy [different segments in a single address space](IMPI-PROCESS.md#one-virtual-address-space). On return P2 releases only the upper activity pages. VAGRANCY, FAULTS and PAGE retain their child jobs.

For [named output](IMP8.md#writing-a-catalogue-file-from-imp), the parent connects a single text segment in mode 3 before CREATEP. The child writes its stream into that connection through the pager. The parent receives the completion notice at address 640 and issues DISCONNECT. The parent and child use different file headers, so the parent converts the completed stream in Usercode. The shared window and the conversion are local conventions.

An interactive child can remain at input wait (byte 125 equal to 3) while its parent is in child wait (4). When the multi-user system flushes the shared index it preserves the parent's child wait so the completion notice still reaches the correct terminal.

### Basic Command Interpreter

Section 1.3 of the [Primary Subsystem Reference Manual, 1 May 1970](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=12) describes the BCI reading an external routine name followed by comma-separated arguments in parentheses. The routine returns to the interpreter for the next command. I have not found a System 4 BCI listing. A [selected library](#managrbaselib-and-command-replacement) takes precedence over the resident commands. It also accepts the terminal’s space-separated shorthand.

The resident module contains six objects, the interpreter, its file routines, PREPIMP, PACKOBJ, UNPACK and BUILD. Each command then runs as System 4 instructions in job 1. IMP folds the verb and file names to upper case, checks the operands and preserves the case of program input. For example, `IMP(SUM,SUMOBJ)` places two counted names in the block and requests service 240. `RUN(SUMOBJ)` requests 241. Both numbers are local conventions. Director records the accepted request before returning to the caller.

[The host](src/terminal.ts) handles login, editing and display. It passes the service request to [P2 admission](#creating-a-process). The browser persists changes after a successful edit, compilation, installation, restore, rename or deletion. JOBS displays scheduler counters.

### File commands in IMP

The [interpreter](src/bci.ts) imports ten routines from a [separately compiled IMP file](src/file-commands.ts). The System 4 loader resolves these references on the first command. Subsequent commands enter the linked program through MAIN. The routine bodies and the calling convention at address 256 are reconstructions.

| Routine | Director services | What runs in IMP |
| --- | --- | --- |
| FILES | 173 | Sort directory entries by name and format the listing. |
| NEW | 173 | Check that the name is available before opening the editor. |
| LIST and EDIT | 169, 170 | Connect the file for reading, disconnect it and return the source text from the copy in segment 32. |
| SAVE | 162, 169, 170 | Save editor text. For compiler output, check the target again with 173 before writing the object. |
| IMP | 173, 169, 170, 169, 170, 240 | Read the source and IMP918, request a compiler job, wait for its return and call SAVE on success. |
| RUN | 169, 170, 241 | Read a program object, reject source files and libraries, then request execution. |
| LOADOBJ | 169, 170 | Read an object supplying external routines for the linker. |
| RENAME and DESTROY | 164 and 163 respectively | Check the service result and report the change or error. |

SAVE handles the editor’s `.END` and the return from a successful compilation. The host stages the text in segments 39–45. The IMP routine calls MOVETEXT at decimal 848 to copy it into the connection window in blocks of up to 256 bytes. The editor, cancellation and browser persistence remain in TypeScript. The browser only records a change after the IMP routine signals success.

The IMP service routine uses `BAL 15,256`. The [Usercode at that address](src/terminal-boot.ts) saves the general registers and enters the usual floating-point register service path. On return it restores the registers and branches through R15. A flag tells the interpreter’s exit code that the final request has already run. The command reply contains a status, a text address, a byte length and a change flag.

On a writing disconnect Director copies the source or object marker into byte 15 of the directory entry. This local addition lets FILES list all 80 files with one call. A [test](test.mjs) disables the host file helpers and checks the actual service sequence from NEW through SAVE, LIST, EDIT, RENAME and DESTROY.

### MANAGR.BASELIB and command replacement

[Millard, Rees and Whitfield, *The Standard EMAS Subsystem*, p. 216, figure 5](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=4) describe a dummy head with two branches. The first is the user's chosen library. Search each index before its children, visiting the children in append order. In their example the order is 1, 11, 111, 12. The second branch is MANAGR.BASELIB. It indexes MANAGR.BASEFILE and can have further libraries appended. The paper explicitly allows a user to replace a command by supplying a routine of the same name.

[Page 218](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=6) describes the Director loading a read-shared basefile at process creation. It also describes running a main block whose other routines reside in the current library structure. This reconstruction follows the published 1975 search order. The [earlier subsystem](IMP8.md#which-library-is-searched) describes EPD associations, loaded entries, USERLIB and SYSLIB. The two accounts refer to different stages of EMAS.

#### Try replacing LIST

Use `NEW SRC` to save this routine.

```imp
%externalroutine list(%string(255) s)
%printtext 'User '
printstring(s)
%end
%endoffile
```

Use `NEW CALL` to save a separate main program.

```imp
%begin
%dynamicroutinespec list(%string(255) s)
list("Program")
%endofprogram
```

Enter each command separately.

```text
IMP(SRC,SRCO)
IMP(CALL,CALLO)
USERLIB(TOOLS)
INSERTFILE(SRCO)
USERLIB(MYLIB)
APPENDLIB(TOOLS)
LIST(Mixed case)
RUN(CALLO)
REMOVELIB(TOOLS)
LIST(SRC)
```

The first LIST prints `User Mixed case`. The compiled call prints `User Program`. Removing TOOLS leaves the files intact and the last LIST prints the source again. To repeat the trial, append TOOLS again. After a reload, select `USERLIB(MYLIB)` first. Change `%dynamicroutinespec` to `%externalroutinespec` and recompile CALL to exercise static binding.

#### Reconstruction boundaries

* The [guest BCI](src/bci.ts) builds a process-local page at X'3A000' from the implemented command set. The 17 command associations point to BASEFILE, represented here by the resident interpreter and its support code. Two additional entries identify the runtime exports I#PERM and S#IOCP in #PERM. The page uses the [local index layout](IMP8.md#which-parts-are-reconstructed) with space for ten-character command names and a dispatch number or runtime offset at +24. The names, offsets and placement describe this build. No original MANAGR.BASELIB image, shared MANAGR account or mathematical library is installed.
* The [guest library routine](src/file-commands.ts) walks the selected tree into X'3B000' before command dispatch. The two searches implement the dummy head logically. BCI tests the user name before parsing a base command's operands. USERLIB remains available to detach a damaged tree. The DIR alias and the separate #IMPIOBJ command table are local additions. Without a nominated tree the existing terminal keeps its implicit catalogue search for external names.
* [Service 242](src/terminal-boot.ts) returns the selected object to the command caller and to [BUILD](src/build-program.ts). With a selection, an unindexed object cannot satisfy a missing user reference. BUILD filters exported symbols by the chosen filename, so a lower-priority file loaded for an unrelated routine cannot capture a call. Changing the head clears cached command images and their bound dependencies.
* Compiled programs can call indexed user routines, the two runtime entries and [three reconstructed BASEFILE commands](#calling-basefile-from-imp). Ordinary RUN stages object bytes during BUILD and defers installation for dynamic calls. The [8d interpreter](IMP8.md#call-a-routine-in-another-catalogue-file) can request the file itself on first use.

### Calling BASEFILE from IMP

The [Edinburgh SOAPS listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis-unpacked/soaps.txt) declares LIST, DESTROY and RENAME as external routines with one `%STRING(63)` argument at lines 219–221. At lines 1068 and 1084–1085 it passes two comma-separated names to RENAME, lists a work file to `.TT` and deletes it. The listing matches the [IMPIS member digest](impi-members.tsv). [SINTS](archive/impis.txt#L793) independently declares RENAME as dynamic and [calls it](archive/impis.txt#L846) with the same argument convention. These are surviving callers. The routines below are reconstructions.

Save a short line of text as `NOTE` and the [example program](examples/basefile-call.imp) as `SHOWSRC`. Start with a fresh login so a user library cannot replace LIST.

```text
IMP(SHOWSRC,SHOWOBJ)
RUN(SHOWOBJ)
```

The program calls LIST twice. The first call specifies the terminal with `.TT`. The second takes the terminal default. Each copy appears between the program's own output and the next statement. Changing `%dynamicroutinespec` to `%externalroutinespec` selects static binding.

| Entry | Argument | Effect in this reconstruction |
| --- | --- | --- |
| LIST | `NAME` or `NAME,.TT` | Connect a source file through Director 169, disconnect through 170 and print its contents. |
| RENAME | `OLD,NEW` | Rename a catalogue file through Director 164. An existing target is refused. |
| DESTROY | `NAME` | Delete a catalogue file through Director 163. |

RENAME and DESTROY make persistent changes to the guest catalogue. The [regression tests](test.mjs) exercise them in a disposable empty volume. Command errors print a local diagnostic and return to IMP. The original failure state, other output devices, qualified names and internal names such as SP#WORK remain unimplemented. The terminal output buffer holds 2,048 bytes in total.

#### How the call reaches Director

1. The [offline volume builder](make-terminal-volume.mjs) compiles the [three IMP entries](examples/basefile.imp) with IMP 9/18. The 656-byte compiler workspace and its length word fit in the spare tail of the RUN environment in #PERM at offset 3,424 within its low page. For subsequent volumes [SYSGEN](docs/sysgens.txt) rebuilds that area from [BASEFO’s source](docs/basefs.txt).
2. [BUILD](src/build-program.ts) honours a nominated user entry first. For these three names the base index takes priority over the implicit catalogue search. This matters after a rebuild because FCMDO exports private BCI routines of the same names with a different calling convention. It packs and unpacks the compiler workspace once per linked image using the disconnected file window. Its ordinary linkage tables expose only the requested base names. A user LIST can coexist with a base RENAME. BUILD counts the required base symbols after scanning all dependencies because a later object can introduce another call. Dynamic calls use the same descriptor patching as other compiled routines.
3. The [RUN port](src/terminal-boot.ts) sends the argument in two 32-byte blocks. [P3](src/paged-imp.ts) accepts local SVC 251 only for a RUN process with a base binding. [P2](src/runq.ts) saves the caller, checks the parent and child identities and passes the block between saved floating-point registers. It puts the recipient on the runnable queue. The two processes may page independently.
4. The [interpreter](src/bci.ts) checks the requested entry against the bindings from BUILD, parses the argument and invokes the [IMP file routines](src/file-commands.ts). They use the ordinary Director services. P2 returns the reply in blocks of up to 32 bytes. The child prints the valid bytes through IOCP. The console entry preserves R4–R6 because IMP can keep the loop increment in R4 while the output routine uses that register for the character.

#### What the evidence establishes

The [System Reference Manual of 1 September 1971, Z3.1–Z3.1.2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=61) describes synchronous service calls through SVC 254. The four floating-point registers hold a 12-byte header and 20 bytes of service parameters. The reply returns through those registers. The reconstructed file services use that convention.

The extra parent/child exchange arises because this emulator runs the compiled program in a separate process from the catalogue owner. The surviving SOAPS calls establish the IMP interface. They give no evidence of this extra exchange in Edinburgh's BASEFILE. The guest uses all 32 bytes as data for each transfer, with the operation in R1 on entry. The reply uses R1 for the byte count and R2 for continuation. SVC 251, the acknowledgement via SVC 253 and the local wait state 6 are reconstruction choices. The separate [1969 message recovery experiment](RECOVERY.md) retains its own service queues.

#### Following the exchange

* The adapter keeps its argument and output buffer private at decimal 8192 in the child. The register code at 3160 is part of the RUN environment in #PERM. The parent's entry at 3744 receives the two halves of the counted string, acknowledges the first and enters the interpreter with operation 17 after the second.
* CPUGIVE saves the floating-point registers at offsets 88–119 of the process record. The P2 code at X'3400' checks the parent slot, parent job number and expected child job number. The parent’s statistics word at +48 identifies the child during an exchange. Only the first request sets the parent's entry address. Later blocks resume after the previous service call. The final reply clears the association. Retirement also clears it if the child is cancelled.
* TypeScript still emulates the CPU, paging and devices, admits the RUN image and observes completion. The browser reads a change count after RUN to persist catalogue edits. No request bytes, reply bytes or per-block wakeups pass through the TypeScript terminal. [IMPI](IMPI-PROCESS.md) loads its own objects through Director in the login process.
* The [tests](test.mjs) trap host transfers during the exchange, exercise boundaries at 31, 32 and 33 bytes and verify the 2,048-byte limit with asynchronous paging. Another test runs two pairs using machine slices alone and cancels a third call while the child waits. The [rebuild test](verify-system.mjs) checks two compiled LIST calls after a second-generation boot.

Use the current packaged system or a volume rebuilt with the new interpreter and RUN port. Older saved system images can contain the previous calling convention.

### External routine linkage

The [IMP 9/18 source](docs/imp918s.txt) records routine definitions in DEFINE EP (lines 4224–4250) and distinguishes static and dynamic references in GXREF (lines 4057–4077). [LPUT](imp-lput.mjs) now keeps type 11 definitions with their code offsets alongside type 12 and 13 references. The counted name `S#GO` at offset zero still identifies a main program. A file of routines ends with `%endoffile`.

For [the GREET example](README.md#make-your-own-terminal-command), UNPACK extracts the exported names on save or reload and Director indexes them by file slot. With no USERLIB selection the guest BCI asks Director to search that index using local service 242. A rename leaves the slot intact. An empty slot is skipped, and a replacement gets a fresh list. Duplicate matches fail. The terminal calls a routine through a small IMP caller in job 1. It supplies the text inside the parentheses as one string of up to 255 ASCII characters. A parameterless routine can ignore it. The terminal has no signature information to marshal other types.

[Harry Whitfield’s account of external program linkage](https://history.dcs.ed.ac.uk/archive/docs/EMAS_Linkage/document.html) describes how a caller uses consecutive registers for the code base, global area and entry address. It distinguishes references resolved before entry from those resolved on first call. The [reconstructed loader](src/linkage.ts) follows those conventions. The in-memory loader tables and addresses are local choices. The [program file](#binary-program-files) follows the earlier manual with extensions for IMP 9/18.

* Type 12 references receive a three-word descriptor before execution. The generated IMP call loads registers 12–14 and branches through 14 with register 15 as the return link.
* Type 13 references initially point to a loader record, the symbol table and a System 4 routine called DYNAMIC. On first use it searches by name, saves the caller’s registers and loads any deferred module. It patches the descriptor, restores the call environment and transfers control. Calls through that reference now bypass DYNAMIC. A flag shared by all entries in a module prevents a second copy.
* On a cache miss LOADOBJ reads each requested file and UNPACK decodes it. BUILD assigns addresses and emits the copy, relocation and symbol tables. The emulated CPU copies code and data, applies relocation records and binds names. A module with any static reference is loaded eagerly. Dynamic loading here defers installation in the execution area. The browser has already staged the file bytes.

The ordinary program loader supports routine linkage, MINPERM and IOCP. The separate [IMPI loader](IMP8.md#loading-in-p1) also resolves external data from raw LPUT records. Sharing physical code across processes remains outside this reconstruction. [Tests](test.mjs) trace the copy, entry and binding instructions under paging and check that a missing dynamic routine fails only if called.

### Building the loader tables

[BUILD](src/build-program.ts) is a reconstructed IMP routine running in job 1. It handles both RUN and the first invocation of a named command. For a command, BUILD copies the caller from `#CALL` at decimal 69632 and substitutes the requested name in its dynamic reference. BUILD reads the next free address from the resident cache. PACKOBJ and UNPACK put the caller into the same form as a saved program.

1. BUILD scans the references of each queued module and asks Director service 242 which file exports the name. It queues each file once. LOADOBJ connects and decodes it when its turn comes. A static reference marks that file for immediate installation, even if an earlier dynamic reference put it on the queue. Missing static names and ambiguous names stop the build before a child starts.
2. Once the queue is exhausted, BUILD assigns addresses to the eager modules and then to the deferred modules. It writes 24-byte loader records and 28-byte symbols, patches the Usercode loader template and gives each deferred module its own loaded flag. A missing dynamic reference fails only if called.

Segment 37 holds the queue after the 16 KiB map. The loader template lives at X3F000, just below the resident command area. Staged sections grow upwards from segment 38 and decoded links grow downwards from the start of segment 48. They share 640 KiB. After the last file has been read, BUILD reuses segments 32–36 for the tables. A child also has a 512 KiB staging limit and a 256 KiB table limit. For a child, BUILD adds the two runtime pages to these three transfer requests for [P2](#creating-a-process). For a resident command it copies the same three ranges directly into the terminal’s address space. The offline build and standalone tools use the TypeScript table builder.

A [regression test](test.mjs) uses two libraries that import each other. The main program declares ALPHA dynamic and BETA static. BETA also declares ALPHA static. The test counts three file connections including the main program and checks that the loader copies no code after entering MAIN. It repeats the command from the cache without opening another file.

### Keeping commands in job 1

Director resolves the command name before searching a second table at X18000. Each 16-byte entry holds a counted command name and its loader address. On the first call BUILD copies the command and its dependencies between X40000 and MINPERM. It publishes the name and loader address after all three copies finish, terminates the index with a zero byte and advances the allocation cursor. The [loader](src/linkage.ts) uses absolute addresses for that region and leaves the patched descriptors and global data in place. On a hit, System 4 code branches straight to MAIN in the saved loader. This re-enters the IMP caller with a fresh argument. Pages can move between physical memory, drum and disc between calls.

The BCI and MINPERM both use the low page. While the terminal is asleep, the [host](src/director.ts) saves those 4 KB, installs the command’s runtime page and supplies the new argument at 2048. The console services take the place of the file services for the duration of the call. Both pages use SVC 253 at zero and resume at address 2. The process number, record, address space and scheduler counters survive the switch. The host restores the interpreter page and file services when the command returns.

The cache is per command. Two commands from one file can have separate copies of its globals. Director resets the index and allocation cursor on file changes. Library selection, logout, command failure and cancellation request the same operation through local service 243. If the next image does not fit, BUILD drops the cache and retries the layout once from X40000. A page reload restores saved files only. The [scheduler](src/timeshare.ts) limits writes during a command to runtime work areas, command storage, stack and console. On failure it restores the saved waiting state. These measures protect the demonstration from common programming mistakes. Use trusted source in the emulator.

The [regression tests](test.mjs) run GREET, FIRST and FILES before calling GREET again. They check the current process record at MAIN, BIND and INSTALL, confirm that the second GREET reaches only MAIN, and verify that Director handles the repeat without reopening the object. Other tests stop a loop, attempt a write to the file index and call an unavailable dynamic routine, then compare the saved volume and run another command.

### Calling Director

The [service call diagram, Z3.1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=61) puts the two-byte destination service number at offset zero in FPR0. The [parameter area](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=62) begins at byte 12 of the four floating-point registers. P1 loads the 32-byte record with LD and issues SVC 254. P3 checks the caller, saves the return counter and maps the terminal’s Director at virtual page 16. The file routines execute in P1 with access to the calling process’s data. They can fault, sleep and resume during a copy. SVC 80 removes the mapping and restores the caller, which stores the reply from the floating-point registers. Ordinary application jobs retain their own MINPERM service page. The tests inspect the actual interrupt weight, service number and file name at entry.

[Appendix I, p. 442](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=442) assigns service 80 to return control to the user. Using that number directly as the SVC operand is a reconstruction. SWITCH3 checks for an active Director call. The console retains the earlier SVC 4 path. The local wait at SVC 253 occurs outside Director.

| Documented service | Reconstructed operation |
| --- | --- |
| [160 read and 161 set system names](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=63) | Read slots 0–7 and write 1–7 with up to 15 characters. Session defaults are GUEST1 and #BCI, with the remaining slots empty. |
| [162 CREATE, 163 DESTROY, 164 RENAME](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=64) | Allocate or clear a directory entry. Check for duplicate names and reject removal or renaming of a connected file. |
| [169 CONNECT](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=67) | Return the segment count and copy one file into the window starting at segment 32 in unshared mode 2 for reading or 3 for reading and writing. |
| [170 DISCONNECT](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=68) | Report the segment count, copy changes back for mode 3 and release the connection. |
| [172 file information](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=69) | Report pages and, for a connected file, segment, mode and one virtual machine. |
| [173 GET FILE NAMES](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=70) | Return a count and a list of 20-byte records containing names and page counts. |

Each of 80 slots holds 16 pages of 4 KiB. The index starts at hexadecimal 2000. Segments 48–127 hold the backing copies. Source files can use up to seven slots. The length word and type byte leave 458,747 bytes for the text, including the final newline. Program files can use two slots, up to 131,072 bytes including linkage.

CREATE walks the existing chain and reserves any extra slots before attaching them. Byte 9 marks a reserved slot and the halfword at offset 10 points to the next entry. The halfword at offset 12 holds the requested page count until the write completes. If space runs out, RELEASE returns the provisional slots to the free pool. CONNECT copies the chain into consecutive segments starting at 32. A writing DISCONNECT commits the requested number of segments and releases any surplus. DESTROY releases the whole chain.

This model omits shared access, ownership transfer, arbitrary page allocation and inter-user permissions. A local length field and source or object marker describe the file contents. The browser saves a compact snapshot in local storage when available. No historical disc image is required.

### Compiling a saved file

For a debugging session in 8d, compile an external routine with `IMP(SRC,OBJ,MON)` and enter `IMPI(,OBJ)`. The [worked example](IMP8.md#compile-and-debug-a-saved-routine) includes the %CONTROL directives required for breakpoints.

The [resident IMP command](src/file-commands.ts) checks the destination of `IMP TEST,TESTOBJ` and reads TEST into the window at segments 32–38. [PREPIMP](src/compiler-port.ts) folds lower case letters outside quoted text, checks for an end directive and constructs the compiler input starting in segment 39. The input can extend into the beginning of segment 46, which PACKOBJ reuses after the compiler returns. The source connection can also overwrite the loader workspace. The command finishes staging the input before reading the compiler object or decoding its links.

For listings longer than 16,000 bytes ending in a complete upper-case end directive, MOVETEXT uses the System 4 TRT instruction to check for lower-case characters while copying blocks. A match sends the listing through the ordinary quote-aware loop. Large inputs use the longer listing buffer and instruction allowance. The terminal runs with 48 pageable frames and a 2,048-instruction quantum.

The first transfer carries the source file with its 24-byte header. The next two carry compiler code and data. The final two carry the low page and MINPERM from the runtime templates installed during boot.

New volumes start with a copy of the self-compiled IMP 9/18 image saved through PACKOBJ. The IMP command looks up `IMP918` in the directory returned by service 173. If present, the command connects and disconnects this file, then calls UNPACK and [PREPCODE](src/compiler-port.ts). PREPCODE relocates the copy in the connection window, resolves the five runtime names and sets COMREG(27) and COMREG(46). P2 transfers 109,264 bytes of code and shared symbols to address 2,000,000 and 3,264 bytes of globals, private symbols, padding and COMREG to address 24,576. The compiler area and runtime pages start empty before P2 transfers the five ranges. The file on the volume retains its original relocations.

If the name is absent, the IMP command connects `#IMP918` and follows the same loading path. This keeps older volumes usable. A file named `IMP918` that fails validation stops the command before service 240.

Service 240 requests a compiler process. WAITIMP at decimal 768 saves the terminal’s registers and issues SVC 253. The call to IMP stays on its stack. TypeScript requests admission, runs the emulator and models the transfer devices.

On return from MINPERM at address 40, the compiler child branches to [Usercode at decimal 3500](src/compiler-port.ts). This routine checks COMREG(24) and the LPUT close flag. It collects the statement count from COMREG(47), the padded section lengths, the section bytes and the 24-byte link records. On a compiler error it returns up to 180 bytes from the end of the listing.

The child issues SVC 2 with its outcome in register 0 and the return length in register 1. Before releasing the child, P2 reads those registers and uses local device 295 to transfer the result in blocks of up to 4 KiB. The 16-byte report arrives just before segment 35, so PACKOBJ can read the workspace at its usual address. These addresses, the exit routine and device 295 are reconstructions.

RECEIVE restores the saved registers. Execution continues inside the original IMP command, which calls SAVE only for a successful child. SAVE checks the destination again and calls [PACKOBJ](src/program-file.ts), written in IMP. PACKOBJ builds the file in segments 46–47 and writes its length last. If it would exceed 131,072 bytes, SAVE stops before CREATE. Before CREATE, UNPACK checks the finished file and builds the export list in segment 34. On disconnect Director copies the file into its backing store and publishes the names.

`RUN TESTOBJ` calls UNPACK on the file in segment 32. Only a successful decode allows RUN to request service 241. The host then re-enters the interpreter at [BUILD](#building-the-loader-tables) while the main program and its decoded records are still in memory. LOADOBJ calls the same UNPACK routine for each library. The new child executes the [Usercode loader](src/linkage.ts) even when it has no external dependencies. The loader copies the sections, applies relocation records, installs routine descriptors and enters the program.

The terminal stores the program in the guest file system. To inspect it from a test, use `director.library('TESTOBJ')`. The terminal compiler job no longer retains a second copy in `job.result`. Standalone compiler jobs and the self-build retain their existing result interface.

The [tests](test.mjs) disable host compiler readout and object saving for a multi-page compilation, compare the saved sections and links with flat IMP 9/18, interrupt the return channel, trace the Director service numbers and count the bytes copied by the child loader. They also check that a failed compilation or oversized result leaves the previous object usable and that replacing a library removes its old exported names.

### Binary program files

The [1970 manual, section 3.1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=26) puts four big-endian words at the start of a program file. For example, compiling the supplied SUM produces a 376-byte file.

| Byte offset | SUM | Meaning |
| --- | ---: | --- |
| 0 | 376 | Total bytes including the header |
| 4 | 0 | Reserved in 1970. Whitfield’s later account puts the code offset here. |
| 8 | 128 | Start of the global area prototype (GLAP) |
| 12 | 280 | Start of linkage data |

Code starts at byte 16. The [area diagram](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=34) places shared symbols after code and private symbols after the GLAP. Areas start on eight-byte boundaries. [IMP 9/18](docs/imp918s.txt#L418) records the GLAP and code lengths at GLAP offsets 8 and 12. PACKOBJ uses one compilation unit per file and requires the compiler’s third section to be empty.

The [linkage diagrams](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=27) give a pointer count followed by list heads. Entry links are relative to the linkage area. Static and dynamic reference links are relative to the GLAP. Each name starts with a length byte. We use zero for the end of a chain, reserve lists 4 and 5 for unsupported data linkage and use slot 6 for the stack limit.

The following details are reconstructions. There is no surviving binary in the test set to establish compatibility.

* PACKOBJ records a main program as `S#GO` at code offset zero. Entry records occupy 32 bytes.
* [CXREF](docs/imp918s.txt#L4057) reserves a 16-byte slot in the compiler’s global area. To preserve its layout, PACKOBJ appends 40-byte reference records after the private symbols. The last two words hold the slot offset and the extra LPUT operand.
* A seventh list preserves relocation types 18–21. Each record contains the next link, type, extra operand and displacement.

### Reading a program file

[UNPACK](src/program-file.ts) runs in the terminal process. It checks the header, section sizes and record bounds before following offsets. A Usercode routine at decimal 448 clears the export buffer and a 16 KiB map in segment 37. Each map byte represents eight file bytes. Marking each occupied span catches cycles and overlapping records, including overlaps between different lists.

The reader returns four address and length pairs for code, globals, shared symbols and private symbols. A byte count at workspace offset 32 gives the length of the flat 24-byte records starting at offset 40. BUILD reads these records backwards to undo insertion order within each chain. A TypeScript inspection helper exposes the decoded sections and records to the round-trip tests.

The tests trace the map clear during RUN and a named command. They also try truncated files, invalid names, bad offsets, cycles and overlapping lists. Failure leaves the previous file and its catalogue entry intact.

Browser storage still uses a JSON directory. Each object value contains an O followed by the complete file in Base64. Older saves containing separate sections and links pass through PACKOBJ on import. The guest file itself begins with the length word.

### Verifying the shared machine

[`npm run verify:boot`](verify-terminal-boot.mjs) starts a fresh Node process and replaces thirteen host helpers with traps before importing the terminal. The test covers cold startup, compilation, a named routine, a reload, RUN and recovery after removing the user compiler. The [instruction tests](test.mjs) also trace the six file services before the first console wait and check the two runtime transfers for both types of child.

`npm run verify:terminal` writes a 14,001-byte file and starts the compiler self-build and a Hello job. The terminal executes the IMP routines FILES and LIST while compilation is in progress and reads the file again after the build. The test checks the process record address, file contents, channel completions and compiler image. In a 48-frame run, terminal 1 kept its record at hexadecimal 4200 through 115 evictions and 190 page faults. All five compiler sections and 87 link records matched.

The verification then saves that build as `IMP918`, reads back its sections and checks that IMP selected the stored compiler. The new compiler compiles a three-statement program. RUN loads the resulting file and the test checks its output against `Rebuilt IMP`. That test supplies the source and installs the compiler from the host.

[`npm run verify:terminal-build`](verify-terminal-build.mjs) exercises the terminal path. The browser or test harness checks the source digest and imports the archive once. The 112-page IMP918S file retains the trailing fragments after the first end-of-program directive on line 9,420. After a volume reload, the command `IMP IMP918S,NEWIMP` reads both the source and the compiler from the volume. P2 transfers the input and relocated image, the child compiles 9,024 statements and the waiting IMP command saves NEWIMP. The test compares the full 113,648-byte files. It renames the compilers, reloads again and checks that the new IMP918 can compile SUM and produce an executable that prints `Sum of squares = 385`.

The host mounts the volumes, emulates the hardware, handles the console and persists user files. The allocation policy, source import and compiler launch conventions are reconstructions.

A shorter regression uses five frames and a four-page drum. It checks that the terminal executes no instructions while parked, observes the P1 Director entry and return, and verifies that the compiler makes progress during file operations. A second regression gives the terminal one instruction per slice.

## Release 5

A [preservation note dated 20 December 2002](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) headed “Some 4/75 goodies!” describes a copy of the first tape from Alex Wight’s 1972 archiving work and mentions a 1970 all-IMP compiler. [ALLIMPC1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/imp/allimpc1.txt) and the [ERCC07 copy](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/allimpc1) are byte-identical. The banner dates Release 5 to 1 May 1970. The tape provenance of this particular file remains uncertain.

[The Node experiment](release5.mjs) checks the source digest before compiling 4,285 lines with IMP 9/18. The result has 6,314 statements, 74,328 code bytes and 80,504 total object bytes. Release 5 then compiles eight statements into 112 bytes of code. That code runs in 186 instructions and prints 385.

The experiment supplies COM, SETCOM, selected IOCP operations and exact non-negative integer cases of FRACPT and INT. It binds the example’s PERM vector directly and adapts the TVC1 cycle check from the later IBM PERM listing. There is no general Release 5 linker here. Only IMP 9/18 has compiled itself in this experiment.

## What a full boot still needs

1. Identify a System 4 initial loader and the matching supervisor, along with the layout of its system volume or tape. Retain the original record boundaries.
2. Trace instructions from the initial load to the first I/O or privileged operation. Use the actual code and the 4/75 manuals to specify interrupt entry, address translation, protection, timers and channel operations.
3. Establish how the supervisor loads Director, starts a process and connects the terminal. Then test the command interpreter with a recorded terminal session.

An original loader and system volume would let us compare the observed commands, entry address and Deposit contents with the reconstruction.
