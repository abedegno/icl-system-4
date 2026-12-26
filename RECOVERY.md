# What happens if EMAS fails halfway through a message?

[Run the experiment](https://abedegno.github.io/icl-system-4/recovery.html). The sender asks the receiver to add 17 and then 25 to a file called TOTAL. The sender wants the running total after each addition.

1. Choose **Compile and start**. Edinburgh IMP 9/18 compiles [MAIN](docs/mains.txt) and [Director](docs/directors.txt) on the emulator. The sender saves its outstanding requests and MAIN queues them.
2. Choose **Deliver**. The receiver has 42 in core and zero on disc.
3. Choose **Cut power**. The page reloads, discarding the CPU, both jobs, page tables, message queues and outstanding interrupts. Only the disc image survives in tab storage.
4. Choose **Restart from disc** and **Finish**. The sender gets 17 and 42 in REPLIES. Both requests had to run again.
5. Choose **New disc** and repeat, this time pressing **Save receiver** before cutting power. The sender still has two unconfirmed requests. The receiver has already saved 42. Check that it recognises two repeats and returns both earlier answers.

| Moment of failure | Sender’s outstanding requests on disc | TOTAL on disc | Requests resent | Repeats recognised |
| --- | ---: | ---: | ---: | ---: |
| Queued | 2 | 0 | 2 | 0 |
| Delivered | 2 | 0 | 2 | 0 |
| Saved, before confirmation | 2 | 42 | 2 | 2 |
| Fully confirmed and replies saved | 0 | 42 | 0 | 0 |

The last row is a clean restart exercised by the automated tests. **New disc** discards the example. The browser retains a restart image at each unfinished step and removes it on successful completion.

## What comes from Edinburgh

The 1969 *EMAP System Program Specification* describes a distinction that matters in this experiment. A confirmation tells the sender that the receiving process has reached disc. A reply carries the result of the work. A confirmation can mark an outstanding request, while a reply removes it.

| Specification | Behaviour reproduced here |
| --- | --- |
| [D5 PARAM3][p67] and [E2.2 PARAM2][p90] | A 32-byte parameter block joins the tail of a linked queue for its destination service. First arrival on an empty process queue requests WAKE (92). PARAM3 shares the P2 implementation in this experiment. |
| [E2.3 CONFIRM][p92] and [block rewriting][p93] | MAIN retains the slots taken by the receiver until its checkpoint completes. It reuses them for confirmations, copies the source into the destination, sets source service 93 and puts the request serial in the identification field. |
| [E11.2 DISCSTART][p195] and [RESTART1 handoff][p196] | Verify the volume and recover process records. Each Director can resubmit unconfirmed work. The following sheet explicitly anticipates requests being repeated. |
| [F1.1 SWITCH1][p238] and [F1.2 PARAM1][p240] | Check service permission, maintain an eight-entry unit history and check return markers. Allocate serials and track pending, confirmed and replied requests separately. |
| [F2.1 INDEXACCESS][p244], [INDEXCREATE][p246] and [INDEXDESTROY][p248] | Allocate one index per user, check owner and repetition number, lock the index during access and release it on removal. |
| [F3.6 ACTIVATE][p267] and [DEACTIVATE][p269] | Check the page claim and access mode, copy a restricted page into a private working area and return its changes before unlocking. |

The [1971 reference manual][svc] describes passing parameters through four floating-point registers with SVC 254. The demonstration uses this mechanism to move internal blocks across a short Usercode gate. The 1969 internal block and the later user call have different headers. We use the internal block here, with the two service numbers in bytes 2–3 and 6–7. The serial and identification byte order at offsets 10 and 11 is a reconstruction.

[PARAMOFF, INHIBIT and UNINHIBIT][p94] apply to MAIN services. At the first barrier MAIN inhibits WAKE. The priority entry disappears while its parameter block stays queued. On release, MAIN restores the entry, takes the block with PARAMOFF and dispatches [WAKE][p149]. Only WAKE competes for dispatch in this example. The [shared P2 dispatcher](docs/prioritys.txt) supports competing service lists. The [operator trial](CONTROL4.md) also demonstrates a receiver leaving core.

[CONFIRM][p92] changes the destination to the entire old four-byte source, sets the new source to 93 and copies the serial into the identification byte. The tests use a nonzero second half of the source to catch truncation. Replies remain independent.

## What runs where

The existing System 4 scheduler runs two paged jobs, each with its own copy of Director and a small application. The two jobs run in P1. [MAIN](docs/mains.txt) runs in non-paged P2 with its own stack, storage key and saved registers. It enters before the scheduler chooses another job. The [experimental P3 extension](src/recovery.ts) handles blocking and entry to the register gate. P2 saves and restores contexts and manages the runnable list. A signal arriving before a wait is remembered. The test observes an empty run queue while both processes sleep. MAIN can still run and wake them.

The IMP programs manage the service lists, request serials, confirmations, replay decisions, file updates and permission checks. The receiver keeps the serial, value and running result together. If a serial is repeated, it verifies the value and returns the earlier result. This is our application’s solution to repeated delivery. The specification does not establish that every EMAS service provided this guarantee.

TypeScript loads the programs, installs five common pages starting at virtual address 196608 and services disc commands between time slices. One page contains the control words and message buffers. Each user has an 8 KiB record comprising a master page with a small index and a single file page. The emulator transfers these records through its channel model. On restart a fresh machine reads both records through the same device path. The tests change the startup values and destroy the old RAM to check that the saved requests supply the inputs.

### Reading a memory dump

All addresses below are decimal virtual addresses in the demonstration. The 32-bit words are big-endian. The first shared page begins at 196608. Its first 104 bytes hold the device command, error code, handshake flags, counters and operator controls.

| Address | Contents |
| ---: | --- |
| 98304 | Private working copy of the active file in each process |
| 198144 | Sender’s two outgoing blocks |
| 198400 | Receiver’s incoming requests |
| 198528 | Receiver’s outgoing answers |
| 198656 | Confirmations delivered to sender |
| 198784 | Replies delivered to sender |
| 200704 | Sender’s master, followed by REPLIES at 204800 |
| 208896 | Receiver’s master, followed by TOTAL at 212992 |

The queue routines run in an extra physical bank at hexadecimal 40000. Their local Deposit starts at bank offset 8192, their service table at 32768 and their 192 parameter slots at 40960. [The loader](src/recovery.ts) relocates address constants and links these routines with a register-saving Usercode gate. The paged processes cannot use the old shared page to edit these lists.

Each master begins with the volume number and user number. The sender keeps the outstanding count at offset 8, completion indicator at 12, last issued serial at 16 and request blocks at 64 and 96. The receiver keeps its last applied serial at 8, mirrored total at 12 and update count at 16. Each index starts at offset 512. The on-disc image starts with the sender’s record, followed by the receiver’s record at offset 8192.

## Limits

* These are new IMP programs. The original System 4 Supervisor and Director listings remain missing. The physical addresses, the shared pages, services 201 and 202, SVC 250 and the disc format are experimental choices.
* The example supports one batch of two requests, a shared pool of 192 slots and a single sender and receiver. It uses cooperative shared memory. The short register gate trusts the supplied destination address. The service mask is a single permission bit.
* The two fixed user slots have one named file each. Allocation, restricted access and removal are exercised in isolation from the terminal’s file system. There is no general allocation table, lock contention handler or management process. The Director routines record their own entry and return checks.
* The failure points are between complete record transfers. Each record is assumed atomic. DISCSTART checks selected fields and relies on the host to create new jobs. The experiment omits interrupted writes, active drum reconciliation, console reidentification and restoration of arbitrary instruction counters. It reloads the applications from their entry points.

## Reproduce locally

Run `npm run build` followed by `node verify-recovery.mjs` to see all three power cuts and the comparison with an uninterrupted run. The build compiles MAIN, the separate P2 queue routines and Director.

Run `node --test recovery-tests.mjs` for the focused tests. The [tests](recovery-tests.mjs) also run under `npm test`. They include repeated failures, a one-instruction quantum, denied requests, index removal, wrong volumes, inconsistent records and changed request data. One test compares the complete recovered 16 KiB image against an uninterrupted run.

[p67]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=67
[p90]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=90
[p92]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=92
[p93]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=93
[p195]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=195
[p196]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=196
[p238]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=238
[p240]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=240
[p244]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=244
[p246]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=246
[p248]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=248
[p267]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=267
[p269]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=269
[svc]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=61
[p94]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=94
[p149]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=149
