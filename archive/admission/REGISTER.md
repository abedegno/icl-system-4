# System 4/75 admission programme

The eight work areas and their sizes were agreed in advance. The individual checks below record how that scope was tested. Run means executed against code or data, Review means the evidence was assessed, and Blocked identifies an unresolved result and its dependency. See [evidence and limits](ARCHIVE.md).

| ID | State | Investigation and evidence |
| --- | --- | --- |
| P01 | Review | [Reconcile the earlier resident section sizes with the 55-frame envelope](../figure7/layout.mjs) |
| P02 | Run | [Observe DEMONS mapping 30 port frames together on cold boot](results/ports.jsonl) |
| P03 | Run | [Track physical port references through EDIT, IMP and RUN](ports.mjs) |
| P04 | Review | [Trace how the six account mailboxes share data with DEMONS](../781a/day/unit.imp) |
| P05 | Run | [Fit 55 descriptors below the new table area and reject a 56th](pressure.mjs) |
| P06 | Run | [Bound the physical frame count at 201](pressure.mjs) |
| P07 | Run | [Allocate a private segment table from P2](maps.imp) |
| P08 | Run | [Set absent segments to a local zero row](build.mjs) |
| P09 | Run | [Allocate sparse 64-byte rows on fetch](build.mjs) |
| P10 | Run | [Load scratch 0 in guest Usercode and verify the active origin](../../docs/781a/admission.js) |
| P11 | Run | [Exercise the last page of segment 159](pressure.mjs) |
| P12 | Run | [Exhaust the 20 rows without changing an adjacent owner](pressure.mjs) |
| P13 | Run | [Reject both low and high invalid virtual pages](pressure.mjs) |
| P14 | Run | [Check reverse frame links at guest dispatch](../../docs/781a/admission.js) |
| P15 | Run | [Detect a deliberately damaged owner and stale page entry](pressure.mjs) |
| P16 | Run | [Fill all 201 physical frames with distinct ownership](results/pressure.txt) |
| P17 | Run | [Recover a dirty byte after withdrawal, writeback and DMA completion](pressure.mjs) |
| P18 | Run | [Rotate the four master histories twice](results/pressure.txt) |
| P19 | Review | [Read free and unallocated store independently from five Figure 6 points](results/figure6.jsonl) |
| P20 | Blocked | [Establish the original resident layout and reach 201 in the full installation without invented port placement](ARCHIVE.md) |
| M01 | Run | [Check CHOICE opportunities across five priorities](pressure.mjs) |
| M02 | Run | [Exercise the store grants of every printed category](results/pressure.txt) |
| M03 | Run | [Distinguish exact-fit and strictly larger available store](pressure.mjs) |
| M04 | Run | [Compare 176 and 201 under the same terminal demand](results/sweep.jsonl) |
| M05 | Run | [Suspend a partial nine-frame admission](pressure.mjs) |
| M06 | Run | [Complete that grant before the next waiting processor](pressure.mjs) |
| M07 | Run | [Permit a short job under an explicit free-store threshold](pressure.mjs) |
| M08 | Run | [Withhold it when the physical minimum binds](pressure.mjs) |
| M09 | Run | [Return a faulted processor before a normal contender](pressure.mjs) |
| M10 | Run | [Retain its table across slice expiry and rotate FIFO order](pressure.mjs) |
| M11 | Run | [Test the six-minute penalty](pressure.mjs) |
| M12 | Run | [Move to a larger category after exhausting a grant](pressure.mjs) |
| M13 | Run | [Reuse a vacated table for another processor](pressure.mjs) |
| M14 | Run | [Sample grants, actual pages, MPS and transfers every ten model seconds](figure6.mjs) |
| M15 | Blocked | [Identify the operational short-job predicate, low-priority cap and partial threshold](ARCHIVE.md) |
| B01 | Review | [Separate the April observation from the February and March scheduler evidence](ARCHIVE.md) |
| B02 | Run | [Allocate 136 distinct sessions across five groups of 27 or 28](replay.mjs) |
| B03 | Run | [Check the four command totals and overall 1,652](replay.mjs) |
| B04 | Run | [Preserve editing bins including the open tail](../../docs/781a/scripts.js) |
| B05 | Run | [Reproduce elapsed compilation counts](replay.mjs) |
| B06 | Run | [Distribute statement sizes independently of compile time](../../docs/781a/scripts.js) |
| B07 | Run | [Preserve elapsed execution counts](replay.mjs) |
| B08 | Run | [Pair CPU ranks with elapsed ranks and bound CPU by elapsed](replay.mjs) |
| B09 | Run | [Check input line and character totals implied by the averages](results/replay.jsonl) |
| B10 | Run | [Check corresponding output totals](results/replay.jsonl) |
| B11 | Run | [Balance session lengths inside the two-hour envelope](replay.mjs) |
| B12 | Run | [Check deterministic ordering and a changed seed](replay.mjs) |
| B13 | Run | [Deliver timed activity symbols to paged IMP programs](results/replay.jsonl) |
| B14 | Run | [Verify the count and positional sum for each session](../../docs/781a/admission.js) |
| B15 | Run | [Compile five independent sources with IMP 9/18](results/native.json) |
| B16 | Run | [Queue 25 native compilers on one machine](results/25.json) |
| B17 | Run | [Run all 25 resulting objects and compare the answers](native.mjs) |
| B18 | Run | [Exercise both ends of the reported 25–30 user range](results/sweep.jsonl) |
| B19 | Run | [Cross the 45–50 user interval and test the 55-user ceiling](results/sweep.jsonl) |
| B20 | Blocked | [Reproduce measured performance from the actual user files, scripts and original command sequence](ARCHIVE.md) |
| E01 | Review | [Distinguish the early PDP-11/45 driver from the later 11/40](ARCHIVE.md) |
| E02 | Review | [Separate 32 scripts from 136 observed sessions and later MAVIS runs](ARCHIVE.md) |
| E03 | Run | [Group 32 terminals in two tasks of 16](results/erte.jsonl) |
| E04 | Run | [Expand to three tasks and validate 48 independent routes](erte.mjs) |
| E05 | Run | [Delay input by the selected typing time](erte.mjs) |
| E06 | Run | [Gate further input on guest readiness and printing delay](erte.mjs) |
| E07 | Run | [Apply think time after output](erte.mjs) |
| E08 | Run | [Check cumulative per-terminal replies on three exchanges](erte.mjs) |
| E09 | Run | [Timestamp arrival, observation and printing boundaries](results/erte.jsonl) |
| E10 | Blocked | [Recover the early concentrator line handler and script deck for a byte-level trial](ARCHIVE.md) |
| T01 | Review | [Identify the vintage and units of C13](../figure7/ARCHIVE.md) |
| T02 | Run | [Separate genuine page turns from successful refills](../../docs/781a/admission.js) |
| T03 | Run | [Subtract the nominal hit cost from each new entry](sweep.mjs) |
| T04 | Run | [Exclude byte proxy hits from the incremental charge](../../docs/781a/admission.js) |
| T05 | Run | [Accumulate P2 and P3 cost independently of P1](results/sweep.jsonl) |
| T06 | Run | [Compare device advance with and without supervisor time](sweep.mjs) |
| T07 | Run | [Feed conditional translation time into the device clock](results/sweep.jsonl) |
| T08 | Run | [Hold P1 instruction counts and work constant across clock variants](sweep.mjs) |
| T09 | Run | [Measure the translation increment on 25 concurrent compilations](results/25.json) |
| T10 | Blocked | [Determine whether the measured instruction tariffs already include translation overlap](ARCHIVE.md) |
| F01 | Run | [Resolve sector ties by demand, prepage, write](sweep.mjs) |
| F02 | Run | [Fence conflicting frame reuse](../../docs/781a/admission.js) |
| F03 | Run | [Wait for a prior site write before checkpoint reads](../../docs/781a/admission.js) |
| F04 | Run | [Allow unrelated requests to survive a master transfer](results/sweep.jsonl) |
| F05 | Run | [Reconcile issued orders with completed transfers](../../docs/781a/admission.js) |
| F06 | Run | [Perturb initial phase without altering the program results](sweep.mjs) |
| F07 | Run | [Compile the reconstructed FAST chain builder into P2](fast.mjs) |
| F08 | Run | [Publish chains before allowing synchronous waits](fast.mjs) |
| F09 | Run | [Compare matched chain and selector trials with separate disc copies](results/fast.jsonl) |
| F10 | Blocked | [Recover the actual channel programs, migration interlocks and device phases](ARCHIVE.md) |
| R01 | Run | [Deduplicate the object and tape cache](results/search.json) |
| R02 | Run | [Test counted ASCII and EBCDIC linkage names](search.py) |
| R03 | Run | [Check alternative section widths, reversed pairs and offsets](search.py) |
| R04 | Run | [Look for the scheduler wheel and category prefix in binary form](search.py) |
| R05 | Review | [Classify the counted PART hit using adjacent diagnostic names](ARCHIVE.md) |
| R06 | Review | [Check the recovered S#READ and S#FRACPT records](ARCHIVE.md) |
| R07 | Blocked | [Recover the compiled-program PERM and numeric exits](ARCHIVE.md) |
| R08 | Blocked | [Locate a native FORTE object or source distribution](ARCHIVE.md) |
| R09 | Blocked | [Identify original SPAM, PART, CEDRIC and FAST executable sections](ARCHIVE.md) |
| R10 | Blocked | [Recover an installation map or equivalent contemporary system pack](ARCHIVE.md) |
| W01 | Run | [Load the isolated admission machine in a browser worker](../../docs/781a/worker-admission.js) |
| W02 | Run | [Verify browser compiler output against the native reference runs](browser.mjs) |
| W03 | Run | [Compare all five replay groups with command-line output](results/browser.txt) |
| W04 | Run | [Cancel a run, restart and verify the 55-terminal workload](browser.mjs) |
| W05 | Run | [Check viewport widths and browser errors](browser.mjs) |
