# System 4 reconstruction backlog

**Working-day milestone**  Run an Edinburgh working day on one 1 MiB 4/75. Start with a cold boot, accept terminal and reader work, process six owners’ submissions after logout, account for the work, take backups and prove that the morning operators can recover the files. Keep the machine running across the shift change. Record any part that still requires a host action.

**Resume**  Run `npm run backlog` at the repository root. Work down the ready list in file order. Each row has a stable ID, a state, prerequisites and an observable result. A section’s evidence links apply to all its rows. The checked-in file is the queue. The command only reads it.

## How to work through the queue

1. Continue the first active item, otherwise take the first ready item. Mark it `active`. Read its evidence and inspect the relevant test before changing behaviour. Record what observation would disprove the proposed reconstruction.
2. Prefer a dated listing or binary for the target machine, then contemporary manuals, reports and examples. Cite revision, page or routine and link to the artefact. Preserve the original bytes and record any transcription or patch separately. Label each claim **observed**, **documented**, **inferred**, **local choice** or **unknown**. A passing test establishes emulator behaviour only.
3. Keep 1969 EMAP, EMAS 729, the 781A reconstruction, later EMAS-A and the 2900 distinct. Carry forward an earlier or later convention only as a dated comparison until evidence connects it to the target. Retain conflicting evidence. Keep unverified alternatives out of the default boot path.
4. If blocked, change the state to `blocked` and add a dated note below with the missing evidence, sources already checked and a specific condition for reopening. Move straight to the next independent item. A bounded search can finish with a documented negative result. A dependent historical claim still needs its own evidence.
5. For each change run the narrowest reproducer, its failure case and the relevant regression suite. Record the result and remaining uncertainty in the linked notes or test, then mark the row `done` and link the proof. A failed comparison is useful evidence. Preserve it and investigate before changing the model.
6. Continue across rows and sections without waiting for another “proceed”. Stop for a genuine external dependency only when no independent work remains. Keep correspondence as drafts and publication separate. At each milestone report what ran together, what was reconstructed and what remains unproved.

## Starting point

The [six-owner installation](archive/781a/SIX-STREAMS.md) and [two-user system](archive/781a/README.md) are separate controls at `088494a`. The first runs six overlapping IMP compilations. The second has the special daytime process, tape executives and a guest rebuild path. Replaying these trials in succession would leave the integration question unanswered.

### 1. Make room for one installation

Read [the layout audit](archive/781a/INTEGRATION.md), [cold boot](archive/781a/COLD-BOOT.md), [processor evidence](PROCESSOR.md) and [the scheduler notes](archive/mps74/README.md). Keep both controls bootable and use disposable media for destructive trials.

| ID | State | Needs | Work and completion evidence |
|---|---|---|---|
| M01 | done | - | Identify the incompatible assumptions in the two current packs. [Layout audit](archive/781a/INTEGRATION.md) |
| M02 | done | M01 | Check selected P2 ranges in both packs and reproduce the two collisions in a naive expansion. [Layout tests](781a-layout-tests.mjs) |
| M03 | done | M02 | Trace processor number, account number and station separately through boot, SVC dispatch, retirement and the worker. Reassign a station without moving its owner’s files or counters. [Proof](781a-station-tests.mjs) |
| M04 | done | M03 | Allocate descriptors and private pages for the required roles within 1 MiB. Test the last slot, exhaustion, retirement and reuse with no stale register or storage key. [Proof](781a-day-tests.mjs) |
| M05 | done | M04 | Replace the fixed two-owner index assumptions in the Director and executive paths. Exercise the first and last account in both quadrants and reject cross-owner writes. [Proof](781a-day-tests.mjs) |
| M06 | done | M05 | Extend the index lock and wait queue. Interleave a writer, reader and backup request, then terminate a waiter. Prove the next claimant proceeds and no lock survives logout. [Proof](781a-day-tests.mjs) |
| M07 | done | M05 | Route six owners, DEMONS and the temporary reader process through one P2 scheduler. Show six distinct permanent objects and a reader job unable to create one. [Proof](781a-day-tests.mjs) |
| M08 | done | M06,M07 | Bring MANAGR, ENGINR and VOLUMES online without exchanging the RDU. Record process identities, peak frame use and two successful terminal commands during tape activity. [Proof](archive/781a/INTEGRATION.md) |
| M09 | done | M08 | Replace fragile text substitutions for the combined installation with explicit guest source boundaries. Fail the build on a missing or duplicate component. Compare the two control images byte for byte. [Proof](781a-day-build-tests.mjs) |
| M10 | done | M09 | Rebuild the combined pack through guest SYSGEN. Boot its replacement, run the compiler and verify the operator can revert after a deliberately failed link. [Proof](verify-781a-bootstrap.mjs) |

### 2. Establish the historical boundaries

Start with [the preservation searches](PRESERVATION.md), [Hayes references](729-COMMS-HISTORY.md), [the batch source audit](archive/781a/BATCH.md#archive-checks) and [the archive evidence table](archive/781a/ARCHIVE-EVIDENCE.md). Record archive, path, date, search terms, coverage and inaccessible material for each search. Revisit a completed search when a new accession or lead appears.

| ID | State | Needs | Work and completion evidence |
|---|---|---|---|
| E01 | done | - | Build a chronology of references to 781A, DEMONS, the Director and subsystem revisions. Distinguish measured installation dates from publication dates and planned changes. [Proof](archive/781a/day/EVIDENCE.md) |
| E02 | done | - | Trace the proposed Hayes paper through ERCC report lists, staff bibliographies and preprint catalogues. Compare with the completed journal search and identify any new holding or precise gap. [Proof](archive/781a/day/EVIDENCE.md) |
| E03 | done | - | Search 1973–75 user notices, price sheets and accounts examples for K, rate bands and CPU allowance. Publish a page-by-page comparison with the 1972 and 1976 scans. [Proof](archive/781a/day/EVIDENCE.md) |
| E04 | done | - | Locate job banners, accounting records and operator logs in the indexed holdings. Classify each by processor and date before extracting field widths or sample totals. [Proof](archive/781a/day/EVIDENCE.md) |
| E05 | done | E01 | Check contemporary operator material for the order of closing, draining, dumping and reopening. Separate instructions from observations of an actual shift. [Proof](archive/781a/day/EVIDENCE.md) |
| E06 | done | E01 | Trace the six-stream measurement to the exact passage, figure and cited workload. List the machine configuration, denominators and every missing input. [Proof](archive/781a/day/EVIDENCE.md) |
| E07 | done | E02,E04 | Recheck packed and mislabelled material for DEMONS, Job Reception and slow device routines. Identify candidates by entry points and call sites. Preserve rejected identifications. [Proof](archive/781a/day/EVIDENCE.md) |

### 3. Job reception and scheduling

Use [the October 1972 manual, scans 32–41](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=32), [Report 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt), [the 1976 guide, scans 119–121](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=119) and [existing reader tests](781a-batch-tests.mjs). Keep JCL and the later command file path distinct.

| ID | State | Needs | Work and completion evidence |
|---|---|---|---|
| J01 | done | - | Transcribe the worked JOB, EXEC and DD examples with card columns, blanks and terminators. Check against page images and preserve ambiguous characters. [Proof](archive/781a/day/CARDS.md) |
| J02 | done | J01 | Build a dated grammar table for the attested subset. Pair each accepted deck with one malformed variant and identify the first offending card. [Proof](archive/781a/day/CARDS.md) |
| J03 | done | J02 | Parse the documented job name, delivery and limits in guest IMP. A rejected deck must leave the queue and catalogue unchanged. [Proof](781a-day-reader-tests.mjs) |
| J04 | done | J03 | Resolve documented DD bindings for SYSIN, output, temporary objects and permanent files. Demonstrate correct lifetime and denial of unauthorised access. [Proof](781a-day-reader-tests.mjs) |
| J05 | blocked | J04 | Run the worked multi-step deck. Exercise a failed compilation before a run step and record the documented conditions for skipping subsequent steps. |
| J06 | done | J03 | Feed the same deck through cards, paper tape and the documented foreground submission path. Compare logical records after each medium’s conversion rules. [Proof](781a-day-reader-tests.mjs) |
| J07 | done | - | Complete the later guide’s multiple-file DETACH and DELETEJOB list cases. Test a missing middle file, queue exhaustion and a name belonging to another owner. [Proof](781a-day-accounts-tests.mjs) |
| J08 | done | M07,J04 | Select the owner or temporary process from required file access. Verify logout, reconnect, competing submissions and a job name resembling another user. [Proof](781a-day-reader-tests.mjs) |
| J09 | done | J08,E01 | Exercise queue ties, short jobs, LOW starvation, a busy owner and midnight transitions. Record which tie rules remain local choices. [Proof](781a-day-reader-tests.mjs) |
| J10 | done | J04,J06,J09 | Run an archived example alongside interactive compilations. Compare step order, file contents and listing with the source example and retain unexplained differences. [Proof](781a-day-reader-tests.mjs) |

### 4. Accounts and resource measurements

Read [the scanned formulas and current choices](archive/781a/SIX-STREAMS.md), [guest accounting](archive/781a/six/account.imp), [time sampling](archive/781a/six/sample.imp) and [the journal reader](docs/781a/accounts.js). A missing rate must stay unknown.

| ID | State | Needs | Work and completion evidence |
|---|---|---|---|
| A01 | done | - | Write independent arithmetic checks for both tariffs using fixed CPU ticks, turns, connection seconds and output counts. Include half-penny boundaries, LOW, zero and maximum supported limits. [Proof](781a-day-accounts-tests.mjs) |
| A02 | done | A01 | Reconcile the guide’s printed METER example with its rounded display inputs. Bound the possible charge before asserting an exact match. [Proof](781a-day-accounts-tests.mjs) |
| A03 | done | A01 | Reconcile charged turns against a trace of cold reads, shared hits, dirty evictions, drum staging and disc checkpoints. Report each disputed transfer separately. [Proof](verify-781a-load.mjs) |
| A04 | done | A01 | Test the 20-minute checkpoint immediately before, at and after a rate change, including suspended browser time and clock rollback. Expose any missed interval. [Proof](781a-day-accounts-tests.mjs) |
| A05 | done | A01 | Check PROJECT changes, STOP, failed jobs, repeated printing and card issue. Reconcile session totals with all journal entries and test wraparound beyond 56 records. [Proof](781a-day-accounts-tests.mjs) |
| A06 | done | M08,A05 | Compute page-days across all owners with an active writer, archive eviction and retrieval. Test a missed day and a repeated clock tick without charging a page twice. [Proof](781a-day-accounts-tests.mjs) |
| A07 | done | J08,A05 | Account for a temporary reader job at completion. Check that included spooling charges are not also posted as owner output. [Proof](781a-day-reader-tests.mjs) |
| A08 | done | E03,E04 | Trace any contemporary Supervisor allowance to an actual worked charge. If unsupported, keep raw user and Supervisor measurements separate and document the unresolved term. [Proof](archive/781a/day/EVIDENCE.md) |
| A09 | done | A03,A04,A06,A07,A08 | Reconcile one shift from raw counters to project, owner, spool and storage totals. Retain the dated tariff and precision used on every report. [Proof](verify-781a-shift.mjs) |

### 5. Performance and hardware fidelity

Compare [Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt) with [the reconstructed P2 scheduler](archive/mps74/scheduler.imp), [drum model](docs/781a/drums.js) and [six-owner test](781a-six-tests.mjs). Record divergences without tuning parameters to the published result.

| ID | State | Needs | Work and completion evidence |
|---|---|---|---|
| P01 | done | - | Produce a repeatable six-job workload with source hashes, instruction counts and identical output on two cold runs. Record the warm-up and measured intervals. [Proof](archive/781a/day/MEASUREMENTS.md) |
| P02 | done | P01 | Partition simulated elapsed time into virtual execution, Supervisor work and idle time. Prove the totals close and overlapping I/O is not counted twice. [Proof](archive/781a/day/MEASUREMENTS.md) |
| P03 | done | P02 | Trace category movements, queue waits, working sets and page pressure for each owner. Replay a short trace against an independently calculated transition sequence. [Proof](archive/781a/day/MEASUREMENTS.md) |
| P04 | done | P02 | Separate demand reads, prefetch, writes and overflow by drum and disc. Reconcile the requests with completions and bound queue depth. [Proof](archive/781a/day/MEASUREMENTS.md) |
| P05 | done | P03,P04 | Sweep one to six owners and repeat with an interactive user. Report throughput, latency, utilisation and variance without using host wall time as machine time. [Proof](archive/781a/day/MEASUREMENTS.md) |
| P06 | done | E06,P05 | Compare like-for-like counters with the published figures. Explain differences in workload or denominator and mark incomparable quantities explicitly. [Proof](archive/781a/day/MEASUREMENTS.md) |
| P07 | done | M08,P05 | Repeat on the combined installation under tape traffic. Account for lost frames, starvation, extra page turns and interrupt time. [Proof](archive/781a/day/MEASUREMENTS.md) |

### 6. Operations, recovery and the complete working day

Use [online backup](archive/781a/ONLINE-BACKUP.md), [VOLUMES](archive/781a/VOLUMES.md), [recovery](archive/781a/RECOVERY.md), [system generation](archive/781a/GENERATION.md) and [the PDP-11 trial](SDVS.md). Inject faults only on fresh copies of test media. Retain the pre-failure image.

| ID | State | Needs | Work and completion evidence |
|---|---|---|---|
| R01 | done | - | Map when the guest checkpoints a change and when the browser persists it. Demonstrate the difference between a processor stop, a failed write and closing the tab. [Proof](archive/781a/day/RESTART.md) |
| R02 | done | R01 | Interrupt submission, dispatch, object replacement, completion and output release. Tabulate lost, repeated and partial work after each IPL. [Proof](archive/781a/day/RESTART.md) |
| R03 | done | R01 | Fail tape mounts, interrupt a chapter and supply the wrong reel. Verify the last good copy remains readable and unrelated owners continue. [Proof](archive/781a/day/RESTART.md) |
| R04 | done | R02,A05 | Interrupt a charge between computation, journal write and output acknowledgement. Detect duplicate or missing entries against the saved input and mark uncertain cases. [Proof](archive/781a/day/RESTART.md) |
| R05 | done | M08,R03 | Restore six owners from weekly and incremental media after a simulated disc failure. Compare file bytes, permissions, catalogue entries and the state of skipped writers. [Proof](archive/781a/day/RESTART.md) |
| R06 | done | M08 | Run the external PDP-11 punch with concurrent owner and tape work. Disconnect during a block and compare the output byte for byte after recovery. [Proof](archive/781a/day/RESTART.md) |
| R07 | done | E05,R02,R03 | Write the operator restart procedure and replay it on copied media. Identify exactly which actions require judgement or are local safeguards. [Proof](archive/781a/day/RESTART.md) |
| D01 | done | E05,M08 | Implement evidenced shift controls in the guest. Verify that a rate change alone cannot silently terminate an interactive owner. [Proof](archive/781a/day/README.md) |
| D02 | done | D01,J10 | Drive a complete day with a deterministic clock, two terminals, a reader job and six owners. Record machine identity and verify there is no pack change at night. [Proof](archive/781a/day/README.md) |
| D03 | done | D02,A09,R05 | Add weekly and incremental runs to the shift. Reconcile the overnight journal and compare the next morning’s objects with a separate restored copy. [Proof](archive/781a/day/README.md) |
| D04 | done | D03,R04,R07 | Repeat with a mid-shift failure. Compare the surviving queue, owner files and charges with the uninterrupted control. Record any ambiguous restart decisions. [Proof](archive/781a/day/README.md) |
| D05 | done | M10,D04,P07 | Repeat after guest generation and a blank-disc restore. Block fallback reads of packaged media and prove the recovered machine can start the next shift. [Proof](archive/781a/day/README.md) |
| D06 | done | D05,P06,R06 | Publishable evidence bundle. Include transcripts, configurations, hashes, raw counters, deviations and a one-command local replay. Test the browser path independently. [Proof](archive/781a/day/README.md) |

### 7. Independent preservation work

These items remain available when operational work is waiting on evidence. Keep recovered source separate from any compatibility implementation.

| ID | State | Needs | Work and completion evidence |
|---|---|---|---|
| H01 | done | - | Reconcile [the EMAP index](EMAP-INDEX.md) with the current 1969 tests. Flag any documented unit whose behaviour is still supplied by the host. [Proof](archive/781a/day/PRESERVATION.md) |
| H02 | done | - | Revisit [729 service evidence](729-SERVICES.md) and [Director notes](729-DIRECTOR.md). Trace one unresolved interface from call site to completion without borrowing 781A assignments. [Proof](archive/781a/day/PRESERVATION.md) |
| H03 | done | - | Compare [the 4/75 processor notes](PROCESSOR.md) against instruction and interrupt fixtures. List untested ICL cases and isolate RCA-only assumptions. [Proof](archive/781a/day/PRESERVATION.md) |
| H04 | done | - | Reconcile [the missing base files](ERCC06.md) with [subsystem binaries](SUBSYSTEM-BINARIES.md). Catalogue addresses, entry names and provenance for any candidate match. [Proof](archive/781a/day/PRESERVATION.md) |
| H05 | done | - | Audit [the IMPI 8.5 library](IMPI85-LIBRARY.md) by routine. Record source, revision and every compatibility substitute remaining in the running image. [Proof](archive/781a/day/PRESERVATION.md) |
| H06 | done | - | Trace [the communications hardware](SDVS.md) from the archived driver to each reconstructed adapter. Identify which original wire formats could be tested independently. [Proof](archive/781a/day/PRESERVATION.md) |

## Verification and handover

Run `npm run verify:781a` for pack and guest changes, `npm run verify:mps74` for scheduling and `node --test tape-tests.mjs` for tape changes. Use `node verify-781a-bootstrap.mjs` for generation and recovery. For browser work serve `docs/` on localhost port 8719, then run the affected `verify-781a-*.mjs` scripts with Chrome and playwright-core. Preserve both existing disc namespaces and test restores in a fresh browser context.

For each milestone, record the tested revision, commands, result, unresolved differences and next ID here. Link the detailed evidence rather than copying long logs into this file. If an item expands, give its independent tests new IDs and change the dependencies of its successors. Run `npm run backlog` again to check the queue.

### 1 January 2027 · Initial controls

At `088494a`, the baseline passed 52 guest tests, 15 scheduler tests and nine tape tests using the three commands above. The two additional [layout tests](781a-layout-tests.mjs) passed separately with `node --test 781a-layout-tests.mjs` and now form part of `verify:781a`. M01 and M02 found overlapping generation and tape control addresses in a hypothetical expanded pack. Both existing packs remain unchanged. Resume with **M03** and the [station reassignment experiment](archive/781a/INTEGRATION.md#next-experiment).

### 1 January 2027 · Combined installation on 088494a plus local changes

[Working day and replay](archive/781a/day/README.md). The control and generated RDU B shifts ran with both stations, reader work, six owners and weekly and incremental media. The local suites passed 56 guest, 15 scheduler, nine tape, 22 day and 240 cross-system tests. The browser and external station passed separately. See [restart limits](archive/781a/day/RESTART.md) before repeating a job.

**J05 blocked.** The [October 1972 refer-back fragment](archive/781a/day/CARDS.md) on printed p.36 omits JOB and needs FORTE, ERCC06.IMPR and ERCC06.FPROG. The [catalogue and 283 verified payloads](archive/781a/day/EVIDENCE.md#e07) yielded no matching set. Reopen with an authenticated 4/75 FORTE and the two inputs or an equivalent original distribution containing them. The separate IMP and conditional SIMRUN experiment skips execution after RC 8. It cannot establish the outcome of the original mixed-language example.

**J10 dependency correction.** Printed p.37 supplies a separate FILE example. J04, J06 and J09 suffice to run it with two simultaneous compilations. Its data and local account substitutions are recorded in the card notes. No original output listing was available. J05 remains open independently.
