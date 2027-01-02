# Running a workload from the 4/75 performance report

[100 investigations](REGISTER.md) · [Scans and evidence](ARCHIVE.md) · [Recorded runs](results/)

**The choice of programs explains a substantial part of the low P1 share.** The earlier short trial spent 1.65% of model time in virtual processors. On a new 50-command trial with longer IMP programs, P1 occupied **29.44%**. In Edinburgh's two-hour observation it occupied **42.5%**. The often quoted 50.90% belongs to another session.

The distinction matters. We know the published command mix and the approximate spread of job sizes. We do not have the original programs, terminal pacing or command order. The new trial is a sensitivity test on a reconstructed 781A guest. The only native compiler used here is IMP 9/18 on the emulated ICL System 4/75.

## What actually ran

[Figure 7](ARCHIVE.md#workload) supplies separate distributions for editing duration, compilation duration and size, and execution duration and CPU use. The [transcription](results/figure.json) retains all five. At the plotted two-second CPU mark about half the programs have finished. Roughly 8% extend beyond 20 seconds. Replacing every execution with a tiny WRITE loses most of the work.

The [mixed trial](mix.mjs) sends commands to GUEST1 and GUEST4 after login. Five text edits each enter eleven lines totalling 140 characters before line endings. Five further edits create IMP sources. The guest compiles them, executes eight runs, and issues 27 FLIST commands. P1 includes the Director. The clock does not add human think time or throttle output to ten characters a second.

| 50 commands | P1 seconds | P2 seconds | Wait seconds | Total seconds | P1 share |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Earlier small programs](../residency/results/resident.json) | 1.30 | 29.95 | 47.61 | 78.86 | 1.65% |
| [Mean 207 statements](results/mix.json) | 50.46 | 45.37 | 95.70 | 191.56 | 26.34% |
| [Same, advance drums during P2 and P3](results/advance.json) | 50.46 | 42.43 | 100.18 | 193.09 | 26.13% |
| [Mean 275 statements, eleven roots](results/fixed.json) | 66.44 | 48.70 | 109.90 | 225.07 | 29.52% |
| [Mean 275 statements, four roots](results/tail.json) | 66.44 | 49.35 | 109.90 | 225.71 | 29.44% |

P3 accounts for the remaining fraction. The last two rows change only the root policy and its memory reservation. The 207 and 275 statement trials change both source sizes and loop counts. The 275 statement trial uses 50, 100, 125, 175 and 925 source statements by local counting, including directives. The first pair runs twice each, the second pair three times between them, and the last program once. All eight results are checked. This is a deliberately small selection, without a claim to statistical representativeness.

| CPU seconds per command | Edinburgh, estimated from rounded shares | Four-root 275 statement trial |
| --- | ---: | ---: |
| Edit | 0.744 | 0.102 |
| Compile | 4.800 | 2.440 |
| Execute | 6.666 | 6.628 |
| Other | 0.241 | 0.008 |

Execution demand was deliberately chosen to approach the historical range. The close mean is no independent calibration. Execution takes 79.8% of trial P1 time compared with the reported 61%. Repeated integer additions are cheap to compile. The editor and directory requests also require much less work. The [execution sweep](results/demand.jsonl) produced 0.98 to 113.35 P1 seconds. The longest single RUN completed over 71 million instructions across 1,338 dispatches.

## Two limits in the original trial

1. [IMP 9/18 line input](../../docs/imp918s.txt#L8679) inserts a newline at column 73 for this file-input path. [EDIT and LIST](results/columns.txt) preserve 120 characters, but the compiler ignores a second assignment starting after column 72. Early wide-line tests gave a wrong answer. The final generator packs at most ten additions per line, and every run checks the exact result.
2. The existing local command interpreter refuses the [500-statement object](results/scale.jsonl). The [experimental profile](profile.mjs) extends its object limit to eight pages, within the existing work area. It retains the GLA limit and linkage format. [500, 1,000 and 2,500 statement programs](results/large.jsonl) now compile, save, reload and run in the paged guest. The last returns 498600. The flat compile in these logs is a separate 4/75 reference measurement. Eight pages is a local bound.

## Allocating maps on demand

The [P2 selector](pool.uc) borrows one of four frames for a descriptor, identified at offset 972. It looks for an existing owner, then an invalid map, then uses round robin. On displacement it clears validity, the next-row cursor and the pending slot. EXECUTE reconstructs the mappings and flushes associative memory even when the physical root address is reused.

This releases seven frames, leaving **176 allocatable pages**. Edinburgh reported 201. In the matched trial the pool cost 0.648 additional model seconds with the same P1 time, waits, 145,329 translation refills and 874 page turns. It saves store at a small cost in this run.

The [live checker](results/pool.txt) examined 1,369 dispatches, 36,191 populated entries and 2,245 cached translations. The live trial never needed to evict four simultaneously valid owners. The [separate tests](pool-tests.mjs) force two full replacement rotations in guest Usercode. The [overnight jobs](results/night.txt) returned 41–46. The [guest rebuild](results/rebuild.txt) generated a replacement pack, booted RDU B, ran two terminal objects and restored individual permissions.

## Hardware and library evidence

* The [timing evidence](ARCHIVE.md#hardware) gives a conditional refill increment of 0.673 seconds for the longer mix. The clock remains unchanged. Even this estimate depends on what the instruction samples already include.
* [FAST](results/fast.jsonl) issued and completed 1,296 requests per two-user trial. Advancing drums throughout CPU execution shortened that trial from 26.505 to 24.578 seconds. It lengthened the 50-command trial. Device scheduling and workload interact.
* [The reader experiment](read.mjs) compiles sections of the System 4 IMPI 8.5 interpreter inside a guest test program. The control stops at unresolved S#INT. With local wrappers for numeric conversion, symbol lookahead and diagnostics, [five decks](results/read.txt) exercise signs, decimals, exponents and two monitor paths. Negative values -1014 and -1016 encode test diagnostics. The original compiled-program S#READ is still missing.

## Reproduce

From the repository root with the project dependencies and generated emulator modules available, run either the short verification or the complete workload suite.

~~~sh
sh archive/figure7/verify.sh
sh archive/figure7/verify.sh --full
~~~

The optional archival scan uses the private build/fep78 download cache and runs with python3 archive/figure7/recover.py. The local --figure7 pack has eleven roots. The --pool pack adds the four-root selector. Neither changes the published browser machine, EMAS 729 or the 1969 reconstruction.
