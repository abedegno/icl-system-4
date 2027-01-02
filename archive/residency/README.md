# Can EXECUTE reuse the page tables?

[100 investigations](REGISTER.md) · [Historical evidence](ARCHIVE.md) · [Measurements](results/)

The reconstructed 4/75 can retain mappings between dispatches. In the longer trial the guest completed the same 1,652 commands in **11.0% less model time**. The processor executed 591,673,370 instructions, down from 813,048,401. P1 time stayed at 41.735 seconds. Its share of elapsed time rose from 1.42% to 1.60%, still far from the 50.90% recorded in a different Edinburgh session.

The implementation is an experiment for the local 781A reconstruction. The surviving reports describe the translation hardware, protection and scheduling. They leave the table layout and switching policy open. The existing installation, EMAS 729 and the 1969 system retain their own behaviour.

## How the guest changes address spaces

The [IMP additions](tables.imp) and [EXECUTE body](load.imp) run in P2. [Source transformations](profile.mjs) insert them into the preceding session build. The initial image and the guest rebuild use the same Usercode gates.

* Each descriptor has a physical 4 KiB table. Descriptors 1–3 occupy frames 50–52, 4–10 use 244–250, and 11 uses 253. This costs seven more frames than the earlier four-page table. Frames 75–243 leave **169 allocatable pages**, against 201 in the historical observation.
* Offsets 0–895 hold 224 segment pointers. Unused segments point at the zero row at 896. Offsets 960, 964 and 968 hold domain plus one, next row and a pending slot pointer. Forty-seven rows of sixteen entries fit from 1024 to 4031. The last 64 bytes remain unused. Exhaustion gives Supervisor stop 73. The descriptor limit and row budget are local restrictions.
* A changed domain or withdrawn frame requires a fresh mapping. A demand fetch records a pending slot. At the next eligible dispatch the guest installs the mapping and key. Setting the key earlier let a selector completion leave a misleading change marker on a system page during DETACH. The [channel model](../session/channel.mjs) still supplies hardware completion and fences.
* The [gate](select.uc) tests the selected root, discards stale translations with SSP and loads STB with LSP. Rebuilding also forces a flush at the same physical address. A single added mapping can preserve older entries because it cannot replace any valid mapping. The [independent check](check.mjs) scans the descriptor slots, verifies the map before PC and compares it with the previous contents. The [trace hook](machine.mjs) only reads memory.
* The [restore routine](restore.uc) samples pending selector and terminal flags. P1 still enters through PC and returns via the interrupt machinery. If those flags already require an immediate return, P2 skips the post-run key scan. The meter checks that zero P1 instructions completed and the expected cause arrived. This shortcut depends on this image's masks.

In [1,369 dispatches](results/maps.txt) the guest rebuilt 330 maps, appended 437 pages and reused 602 unchanged maps. The checker verified 36,180 populated entries and 2,228 cached translations. The busiest table needed 19 rows. Persistent here means retained in main store between dispatches. A fresh IPL reconstructs the tables.

## Measured time

Each short test runs 10 edits, five compilations, eight executions and 27 directory listings after login. The [longer run](results/full.json) uses 329, 153, 280 and 890 respectively. These are command counts from Report 7 with IMP programs substituted for the mixed workload. Times below are model seconds. P3 is included in totals.

| Trial | P1 | P2 | Forced drains | Other waits | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Previous session](results/baseline.json) | 1.297 | 40.539 | 43.437 | 4.211 | 89.494 |
| [Retain maps, always scan](results/harvest.json) | 1.297 | 32.009 | 43.213 | 4.395 | 80.924 |
| [Skip proven empty returns](results/resident.json) | 1.297 | 29.949 | 43.213 | 4.395 | 78.864 |
| [Advance drums during P2 and P3](results/overlap.json) | 1.297 | 26.807 | 44.066 | 2.149 | 74.330 |
| [Spread tracks across drums](results/spread.json) | 1.297 | 31.668 | 51.351 | 4.643 | 88.969 |
| [20,000 additions per run](results/arithmetic.json) | 2.070 | 32.950 | 56.140 | 4.475 | 95.647 |
| [Long control](../session/results/full.json) | 41.735 | 1333.115 | 1440.858 | 114.547 | 2930.579 |
| [Long trial](results/full.json) | 41.735 | 1010.510 | 1434.368 | 121.577 | 2608.513 |

EXECUTE alone fell from 16.123 to 5.002 seconds in the short trial. Some of that work moved into BINDPAGE, INSTALL and ROOT, together 4.218 seconds. The useful comparison is total P2 time. The forced-scan control replaces one six-byte SSP in memory with XC to zero the flag word. That small instruction difference is included. The clock and track tests each change one assumption from the retained-map trial.

The [timing audit](timing.mjs) assigns 8.895 of 31.256 CPU seconds to fallback estimates. The ST and BC endpoints alone give a variation of ±0.484 seconds at fixed instruction counts. This excludes uncertainty in every other operation. The model cannot establish cycle accuracy. Forced drains consumed 55% of the long trial. Even excluding every wait, P1 accounts for just 3.97% of busy time.

## Reproduction

Run from the repository root with the project dependencies and generated emulator modules in place.

~~~sh
node archive/residency/audit.mjs
sh archive/residency/verify.sh
sh archive/residency/verify.sh --measure
~~~

The first command checks saved evidence. The second rebuilds the images and runs the regression and workload tests. The last also reruns the timing experiments under build/residency. The optional archive scan needs the local build/fep78 cache. Neither an image nor the archive cache is distributed here.

The [period trial](workload.mjs) passes Rees's source to IMP 9/18 directly, without the SKIMP compiler. The normal image reports unresolved S#READ. Only the separate integer-input image includes signed decimal input for a four-byte integer name, limited to magnitude 2,147,483,647. Invalid input uses a local stop. Original numeric formats, diagnostics and edge cases remain unverified. The two terminal jobs and the reader share one machine. The [compiler rebuild](compile.mjs) and [replacement pack](results/rebuild.txt) use the ordinary residency image.
