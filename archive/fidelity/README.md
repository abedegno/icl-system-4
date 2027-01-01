# What accounts for the missing processor time?

The short six-job trial spends **19.32 of 40.94 model seconds waiting for forced drum drains**. Another 18.22 seconds go to P2. Advancing the drums during Supervisor instructions helps a little. Changing the work has a much larger effect. Six longer runs with compilation outside the measured interval spend **68.01%** of the interval in virtual processors.

The [92 investigations](BACKLOG.md) continue the [working day](../781a/day/README.md) from commit 0fa9067. The experimental builds live in build/781a. The browser retains the control image. Read the [evidence by installation](EVIDENCE.md) alongside the results.

[Follow-up on all ten open questions](FOLLOWUP.md)

## S01–S11 · Reproducing the discrepancy

[Profile](profile.mjs) · [Measurements in nanoseconds](results/timing.jsonl) · [Address map](results/locations.tsv)

The short trial reconstructs the six sources used by the [original sweep](../781a/day/results/load.jsonl). At Night, counters start after 13,547,959 warm-up instructions. The control reproduces 11,906,038 measured instructions, 959 dispatches and 40,944,052,835 ns. Each job must reach output with zero return code. The test prints the listings and reopens each object for a second run except in the precompiled trial.

| Six owners on one 1 MiB machine | P1 share | CPU busy |
|---|---:|---:|
| Eight additions, standard P2, control | 3.75% | 48.26% |
| Eight additions, standard P2, overlap | 3.98% | 50.56% |
| 30,000 iterations, standard P2, control | 4.31% | 48.65% |
| 30,000 iterations, standard P2, overlap | 4.55% | 50.75% |
| 500,000 iterations, standard P2, control | 18.82% | 58.11% |
| 500,000 iterations, standard P2, overlap | 19.65% | 60.12% |
| 2,000,000 iterations, precompiled, standard P2, overlap | 68.01% | 84.09% |
| Eight additions, bounded scans, control | 3.93% | 45.80% |
| Eight additions, bounded scans, overlap | 4.23% | 48.67% |
| 30,000 iterations, bounded scans, control | 4.51% | 46.27% |
| 30,000 iterations, bounded scans, overlap | 4.82% | 48.69% |
| Eight additions, bounded scans and site hint, control | 4.10% | 43.42% |
| Eight additions, bounded scans and site hint, overlap | 4.44% | 46.31% |

**Denominator.** The control adds estimated P2–P4 costs after execution. Overlap advances the drum clock by each retired non-P1 instruction during the measured interval only. Both retain the normal P1 clock. Neither models independent disc latency. Wait inside a forced drain is recorded separately from an explicit drum wait. Every row closes to zero residual. Forced waits include the local barrier for master, shared, scratch, overflow and checkpoint transfers and the busy-frame interlock. An explicit wait need not mean the whole installation is idle. See [transfer policy](../781a/day/p2.imp#L124) and [device model](../../docs/781a/cold.js#L86).

The control measured 761 page faults. The observer records a fault before checking whether the instruction retired. A failed fetch and its eventual retirement cannot both be charged as successful instructions. Of 1.534791 seconds of P1, DEMONS accounts for 0.017004 seconds. Owner totals include time in their Director. None of these numbers is a billing rule.

**Changed workload.** The precompiled trial runs six saved objects. The source edit and IMP compilation happen before Night. It still includes dispatch, faults, command handling, output and drain. It does not require the pages to remain resident. Neither trial has an Edinburgh job trace. [Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt) gives roughly 85% in virtual processors and effectively full CPU utilisation. The February graph with 201 allocatable frames covers a separate interval. The [dated comparison](../781a/day/EVIDENCE.md#e06-and-p06) explains the limits. Do not calibrate the emulator to the prose percentage.

**Source locations.** [Recompilation](locations.mjs) compares every relocated P2 instruction byte with the booted machine before consulting the nearest preceding line in the compiler map. PC 7020 is the first-free drum search. PCs 14100 and 14988 close the two slot scans around dispatch. [Two IMP experiments](bounds.mjs) stop after processing the held count minus the master and remember a lower bound for free drum sites. Release and migration lower that bound. For the short control, P2 instruction counts fell from 10,939,583 to 9,817,567 and then 8,890,252. The P1 time, fault count and 959 dispatches agree. Busy percentage falls when redundant work disappears. Neither optimisation has been identified in the original source.

## H01–H09 · Hardware checks

[Timing tests](checks.mjs) cover the thirteen samples in [Whitfield and Wight, table 1](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt). ST and BC use midpoints. Other lengths of STM and MVC are interpolations. LM shares STM's rule. On the short control the generic opcode estimates account for 0.589 seconds of P1 and 6.056 seconds of P2. The machine cannot support cycle-accurate claims.

[Report 4 p.30](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=30) describes the track switch problem. In the local four-window model a 1 ns delay after the fourth transfer moves sequential completion from 25 to 45 ms. Requesting the next sector instead finishes at 30 ms. This sensitivity test does not measure the controller delay or recover the sector wiring. [Queue tests](../../781a-tests.mjs) cover ties, phases and overflow. [Processor fixtures](../../test.mjs#L2604) cover pending clocks, timer collisions, keys, parity and channel priority. Direct disc transfers are synchronous. Adding a nominal seek penalty to the measured queue would conceal the missing controller model.

### Which transfers actually touched the file store?

The [extra observer](transfers.mjs) reproduced the entire first timing row. Its [breakdown](results/transfers.json) reconciles all 321 logical reads and 438 checkpoints. Only 97 reads directly requested an existing file-store page. A further 204 initialised private pages from templates (172 existing file-store pages, 12 RDU and 20 sparse). Two reads addressed the RDU directly, six created zero-filled private pages and twelve read sparse pages. Of the checkpoints, 264 went to private backing, 164 to existing file-store pages and ten to new sparse pages.

Report 1 describes an earlier two-drum installation. At its stated 860K bytes/s a 4 KiB transfer would take 4.65–4.76 ms depending on the meaning of K. At 256K bytes/s the disc-file equivalent is 15.625–16 ms before seeking. The counters cannot establish physical seeks, buffering or the timing of subsequent installations. Counting all 759 operations as independent physical disc transfers would overstate the evidence.

Most forced wait occurs in checkpoints (8.505 s) and staging (6.734 s), followed by reloads (3.226 s) and initial reads (0.854 s). This attributes waiting to the operation that blocked, including completion of earlier queued work. Run `node archive/fidelity/profile.mjs --transfers short` to reproduce it.

## Replaying the work

From a built checkout with Node 22 run `npm run verify:fidelity`. It checks the saved measurements, input decks, address map, two-owner live test and backlog. Run `npm run replay:fidelity` to repeat the timing trials and the single-command guest rebuild. This takes several minutes. The optional source and station trials require external historical files, described in [the evidence notes](EVIDENCE.md).

For regression isolation the following command passed 279 tests, including earlier configurations. The nine additional fidelity tests run separately.

```
node --test --test-concurrency=2 test.mjs tape-tests.mjs mps74-tests.mjs 781a-*-tests.mjs 729-director-tests.mjs
```

## V05 · Manual trial

Select the [working-day pack](../781a/day/README.md) locally. Authenticate with GUEST1 and DEMO. Use EDIT(S) to enter a short IMP programme, ending the edit with a single dot. Enter IMP(S,O) then RUN(O). The [terminal comparison](results/late.txt) uses a different, later subsystem. There the guest accepts IMP(HELLO,OBJ) and R(OBJ) after installing NEXTBASE. Repeat after a fresh login. Compare with the [October 1972 guide](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=25) and [later BCIS evidence](../toal78/README.md). The pack selector, credentials, simple editor and generation controls are local. The documented commands do not establish a complete period login experience.
