# One operating day on the reconstructed 4/75

The trial keeps two terminals, six owners, a reader, DEMONS, MANAGR, ENGINR and VOLUMES on one 1 MiB machine. These are eleven process slots. The terminals bind to owners. The working day is a scripted experiment using contemporary descriptions and the recovered IMP compiler. We do not have Edinburgh's complete 781A system disc.

[Layout and guest boundaries](../INTEGRATION.md) · [Dated sources](EVIDENCE.md) · [Cards](CARDS.md) · [Performance](MEASUREMENTS.md) · [Restart procedure](RESTART.md) · [Other systems](PRESERVATION.md)

## Replay

From a built checkout with Node 22 and project dependencies installed, run `npm run replay:day`. This rebuilds the pack, runs the day tests and control shift, sweeps the load, generates a replacement and repeats the shift from a blank-disc restore. Allow several minutes. It uses disposable media. The browser and external PDP-11 trials are separate. The [raw load file](results/load.jsonl) begins with the image and six input hashes. The expected day.bin SHA-256 is `02871f3880c3073528d26c33aa209b6ae0e1528bfda5dbe86787827dd8a04e6f`. The input deck includes source text. The old comment in unit.imp line 7 describes an earlier allocation. The actual span is 300–348 with one directory page, four reader and eight owner extents of four pages each.

Serve docs on localhost port 8719. Open [1976 rates](http://localhost:8719/781a-ipl.html?day&six=1976) or [1972 rates](http://localhost:8719/781a-ipl.html?day&six=1972). Sign on as GUEST1 and GUEST4 with DEMO. Each rate has separate local storage, also separate from the earlier packs. With Chrome and playwright-core available, run `node verify-781a-six.mjs --day` and `node verify-781a-crash.mjs`. Tested six completions, four simultaneous IMP entry references at peak, separate discs, stale revision rejection and a reload after tab loss. The full generation and comparison below ran under Node.

## D01–D03 · [Control transcript and journal](results/shift.txt)

The [driver](../../../verify-781a-shift.mjs) supplies a deterministic clock, station input, operator requests, mounts, copies and failure cuts. The guest applies Day and Night, decides eligibility and executes the work. The [boundary test](../../../781a-day-reader-tests.mjs) retains both signed-on owners at 17, 18, 23, 00, 08 and 10. No evidence establishes an automatic mass logout. The test date is 5 March 1974 UTC. Applying the August 1976 tariff is a deliberate comparison. No matching 1974 rate sheet was found.

At 10:00 three pairs of owners start in succession at ten-minute intervals. Each queues IMP and RUN for project A9. The disposable reader prints 73. Each pair takes a weekly copy and signs off explicitly. At 21:00 the same CPU and RDU process all six jobs. The script verifies the original RDU reference and SHA-256 across the transition. The morning operators run objects 1 through 6, cherish them and take incrementals. At 09:00 on 6 March the storage tick runs. A separate restoration compares twelve file pages plus selected index fields, then runs objects 1 and 6 together.

A09. The JSON record contains the original rows, with totals keyed by kind/owner/project. Integer millipence using the [comparison formula](tariff.mjs).

| Charge | Control | Generated |
|---|---:|---:|
| Compute without project, including sessions | 293155 | 1003570 |
| A9 compute | 17238 | 17238 |
| A9 output | 414 | 414 |
| Storage | 12420 | 12420 |
| Reader including output | 2477 | 2477 |
| Total | 325704 | 1036119 |

The generated system carries earlier generation sessions. Never invoice the difference as a charge for running these six jobs. The control's 19,087 millipence for serial-bearing compute includes 1,849 without a project and 17,238 for A9.

## D04–D06 · [Generated transcript and journal](results/rebuilt.txt)

The first sampled owner compilation triggers a copy of the live disc. Cold restart on the interrupted control leaves six outputs with RC 12 and eleven journal entries. Replaying instead from the pre-night copy reproduces the queue, objects and job identities. The cold run charges 19,031 millipence for serial-bearing compute, 56 less than continuous execution. Preserve both measurements. [Cuts at individual writes](RESTART.md) explain why automatic repetition risks duplicate effects.

[Generation](../../../verify-781a-bootstrap.mjs) removes the seed compiler and BCI pages on disposable media, checks the recovery reel and checkpoint against all 454 restored pages and the RDU, then starts the same shift. The [shift observer](../../../verify-781a-shift.mjs) rejects reads of the original packaged pages on generated boots. The replacement reads 93000 and 90000 and reports RDU B. The host still presents the boot media and drives recovery. No operator transcript from Edinburgh establishes this sequence.
