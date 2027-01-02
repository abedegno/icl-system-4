# Who gets into memory on a 4/75?

[Browser trial](../../docs/admission.html) · [100 investigations](REGISTER.md) · [Historical evidence](ARCHIVE.md) · [Recorded runs](results/)

**Twenty-five copies of IMP 9/18 compiled different programs on a single emulated 1 MiB System 4/75.** The reconstructed IMP scheduler admitted four at once, each with a 42-page grant. The fifth would have needed 210 pages in total. Once earlier jobs withdrew, the others took their places. A second machine ran the resulting objects. Each program added one to its own starting value 50,000 times. The [answers](results/25.json) ran from 50001 to 50025.

This tests a specific part of EMAS 781A. The host prepares independent compiler images and takes the resulting objects to the second machine. It supplies the channel devices and terminal events. The guest executes the compiler, selects the multiprogramming set (MPS), allocates frames, maintains translation tables and handles page turns. The experiment has no interactive login, shared compiler text or Director file service. The existing cold-boot terminal remains separate.

## What fits in 1 MiB

The [earlier scheduling machine](../781a/README.md) already had 201 allocatable frames. It rebuilt a common translation table at dispatch. In this experiment [guest IMP](maps.imp) acquires a table on admission and keeps it through clocks and page turns. FETCH installs the page entry and OUT removes it. LEAVE releases the table. On every dispatch the guest loads scratch register 0 and flushes the associative store through the existing gate. The [observer](../../docs/781a/admission.js) checks the current table against resident slots and the physical frame directory before crossing to P1.

| Physical frames | Use in this reconstruction |
| --- | --- |
| 0–9 | Interrupt gates, P2 code, globals, stack and PERM |
| 10–15 | Categories, grants, frame and drum indexes, history scratch, ownership and input |
| 16–45 | Up to 55 processor descriptors of 2,176 bytes |
| 46–52 | Fourteen 2 KiB translation tables |
| 53–54 | Channel scratch and master transfer buffer |
| 55–255 | 201 allocatable frames |

Each table has 160 segment pointers, an absent row, bookkeeping and space for 20 populated rows. The smallest category grants 16 pages, allowing twelve full grants and one partial grant without sharing. A spare table remains. [Boundary tests](pressure.mjs) fill frames 55–255, drive a partial job into suspension and check dirty data on return. They also force a 21st row and verify that its neighbour remains intact. The table size and addresses are local choices.

The [full installation experiment](../figure7/README.md) still has 176 frames. Its P2 and DEMONS map service buffers absent from this machine. [Port tracing](results/ports.jsonl) explains why increasing its limit alone would be unsafe. The two machines have different responsibilities. A reduced-core control on the scheduling machine lets us vary the limit independently.

## Allocation and occupancy

| Test | Users | Peak admitted | Peak waiting at dispatch | Peak frames seen at dispatch |
| --- | ---: | ---: | ---: | ---: |
| 176 frames, 16-page category | 25 | 10 | 15 | 58 |
| 201 frames, 16-page category | 25 | 12 | 13 | 68 |
| 201 frames, 42-page category | 25 | 4 | 21 | 27 |
| 201 frames, 16-page category | 55 | 12 | 43 | 66 |
| 201 frames, native compilation | 25 | 4 | 21 | 168 |

The first four [tests](results/sweep.jsonl) send one printable character and a newline to each program. A processor can reserve far more space than it uses. In [Figure 6](ARCHIVE.md) the plotted point near 44 users suggests about 28 reserved frames sitting idle. The short 44-station probe had 132 at its single ten-second sample. That difference is a reason to investigate workload composition. It cannot establish a scheduling error from one sample.

## Replaying the observations

[Five groups](results/replay.jsonl) cover 136 synthetic sessions and 1,652 command events. Each group starts a fresh machine with a 24-minute window. The generator preserves the five [Figure 7 distributions](../figure7/ARCHIVE.md) as bin counts. It picks midpoints, uses eleven minutes for the open editing tail, pairs execution times by rank, shuffles source sizes and balances the sessions by duration. These are assumptions. Timing uses a minimum of 49 seconds per command, including 12 seconds thinking, 4.3 seconds typing and 32.7 seconds printing. The character totals are estimates derived from averages. Only one activity symbol per command and a terminating newline actually reach the guest.

The IMP client returns a count and positional sum for each station. All 136 agree. The run recorded 2,740 dispatches, 816 page turns and 15,568 completed drum orders. This is a routing and admission test. It cannot reproduce the reported 42.5% user CPU share. For real edits, compilations and runs see the [earlier mixed trial](../figure7/mix.mjs). For a separate test with replies on every exchange see the [32 and 48 terminal runs](results/erte.jsonl) based on the later ERTE paper.

## Timing and storage

[Matched 25-station runs](results/sweep.jsonl) each execute 4,725 P1 instructions. Advancing devices during P2 and P3 gives 8.177 model seconds. Charging 575 refills and 150 page turns adds 3.41225 ms of nominal work and pushes completion to 8.237 seconds. A small timing change can miss a sector. Waiting only for conflicting orders and necessary synchronous transfers brings the same workload to 7.297 seconds. The separate reference row excludes supervisor time from the device clock.

[Guest FAST](fast.mjs) and the simple selector also ran with identical single-symbol deliveries and fresh backing pages for each variant. This test uses three bursts, including a separate newline. At 55 terminals both completed 385 demand reads, 440 prepaging reads and 825 writes. Guest FAST built 212 chains. Its 22.008 model seconds compare with 20.368 for the selector. Guest instructions have a cost and the two approaches choose different drum orders. Neither figure is a calibrated hardware prediction.

## Reproduce

From the repository root, with Node 22 and the generated emulator modules present, run

```sh
node archive/admission/build.mjs
npm run verify:admission
npm run replay:admission
```

The quick check compiles the P2 deck, checks the pressure cases, repeats five compilations and checks the register. The full check compares all guest results with the saved files, including rebuilding the separate cold-boot pool pack. To repeat the browser checks with Chrome and playwright-core available, run `node archive/admission/browser.mjs`. To try the page locally, serve `docs` over HTTP and open `admission.html`.

The optional archival check requires the earlier private file cache under `build/fep78`. Run `python3 archive/admission/search.py | cmp - archive/admission/results/search.json`. The public tree includes the findings and scanner only.
