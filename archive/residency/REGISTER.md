# System 4/75 residency register

**85 machine checks, 7 evidence reviews and 8 blocked historical results.**

I broke the ten agreed areas into the following individual checks. Run includes repeated tests of existing hardware and scheduler code. Review records a comparison with surviving material. Blocked means the requested historical result still needs the evidence described in the linked notes. See the [experiment](README.md) and [audit](audit.mjs).

## Processor timing · 10

| ID | Outcome | Evidence |
| --- | --- | --- |
| T01 | Run | [Check all thirteen published examples against the cost function](timing.mjs) |
| T02 | Run | [Separate ST and BC midpoint charges and propagate both endpoints](timing.mjs) |
| T03 | Run | [Distinguish eight-word STM from extrapolated transfers and LM](timing.mjs) |
| T04 | Run | [Separate sixteen-byte MVC from other lengths](timing.mjs) |
| T05 | Run | [Count operations and rank nanoseconds per opcode](results/resident.json) |
| T06 | Run | [Reconcile four cost buckets to completed instructions and CPU time](audit.mjs) |
| T07 | Run | [Record store cycles, overlap and stalls separately](results/resident.json) |
| T08 | Review | [Bound the isolated cost of two extra accesses per translation miss](ARCHIVE.md) |
| T09 | Run | [Measure sensitivity to longer arithmetic loops](results/arithmetic.json) |
| T10 | Blocked | [Recover complete 4/75 privileged instruction and interleave timings beyond Table 1](ARCHIVE.md) |

## EXECUTE and switching · 15

| ID | Outcome | Evidence |
| --- | --- | --- |
| E01 | Run | [Reproduce dispatch cost with the session table](results/baseline.json) |
| E02 | Run | [Verify PRINTMAP against identical P2 bytes on disc](../session/measure.mjs) |
| E03 | Run | [Count old gate visits and unconditional flushes](results/baseline.json) |
| E04 | Run | [Move root selection and page installation into guest routines](profile.mjs) |
| E05 | Run | [Rebuild mappings for a newly shaded domain](load.imp) |
| E06 | Run | [Defer fetched mappings until dispatch](load.imp) |
| E07 | Run | [Compare installed and requested STB in P2](select.uc) |
| E08 | Run | [Restore the P1 register bank before examining flags](restore.uc) |
| E09 | Run | [Count empty activations separately from completed P1 work](results/resident.json) |
| E10 | Run | [Force the post-return key scan as a control](results/harvest.json) |
| E11 | Run | [Check the scan experiment leaves traffic and waits unchanged](audit.mjs) |
| E12 | Run | [Separate EXECUTE time from the cost of extracted routines](results/resident.json) |
| E13 | Run | [Check dispatch totals against cause counts over the long session](results/full.json) |
| E14 | Run | [Assemble guest gates again and boot the replacement RDU](results/rebuild.txt) |
| E15 | Blocked | [Recover the original 781A dispatch listing and its return policy](ARCHIVE.md) |

## Retained mappings · 15

| ID | Outcome | Evidence |
| --- | --- | --- |
| V01 | Run | [Place eleven roots outside the allocatable pool](tables.imp) |
| V02 | Run | [Initialise all 224 segment pointers and the zero row](init.uc) |
| V03 | Run | [Clear each row before publishing its address](row.uc) |
| V04 | Run | [Cross-check STB limits against process identity](check.mjs) |
| V05 | Run | [Derive mappings independently from all descriptor slots](check.mjs) |
| V06 | Run | [Reject a frame pending a drum transfer](check.mjs) |
| V07 | Run | [Count dispatches preserving all entries](results/maps.txt) |
| V08 | Run | [Verify one new mapping at a time without changing older entries](results/maps.txt) |
| V09 | Run | [Check same-root refreshes invalidate associative entries](results/maps.txt) |
| V10 | Run | [Verify cached translations against current frame numbers](results/maps.txt) |
| V11 | Run | [Inject a corrupt PTE and require detection](table-tests.mjs) |
| V12 | Run | [Inject two pointers to the same populated row](table-tests.mjs) |
| V13 | Run | [Inject a stale associative translation](table-tests.mjs) |
| V14 | Run | [Force row exhaustion and require Supervisor stop 73](results/table.txt) |
| V15 | Blocked | [Establish the original physical map explaining 201 allocatable pages](ARCHIVE.md) |

## Interrupts and states · 10

| ID | Outcome | Evidence |
| --- | --- | --- |
| I01 | Run | [Check scratch transfer counts and base addressing](results/hardware.txt) |
| I02 | Run | [Verify PC bank selection and state codes](results/hardware.txt) |
| I03 | Run | [Resume after SVC with a clock interrupt pending](results/hardware.txt) |
| I04 | Run | [Exercise P1 privilege suppression](results/hardware.txt) |
| I05 | Run | [Distinguish table-walk parity from an absent page](results/hardware.txt) |
| I06 | Run | [Check P4 deferral and persistent flags](results/hardware.txt) |
| I07 | Run | [Verify same-channel completion priority](results/hardware.txt) |
| I08 | Run | [Assert pending selector and console returns complete no P1 instruction](../session/measure.mjs) |
| I09 | Run | [Deliver a second terminal request while the first compiles](results/reg.txt) |
| I10 | Run | [Deliver an operator message during compiler generation](results/compile.txt) |

## SPAM and working sets · 10

| ID | Outcome | Evidence |
| --- | --- | --- |
| S01 | Run | [Check the three active sets across four completed periods in the scheduler harness](results/reg.txt) |
| S02 | Run | [Exercise category clocks and expiry in the scheduler harness](results/reg.txt) |
| S03 | Run | [Check reduction before the 81st page](results/reg.txt) |
| S04 | Run | [Check unused prepages against history](results/reg.txt) |
| S05 | Run | [Check grouped ISK bounds and neighbouring keys](results/reg.txt) |
| S06 | Run | [Account for every prepage by use, replacement, detachment or retention](results/markers.json) |
| S07 | Run | [Exercise pseudo sites with 1435 artificial reservations and clear the backlog](results/pressure.txt) |
| S08 | Run | [Sample free frames and sites across 160 intervals](results/full.json) |
| S09 | Review | [Compare eight storage keys with four reported markers](ARCHIVE.md) |
| S10 | Blocked | [Establish the strobe instruction sequence for shared frames](ARCHIVE.md) |

## FAST and independent clocks · 10

| ID | Outcome | Evidence |
| --- | --- | --- |
| F01 | Run | [Count reads, writes and sector distribution](results/resident.json) |
| F02 | Run | [Cross-check priority queues against sector and device totals](audit.mjs) |
| F03 | Run | [Verify sector order and second pass after a late demand](results/reg.txt) |
| F04 | Run | [Exercise partial selector progress and a conflicting order](results/reg.txt) |
| F05 | Run | [Reject incomplete and incorrectly keyed input](results/reg.txt) |
| F06 | Run | [Require the last good word before write completion](results/reg.txt) |
| F07 | Run | [Advance drum time during Supervisor and interrupt work](results/overlap.json) |
| F08 | Run | [Distribute complete tracks over three drums while preserving sector](results/spread.json) |
| F09 | Run | [Reconcile blocked time and forced drains separately](results/full.json) |
| F10 | Blocked | [Obtain installation-specific phase and channel overlap measurements](ARCHIVE.md) |

## Director protection · 8

| ID | Outcome | Evidence |
| --- | --- | --- |
| D01 | Run | [Verify Director-only master and low-page mappings](check.mjs) |
| D02 | Run | [Check the four substituted application page numbers](check.mjs) |
| D03 | Run | [Check protection after cached translation](results/hardware.txt) |
| D04 | Run | [Reject updates and exclusive access under a read-only grant](results/reg.txt) |
| D05 | Run | [Check reconnect after releasing an exclusive reader](results/reg.txt) |
| D06 | Run | [Preserve two concurrent writers across 33 noncontiguous pages](results/shared.txt) |
| D07 | Run | [Read 1024 pages through two connected accounts](results/wide.txt) |
| D08 | Run | [Restore a cross-account grant with the file](results/transfer.txt) |

## Workloads and recovery · 10

| ID | Outcome | Evidence |
| --- | --- | --- |
| W01 | Run | [Compare every page of rebuilt IMP 9/18 with the seed](results/compile.txt) |
| W02 | Run | [Establish the missing S#READ failure on ordinary media](results/period.txt) |
| W03 | Run | [Compile Rees TEST from both terminals during reader activity](results/period.txt) |
| W04 | Run | [Verify all seven moves from cards](results/period.txt) |
| W05 | Run | [Verify 63 moves across a printer page boundary from paper tape](results/period.txt) |
| W06 | Run | [Verify 127 moves from paper tape](results/period.txt) |
| W07 | Run | [Read two signed operands through the application PERM](results/period.txt) |
| W08 | Run | [Recover six privately compiled results after overnight scheduling](results/night.txt) |
| W09 | Run | [Reject 256 pages and restore 255 under the local tape format](results/tape-limit.txt) |
| W10 | Run | [Repeat reader, accounting, restart and archive tests on retained tables](results/final-day.txt) |

## Software recovery · 7

| ID | Outcome | Evidence |
| --- | --- | --- |
| A01 | Review | [Check ARCH4/75 names, payload records and DVD differences](ARCHIVE.md) |
| A02 | Review | [Compare issue leads and version-specific correspondence](ARCHIVE.md) |
| A03 | Run | [Repeat native object, size and counted-name probes on cached media](results/signatures.txt) |
| A04 | Run | [Validate a new instruction search at both container alignments](search.mjs) |
| A05 | Review | [Examine the paired RX02 contexts and the UTILS operand alignment](results/search.json) |
| A06 | Blocked | [Recover the 781A integer input routine with verified linkage and error exits](ARCHIVE.md) |
| A07 | Blocked | [Locate a proven native FORTRAN deck for the mixed compiler sample](ARCHIVE.md) |

## Historical validation · 5

| ID | Outcome | Evidence |
| --- | --- | --- |
| H01 | Review | [Distinguish Report 7 CPU accounting from the command distribution](ARCHIVE.md) |
| H02 | Review | [Compare the simulated request rate with the population behind Report 4](ARCHIVE.md) |
| H03 | Run | [Reconcile both long runs with invariant P1 time](audit.mjs) |
| H04 | Run | [Verify experimental builds separately from the published installation](verify.sh) |
| H05 | Blocked | [Reproduce historical CPU shares with matching programs and arrival times](ARCHIVE.md) |
