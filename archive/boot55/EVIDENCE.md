# What limited the 55-station machine?

## Admission and execution

The controls in this section are from the preceding installation at a39dc2c and its predecessor. See the [fidelity register](FIDELITY.md) for the current installation.

The [printed category table](../mps74/table.mjs) gives categories 1 and 14 a grant of 42 pages. Four terminal groups tie down four of the 201 frames. With 197 left and no sharing credit, four grants consume 168 pages. A fifth would require 210. A category 17 computation requests 52. The original seven-root pool did not cause the observed limit of four. P2 credits multiple mappings of common frames against the sum of the grants.

[Five short compilations](trace.mjs) illustrate a second constraint. P2 gives a demand fault return priority over the ordinary run queue. On the old machine the device finished every drum request before P2 could choose again. The same computation could therefore take one fault after another. Three users could be in the compiler with only one holding a particular page.

| Observation | [Published 55b3857](results/control.json) | [Revised pack](results/shared.json) |
|---|---:|---:|
| Dispatches during IMP(S,O) | 500 | 510 |
| User runs, including the first | 10 | 407 |
| Dispatches with a drum active | 0 | 226 |
| Peak admitted processes | 4 | 5 |
| Peak admitted compiler invocations | 3 | 4 |
| Peak references to one compiler frame | 1 | 4 |

The panels sample at dispatch. The trace gives the first compiler dispatch for each user as user number, dispatch ordinal, aggregate grant and sharing credit. The bins use domain, dispatch queue and category. The clock estimates include modelled waits.

A [second control](results/serial.json) runs the revised guest unchanged and drains the selector after every request. Both versions made 510 dispatches. Serial completion produced ten user runs, four admitted processes and just one mapping of the sampled compiler page. Overlapping transfers produced 407 runs, five admitted processes and four references to a single frame. The model times were 19.095 and 12.175 seconds respectively. This comparison isolates the effect of allowing outstanding transfers, including the resulting FAST queues. It cannot separate the effect of FAST ordering from the effect of overlap.

The [selector](../../docs/781a/cohort.js) accepts demand, prepage and write orders. P2 runs FAST before publishing a chain. A process with an outstanding transfer is ineligible. Transfers of master pages, read-shared pages, disc checkpoints and migrations use barriers. Testing caught a protected frame still in transit. The guest now tests the two shared ranges separately. The [audit](audit.mjs) checks frame identity, key 3, reference counts, ownership, free rows and outstanding DMA at dispatch. The [drum evidence](../rotating/ARCHIVE.md) leaves the phase and timings uncertain.

## Working storage

[Reports 1 and 4 and the ICL specification](../residency/ARCHIVE.md) establish the hardware table walk and the local manager. They do not specify the physical allocation algorithm. We retain the seven physical frames 46–52. Fourteen 768-byte roots and 280 reusable 64-byte rows occupy exactly 28,672 bytes. The guest allocates a row on first use of a segment and [returns it on withdrawal](rows.imp). This arrangement remains experimental.

The 24-site rule is gone. P2 uses [ASPERD, ASMAX, the two-minute sleep check and the four-period bitmaps](../mps74/README.md). The guest requests only the sites needed to satisfy ASMIN after other guarantees. If that fails, [the pressure rule](pressure.imp) checkpoints an inactive processor using the published empty-set choice. Sleeping processors precede queued ones, with older withdrawals first. Restricting victims to sleepers stranded the queue in a reduced-capacity trial. The victim order and transition thresholds remain unknown. The ordinary pack uses union retention and emergency release. The intermediate intersection policy remains selectable in the model, without an invented automatic threshold.

## Files and jobs

The [index description](../scale/ARCHIVE.md) and [Rees cell routines](../rotating/index.imp) establish the single-page index and individual permission chains. The [Director](connect.imp) uses a free map and Rees section cells. The [file test](files-test.mjs) crosses the section boundary, reboots, reads the contents and checks the released space. A read connection holds a descriptor across commands. The [P2 reader scan](pin.imp) runs under the owner index lock before deletion or replacement. Permissions are checked on each open. The [power cut trial](cuts.mjs) exposes the gap between the allocation map and the index.

[Burns and the dated reports](../781a/day/EVIDENCE.md) distinguish immediate and overnight DETACH. The [seven-job test](jobs-test.mjs) checks owner-only cancellation, six concurrent streams, saved output and an execution count. The [1976 syntax](../781a/OVERNIGHT.md) is later evidence. Queueing until logout, copying up to 4 KiB of commands, a 4 KiB truncating spool and charging only guest execution ticks are local choices. The station remains unavailable during its owner's detached job.

## Building and recovering

The [generation job](generate.imp) uses the six-console relocation loop, workspace clearing and I#PERM binding. Stage zero copies a kit with the replacement sections cleared. The following stages compile P2, Director, DEMONS together with the backup executives, and BCI using IMP 9/18 on the guest. Each page is disconnected and read back. The [test](gen-test.mjs) independently compares all 52 RDU pages and five BCI pages with the reference build before boot. The host changes mounted media. The [extended bootstrap](../781a/BOOTSTRAP.md) supplies the IPL, runtime and translator for the seed installation. USER01 can then [rebuild the tools](rebuild-test.mjs) on the station machine. The station build supplies register templates and Usercode gates.

The [recovery test](recovery-test.mjs) uses the physical checkpoint routine with relocated channel scratch, an emulated tape drive, MAGIPLS and the reconstructed restore Supervisor. It compares both discs after recovering onto blank media. The [format](../781a/RECOVERY.md) is a local physical dump at idle. The exact Edinburgh recovery Supervisor and its tapes remain missing. The separate [online trial](online-test.mjs) exercises weekly and incremental backup during compilation, then checks recovery using VOLUMES.

## Independent arrivals

The [archival investigation](../scale/ARCHIVE.md) distinguishes Adams's 32-station experiment from Report 7. The [workload](workload.mjs) spaces logins ten seconds apart and allows eight minutes to settle followed by 31 minutes of model time. Each user edits a distinct program, compiles it, runs it, lists the source and runs twice more. The initial offsets, 2.5 characters per second, six-second pauses and three long 480-second pauses are trial inputs. They leave a substantial idle tail. Replies determine the next due time. The device can deliver a line on a P1 return while other stations are running. P2 chooses who wakes.

The earlier [event log](results/clock.json) records station, zero-based script step, delivery and observed reply in seconds. All 320 lines received the expected replies, including 198 delivered during execution. The model peaked at five admitted processes and four references to a compiler page. Neither these values nor the 17.76-second longest observed response should be used as an Edinburgh performance measurement. A faithful workload replay still requires the original scripts, machine settings and device timing evidence.

## One simulated day on the revised installation

The [daytime log](results/day.json) records 320 replies from 32 stations. Of those lines, 201 arrived during execution. The largest recorded interval was 26.57 model seconds. The [shift log](results/shifts.txt) gives elapsed seconds, cumulative instructions, peak concurrent detached streams and locked frames at the end of each phase. The other 23 terminals were available. The [55-user run](results/full.txt) is a separate saturation test.

With an assumed 09:00 start, the operator requested a weekly at 18:00 during seven compilations. Seven owners submitted jobs and logged out. At midnight six streams began work and the seventh job waited for a vacancy. A daily pass at 03:00 overlapped station 32 running its saved object. The seven owners checked their output at 08:00. The trial reached the next 09:00 on the same machine after 147,964,841 instructions. P2 receives a call at each model second during idle intervals. These times describe a local exercise.

Combining the shifts exposed a failure absent from the seven-job test. The third compiler invocation in one process stopped with address weight 92. Clearing the first output page alone left the failure reproducible. Clearing the stack removed it. [Workspace preparation](workspace.imp) now clears the reused stack and LPUT pads on each subsequent compiler entry. This reproduces the clean workspace used by the recovery build. The exact stale word and Edinburgh's original initialisation procedure remain unidentified.

## Recovery checks

The two-owner [failure test](online-test.mjs) recorded 58 and 56 entries on the weekly reels, counting the final marks. The daily reels had 58 and 55. The unchanged owner's data page was omitted. The fresh installation recovered the changed and unchanged sources and excluded the unprotected objects. A damaged daily failed on replay. A write-inhibited drive forced another weekly while preserving the last verified series. The [physical recovery test](recovery-test.mjs) separately restored 394 pages with MAGIPLS and ran station 55's object.

## Where recovery stops

The [browser test](browser-cuts.mjs) interrupts compilation, editing and a daily pass. The [media store](../../docs/781a/boot55-media.js) saves the discs and reels in one transaction when activity settles. Remounting restores the previous successful revision. A stale tab cannot replace a newer one. Registers, live connections, pending mounts and unsaved changes are lost.

The [raw disc cuts](results/cuts.txt) give a different result. The [experiment](cuts.mjs) replaces a one-page file with two pages and stops immediately before each specified write. Before the bitmap write, OLD is readable and 1,023 pages are free. Before the first data write, OLD survives but only 1,022 pages are free. Once the first page has been replaced, the old descriptor and new header disagree. LIST fails until the index is committed. The guest has no journal or verified repair procedure for this case. A successful browser restart says nothing about the consistency of a partially written physical pack.

The [week run](results/week.txt) used two users for 604,800 model seconds, with a weekly and six daily tape pairs. USER01 changed the program each day and USER02 kept a control file. Each backup overlapped compilation. After day seven the [test](week.mjs) discarded the running machine during another compilation and gave a fresh IPL only the verified backup series and seed installation. The control file survived, the unprotected object was absent, and recompiling the restored source printed 7. The 55-station and seven-day tests are separate.

## Six overnight streams

The [measurement](measure.mjs) runs from NIGHT to return to wait. Six owners each compile and run a short IMP program. [The result](results/six.json) is 27.86 model seconds, including 0.986 seconds in virtual processors, 15.519 in the Supervisor and 11.355 residual seconds. The peak is six streams. The instruction estimates and residual include modelling uncertainty. The residual is elapsed time less charged instructions.

[Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf) describes sustained overnight work with effectively 100% CPU utilisation and 85% in virtual processors. Here the figures are 59.24% and 3.54%. [Report 7, table 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf) records 50.90% virtual, 30.07% Supervisor and 19.01% idle over 30,001 seconds in a different session. Its drum overhead is in seconds. Our 1,596 is a transfer count. Short jobs include cold starts and queue drain. A sustained queue with the original job mix would be needed to judge how much of the gap arises from scheduling, paging or instruction costs.
