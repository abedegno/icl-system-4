# Where the 4/75 spends its time

The control is the [previous 55-station installation](https://github.com/abedegno/icl-system-4/tree/ac1f23d/archive/boot55). Both packs use a 1 MiB store, the same 4/75 instruction costs, one drum channel and six overnight streams. The guest IMP source and the small output routine for applications changed. The 1969 experiment, EMAS 729, six-console machine and late EMAS-A terminal have separate builds.

## Admission and dispatch

[Report 4, scans 18–30](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=18) gives the circular choice table, category transitions, priority rules and CPU queues. [The printed table](../mps74/table.mjs) is still the source for the category data. The 5 March observations do not establish every parameter for 781A.

* [QUEUE and UNHEAD](admission.imp) link waking processors into five FIFO queues. The [choice loop](select.imp) reads the selected head. An empty queue consumes a turn. A penalised head moves to the back on three selections out of four when there is ordinary work behind it. A selected head awaiting space retains its place.
* ADMIT counts occupied roots while computing grants. Resource accounting, pressure relief and CPU dispatch still inspect descriptors. CHOOSE orders eligible processes by fault return, time slice and penalty, then arrival order. It implements the three priorities by scanning the set. The five linked queues govern admission only.
* [The dispatch audit](audit.mjs) checks membership, category priority, order, tails and duplicates, alongside the page tables, pending transfers and protection keys. Queue addresses and link representation are local. The [source transformation](scheduling.mjs) changes only the station pack.

## EXECUTE and the shared reference bit

[Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf) describes eight keys per page at each strobe. [Report 7](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf) mentions four markers. [Adams, printed pp. 101–103](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=124) explicitly gives eight and describes two users interfering with one another. The [hardware model](../../STORE.md) groups eight 512-byte blocks for a 4 KiB key operation. Each has two interleaved word banks.

Previously EXECUTE reset keys on entry and collected them on every return. Now a newly loaded private mapping gets one initial reset after input. Shared code retains key 3 until its last mapping goes away. [SAMPLE](strobe.imp) reads markers at a strobe, withdrawal, checkpoint or disconnection. A translation fault alone no longer counts as a reference. The master remains resident while the other pages are sampled.

This deliberately allows a user to clear the shared reference bit before a second user samples it. [The marker test](markers.mjs) observes which P1 processes actually read each shared frame between key resets. [The run](results/scheduling/markers.txt) observed 86 intervals, 57 with multiple readers and three where only other processes had read the frame. Its counts cover observed read intervals, including removals. They cannot be compared directly with Adams's estimate of pages lost from working sets.

A failed self-build exposed a second requirement. Before writing a checkpoint the guest must collect outstanding change bits **before** testing the saved dirty flags. A [128-page test](checkpoint-test.mjs) recovered only 102 values in an intermediate build under the empty-set rule. The [corrected routine recovers all 128](results/scheduling/checkpoint.txt) under each rule. This protects ordinary guest checkpoints. The [partial physical write experiment](EVIDENCE.md#where-recovery-stops) still applies.

## Drum queues and working sets

[Report 4, scans 30–35](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=30) describes the four useful records per track, demand before prepage before write, and three retention calculations. [FAST](sectors.imp) builds 36 linked lists from each pending vector, one per drum, sector and request class. It visits four sectors twice, taking the oldest request at the highest available priority in each. [Adams, figure 5.1](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=187) supplies the two-pass example. The guest cannot see the angular position. The first outstanding request selects the drum in this trial. The physical inter-drum priority, controller delays and exact 781A command chains remain unresolved.

[An optional experiment](notifications.mjs) delays process notification for writes and prepages until the chain ends, while demand reads can wake a process earlier. Adams describes the distinction in the discussion preceding figure 5.1. Bytes transfer at the usual time. The experiment models completion counts at the device boundary. It does not reproduce the original PCI handlers. The standard pack retains individual transfer callbacks.

[Policy checks](policy-test.mjs) send vectors of 10 and 181 requests through the resident P2 code. They compare every chain entry and length with an independent ordering. IMP 9/18 also compiles the pack's BIT and KEEP functions in a test program. It checks all 16 use histories at each of four rotations, eight bit positions and three policies, giving 1,536 results. In chronological order A to D the alternatives are:

1. Keep A ∪ B ∪ C ∪ D.
2. Keep (A ∩ B ∩ C) ∪ D.
3. Keep nothing, subject to the live master reservation.

Expiry tests boot the same image with each setting. [The transcript](results/scheduling/policy.txt) records the retained sites and verifies the saved object runs again. Report 4 describes increasing saturation without specifying transition thresholds. The pack uses union retention and its existing emergency reclamation rule. Adams later describes four choices and different expiry and penalty settings. Those later settings remain outside the 781A defaults.

## What was written in IMP?

[Report 1, section 2 and the preceding language discussion](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt) describes inline instructions for the critical paths. Its module table places DISC, DRUM and LOADUP in the resident FAST component. [Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt) attributes the structure of resident and virtual processes to IMP. [Stephens, Report 6](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%206.pdf) identifies an optimised compilation of the principal Supervisor component and documents embedded machine code.

The evidence supports IMP with inline operations. No complete 781A listing identifies each instruction boundary or establishes the spelling of our routine names. The model uses IMP for policy and Usercode for privileged operations. The [later SUP29 release 22F](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/sup22s.txt) has SCHEDULE at line 671 and STROBE and WORKSET at 3167 and 3247. Its page-table operations and queue organisation differ. These parallels establish no direct source lineage. No 2900 executable or translated routine is used here.

## Six jobs from NIGHT to the last return to wait

All times are model seconds. Each row includes compilation and queue drain. The last column samples the middle half of the elapsed interval using complete accounting intervals. The [measurement notes](EVIDENCE.md#six-overnight-streams) explain how the instruction charges and the drum clock are collected.

| Six programs | Elapsed | Virtual | Supervisor | Drum wait | Virtual share | Middle share |
|---|---:|---:|---:|---:|---:|---:|
| [Short, previous](results/profile-0.json) | 27.86 | 0.99 | 15.52 | 11.36 | 3.54% | 3.85% |
| [Short, revised](results/scheduling/short.json) | 24.10 | 0.99 | 9.12 | 14.00 | 4.09% | 4.75% |
| [Ten million iterations each, previous](results/profile-10000000.json) | 213.08 | 165.70 | 35.19 | 12.19 | 77.76% | 88.64% |
| [Ten million iterations each, revised](results/scheduling/long.json) | 200.84 | 165.70 | 20.16 | 14.98 | 82.50% | 93.17% |

On the short run, EXECUTE fell from 2.939 to 1.217 seconds, ADMIT from 2.694 to 1.018 and FAST from 1.044 to 0.800. The Supervisor saved 6.40 seconds overall. Less CPU work overlapped transfers, so elapsed time fell by only 3.76 seconds. The virtual processors did exactly the same 0.986293345 seconds of work. The short run still spent most of its time waiting for the drum. Measured wait differs from the residual by 4.4 ms because the last CPU charges extend beyond the last clock update. The [optional completion experiment](results/scheduling/chain.json) took 24.42 seconds with 413 deferred notifications and 123 early demand completions.

[Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=30) describes a busy night with almost continuous CPU use and 85% of time in virtual processors. Six long computations can exceed that share in the middle, with all six streams occupied and just 32 drum transfers. This establishes how strongly the result depends on job length. It cannot validate the timings against an unknown mix of jobs. [Report 7, table 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf) gives a separate 30,001-second observation with 50.90% virtual, 30.07% Supervisor and 19.01% idle. Its 3,675 seconds of drum overhead cannot be compared with a transfer count.

## Programs with period evidence

* [Stephens, Report 6, printed pp. 23–24](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%206.pdf#page=26) supplies the [primes program](primes.imp). The successful run sets GIVEN to 99 in place of READ, applies the line 40 correction and reads the parity test as I&1. The [trial](primes.mjs) borrows the FRED and FREDY names from Adams's figure 3.1. Each of six owners lists the source twice and runs the object twice. The trial substitutes source listings for printer output. [All twelve outputs](results/scheduling/primes.txt) contain the 25 primes through 97. PRINTSTRING exposed a missing S#IOCP operation 7. [The local application routine](string.uc) now emits the counted bytes. This only implements the operation needed here.
* [Wichmann's comparison](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/Imp_Benchmarks/ack.pdf#page=4) gives 46 microseconds per call and 17.5 instructions for IMP on the 4/75. The [replay](ackermann.mjs) uses the recursive function from [Toal's later listing](https://gtoal.com/imp-experiments-sparc/imp-tests/ack.lis) and compiles each case with IMP 9/18. [ACKERMANN(3,6)](results/scheduling/ackermann.jsonl) returned 509 in 172,233 calls. The application including its harness averaged 40.39 model microseconds and 19.995 charged steps per call. Peak register 11 rose by 36,864 bytes between arguments 5 and 6. Compiler options and the exact earlier test harness remain unknown. Instruction costs were left unchanged.

## Station load and recovery

[Five trials](results/scheduling/stations.json) ran ten lines per station over 1,860 model seconds after login and settling. Each script includes three 480-second pauses. The times below measure input delivery to observed reply.

| Stations | 95th percentile seconds | Maximum seconds | Drum transfers/s |
|---:|---:|---:|---:|
| 25 | 4.68 | 7.23 | 6.07 |
| 32 | 6.68 | 13.12 | 6.76 |
| 45 | 27.21 | 40.03 | 8.87 |
| 50 | 36.67 | 52.15 | 9.56 |
| 55 | 43.17 | 61.65 | 9.99 |

Report 4 places the response bend near 45–50 stations and describes busy operation around 90% CPU, 65 drum and six disc transfers per second. The scripted arrivals bunch together and leave long idle stretches. The rising delay alone cannot identify the historical saturation point. The file counters include template and private workspace traffic. The [April 1974 session](../figure7/ARCHIVE.md) remains a separate observation. Its full input deck has yet to be recovered.

The [full trial](results/scheduling/full.txt) compiled, ran and recovered 55 different objects after IPL. Five users mapped one compiler frame simultaneously. The [32-station day](results/scheduling/day.txt) covers two backups and the night shift. The [week](results/scheduling/week.txt) ran on one machine for 604,800 model seconds with 55 accounts, seven detached jobs nightly and six concurrent streams. Idle intervals advance to the next event. The trial checked 49 job outputs, migrated a control file and retrieved it while another terminal listed source. A fresh installation replayed the weekly pair and six increments. It verified the seven final sources and USER55's control file. This checks continuity and recovery under scripted activity. It does not establish sustained load for a week.

[The self-build](results/scheduling/rebuild.txt) also booted the restaged tools and printed 75. In the browser, existing saved discs retain their Supervisor. Use a fresh browser profile to try the revised pack without clearing an installation.
