# What did an IMP compilation cost on the 4/75?

The five surviving [SKIMP Mk II modules](../../SKIMP.md#L241) took **18.719 virtual seconds** to compile on the experimental EMAS 781A installation. Their 1,362 statements give 72.8 statements per virtual second, including the command interpreter and Director. [Whitfield and Wight, Report 1, scans 7–8](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=8) give about 60 statements per second for an earlier system. They do not specify a timing boundary or a source deck for that figure.

[Adams and Millard, Report 7, Table 6 and accompanying text](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf#page=22) give a mean of **five CPU seconds** for a compilation of 250–300 statements. The often quoted 4.8 seconds follows from 24% of 51 CPU minutes divided by 153 compilations. Both include IMP and FORTRAN. Neither is an IMP 9/18 instruction timing standard.

## Compiling archived sources

Each [test](compile-cost.mjs) boots a fresh withdrawal disc, logs in, enters the source through EDIT and measures IMP(S,O) through the SAVED reply. The statement count comes from a separate pass of the same compiler over the submitted bytes. Editing, that counting pass and subsequent execution are excluded. These five [ECSC04 sources](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/) went through individually, with their initial blank lines preserved. Linking and running SKIMP as a whole is a [separate experiment](../../SKIMP.md).

| Module | Statements | Virtual seconds | Inside compiler context |
|---|---:|---:|---:|
| SKIMPAS | 473 | 6.577 | 6.325 |
| SKIMPBS | 267 | 3.399 | 3.240 |
| SKIMPCS | 99 | 1.359 | 1.270 |
| SKIMPDS | 339 | 4.849 | 4.654 |
| SKIMPES | 184 | 2.533 | 2.408 |

The [five measurements](results/workload/skimp.jsonl) average 272.4 statements and 3.744 virtual seconds. The compiler context used 17.897 seconds altogether. COMPARE accounted for 3.990 seconds. Routine names follow the [PRINTMAP ranges](../../compiler-map.mjs) at the address before each instruction. Calls outside the mapped compiler section, including PERM, are counted separately. Nested routines are charged to their own range.

## Holding the statement count fixed

| 275 statements each | Source bytes | Virtual seconds | COMPARE | Translation refills |
|---|---:|---:|---:|---:|
| Twelve additions per line where possible | 1,667 | 2.294 | 0.637 | 24,192 |
| One addition per line | 1,667 | 2.453 | 0.637 | 25,452 |
| One addition with spaces | 3,012 | 2.501 | 0.637 | 25,509 |
| Multiply and add | 2,743 | 3.913 | 0.942 | 47,971 |
| Conditional assignment | 5,433 | 4.929 | 1.157 | 56,718 |

The first pair replaces semicolons with newlines. For the last three, expression complexity and byte length both vary. All five objects ran and returned the expected sums. The [control measurements](results/workload/compile.jsonl) also include the [Stephens sieve](primes.imp) with the project's fixed input. Its 44 statements took 0.623 seconds. A difference of this size between programs limits what can be inferred about clock accuracy from an average source length.

## Timing audit

[The checks](timing-audit.mjs) compare the meter with [Report 1, Table 1](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=5). The nine single values, midpoint choices for ST and BC and samples for eight-word STM and 16-byte MVC agree. Other lengths and LM rely on interpolation or analogy. The [cost breakdown](results/workload/timing.jsonl) charges the full multiple-transfer family to that group. The fixed group excludes the two midpoint estimates.

Of the 1,311,865 charged instructions in the compact test, the fallback opcodes consumed 0.917 of 2.294 seconds. Moving both midpoint estimates to either printed extreme changes the total by just 0.038 seconds. Reaching 4.8 seconds by changing only fallback timings would require multiplying them by 3.73 for this source and 0.93 for conditional assignments. Neither multiplier was applied.

The [hardware summary, C13 §104.2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-75%20hardware%20summary%20%28checked%29.pdf#page=27) gives 120 ns per hit, 4.75 microseconds for a refill and about five microseconds for a page turn. The compact test observed 96 turns, 26 timer entries and 24 supervisor calls. If a refill replaces a hit, adding 4.63 microseconds per successful refill and five per turn in series would add 0.112 seconds. The conditional test gives 0.263 seconds. These are sensitivity calculations. The timing samples may already include translation. The emulator accesses individual bytes and cannot turn its raw hit counter into physical memory cycles. We found no independent transition cost applicable to every timer entry or supervisor call. The clock remains unchanged.

## Searching for the submitted programs

[Adams, scans 117–122](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=117) distinguishes the original acceptance workload and its shortened experimental derivative. The former had 32 scripts, several sessions per terminal and a set of reusable files. [Adams and Wight, CSR 57-80, scan 6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/CSRs/CSR-57-80-EMAS_Performance_Measurement_Experiments_Using_a_Remote_Terminal_Emulator.pdf#page=6) explicitly exclude background and batch work from the interactive benchmark.

The [new inventory](results/workload/erte.jsonl) covers all 44 ERTE-prefixed text files listed in [ERCM09](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/), 523,042 bytes and 39 distinct contents. The [scanner](erte-audit.py) looked inside each file for two later formats from the [ERTE manual, sections 2 and 3](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/erte_erteman.txt). Neither a startup sequence of command, check and delay triples nor a parameter header followed by a six-character filename and three numeric fields appeared. A deck in a different format or without a login sequence would escape this test.

* The two manuals mention the 4/75. The two BLOG copies refer to CS1BM. [SCPT2S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/erteicl_scpt2s.txt) names a predecessor, Z16301, and reads TKPAR parameters. Its header dates the video-cluster adaptation to 1980. I found no Z16301 or numbered TKPAR member in the local 19,748-line archive catalogue.
* The catalogue dates ECSC02.TKPAR to 1989, grouped with BOPAR, ZAPAR and other files in SAVE. The content was inaccessible. The [GEAC directory](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-a/geac/) lists SCRIPT and SCRIPT88. The archive denied access to the text copies. The adjacent [GEACS generator](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-a/geacs.txt) calls EMAS3 services and generates 48 scripts with 300 random selections each. There is no evidence identifying these as the 1974 scripts.

### Running the recovered analysis code

[Loosemore's March 1977 SQRT](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/erteicl_sqrts.txt) passed [11 integer tests](results/workload/sqrt.json) after converting its external declaration to a local routine. The [combined run](erte-statistics.mjs) used SQRT, AVAR, PRINTD and ARITH2 under IMP 9/18. The wrapper removes external specifications and control cards, makes routines local, changes string delimiters and substitutes the four declared numbers for symbolic switch labels rejected with fault 5. ARITH2's diagnostic writes remain in the [transcript](results/workload/statistics.json).

The five measured SKIMP command times rounded to tenths of a second were 34, 14, 25, 48 and 66. AVAR in integer mode printed a mean of 37, standard deviation 18 and squared coefficient of variation 0.26. The independent check reproduces its truncation before squaring the mean. These are later analysis utilities executed on the emulated 4/75. Their survival tells us nothing about which application programs ran in April 1974.

## Executive processes

[Report 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt) puts console I/O in the Director and Supervisor. DEMONS validates logins and handles non-console devices through file transfer. Our station scan performs the login role. We have no complete 781A device service listing. Adding a DEMONS call to each console line would misrepresent this division.

In a [separate experiment](executive-cost.mjs) two users compiled while two executive processes took a weekly backup. A recovery reader restored both protected sources on a new disc. With only DEMONS starting in 2, each tape process followed 1 → 11 → 8. With all three tape processes also starting in 2, they stayed in 2. [Observed peaks](results/workload/executive.jsonl) were six pages for login, ten for each writer and seven for recovery. None exceeded the 16-page grant. The process grouping is a sensitivity test based on the later description of executives. The interactive experiment excludes these tape jobs. The original demand for categories 3 and 4 remains unknown.

## Movement matrix

[Testing all 31 additional moves](movement-audit.mjs) reveals a constraint on interpretations of [Report 4, Figures 3 and 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=18). Every row from 8 through 20 has five to seven observed destinations. Even a completely different fixed table allowing four destinations per row would miss at least 24 distinct pairs, assuming the [nonzero transcription](category-graph.mjs) is correct and one decision is recorded at a time.

In the [shortest paths](results/workload/paths.json), 25 pairs require two printed moves, four require three, and 20 → 8 requires four. No nonempty path returns to 1. Thus combining successive decisions cannot explain the whole print either. The [802 successor columns](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=18) explain none of the additional pairs. We lack the monitor code and any record of changes during the measured session. The published rows remain intact.

## EXTRA-STROBE

[Adams, scan 25](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=25) describes a second chance on core overflow before the first strobe when more than half the pages came from preloading. The [trace description](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=62) counts the master as preloaded and distinguishes the origin of individual pages. [Table 4.14](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=151) concerns later experiments.

The [experimental P2 code](extra.mjs) marks preloaded slots with a local bit, 64. OUT and the first strobe clear it. The master stays resident. The periodic timer keeps its original deadline. If sampling releases room, the pending fault continues in this residency. Counters at 56560, 56564 and 56568 record attempts, immediate continuations and pages freed. This layout and the timer treatment are reconstruction choices.

The [test](strobe-test.mjs) writes one word on each of 16 array pages, checks the sum in reverse order and recompiles. The extra strobe [freed two pages](results/workload/strobe.jsonl) on the second compile. The compile used 119 demand requests against 117 without it. Both ended in category 17. All three checkpoint modes retained 128 distinct values. There is insufficient evidence to enable the rule on the standard 781A disc.

## Repeating the afternoon

[The recursive run](results/workload/recursive.json) used the same withdrawal disc as the [control](results/categories/withdrawal.json). It deliberately excludes the later extra strobe and executive variants. The [comparison](workload-check.mjs) checks each station's command classes in order, output size, session count and measurement duration. Both ran 1,652 commands in 136 sessions on 28 stations, with 383,012 bytes of total output. The final character printed at 6,073.625 seconds in the new run.

Each source substitutes [the recursive function from Toal's listing](https://gtoal.com/imp-experiments-sparc/imp-tests/ack.lis), one call and a result check for seven additions. The programs cycle through [Wichmann's six test arguments](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/Imp_Benchmarks/ack.pdf#page=4) by station. Each station runs ten times. A wrong answer stops the program before its checked output. The formula implies 9,256,140 calls including recursive calls. This is a calculated count. Neither the argument distribution nor the choice of program is attributed to Edinburgh.

| Measurement | Withdrawal control | With recursion |
|---|---:|---:|
| P1 seconds | 428.512 | 808.572 |
| P1 share over two hours | 5.952% | 11.230% |
| Supervisor share | 11.913% | 13.001% |
| Outgoing moves from 17 | 87.949% | 78.555% |
| 17 → 17 | 5,598 | 5,080 |
| 17 → 14 | 27 | 47 |
| Drum requests per second | 20.071 | 21.222 |

[The observer](afternoon.mjs) attributes P1 time between dispatches to the running guest context and the pending command at dispatch. The two independent partitions each reconcile to the total. Of 808.572 seconds, 344.902 ran in the compiler context, 378.352 in the application context and 0.808 in DEMONS. The remaining time went to the interpreter and Director. [Command totals](results/workload/summary.jsonl) include time in those services while a command was active. The fifth command bucket covers logins, logouts and work without a pending command.

| Activity | Approximate Edinburgh CPU seconds from Table 6 | Measured virtual seconds | Difference |
|---|---:|---:|---:|
| Editing | 244.8 | 7.773 | 237.027 |
| Compilation | 734.4 | 358.356 | 376.044 |
| Program execution | 1,866.6 | 402.549 | 1,464.051 |
| Other commands | 214.2 | 38.839 | 175.361 |

After allowing for 1.055 seconds outside the four classes, the [shortfall](results/workload/comparison.json) is 2,251.428 seconds. Execution accounts for 65.0% of it using Table 6, or 64.2% using the report's rounded 6.6 seconds per run. The short editing transactions replace a file with eleven lines and the enquiries alternate between SPACE and FLIST. Neither exercises the range of editing and file operations described in Report 7.

Mean elapsed times including output were 102.16 seconds for edits, 25.66 for compilations and 133.01 for executions. Edinburgh reported 210, 67 and 158 respectively. The ten-character-per-second output delay brings RUN closer in elapsed time even though it consumed only 1.438 virtual seconds on average. [Report 4's busy interactive and overnight observations](APRIL.md) describe different loads. In particular the 85% overnight figure is inappropriate for this interactive trial.

## Reproducing the tests

Start in the project root with the [afternoon prerequisites](AFTERNOON.md#repeating-the-experiment). The historical files are fetched separately. The nightly and browser installations are unchanged.

    mkdir -p build/boot55/bench
    curl -L --fail https://gtoal.com/imp-experiments-sparc/imp-tests/ack.lis -o build/boot55/ack.lis
    python3 archive/boot55/erte-audit.py --fetch > build/boot55/bench/erte.jsonl
    cmp build/boot55/bench/erte.jsonl archive/boot55/results/workload/erte.jsonl
    node archive/boot55/build.mjs --withdrawal
    node archive/boot55/build.mjs --extra
    node archive/boot55/build.mjs --executives
    node archive/boot55/compile-cost.mjs
    node archive/boot55/compile-cost.mjs --skimp
    node archive/boot55/erte-sqrt.mjs
    node archive/boot55/erte-statistics.mjs
    node archive/boot55/strobe-test.mjs
    node archive/boot55/checkpoint-test.mjs build/boot55/extra/system.bin
    node archive/boot55/executive-cost.mjs
    node archive/boot55/afternoon.mjs --withdrawal --recursive > build/boot55/bench/replay.json
    node archive/boot55/afternoon-check.mjs build/boot55/bench/replay.json
    cmp build/boot55/bench/replay.json archive/boot55/results/workload/recursive.json

The following checks read the saved records. They do not need network access or SIMH.

    node archive/boot55/movement-audit.mjs
    node archive/boot55/timing-audit.mjs
    node archive/boot55/afternoon-check.mjs archive/boot55/results/workload/recursive.json
    node archive/boot55/workload-check.mjs
