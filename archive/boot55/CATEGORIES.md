# Why does a station stay in category 17?

In the [two-hour reconstruction](AFTERNOON.md), a user usually compiles a program soon after logging in. The compiler needs more than 42 pages. This takes the user into category 17, which allows 52 pages. Short commands then leave the process asleep waiting for input. The sleep destination for 17 is 17. Reducing the number of pages in use can save drum traffic while leaving that sequence intact.

## Who starts in category 2?

[Whitfield and Wight, Report 1, Table 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=10) put DEMONS in category 2 and the other paged processes in 1. Their table has only 15 categories. Later, [Adams, pp. 10–13](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=17) reserves 2–4 for executive processes and illustrates the arrangement with EMAS 802.

For 781A there is an independent check. Follow every possible destination in [Report 4, Figure 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=18), ignoring zero. Then repeat using only the nonzero cells in the [781A movement print of 5 March 1974](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=22). Both give exactly the same division. From 1 one can reach 1 and 5–20. From 2 one can reach only 2–4. The print does not name the processes.

The [transcription](category-graph.mjs) records presence only because some counts are hard to read. [Comparing all 400 cells](results/categories/graph.json) gives 31 observed pairs outside the direct successors and seven permitted pairs absent from this sample. For instance, the print shows moves from 17 to 8 and 11. It has no entry from 1 to 14, the first move at every login in our control. An unobserved move may simply be rare. Extra moves require an explanation such as different settings or additional scheduling decisions. The scan does not tell us which.

The experimental DEMONS disc changes the initial category of that one process in the resident IMP Supervisor. The normal boot disc starts it in 1 and it has already reached 14 by the first prompt. Both use the same 20 rows and CHOICE sequence from Report 4. The start in 2 is an inference for 781A. Neither adjoining version supplies a complete 781A startup listing.

## Following one station

The [observer](category-trace.mjs) checks each change in the guest matrix against the process, previous category and reason saved by LEAVE. The [six traces](results/categories/trace.jsonl) include the commands, peak resident page count seen at dispatch, virtual nanoseconds, demand, prepage and write requests, and movements in the order process, from, to, reason. Logout resets the station to 1. The next login again reaches 14.

In the short test the compiled program prints 75. IMP reaches 49 pages and RUN reaches 51. With the DEMONS change alone, the following SPACE and FLIST each reach 52 and request 50 prepages. The previous code marked every departing resident page for preload except on core overrun.

[Adams, scan 23](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=23) describes recalculating the working set at removal. The withdrawal experiment carries the sampled use bit through OUT and asks for preload only when that bit is set, keeping the core overrun exception. The master page has its own fetch. SPACE now reaches 23 pages with 21 prepages and FLIST reaches 14 with 12. Both still finish in 17. This tests one interpretation of the recalculation. The exact 781A routine remains missing.

## Giving the compiled program more work

Each loop adds one to an integer and prints the final sum after the loop. Each test uses a fresh withdrawal disc. All three runs start in 17. The limit there is 0x40000 ticks, two seconds at 131,072 ticks per second. Times include the RUN command.

| Iterations | Virtual seconds | Category path during RUN |
|---:|---:|---|
| 500,000 | 1.403 | 17 → 17 |
| 1,000,000 | 2.773 | 17 → 14 → 14 |
| 2,000,000 | 5.513 | 17 → 14 → 11 → 8 → 5 → 6 → 10 → 8 |

The longest run exercises all four reasons. Four CPU expiries with room to shrink select NCY3. At 5 there is no smaller class, so CPU expiry selects NCY2. Core overflow in 6 selects NCY1 and sleep in 10 selects NCY4. The code follows Figure 3's column definitions. The [accompanying prose](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=20) lists the two CPU cases in the opposite order. [Adams, p. 83](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=102) specifically associates moving down on sleep with a later pure demand paging experiment. We retained NCY4 for sleep.

## Two-hour trials

All three 28-station runs completed 136 sessions, 1,652 commands and 383,012 output bytes. The [checked results](results/categories/summary.jsonl) use 7,200 model seconds including the quiet time at the end. Counts cover the measured period after source preparation.

| Disc | 2 → 2 | 17 → 17 | Demand requests | Prepage requests | Virtual CPU | Supervisor |
|---|---:|---:|---:|---:|---:|---:|
| [Control](results/april/observed.json) | 0 | 5,598 | 22,731 | 97,058 | 5.952% | 13.840% |
| [DEMONS in 2](results/categories/demons.json) | 301 | 5,598 | 22,872 | 97,778 | 5.952% | 13.809% |
| [Also sample use at withdrawal](results/categories/withdrawal.json) | 282 | 5,598 | 24,418 | 65,290 | 5.952% | 11.913% |

Comparing the two experimental discs, prepage requests fell 33.2% while demand requests rose by 1,546. Only one of the 400 transition counts changed, the number of times DEMONS returned to 2. Neither run reached 3 or 4. Our limited executive work gives the group 4.59% and 4.31% of outgoing moves. [Report 7, Table 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf#page=11) gives 17.2% across those categories. The table does not identify its percentages as outgoing or tie them to the April session.

Virtual CPU time remained near 429 seconds against the April observation of 3,060. The loop tests explain how sustained computation can change the category distribution. They cannot tell us how long the missing user programs ran individually. Recovering the original mix of computation and executive services would be more informative than tuning the successor rows to this sample.

## Repeating the comparison

Use the [afternoon setup](AFTERNOON.md#repeating-the-experiment) from the project root, including the April disc and SIMH. The single-station tests run without the PDP-11.

    node archive/boot55/build.mjs --april
    node archive/boot55/build.mjs --demons
    node archive/boot55/build.mjs --withdrawal
    node archive/boot55/category-graph.mjs
    node archive/boot55/category-trace.mjs
    node archive/boot55/checkpoint-test.mjs build/boot55/withdrawal/system.bin
    node archive/boot55/afternoon.mjs --demons > build/boot55/demons/result.json
    node archive/boot55/afternoon.mjs --withdrawal > build/boot55/withdrawal/result.json
    node archive/boot55/afternoon-check.mjs build/boot55/{demons,withdrawal}/result.json

The three checkpoint trials each wrote distinct values on 128 pages and read all 128 correctly in reverse order. A build without options reproduces the browser disc byte for byte. The experiments leave the EMAS 729 and late EMAS-A installations alone.
