# How a process moves through the System 4 storage hierarchy

Edinburgh called disc **Immediate Storage** and drum **Active Storage**. A page can have a site on both and a frame in core. On short sleep a process can lose all its core frames, keep its drum sites and leave the disc copy out of date. Only after changed pages have reached disc can FROMACTIVE tell CONFIRM that delivery has been recorded.

[The IMP reconstruction](docs/residencys.txt) makes the allocation, queue and transfer decisions in unpaged P2. [The test driver](src/residency.ts) loads the compiled program and presents events and device completions. It uses the emulator’s channel model and a reserved 4 KiB buffer for drum-to-disc and disc-to-drum copies. This is a separate configuration from the interactive terminal’s page cache. Calling `wake` starts a storage request. The resulting Run Q is available to the caller. This experiment does not execute the queued user process.

Run `npm run build` followed by `node --test residency-tests.mjs`. [The tests](residency-tests.mjs) compile the guest code with IMP 9/18, compare actual page bytes across movement and check the order of requests and confirmations.

## Decisions from the 1969 specification

| Evidence | Executed rule | Boundary |
|---|---|---|
| [E6.3 WAKE, p. 149][wake] | A sleeping process with its required active pages goes directly to Core Priority. Otherwise it joins Active Priority. | One queue state and an arrival sequence represent list membership. |
| [E8.1–2, pp. 156–159][give] | Held Up precedes Core Priority. COREGIVE waits for available core to **exceed** the requirement. TOCORE waits for the last page before Run Q entry. | Required core is the missing working set in this profile. The COREALLOT sheet on [p. 169][allot] contains only a heading. |
| [E8.3, pp. 160–162][fault] | Faults check the claim, extend the required page sets, and distinguish short jobs from ordinary jobs when core is full. Short jobs surrender core. Ordinary jobs retain their frames on Held Up. | A range error represents a Director notification. Images have assigned disc sites, without the free storage replenishment protocol. |
| [E8.4–6, pp. 163–168][take] and [E9.5, pp. 183–184][mem] | Sampling updates history before masking. Core and active working sets may age at different rates. Dirty core pages go to drum before release. | A single reference history feeds two masks. The host supplies reference and change indications and the strobe event. |
| [E9.1–2, pp. 172–175][active] | ACTIVEGIVE stops when required space exceeds available space, allowing an exact fit here. TOACTIVE completes the group before the process can enter Core Priority. | The two exact-fit decisions follow the different wording on pp. 157 and 173. A process needing exactly all core may wait indefinitely under this reading. |
| [E9.3–4, pp. 176–182][move] | Short sleep keeps active storage. Unwanted drum pages trigger a copy and reduction. Long sleep releases all sites. Dirty pages complete before the confirmation callback. An awake process withdrawn from drum re-enters Active Priority. | The caller selects withdrawal or short sleep. No guessed residence-time or congestion threshold is built into the guest. |

The implementation supports eight processes with up to 62 private pages each. Each process has a flat table of pages in one working set. The actual system used multiple blocks, shared pages and transfer waiters. The local physical addresses, first-free site scans, priority ordering within the 1969 queues, idle requirement of 32767 and callback entry points are reconstruction choices. The two masks default to eight and sixteen samples. The guest serialises transfers and does not overlap device activity with other jobs. A failed transfer stops the experiment. Neither RDU requests nor hardware error recovery are modelled here.

## The later category table

Whitfield and Wight describe a changed system in their November 1973 paper, reissued as EMAS Report 1 in April 1974. Their [account on printed p. 344][report] says the earlier drum working-set preload and pruning policy had been removed. The two configurations are kept separate.

With `table4: true` the loader supplies [Tables 4 and 5][categories] to P2. Ordinary jobs start in category 1. Demons start in category 2. The guest checks the full core allowance before admission, preloads the working set, preserves the master page at index zero and takes the following transitions.

| Event | Column | Effect |
|---|---|---|
| Core allowance exceeded | NCY1 | Keep the master as the next preload set. The caller can retry the fault after readmission. |
| CPU residence expires | NCY2 | Select the time-expiry category. |
| Underuse reported at removal | NCY3 | Use the next smaller category where one exists. |
| Sleep | NCY4 | Select the sleep category before re-entry. |

The guest uses a 32-position wheel with 21, 8, 2 and 1 opportunities for the four priorities. The published frequencies determine the counts. The sequence within the wheel is local. [Printed pp. 341 and 343][maps] describe the master load, fault sources, queue admission and resource limits. This profile moves the master through drum and can fetch another page from disc directly into core. A drum site for that page is reserved before the first transfer and filled on departure from core. The profile retains the EMAP transfer interface and guest queue representation. It is a comparison with later evidence, without a claim to reproduce a complete release.

John Colin Adams later recorded [a different table for EMAS version 802](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=18) with 20 categories, five core queues and two run queues. The 1973 option uses the earlier 15 categories, four core priorities and one Run Q throughout.

The `category(id)` result reports the printed time allowances in milliseconds. The driver supplies `strobe`, `expire`, `underused` and `sleep` as explicit events. This avoids imposing a conversion between emulator instruction counts and elapsed CPU time. A 52-frame core pool accommodates the largest category. The physical machine model here has 768 KiB with a configurable pool of up to 176 frames after reservations, and permits up to 1,016 drum pages.

[wake]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=149
[give]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=156
[fault]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=160
[take]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=163
[allot]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=169
[active]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=172
[move]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=176
[mem]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=183
[categories]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-1-EMAS_The_Edinburgh_Multi_Access_System.pdf#page=9
[report]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-1-EMAS_The_Edinburgh_Multi_Access_System.pdf#page=5
[maps]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-1-EMAS_The_Edinburgh_Multi_Access_System.pdf#page=8
