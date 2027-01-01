# Edinburgh compilers and the 4/75

**Edinburgh's 1978 ALGOL 60(J) compiler runs on the emulated System 4/75. It generates code for the ICL 2900.** This is the clearest distinction between the machine on which the compiler can run and the machine for which it compiles.

The [100-item audit](BACKLOG.md) records 90 completed investigations and ten historical questions still open. Some results repeat existing trials to check the boundaries of the installations. These are counts of tasks, not a percentage of EMAS recovered. None of the experiments changes the emulated hardware defaults or merges installations.

## ALGOL

[ERCC07.JALG01S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/jalg01s.txt) has a release 1.1 amendment heading. Its running banner still says release 1.0 dated 28 August 1978. Its own grammar comes from JALGPS01 via PSPROG2S on 30 December 1977. The 2960 comments and instruction definitions identify the target.

IMP 9/18 compiled the archived bytes unchanged into 82,776 bytes of System 4 instructions, counting 5,604 statements. In the [trial](jalg.mjs) the emulated processor runs the resulting compiler, including its scanner, analysis, diagnostics and code generation. The small test input was

```
'BEGIN' 'INTEGER' I; I:=2+3; 'END';
```

The [listing and record trace](results/jalg.txt) show four statements analysed, five compiled and a warning about unused I. Five type 1 transfers include a four-byte patch at offset 420. Applying writes in order covers every byte of the 472-byte code section. The summary adds 72 bytes of GLA and 56 of diagnostics. Changing 3 to 4 changes just byte 411 (zero based) from 5 to 6. Dropping the expression produces status 8 at statement 3 and only the opening LPUT request.

These are unlinked sections. S#GO is an entry. References include S#NDIAG, ICL9CEAUXST, S#SIGNAL and S#STOP. The experiment does not execute 2900 code. It uses the standalone IMP loader and MINPERM resolution routines, the project's signed INT from POP-2 support, a clean input file via COMREG(46), scratch file via COMREG(14), free format with source listing suppressed, and a local listing adapter for IOCP. SIM2 and NCODE are stop points. The two local IMP services record LPUT transfers and advance a synthetic clock so the compiler can divide by elapsed time. The reported timings are discarded. The raw trial records in build/continuity/jalg3.json and jalg4.json preserve the transfer arguments and selected payloads for these tests. They are not a distribution format.

### Benchmark cards

All [33 ERCC07.ALGOLBM members](results/corpus.tsv) returned status 8 without a closing type 7 request. The driver supplied the source between //ALGOL and the next control record, without translating the surrounding job options. The first diagnostic was fault 16 for 12 decks and fault 19 for 21. Three had just one fault. Their OUTPUT(T) conflicts with the stream and value parameters documented in JALG01S at line 5930. Only the following diagnostic copies supply OUTPUT(1,T). The stream number is an experimental choice.

| Member | Statements compiled | Code bytes | Total bytes |
|---|---:|---:|---:|
| ALG13 | 45 | 1,488 | 1,720 |
| ALG14 | 24 | 1,000 | 1,264 |
| ALG15 | 24 | 1,144 | 1,384 |

These runs retain the timing routines. The earlier [PALGCONS experiments](../fidelity/FOLLOWUP.md) used a different route through IMP and edited the timed kernels to execute them.

### OLDPS

The [IMPALGS generator](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/impalgs_oldps.txt) takes 216 IMP statements. [TRIMP](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/trimp_oldps.txt) stores and prints a shared header earlier and changes blank lines. Both run under the separate late subsystem. Both produce identical numeric dictionaries for each input, including the same unused NAMELIST warning. The [1977 catalogue entry](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/s4algps.txt) yields 257 literal bytes. The [later entry](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/s4algps.txt) yields 253. Both yield 713 symbols and SS 1929. Only the second matches every value in the tables dated 29 August 1985 in [ALG00S](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/alg00s.txt) and ALG01S.

The [isolated parser](parser.mjs) takes lines 855–1174 of ALG00S, including COMPARE, PNAME and CONST. It uses the later generated tables, marks keywords on the host and removes spaces. The driver adapts loop syntax, assignment widths, Boolean branches, constants and precision, supplies a small name table and writes two- and four-byte analysis values. Unsupported calls stop with a numbered guard. The [trace](results/parser.txt) records hit, input position, furthest position, record cursor, nesting level, statement number and guard. It checks record lengths and alternatives. Both array spellings agree byte for byte. Failed matching rewinds the input pointer but can leave earlier backpatches. A real literal trips guard 7. This experiment is independent of JALG01S. None of these dates or successful compilations establishes a native March 1974 compiler.

## FORTRAN

[Report 1, table 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt) lists FORTE with 7,749 statements, 0x10058 code bytes and 0x14D0 static bytes. [Report 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt) attributes FORTRAN IV to G. E. Millard, describes mixed IMP and FORTRAN traceback, and cites *The Edinburgh FORTRAN compiler and its environment*, SEAS XVI, Pisa, 1971, pp. 318–327. I could verify the citation only. Edinburgh deliberately used a subset of IBM job control.

[IBM scan 13](https://bitsavers.trailing-edge.com/pdf/ibm/360/fortran/C28-6603-2_OS_Basic_FORTRAN_IV_E_Programmers_Guide_1966_upd_196811.pdf#page=13) lists FORTEC, FORTECL, FORTELG and FORTECLG. [Scan 79](https://bitsavers.trailing-edge.com/pdf/ibm/360/fortran/C28-6603-2_OS_Basic_FORTRAN_IV_E_Programmers_Guide_1966_upd_196811.pdf#page=79) shows EXEC FORTEC. That corrects the previous reading. Repeating the [2900 extraction](../../BASEOBJECT.md) located 32 pages with 26 unplaced. The FORTE export and diagnostic agree on the name. Its partition address 0x110AE falls on a missing page. The [later wrapper](../fidelity/FOLLOWUP.md) explains the command but cannot supply the missing 4/75 implementation.

The [Burns fragment](../781a/day/CARDS.md) has no JOB card. The [reader trial](cards.mjs) pads to 80 columns. The guest rejects the fragment at JOB (1), then with a laboratory JOB at the labelled IMP step (2). Removing the label in a separate probe reaches the unsupported NEW,PASS DD (3). Another probe isolates EXEC FORTE (2). All six directories and the empty queue survive. These are the reconstruction's diagnostics.

## Drum

[Adams, 1977, figure 5.1, scan 187](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=187) shows four sector queues and two passes. The preceding page reports no position sensing and a measured mean initial latency of 10 ms. The thesis includes measurements on version 814. Its simulation separately draws the initial delay uniformly, prioritises demand reads over prepages over writes and omits priority between drums.

The [experiment](controller.mjs) transcribes the queues as XX+oo, +ooo, XX+++ and +oo. Taking the first two rows in sector order gives X+X+ then XoXo. Equal-priority FIFO, evenly spaced windows and waiting a full revolution for a missed slot are hypotheses. At the [two interpretations of 860 K bytes/s](../fidelity/FOLLOWUP.md) even a one-nanosecond change at the calculated limit can decide whether a track change fits. The model tests that boundary with a 50 µs command cost chosen for the test. It leaves the working-day selector unchanged. No observed gap justifies a measured switch cost.

## Disc

[Reports 2 and 4 disagree](../fidelity/FOLLOWUP.md) on 1,024 versus 1,023 cylinders. The [codec](disc.mjs) treats each as an explicit count. Each head holds five 2 KiB halves. A local presence mask distinguishes absent pages from zeroes. All 163,840 and 163,680 legal addresses respectively round-trip. File pages pass through this representation at remount. The RDU is copied separately. This does not emulate physical track headers or live DMA.

A quadrant of 40,960 pages needs 5,120 bytes for one allocation bit per page. Its name area can begin at byte 1,024 of the second page. The [builder](../781a/cold/build.mjs) repeats the three metadata pages at offsets 0, 12,288 and 24,576 in each of two quadrants. Each index has local page numbers and reserves its first 720 pages. Treating them as one bitmap would alias owners and leave two additional name areas. The [trial](disc-tests.mjs) preserves that distinction.

## Supervisor

[Table 2](../../PRESERVATION.md) assigns paging to SPAM, communications to CEDRIC, parameters and operator controls to PART, disc, drum and loading to FAST, magnetic tape to TAPE and slow devices to SLOW. PERM is also resident. Director and DEMONS are paged. This earlier inventory guides comparisons. It supplies no 781A link map.

[Working-day P2](../781a/day/p2.imp) scans for a free site and frame. It rotates four 512-byte reference maps, clearing the next one on admission. Retention uses the union, or the newest map combined with the intersection of the other three, or drops everything depending on the mode. Preloading alone sets no new reference. The [cost map](../fidelity/results/locations.tsv) identifies a hot site scan at 7020. The [accounting check](results/controller.txt) reconciles owner totals to P1 independently of P2. These local costs cannot be assigned to named original modules. At fixed work the highest P1 share of busy time is 80.87%. Removing idle and forced waits alone cannot reach 85%.

The [station run](results/station.txt) checks byte identity across retries and the final punch file. It uses a test peer. An RX02 directory works independently. [Node 6](../sdvs/NODE6.md) distinguishes link receipt from job completion. The later 2970 line and the laboratory channel supply no missing CEDRIC service definition or original SLOW connection.

## Applications

Serve docs on loopback. The installations below use different file, runtime and stream conventions. Running them all during an audit does not establish a common historical system.

| Launch | Verification on a built checkout | What depends on the reconstruction |
|---|---|---|
| [POP-2](../../docs/edinburgh.html) | node --test edinburgh-tests.mjs | POP2V11S runs in the paged login using reconstructed POPSET11 and runtime services. |
| [SKIMP](../../docs/skimp.html) and [Mk II](../../docs/skimp-mk2.html) | node --test skimp-tests.mjs skimp-*-tests.mjs | Mk I needs the reconstructed symbol stream. The original Mk II listing runs under the later SKIMPAI. |
| [ECCE in the LAYOUT terminal](../../docs/layout.html) | node --test listing-tests.mjs and node verify-iocp78.mjs | Late resident IOCP and the local Director interface handle editing, stream selection and file persistence. |
| [LAYOUT](../../docs/layout.html) | Browser case layout | Seven manual pages and 84 guide pages. PDF rendering is a browser facility. |
| [DCAP](../../docs/dcap-terminal.html) | Browser case dcap | Guest punch bytes drive the local strip display. This does not identify a physical punch. |
| [Shared libraries](../../verify-bcis-sharing.mjs) | npm run verify:bcis-libraries and npm run verify:bcis-sharing | The late BASEFILE trial exercises private data, shared commands and cross-owner cells. |

## Preservation

[media.mjs](media.mjs) admits only the packaged demonstration installation. [The manifest](results/media.json) records hashes, sizes and locations. p2, files, unit and base are the project’s Supervisor, Director, job and interpreter decks. asss, minperms and IMP 9/18 compare to the archived sources in docs. permrts is the extended local runtime. boot supplies the local IPL, magipls the magnetic loader deck, restore the recovery program and tapes the backup executives. The [builder](../781a/cold/build.mjs) shows exactly how they were prepared. Matching hashes identify this package only.

The clean disc has 227 sparse pages. Initialisation and DUMP add the queue header at 300 and twelve descriptor pages from 301 to 345. The reconstructed tape channel and local rescue envelope produce 33 bootstrap records including one mark and 295 dump records including two marks. The latter contain 240 file pages, 52 RDU pages and a final record. Recovery compares the complete dumped state before login. The [separate generation test](../fidelity/rebuild.mjs) deliberately removes bootstrap pages before recovery. Neither test claims surviving Edinburgh distribution reels.

### Two successive replacements

In the [working-day rebuild](results/bootstrap.txt) the guest generated the compiler at page 93000, then at 93032. Both times [the test](../../verify-781a-bootstrap.mjs) compared all 27 code pages and the data template with the seed, removed the old compiler, restarted on the replacement pack and ran two user compilations. After each generation it restored 465 pages to blank discs, booted again and repeated the compilations. This larger figure includes the active installation and its files. It is separate from the clean 292-page trial.

## Browser

[Operator controls](../../docs/781a-console.js) submit BUILD and CHANGE to the worker. The browser disables CHANGE before phase 6. Guest logic independently refuses an incomplete disc. Storage, cold reload and stale-writer checks belong to the browser. STATUS, REBUILD, CANCEL, LINKMAP and NOMAP also reach the local guest operator port. The [worker](../../docs/781a/cold-worker.js) packages RESCUE, connects the DUMP drive, initiates WEEKLY, DAILY and MIGRATE through adapters, and selects the archive copy for COPY. The trial checks a new mount with the system download denied. It also covers the 1972 and 1976 tariff installations on the working-day page.

Run `python3 archive/continuity/browser.py` with Chrome and playwright-core available to Node. The loopback server exposes docs only. Optional arguments select ipl, day, layout or dcap. Logs go to build/continuity. Missing HTTP resources other than favicon.ico fail the run. These four cases passed locally. No public deployment is required.

## Replay

Use Node 22 from the project root. The first check needs the packaged volumes only. The second also needs the [cached archive inputs](../fidelity/FOLLOWUP.md). The --fetch options retrieve missing historical files when needed. Omit them for offline use.

```sh
node archive/continuity/verify.mjs
node archive/dcap/algol.mjs --fetch
node archive/fidelity/grammar.mjs --fetch
node archive/dcap/algol.mjs --cached --oldps --fetch
node archive/dcap/algol.mjs --cached --oldps --impalgs --fetch
node archive/continuity/verify.mjs --archive
```

The extended check expects ERCC07.JALG01S and ERCC07.ALGOLBM at the paths in [sources.mjs](../dcap/sources.mjs). Running `node archive/continuity/jalg.mjs --fetch --corpus` first populates both from the hash-checked catalogue.

For the larger run use the [built working-day discs](../781a/day/README.md) and the build/781a/chain.bin produced by `npm run replay:fidelity`. The 303-test command below passed. The nine existing fidelity tests and three additional disc tests run separately.

```sh
npm run verify:fidelity
node --test --test-concurrency=2 test.mjs tape-tests.mjs mps74-tests.mjs 781a-*-tests.mjs 729-director-tests.mjs skimp-*-tests.mjs skimp-tests.mjs
node archive/fidelity/rebuild.mjs
node verify-781a-bootstrap.mjs --day
```

For the [station transcript](results/station.txt) use the [RX02 prerequisites](../sdvs/SUPERVISOR.md) and [DUP setup](../../SDVS.md). Repeat the supervisor run with --netboot, then run `npm run verify:dup`, `node archive/sdvs/node6.mjs build/toal78/dcap/DVDUPY` and `node archive/781a/pdp11.mjs --day --printer`. The station tests use local connections.
