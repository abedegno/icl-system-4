# System 4/75 benchmark register

**73 executed checks and calculations, 19 evidence reviews and 8 historical blockers.**

The eight agreed workstreams are broken down into individual questions here. Run includes distinct checks within the same trial. Review records documentary or source comparisons. The [results](README.md) and [evidence](ARCHIVE.md) distinguish the local implementation from recovered software.

## Figure 7 and benchmark · 25

| ID | Outcome | Evidence |
| --- | --- | --- |
| B01 | Review | [Date the observed period and separate the two CPU denominators](ARCHIVE.md) |
| B02 | Run | [Reconcile 1652 commands, 51 minutes and 1.85 seconds per command](figure.mjs) |
| B03 | Run | [Derive approximate CPU demand for each class from rounded percentages](results/figure.json) |
| B04 | Run | [Compare demands with the earlier full control by command class](results/figure.json) |
| B05 | Review | [Recover the editing ticks and open upper tail](ARCHIVE.md) |
| B06 | Review | [Recover compilation elapsed-time ticks](ARCHIVE.md) |
| B07 | Review | [Read the source-size scale independently of elapsed time](ARCHIVE.md) |
| B08 | Review | [Recover execution wall-time ticks](ARCHIVE.md) |
| B09 | Review | [Recover execution CPU ticks in seconds](ARCHIVE.md) |
| B10 | Run | [Convert cumulative positions into whole-job intervals](figure.mjs) |
| B11 | Run | [Bound means using both endpoints, preserving the open editing tail](results/analysis.json) |
| B12 | Run | [Round-trip terminal input through EDIT and LIST up to 120 bytes](results/columns.txt) |
| B13 | Run | [Reproduce truncation at column 73 using an executable assignment](columns.mjs) |
| B14 | Run | [Compile eight synthetic source sizes with IMP 9/18](results/scale.jsonl) |
| B15 | Run | [Run 50 to 300 statement cases and verify arithmetic](results/scale.jsonl) |
| B16 | Run | [Establish the 500-statement failure in the existing BCI](results/scale.jsonl) |
| B17 | Run | [Extend the object limit with section and load checks](profile.mjs) |
| B18 | Run | [Save, reload and run 500 and 1000 statement objects](results/large.jsonl) |
| B19 | Run | [Compile and verify a 2500 statement case in paged EMAS](results/large.jsonl) |
| B20 | Run | [Exercise loops near the six plotted CPU boundaries](results/demand.jsonl) |
| B21 | Run | [Run 50 commands including two concurrent compilations](results/mix.json) |
| B22 | Run | [Repeat the command mix with device time advancing in P2 and P3](results/advance.json) |
| B23 | Run | [Exercise a mean size of 275 statements and longer executions](results/tail.json) |
| B24 | Review | [Separate the later F1 analysis and script reader from the 1974 observation](ARCHIVE.md) |
| B25 | Blocked | [Recover the original user files, session pairings and PDP-11 pacing scripts](ARCHIVE.md) |

## Physical memory · 15

| ID | Outcome | Evidence |
| --- | --- | --- |
| M01 | Review | [Distinguish the Report 1 installation from machine A](ARCHIVE.md) |
| M02 | Review | [Identify resident modules separately from paged services](ARCHIVE.md) |
| M03 | Run | [Convert seven hexadecimal code sizes](layout.mjs) |
| M04 | Run | [Sum the seven static areas](layout.mjs) |
| M05 | Run | [Subtract raw resident bytes from the estimated reserved capacity](results/analysis.json) |
| M06 | Run | [Compare tight packing and separate code and data regions](results/analysis.json) |
| M07 | Run | [Round each module to its own boundary](results/analysis.json) |
| M08 | Run | [Measure the effect of aligning all fourteen sections](results/analysis.json) |
| M09 | Run | [Check complete local coverage without overlapping regions](layout.mjs) |
| M10 | Run | [Bound P2 code and globals against the first eight frames](layout.mjs) |
| M11 | Run | [Check the last table against the first PART record](layout.mjs) |
| M12 | Run | [Verify RDU frame constants against assembled Usercode](results/pool-tests.txt) |
| M13 | Run | [Account for the seven returned frames and residual gap](results/analysis.json) |
| M14 | Review | [Test the plausibility of dedicating a frame to every logged-in user](ARCHIVE.md) |
| M15 | Blocked | [Establish the original page-by-page 201-frame allocation](ARCHIVE.md) |

## Dispatch and page tables · 15

| ID | Outcome | Evidence |
| --- | --- | --- |
| E01 | Run | [Call a shared table selector in P2 from the IMP root routine](profile.mjs) |
| E02 | Run | [Search four physical roots by descriptor address](pool.uc) |
| E03 | Run | [Check saved registers on selector return](pool-tests.mjs) |
| E04 | Run | [Retain pending faults on an owner hit](pool-tests.mjs) |
| E05 | Run | [Prefer an invalid map to displacement of a valid owner](pool-tests.mjs) |
| E06 | Run | [Force two complete passes through the replacement order](pool-tests.mjs) |
| E07 | Run | [Clear stale domain, allocation cursor and pending slot](pool-tests.mjs) |
| E08 | Run | [Verify same-root reuse and forced scratchpad flush](pool-tests.mjs) |
| E09 | Run | [Check owner and frame limits before PC](check.mjs) |
| E10 | Run | [Check all mappings and translations in a live two-terminal trial](results/pool.txt) |
| E11 | Run | [Compare four roots with eleven on identical longer programs](results/fixed.json) |
| E12 | Run | [Repeat 34 session and day tests with the pool](results/guest.txt) |
| E13 | Run | [Reopen six overnight results from private accounts](results/night.txt) |
| E14 | Run | [Generate and boot the replacement RDU through guest SYSGEN](results/rebuild.txt) |
| E15 | Blocked | [Recover the authentic 781A EXECUTE listing and root lifetime](ARCHIVE.md) |

## SPAM · 10

| ID | Outcome | Evidence |
| --- | --- | --- |
| S01 | Review | [Reconcile the block size with a 4096-byte page](ARCHIVE.md) |
| S02 | Run | [Exercise read bits in both interleaved halves of all blocks](pool-tests.mjs) |
| S03 | Run | [Exercise deposited bytes and preserve both key values](pool-tests.mjs) |
| S04 | Run | [Exhaustively compare pairwise OR with the full page summary](pool-tests.mjs) |
| S05 | Run | [Count distinct summaries after pairing](pool-tests.mjs) |
| S06 | Run | [Compare grouped ISK with eight software observations at each harvest](fast.mjs) |
| S07 | Run | [Count mismatches when four blocks are omitted](results/fast.jsonl) |
| S08 | Run | [Test attribution after two reads and a common reset](pool-tests.mjs) |
| S09 | Run | [Contrast clearing between reads with clearing after both](pool-tests.mjs) |
| S10 | Blocked | [Identify the original strobe and shared-marker instructions](ARCHIVE.md) |

## FAST and device clocks · 12

| ID | Outcome | Evidence |
| --- | --- | --- |
| F01 | Run | [Run two distinct programs with checked terminal output](fast.mjs) |
| F02 | Run | [Establish the serial accounting control](results/fast.jsonl) |
| F03 | Run | [Advance drum time during Supervisor and interrupt instructions](results/fast.jsonl) |
| F04 | Run | [Verify channel orders never overlap one another](fast.mjs) |
| F05 | Run | [Check every sector start and 5 ms window](fast.mjs) |
| F06 | Run | [Offset device phase by one sector](results/fast.jsonl) |
| F07 | Run | [Offset device phase by half a turn plus half a sector](results/fast.jsonl) |
| F08 | Run | [Distribute whole tracks across all three devices](results/fast.jsonl) |
| F09 | Run | [Reconcile completions, priorities and sectors](analysis.mjs) |
| F10 | Run | [Separate forced drains from other waits](analysis.mjs) |
| F11 | Run | [Compare the sign of the clock effect on the longer workload](results/advance.json) |
| F12 | Blocked | [Recover measured device phases, channel gaps and overlap on machine A](ARCHIVE.md) |

## Numeric input · 8

| ID | Outcome | Evidence |
| --- | --- | --- |
| R01 | Run | [Search counted and bare READ names in two encodings](results/recovery.json) |
| R02 | Review | [Inspect the GT reference and the later tape hits](ARCHIVE.md) |
| R03 | Review | [Compare MUPERMS and MINPERM with the interpreter reader](ARCHIVE.md) |
| R04 | Run | [Demonstrate the missing INT service using the extracted body](results/missing.txt) |
| R05 | Run | [Compile verified INTSYS slices with local cursor and arithmetic helpers](read.mjs) |
| R06 | Run | [Check signs, lookahead, newlines, decimal and exponent input](results/read.txt) |
| R07 | Run | [Reach monitor paths 14 and 16 with malformed and fractional values](results/read.txt) |
| R08 | Blocked | [Recover authentic 781A S#READ linkage and error exits](ARCHIVE.md) |

## Instruction timing · 8

| ID | Outcome | Evidence |
| --- | --- | --- |
| T01 | Review | [OCR the hardware summary and check C2 and C13 against the scans](ARCHIVE.md) |
| T02 | Review | [Distinguish store access from cycle and interleave timings](ARCHIVE.md) |
| T03 | Run | [Count actual translation loads separately from page turns](mix.mjs) |
| T04 | Run | [Estimate the incremental serial refill cost over a hit](results/analysis.json) |
| T05 | Run | [Estimate nominal page-turn entry time](results/analysis.json) |
| T06 | Run | [Count privileged instructions and scratch words transferred](results/fast.jsonl) |
| T07 | Run | [Reconcile measured CPU and waits without charging byte-proxy hits](analysis.mjs) |
| T08 | Blocked | [Establish complete instruction timings and overlap rules for the installed processor](ARCHIVE.md) |

## Native FORTRAN · 7

| ID | Outcome | Evidence |
| --- | --- | --- |
| A01 | Run | [Check name and binary signatures with constructed positive controls](recover.py) |
| A02 | Run | [Search 248 unique payloads for counted FORTE names and size pairs](results/recovery.json) |
| A03 | Review | [Inspect the FS2 substring and tape references](ARCHIVE.md) |
| A04 | Review | [Classify FBENCH1S by actual source contents](ARCHIVE.md) |
| A05 | Review | [Date LFULLFORT from the internal compilation header](ARCHIVE.md) |
| A06 | Review | [Revisit 4/50 distribution and university manual leads](ARCHIVE.md) |
| A07 | Blocked | [Obtain a verified native 4/75 compiler deck and matching library](ARCHIVE.md) |
