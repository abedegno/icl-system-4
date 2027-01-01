# Six owners on the combined pack

[Observer](../../../verify-781a-load.mjs) · [Raw trials](results/load.jsonl) · [Historical denominators](EVIDENCE.md#e06-and-p06)

P01–P05. First record gives SHA-256 of the boot image and each newline-terminated source. Each cold run edits, cherishes, queues and logs out before measurement. The interval begins at Night, includes any backup and ends at quiescence before checking the objects. RUN must print 9 through 14 for the six variants. Output hashes include the command prompt. Two independent cold starts at each plain load gave identical records, zero observed variance. Other configurations have one observation each.

| Owners | Extra work | Model s | Jobs/s | Busy % | P1 % | Frames | Drum depth | Last dispatch in millions of steps |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | plain | 7.652 | 0.131 | 38.54 | 3.36 | 52 | 23 | 1.722 |
| 1 | METER | 8.679 | 0.115 | 38.39 | 3.03 | 52 | 29 | 1.942 |
| 2 | plain | 12.899 | 0.155 | 45.36 | 3.96 | 78 | 24 | 3.488 |
| 2 | METER | 14.382 | 0.139 | 43.17 | 3.60 | 78 | 30 | 3.706 |
| 3 | plain | 19.457 | 0.154 | 46.18 | 3.94 | 104 | 28 | 5.335 |
| 3 | METER | 20.679 | 0.145 | 45.37 | 3.74 | 104 | 31 | 5.577 |
| 4 | plain | 27.239 | 0.147 | 45.08 | 3.75 | 124 | 29 | 7.349 |
| 4 | METER | 28.997 | 0.138 | 44.88 | 3.54 | 129 | 35 | 7.768 |
| 5 | plain | 33.300 | 0.150 | 48.22 | 3.84 | 131 | 34 | 9.605 |
| 5 | METER | 34.972 | 0.143 | 47.88 | 3.67 | 140 | 35 | 10.013 |
| 6 | plain | 40.944 | 0.147 | 48.26 | 3.75 | 131 | 35 | 11.799 |
| 6 | weekly | 45.839 | 0.131 | 46.77 | 3.71 | 130 | 36 | 12.825 |
| 6 | STOP | 43.229 | 0.139 | 46.59 | 3.57 | 135 | 36 | 12.026 |

GUEST6 requests METER alongside one to five workers. With six queued it requests STOP at the boundary. Its job needs its own process back. The last row therefore tests handoff, with no seventh account. Of 223 candidate GUEST6 transfers, 34 belong to the interactive phase and 189 to the job. The observer checks the descriptor batch flag. Queue samples every 10,000 steps include the handoff. First/last dispatch and longest gaps use actual steps, so the last column excludes work after final dispatch. These timings do not measure response at a physical terminal.

For six plain jobs the guest ran 13,547,959 instructions before Night and 11,906,038 in the interval. Each owner follows 1 → 17 → 20, the two store-full transitions expected from the category table. The observer checks that sequence separately from reading the guest's own transition words. Per-owner peak held frames, queue samples and dispatch gaps are in the raw records. The aggregate peak at dispatch was 131 of 181 pageable frames.

## Closing the counters

* The drum clock already includes timed P1 instructions and waits. Subtract 1.534791 seconds of P1 from 22.72 to obtain 21.185209 seconds of wait. Add P2, P3 and P4 costs once (18.224053 seconds combined). Busy is one minus wait divided by that total. No additional sum of overlapping channel times. Supervisor instruction costs are estimated after execution and do not retime the drum queue. Synchronous disc service has no independent latency here.
* P04 and A03. Across all processes 321 synchronous disc reads, 432 drum reads and 546 dirty transfers give 1,299 candidate turns. The six jobs account for 1,053. The other 246 are outside those owners. Clean staging (461) and disc checkpoints (438) are excluded. The 432 reads plus 438 checkpoint fetches equal 689 demand and 181 prepage requests as classified by the device flag. The 546 dirty plus 461 clean writes equal 1,007. All timed requests completed on drum zero. No overflow or moves observed. Queue depth includes the active transfer. Shared compiler references incur no additional turn unless a transfer occurs. The shared frame list records references at dispatch, so it cannot count every cache hit.
* P06. The model's 48.26% busy and 3.75% P1 are far from the reported effectively 100% and 85%. These short, cold compilations include startup and drain. The separate February trace has 201 pageable frames. See the [source comparison](EVIDENCE.md#e06-and-p06) before interpreting the difference.
* P07. Weekly tape traffic added 56 charged turns and 34 channel interrupts. P3 time for all interrupts rose from 4.363 to 4.682 ms. Peak residency fell by one with the same 181 frames available. All six jobs reached output in 12,930,737 instructions. That bounds starvation only for this run.

## Accounting checks

The [meter trials](../../../781a-day-accounts-tests.mjs) check the 1972 20-minute boundary, delayed and reversed time, storage snapshots and the 56-record journal wrap. The 1976 printed example permits 167.23185 to 171.4236 pence assuming truncated minutes and the tested CPU precision. At the printed 6.15 seconds and 4,282 turns, 1,260 connection seconds round to 167p and 1,270 to 168p. The display cannot determine a unique rounding rule. [Independent arithmetic](tariff.mjs) uses 131,072 ticks per second. The guest uses integer millipence. Replay accepts a difference of at most two millipence per row.
