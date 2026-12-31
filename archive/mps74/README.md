# Scheduling on Edinburgh’s 4/75 in 1974

Run `npm run verify:mps74` from the repository root. IMP 9/18 compiles
[the reconstructed scheduler](scheduler.imp) and the emulator runs it
in unpaged processor state 2. The [driver](machine.mjs) supplies events,
clock readings and channel transfers. The guest chooses admissions, CPU
dispatches, page frames, drum sites and pages to retain.

The [EMAS 781A trial](../781a/README.md) uses this same IMP scheduler with
live P1 workloads, interrupt returns and timed drum queues. The supplied
events and synchronous transfers described here apply to the original
allocation experiment.

This is a separate 1 MiB configuration. The [two-user terminal](../../LATE-RESIDENT.md)
has 23 pageable frames. The first category in the printed table already
calls for 42. Running the experiment separately preserves the published
limits. The browser terminal still schedules its own users. The experiment
can read their saved histories but does not take over their next dispatch.

## What the scan adds

The archive's [text transcription](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt)
breaks off after the opening of the choice algorithm. Pages 23–30 of
[Shelness, Stephens and Whitfield, EMAS Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=23)
cover sharing, partial prepaging, the penalty for long computations, three
run queues and an unexpected problem with the drum controllers.

[Figure 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=18)
gives all 20 category records and the exact 64 entries of CHOICE.
The [transcription](table.mjs) preserves the original sequence, including
the first choice of priority 5. The five queues receive 39, 18, 4, 2 and
1 opportunities respectively per revolution. Empty queues cost a turn.

[Figure 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=22)
identifies the monitored system as **EMAS 781A** on 5 March 1974.
Its observed transitions do not all match Figure 3. For example the
matrix records a move from category 5 to 11, while the printed row
has destinations 8, 6, 0 and 5. Zero denotes no smaller class. The
experiment follows Figure 3. The matrix alone cannot identify the
settings that produced every observation. Neither table establishes
the settings for EMAS 729 or for the later student terminal.

## The two scheduling decisions

1. **Admission.** A waking processor queues at its category priority.
   The chosen head waits for enough core and an unconditional allocation
   of drum space. A full admission requires the requested pages to be
   strictly fewer than the unallocated pages plus the allowance for sharing.
   A partial admission can prepage what fits. Only a short computation
   with sufficient free pages can then run. A suspended one waits for
   the outstanding allocation.
2. **Dispatch.** Among admitted processors, a return from a demand fault
   with time left precedes a processor that completed its slice. Penalized
   processors occupy the lowest queue. Within a queue an arrival number
   gives FIFO order. A slice boundary alone leaves the processor in the
   multiprogramming set.

[Pages 27–30](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=27)
describe the penalty for batch work and for remaining active over six
minutes. Three selections in four send the penalized processor to the
back when there is ordinary work at that priority. The text gives no
numeric cap for the low priorities, free-page minimum or definition of
a short computation. The driver accepts these as explicit inputs.
By default the cap does not bind and partial admission is disabled.
The sharing credit is a supplied observation. The experiment has no
shared-frame detector.

The printed field comments put core exhaustion in NCY1, time expiry
in NCY2, time expiry with a smaller feasible class in NCY3 and sleep in
NCY4. The prose lists the two time cases in the opposite order.
The code follows the field comments and tests the smaller class with a
strict inequality. It preserves the clock words verbatim. The paper
calls a tick eight microseconds and also gives X'20000' ticks per second.
These disagree slightly. The local slice is 13,107 ticks using the latter
scale for 100 ms. A strobe samples private page references, clearing
each indication and releasing pages unused over an interval. The precise
historical core aging policy remains uncertain.

## Drums, disc and the four periods

[Figure 6](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=36)
records 201 allocatable pages, three drums and a pseudo drum on Machine A
in February 1974. Each real drum has 128 tracks of four 4 KiB pages.
[Page 30](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=30)
explains the change to records 0, 2, 4 and 6. The controller needed more
time to switch tracks. The transfer log uses those record numbers.
A small disc pack supplied overflow space. The trial allows 512 overflow
pages by default. Its size, first-free placement, fixed selectors and
synchronous requests are local choices. No rotational timing or concurrent
sector queues are simulated. A migration event moves overflow pages back
as real slots become available.

ASMIN reserves sites for admitted processors. ASMAX limits each processor.
Each admission loads the master and starts a new bitmap. Previous core
pages still on the drum can be prepaged. Only an actual reference marks
use. On departure, changed core pages go to the drum. A disconnection,
an attempt to exceed ASMAX, two minutes asleep or ASPERD completed
residencies triggers a checkpoint. The guest writes every changed page
of that processor to disc before relinquishing unwanted sites. A live
master remains pinned. When the retained set still fills the allowance,
the request reports exhaustion rather than discarding an arbitrary page.

[Pages 33–35](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=34)
give the following choices. A, B, C and D are the sets in chronological
order. The published pressure thresholds are unknown, so the caller
selects the pressure level. The same IMP function handles the full
bitmap and individual drum sites.

| Pressure | Pages selected | GUEST1 | GUEST2 |
|---|---|---:|---:|
| 1 | A ∪ B ∪ C ∪ D | 203 | 203 |
| 2 | (A ∩ B ∩ C) ∪ D | 10 | 10 |
| 3 | Empty set | 0 | 0 |

[The comparison](../../verify-mps74.mjs) boots the disc embedded in
`docs/wide.html`. Each user runs `#LISTSFI`, `IMP(HELLO,TEST)`,
`R(TEST)` and `#LISTSFI`. Both programs print 55. The guest evaluates
the actual four bitmaps from each sleeping terminal and the test checks
every bit independently. The terminal samples ordinary frames only and
uses terminal waits as boundaries. The 203 pages are distinct references
over four commands. A bitmap cannot tell us their fault order or how many
frames were occupied together.

[The separate allocation tests](../../mps74-tests.mjs) exercise the
published clocks and sleep transitions, all four causes of category
movement, exact-fit admission, short and suspended partial admissions,
penalties, pressure, dirty-page checkpointing and overflow migration.
The P2 process records, table offsets and event interface are reconstructed.
The 1969 [EMAP experiment](../../RESIDENCY.md) and [EMAS 729](../../EMAS729.md)
retain their own schedulers.
