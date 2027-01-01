# System 4/75 compiler and operating system trials

The 4/75 ran a small ALGOL example by translating it to IMP. The original native ALGOL 60 and FORTRAN IV compilers are still missing. The compiler experiments use the standalone 4/75 loader. The two-terminal experiment uses a separate build of the reconstructed 781A day installation.

## 1. ALGOL 60

[PALGCONS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/palgcons.txt) is Edinburgh's converter. IMP 9/18 compiled its source unchanged. The [driver](runtime.mjs) loaded it with a separately compiled IMP library. The two 80-column cards contained

```
'BEGIN' 'INTEGER' I; I:=2+3; WRITE(I,1); 'END';
%STOP;
```

The guest read both cards, closed stream 25 and reached end of input. The [stream bytes](results/runtime.txt) match the [earlier experiment](../fidelity/results/palg.txt) exactly. The driver stripped the high bits for the compiler input and put the result between an outer %BEGIN and %ENDOFPROGRAM. IMP 9/18 compiled that programme to System 4 instructions. Running it printed 5. The wrapper and second compilation are explicit host steps.

The library uses [JIOCP01S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/jiocp01s.txt) lines 1985–1995 and 2026–2028 with routine returns, and [IROUT27S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/irout27s.txt) lines 463–465 and 1146–1166. The latter is a later witness. FROM STRING needed a string name parameter to match the address passed by this compiler. The value version reached SSERR 35. The [test devices](streams.imp) supply fixed records, output memory, COMREG and a signal recorder. The trial checks signal 140 and independently checks that closing stream 99 raises SSERR 24. No JavaScript call handler runs inside the converter loop.

Three further build decks narrow the search. [MAKEAL50](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/impalgs_makeal50.txt) and [MAKEAL51](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/impalgs_makeal51.txt) edit NRALG06S and switch QIN and QOUT. [MAKEAL60](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/impalgs_makeal60.txt) starts from NRALG08S and omits both edits. All three invoke IMP. None identifies a 4/75 code generator and runtime. The [surviving System 4 grammar](../continuity/README.md#algol) establishes a parser connection only.

## 2. FORTRAN IV

[Report 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt) identifies G. E. Millard and cites his 1971 Pisa paper. I could verify the citation only. IROUT27S credits the date and time routines for IMP and FORTE to an amendment on 17 February 1977. Its later edits and machine-specific MOVE prevent dating this whole file to the 4/75 installation.

Lines 1080–1114 compiled unchanged. An IMP caller invoked CPUTIM, CTIME and HDATE. With fixed test inputs and a byte copy for disjoint fields, the guest returned hexadecimal floating point 4211000000000000 (17), 08:09:10 and 05/03/74. This checks the fields independently of the unavailable FORTRAN caller. [FORTSYS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/fortsys.txt) contains later ICL compiler support.

The archive catalogue lists ERCS07.ALG301X on 12 December 1978 (UNKNOWN 1, end 143C0 hex) and ERCS07.FORTRAN1 on 22 March 1982 (TEXT, end 642C hex). The [public directory](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/) lists neither. The raw paths under os/emas/users, sm/EMAS and the catalogued accidental copy returned 404. Neither name establishes a target machine. A matching object, source listing or link map would resolve that question.

## 3. Supervisor and terminals

The [inventory](../../PRESERVATION.md) distinguishes SPAM paging, FAST storage, PART operator and parameter traffic and CEDRIC communications. Their original module interfaces remain unknown. The [trial](profile.mjs) keeps these functions in the existing reconstructed P2. Its addresses and service encodings are local.

Following [Rees, Report 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt), the [device](machine.mjs) deposits bytes and a count. [P2](scan.imp) scans the ring for LF, EM and ETX, preserves partial input, and wakes the reader for complete blocks. DEMONS consumes one login record at a time. The Director returns the complete extent to the [command interpreter](input.imp). A prompt of up to 15 characters appears only if there is no buffered input. ETX restarts are counted. Physical multiplexer interrupts and restart commands remain unverified.

## 4. Director

Virtual pages 47 and 48 map to RDU pages 50 and 48 for the Director. Slot 37 shares the extra code page. DEMONS retains its own page 47. These choices accommodate the larger trial within the existing media. The [guest rebuild](results/rebuild.txt) compared both instruction pages and the GLA on replacement RDU B with RDU A, booted B and ran separate IMP jobs for two users.

[Resize](resize.imp) tries in-place extension first and keeps the old extent allocated during a replacement search. A failed second reservation releases the first new reservation. The editor supplies the full replacement. General copy-and-zero extension, crash atomicity, arbitrary connection lists and the full 1,024-page range in Rees remain outside this two-section trial. [Tests](terminal-tests.mjs) check that denied and absent names give identical responses, a named reader can read, and revocation removes access. The existing index lock still serialises connections.

## 5. Hardware

[PS 4.10.70, pp. 3.1–3.2 and 6.23](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=38) describes four modules with independent even and odd halves, channel precedence and separate interrupt priority. The [store test](hardware-tests.mjs) enumerates eight half-modules for each of four requests, with two channels issued in reverse service order. All 4,096 cases agreed. Exactly 576 allowed four accesses. This tests grant decisions, leaving electrical cycle timing and actual Edinburgh wiring open.

[Adams, figure 5.1](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=187) gives two passes over four sector queues. The [experimental selector](selector.mjs) commits the chain before consulting rotational position. The first eight requests reproduce X+X+XoXo at six starting angles. Oldest device first, equal-priority FIFO and whole 5 ms transfer windows are hypotheses. Adams includes later systems. The default remains unchanged.

| Two simultaneous IMP jobs | Drum completions during terminal calls | Simulated clock at finish | Instructions |
|---|---:|---:|---:|
| Existing selector | 1,086 | 14.76 s | 5,829,646 |
| Two passes | 1,086 | 15.30 s | 5,830,437 |

Both printed 37 and 61. The 540 ms difference measures sensitivity to selection policy on this workload. It supplies no calibration against Edinburgh hardware.

## 6. Host services

The [gate inventory](results/gates.tsv) counts static BAL sites in both P2 decks. Stop 24 and PC return 2430 use other paths. Offset 2500 runs guest storage-key instructions. The [audit](audit.mjs) checks the cold dispatcher and rejects unclassified calls. [Archive completions](notice.imp) now travel through ordinary output 2320. The two-user test observes four output transfers and zero calls to the old 2380 adapter.

The host still provides IPL media, private backing pages and their release, DMA, drum and tape events, external time, station bytes, punch and operator input, and dispatch observation. The browser also handles persistence and media selection. The audit covers this cold machine's P2 boundary. Replacing the remaining software conventions faithfully needs the original controller orders, backing-store layout and Supervisor listings.

## Reproduce from the project root

```sh
node archive/native/runtime.mjs --fetch
node archive/781a/cold/build.mjs --native
node archive/native/audit.mjs
node --test archive/native/*tests.mjs
node archive/native/rebuild.mjs
node archive/781a/cold/build.mjs --day --check
```

[Source hashes](sources.mjs) and [ARCH4/75 hashes](../../arch475.tsv) check downloads. Omit --fetch once cached. The local pack is build/781a/native.bin. The final check requires an existing day build. [Test results](results/checks.txt) include the selector measurements in nanoseconds. The browser installation, EMAS 729 and the 1969 reconstruction retain their existing images.
