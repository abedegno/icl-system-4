# EMAS 781A scheduling trial

The [combined installation](day/README.md) runs a complete working day. See the [backlog](../../BACKLOG.md) and [layout audit](INTEGRATION.md) for the evidence and remaining limits.

The [six-stream trial](SIX-STREAMS.md) runs six owners’ IMP jobs on one 4/75. Compare Edinburgh’s 1972 and 1976 tariffs in the guest accounting journal.

The [781A overnight trial](OVERNIGHT.md) lets two users submit IMP command files with DETACH, log out and run their saved objects at the next login.

The [781A batch trial](BATCH.md) runs a card or paper-tape job while two users compile their own programs. All three share the IMP 9/18 instructions. The reconstructed DEMONS executive keeps the job queue and printer output on disc.

The [781A cold boot trial](COLD-BOOT.md) loads a reconstructed Supervisor from a persistent system disc. The guest can [build a replacement RDU](GENERATION.md), boot from it and run both users’ saved programs. The [longer build](BOOTSTRAP.md) compiles IMP 9/18 with itself, then uses the new compiler to build the assembler and system programs. Save a boot reel and a dump tape to [restore both accounts on blank discs](RECOVERY.md). The reconstructed [MANAGR and ENGINR backup routines](ONLINE-BACKUP.md) write weekly and incremental tapes while both users work. The guest can [recover those backups and retrieve archived files through VOLUMES](VOLUMES.md). [Try the operator console](https://abedegno.github.io/icl-system-4/781a-ipl.html?operator) to mount an archive tape while the other terminal compiles IMP.

## Command sessions

The [separate command trial](COMMANDS.md) runs a reconstructed paged
Director and a basic command interpreter on each virtual processor.
It can save and reload files, invoke shared IMP code and load the
resulting objects in guest IMP. The host replacement procedure below
applies only to the original two-program trial.

## Two browser terminals

[Open the 781A terminal pair](https://abedegno.github.io/icl-system-4/781a.html).
Type `123` on the left and `ABC` on the right, then choose **Send both
lines**. The left program prints 6. The right prints 65 66 67. Send
`4` on the left to see the accumulated 10. Each station has its own
IMP source editor. Recompiling replaces only that station's program.

One worker owns one processor and one pool of core and drum pages.
It starts two private copies of IMP 9/18 together. Once both sleep,
the host reads the checkpointed objects, asks P2 to release their old
drum sites and installs each application in its station. Both wake
before dispatch. A paired submission also wakes both before P2 chooses.
The trace shows up to 60 dispatches, including page retries. The clock
advances with simulated work or the explicit two-minute idle control.
Browser think time is excluded.

The [station adapter](stations.mjs) supplies a line of printable ASCII
followed by LF. The first character completes a pending read. P2
returns further characters from that station's buffer on SVC 1. At
each pause the adapter reads the private output listing from drum or
backing storage without forcing a checkpoint. Output appears when
the machine reaches a wait or stop. The browser echoes input with
`>`. These conventions, SVC 3 for an unsupported runtime call and the
station limits are local additions. The guest runs IMP programs directly.
The browser provides the editor, loader and controls.

Run `npm run build:781a` after changing the source. The [packager](../../make-781a.mjs)
embeds the IMP and Usercode text in static modules. Serve `docs/` over
HTTP. With Chrome and playwright-core installed, run
`node verify-781a-browser.mjs http://127.0.0.1:8719/781a.html` against
a local server on port 8719.

## Three-job Node trial

Run `npm run demo:781a` from the repository root. Two copies of IMP 9/18
compile different programs while a batch computation counts to 500,000.
On a fresh machine the resulting objects add the numbers 1 to 10 and
read one character respectively. The first prints 55. The second waits
for input, resumes with A in register 1 and prints 65.

This Node trial also supplies the scheduler for a separate browser experiment. The existing browser terminal, EMAS
729 and the 1969 reconstruction keep their own configurations. The name
781A comes from the monitor heading in [Figure 4 of EMAS Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=22).
The Supervisor code here is a reconstruction. The compiler is the project's
recovered IMP 9/18 build. Its presence in this trial says nothing about
the compiler installed on 5 March 1974.

## What runs on the 4/75

The [driver](system.mjs) prepares private backing images and starts P2.
Of 256 physical 4 KiB pages, 55 hold the Supervisor, tables and channel
buffers. P2 can allocate 201. Each process has its own master page,
registers, four maps of recent references and a private copy of the
compiler or application. The [scheduler](../mps74/scheduler.imp) takes
admissions from CHOICE and CAT TAB and dispatches from the three run
queues. A process waiting for transfers is ineligible.

The [P2 loop](live.imp) builds page tables and calls a [Usercode
gate](gate.uc) which empties the eight translation cells, restores P1
and changes processor state. A page turn, clock interrupt or supervisor
call enters P3. Its short handlers save the fault address or interrupt
weight and return to P2. P2 samples and clears [eight storage keys per
page](keys.uc) before and after the dispatch and accumulates references
until each strobe. A store alone counts as use. The CPU clock charges
completed P1 instructions using the [timing estimates](../../src/meter.ts)
and carries fractional ticks separately for each process.

The host supplies the initial object loader, backing images, device
timing, terminal symbol and collection of checkpointed results. The
local IOCP entry uses SVC 1 to wait for a character and SVC 2 marks
completion. Both follow the sleep transition. Completion also forces a
checkpoint for result collection. The low storage addresses, register
save layout, P3 handlers and these two calls are experimental. In the Node trial there is
no 781A login session, shared compiler code or recovered 781A disc image.

## Transfers

The [drum model](drums.mjs) uses one selector for three independently
phased drums. Four pages per track at 20 ms per revolution give a
5 ms window per page. The guest requests a transfer and the device model
chooses the nearest available sector. Within a sector, demand reads
precede prepaging, followed by writes in arrival order. The log uses
records 0, 2, 4 and 6. See [Report 4, pages 30–32 of the scan](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=30).

The host models the ordering with known initial phases. Real units had
no rotational sensing. The Edinburgh handler's phase estimates remain
unknown. Completion is observed at P2 boundaries or on an explicit wait.
A master transfer, frame reuse conflict or checkpoint can drain the
queue. Disc and overflow pack transfers are synchronous. P2/P3 time and
disc seeks are omitted, so elapsed time cannot predict throughput.
The [scheduling notes](../mps74/README.md) give the remaining assumptions
about allocation, clock units and working sets.

## Reading the movement table

Each departure increments one of 400 guest counters. The demo prints
two groups of ten destination columns as in the 5 March listing. The
first machine produced these results.

| Job | P1 ticks | Dispatches | Page turns | Clock interrupts | Category path |
| --- | ---: | ---: | ---: | ---: | --- |
| Compiler, sum | 15,754 | 78 | 77 | 0 | 1 → 17 → 17 |
| Compiler, symbol | 11,928 | 57 | 56 | 0 | 1 → 17 → 17 |
| Batch | 179,592 | 30 | 8 | 21 | 1 → 11 → 11 |

Both compilers filled the 42-page allocation. The batch job exhausted
its CPU allowance while small enough for category 11. Clock interrupts
include strobes and slice ends, so most leave the category unchanged.

The second machine records two moves from 1 to 14 and one from 14 to 14.
The March listing shows zero moves from 1 to 14. It also records 5 to 11,
which the [Figure 3 table](../mps74/table.mjs) cannot produce. We use
the printed table and count fresh observations. The original workload
and exact running settings are unknown.

Run `npm run verify:781a` for [the tests](../../781a-tests.mjs). A
deliberately smaller one-drum run leaves eleven readers asleep with 517
pages. Five spill onto the pack. After a checkpoint frees space, P2
moves them back and a reader retrieves its value. A separate test
resumes a reader from disc after the two-minute sleep checkpoint has
released every drum site.
