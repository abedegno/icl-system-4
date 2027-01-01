# Paging, channels and files on the System 4/75

This is a separate 1 MiB trial built from the reconstructed 781A day system. The 1969 reconstruction, EMAS 729, the day image and the [earlier native trial](../native/README.md) remain separate. The [inventory](../../PRESERVATION.md) gives historical module names. The new IMP routines reconstruct selected behaviours from reports. No original Supervisor module has been recovered.

## Run locally

From the repository root, with the same dependencies as the day build, run

```sh
node archive/781a/cold/build.mjs --rotating
node --test archive/rotating/*tests.mjs
node archive/rotating/live.mjs
node archive/rotating/measure.mjs
node archive/fidelity/profile.mjs --rotating short resident
node archive/native/rebuild.mjs --rotating --tracks
```

The last command creates a fresh directory under build/rotating. The tracks file is sparse, with a logical size of about 640 MiB. The guest generates its replacement RDU using the existing build tools on the system pack. [Tests](results/tests.txt) include the channel interrupt, index limits, concurrent connections and cold restart. The historical modules below describe responsibilities. The local [profile](profile.mjs) links their reconstructed behaviour into P2 and the paged components.

## Nine investigations

### 1. SPAM

[Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt) distinguishes core residency and active storage. P2 already uses a local core grant, a reference strobe, retained pages for prefetch and four cyclic use maps. This trial uses [bounded scans](../fidelity/bounds.mjs) and exposes all three active-store rules on a running machine. The local operator commands UNION, STRICT and EMPTY select the union of four periods, the latest period plus pages used in all three earlier periods, and the empty set. P2 still protects the running master page.

| Two simultaneous compiles | Demand reads | Prepage reads | Writes | Guest chain selections | Faults per user |
| --- | ---: | ---: | ---: | ---: | ---: |
| UNION | 412 | 270 | 529 | 92 | 135 |
| STRICT | 373 | 233 | 539 | 78 | 120 |
| EMPTY | 356 | 39 | 925 | 50 | 304 |

[Raw results](results/pressure.txt) give rule, instruction count, simulated nanoseconds, the four channel counts and both process fault counts. Counts cover IPL and the workload. A fault need not read the drum when a page comes from disc. The thresholds that switched rules in service remain unknown. The trial makes no automatic choice based on these three runs.

### 2. FAST

[Guest IMP](fast.imp) orders outstanding requests within each sector by demand read, prepage read and write. [Adams, fig. 5.1](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=187) supplies a later two-pass example. Choosing the device of the oldest waiting request and preserving arrival order within a class are experimental. The guest receives no angular positions. The [channel](machine.mjs) presents outstanding descriptors at physical 61000, accepts the guest's index vector and plays the committed chain against the modelled rotation. The overlap test exposed a race in which the device tried to start a chain while P2 was still constructing it. Publication now waits for the guest to clear the count.

The host still performs DMA, backing-page creation, transfer completion, waits and barriers. Disc requests remain synchronous. The original controller orders and the inter-device discipline are missing. The optional later two-pass policy cannot establish the exact 781A order.

### 3. CEDRIC

[Rees, console services](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt) describes cyclic 128-character areas and a scan to determine input extent. The [interrupt trial](guest-tests.mjs) deposits bytes for the second station while P1 is running the first, signals a processor channel interrupt, then checks the guest's ETX count and both replies. The normal terminal also accepts input at a P2 wait. The channel 2 entry, mailbox and station assignment are local. The original multiplexer, its precise wiring, transfer restart orders and asynchronous output completion are unresolved.

### 4. PART

[Report 1, pp. 336–337](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=9) describes MAIN-Q, service chains and 192 common records. [PART](part.imp) reserves the final two physical pages, reducing the pageable allowance from 181 to 179 frames. A 32-byte record has destination and source halfwords, a spare halfword, a link at byte 10 and 20 parameter bytes. [P2 dispatch](events.imp) uses it for station and operator requests. The test reproduces services 70, 31, 89 and 43 with repeat requests, inhibits 70, restores it and checks all 192 records return to the free list. Pool offsets, one-based links and service assignments are local. Paged service heads, the complete exchange table and historical high-priority dispatch still require evidence.

### 5. Director

[Rees, figures 2–4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=21) show a 128-byte header, 128 descriptors and 224 shared list cells. [The allocator](index.imp) stores one section directly. Longer files have a page-relative chain with one cell per section. Individual grants use four access bits and a 12-bit user number in the same pool. Byte 10 is reserved for general permission. [DEMONS](validate.imp) checks both chains on startup. A cyclic permission list fails before login.

Two BCI readers can connect simultaneously. The Director releases the index after recording the reader and reclaims it on disconnect. The test observes two live connections and a final count of zero. A writer holds the index exclusively. The channel still loads separate private copies of ordinary read-only data. This differs from sharing a physical instruction frame.

The [isolated IMP test](index-tests.mjs) runs the same allocator through 64 sections, rejects page 1,025, checks truncation and exercises rollback. The running subsystem maps two sections (32 pages). Larger files require a wider connection map, coordinated tape format and a compatible subsystem layout. The editor writes whole replacements. General in-place user extension, write sharing, arbitrary segment placement and a complete permissions command remain unverified. The six-account tape envelope encodes only the individual read grants supported by this BCI. Treat the trial's indexes and tapes as a separate format.

### 6. Storage

[Track-backed files](storage.mjs) use positioned reads and writes through the guest's transfer path. The [geometry](../continuity/disc.mjs) alternates cylinders and splits pages at track boundaries. Rees and Report 4 give different cylinder counts. Both 1,023 and 1,024 are accepted explicitly. The demo uses 1,024. The signature, presence bitmap and local RDU representation are reconstruction choices. Three 2 MiB drum payloads are retained for inspection on orderly close. A fresh IPL discards active mappings. Magnetic headers, address marks, physical error timing and power-failure semantics remain unknown.

### 7. Performance

| Workload | P1 | Other busy time | Waiting |
| --- | ---: | ---: | ---: |
| Six small compile-and-run jobs, control | 3.40% | 43.64% | 52.96% |
| Same jobs, overlapping clocks | 3.99% | 43.57% | 52.43% |
| Six precompiled two-million-iteration jobs, overlapping clocks | 68.72% | 13.36% | 17.92% |

[Measurements](results/performance.jsonl) use the [existing accounting method](../fidelity/README.md). [Report 7, table 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.ocr.txt) gives 50.90% user, 30.07% Supervisor and 19.01% idle in one 1974 session. Its table 6 separately includes editing, FORTRAN and other interactive commands. Six synthetic jobs cannot reproduce that mixture. The observed range shows how much the job mix matters. Matching the percentages by adjusting latencies would leave that discrepancy unresolved.

### 8. Archival recovery

The [annual report trail](ARCHIVE.md) identifies the System 4/50 distribution and the earlier J-level environment. Compiler objects, revision-matched Supervisor source, Director 714 and CEDRIC 703 remain missing.

### 9. Integration

[The live run](results/live.txt) puts both terminal users, DEMONS, MANAGR, ENGINR and a temporary reader process on one machine. The terminals run different IMP objects, the batch programme prints 89 and the two weekly reels restore the source and read grants to blank indexes. [Guest generation](results/rebuild.txt) verifies five build stages, compares the two Director instruction pages and GLA, and boots replacement RDU B. The [combined demonstration](demo.mjs) and its [transcript](results/demo.txt) show both saved objects running after a fresh processor boots the track-backed installation from RDU B.
