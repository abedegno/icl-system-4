# What limited the 55-station machine?

## Admission and execution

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

The [index description](../scale/ARCHIVE.md) and [Rees cell routines](../rotating/index.imp) establish the single-page index and individual permission chains. The [Director](connect.imp) can connect one direct section of up to eight pages, checks the owner's grant, and disconnects after each service. It holds the index semaphore during the copy. Competing readers are serialised. Placement reserves eight consecutive addresses per descriptor within each owner's area. Edinburgh's full allocator, persistent simultaneous connections, multi-section extension and power loss during a write are outside this model.

[Burns and the dated reports](../781a/day/EVIDENCE.md) distinguish immediate and overnight DETACH. The new job path retains the submitting process, releases the console and runs up to six owner jobs before admitting more. The [seven-job test](jobs-test.mjs) requires all seven accounts to retrieve their own output. The station scan, job flags and command-file reader are local. The 4 KiB command and output buffers support short, noninteractive jobs. The spool truncates excess output. This path lacks the card reader, complete JCL, charging, cancellation, job recovery and printer services of the [separate day experiment](../781a/day/README.md). NIGHT is an operator event.

## Building and recovering

The [generation job](generate.imp) uses the six-console relocation loop, workspace clearing and I#PERM binding. Stage zero copies a kit with the replacement sections cleared. The following stages compile P2, Director, DEMONS and BCI using IMP 9/18 on the guest. Each page is disconnected and read back. The [test](gen-test.mjs) independently compares all 52 RDU pages and three BCI pages with the reference build before boot. The host changes mounted media. The IPL, runtime, translator, register templates and Usercode gates are supplied. This stops short of the [extended bootstrap](../781a/BOOTSTRAP.md).

The [recovery test](recovery-test.mjs) uses the physical checkpoint routine with relocated channel scratch, an emulated tape drive, MAGIPLS and the reconstructed restore Supervisor. It compares both discs after recovering onto blank media. The [format](../781a/RECOVERY.md) is a local physical dump at idle. The exact Edinburgh recovery Supervisor and its tapes remain missing. This does not reproduce the live weekly and incremental service described in Report 5.

## Independent arrivals

The [archival investigation](../scale/ARCHIVE.md) distinguishes Adams's 32-station experiment from Report 7. The [workload](workload.mjs) spaces logins ten seconds apart and allows eight minutes to settle followed by 31 minutes of model time. Each user edits a distinct program, compiles it, runs it, lists the source and runs twice more. The initial offsets, 2.5 characters per second, six-second pauses and three long 480-second pauses are trial inputs. They leave a substantial idle tail. Replies determine the next due time. The device can deliver a line on a P1 return while other stations are running. P2 chooses who wakes.

The [event log](results/clock.json) records station, zero-based script step, delivery and observed reply in seconds. All 320 lines received the expected replies, including 198 delivered during execution. The model peaked at five admitted processes and four references to a compiler page. Neither these values nor the 17.76-second longest observed response should be used as an Edinburgh performance measurement. A faithful workload replay still requires the original scripts, machine settings and device timing evidence.
