# Evidence by installation

## R01–R10 · Files and provenance

On 1 January 2027 a fresh [catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt) matched SHA-256 657c4a894714b7aa5bae73b75d4ae408bc21c4f2c0b685d5bb2f37815470fc5d. There are 364 ARCH4/75 catalogue rows for 183 names. Duplicate directory entries are not independent copies. From the repository root, with the [audit cache](../../audit-arch475.py) populated, run `python3 -B audit-arch475.py --fidelity`. Use --fetch as well for an empty cache. The audit checks every extracted payload against [the manifest](../../arch475-payloads.tsv) before writing results.

[Members](members.tsv) · [Possible external providers and clients](symbols.tsv) · [Counts](results/search.txt)

* The 283 checked payloads comprise 110 wrapped members, 104 possible text transcriptions and 69 separate extracts. The additional pass looks for isolated names in Latin-1 and CP037, including a second reading with interspersed zeroes removed. A string in a binary, comment or listing does not identify a callable entry. The [source parser](../layout/content.py) handles only a subset of IMP declarations. Of 327 possible imports, 136 lack a corresponding export under those rules. It cannot resolve implicit PERM calls or eight-character aliases.
* The Supervisor mentions in MAGIPLS identify the loading context. POFF in ERCS07.FR is a frequent caller-side lead. The references to FINDFILE in AI2LOG72 lead to [its own integer function](../../docs/ecmi05/ai2log72.txt#L2033). BASES in ARTHMANS concerns arithmetic. Neither that hit nor the MANAGR references in SINT identify an executive body. The [earlier service search](../781a/day/EVIDENCE.md#e07) found printer calls but no matching job reception pair.
* LOAD, SIGNAL, MDIAG, ISOCARD and CLOSESTREAM are examples without providers in the index. The [2900 entries](../781a/day/PRESERVATION.md#h04--later-binary-witnesses) cannot resolve a 4/75 calling sequence. No authenticated BASE11S, BASES, FORTE, IMPR or FPROG was identified. Compare [the actual cards](../781a/day/CARDS.md) before proposing a replacement deck.
* The three references to ERCM09.PSSBUILD_DVDUPY belong to a later archive entry dated 19 December 1983. The [PSSBUILD listing](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/pssbuild_dvdup.txt) dated 27 March 1981 is 15,348 bytes, SHA-256 215ee0dea33e8b16c8d5014007857e3cdbc47bc688da75b8a4bd187a81396726. It matches [dvdup.asm](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/new/dvdup.asm) after removing the latter's final SUB and converting CRLF to LF. This confirms a second textual witness. It does not date a 781A station installation.
* **C10.** The accompanying [SUPPSS deck](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/pssbuild_suppss.txt) identifies a DEIMOS 10.1 service PSS gateway dated 31 August 1982. It assigns three DUP-11 pairs at octal 300/304, 310/314 and 320/324 and a ring at 330/334. This differs from the [installed DEIMOS 9 image](../sdvs/SUPERVISOR.md). Run `node archive/fidelity/pss.mjs /path/to/pssbuild_suppss.txt /path/to/disk-images` with [discs A–D](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/). Only DVDUPY, PERM2Y and MOTH6Y of nine deck names occur in those directories. Name matches cannot establish binary identity. The deck requests SUP50 whereas the catalogue says SUP50Y. The two published PSSBUILD texts do not supply the remaining binaries.
* These searches cover the available members, the catalogue, related archive listings and the [previously identified gaps](../../ERCC06.md). No negative result establishes loss of an unindexed tape or an inaccessible file.

## D01–D09 · Director

The [offline reader](disc.mjs) accepts only the eleven-slot reconstruction. Account offsets are 0, 12288, 24576, 40960, 53248 and 65536. Offset +1 contains the name and +2 the index. [Guest code](../781a/day/files.imp) uses a 33-based hash, 128 descriptors of 24 bytes, and 224 continuation cells from byte 3200. Two extents each hold up to sixteen pages. The bitmap is MSB first. Allocation starts at 720 and wraps before 12288. These particulars are implementation choices. Compare the [contemporary archive evidence](../781a/ARCHIVE-EVIDENCE.md) and the separately dated 1976 prompts.

[Checks](checks.mjs) reject a circular free chain, duplicate name, extent crossing the account boundary, overlap and absent second cell. The offline inspector does not repair a live disc or establish how Edinburgh handled corruption. During compilation by owners 1 and 6, 213 dispatch samples had frames for both. There were 1,899 matched compiler-page observations and 751 private-page comparisons, counting repeats. The programs printed 41 and 62.

[Day tests](../../781a-day-tests.mjs) cover contention, access and last-pair retrieval. [Power-cut tests](../../781a-day-restart-tests.mjs) preserve the skipped writer's dirty bit. [Volume tests](../../781a-volumes-tests.mjs) reject a damaged incremental and missing weekly, cover a split seventeenth page, newest version, dates and four-period eviction. [Recovery](../../781a-recovery-tests.mjs) rejects a displaced or incomplete block. These tests establish behaviour only for the named reconstruction.

## B01–B11 · Subsystems

[Run transcripts](results/late.txt) use the verifier filenames as headings. Run each with Node from the repository root. Console control characters and local paths have been removed from saved logs.

* The [1972 reference environment](../subsystem72) is distinct from [BCIS](../toal78/README.md). The bracket trials are reconstructions of documented behaviour. Graham's photographs require a reading edition. The surviving NEWCLI CALLS, CLIS and GETCOMNDS compile. Its BCI fragment gives 60 faults. The [installation trial](../../verify-toal78.mjs) rebuilt BCIS and PACK, reproduced BASEFILE, selected NEXTBASE and compiled HELLO.
* For 1977, [IOS](../ecsc03-1977/ios.imp#L628) supplies CLOSE OUTPUT, CLOSE, CLOSE INPUT and CREATE. [SERVS](../ecsc03-1977/servs.imp#L146) supplies DISCONNECT, NEWNAME and PERMIT. The [build](../../ios77.mjs) checks revisions. IOS, SERVS and CONVS compiled to 992, 949 and 425 statements. The isolated test checked 16 permission displays and 21 calls. A separate [Director trial](../../verify-files77.mjs) persisted two named grants and rejected an unpermitted login. Services 203, 206 and 208 also ran through the terminal test.
* The [JIOCP excerpt](../toal78/jiocp.mjs), SIM2, stream selection, chaining and failed redirection have individual tests. SW(10) in [JIOCP01S](../toal78/jiocp01s.imp#L1985) expects a buffer address and signals on end marker 25. This fragment cannot supply the entire 1973 environment. Library traversal visited ROOTLIB, LIB1, LIBA, LIBB, LIBC and LIB2 and survived a cycle and excessive depth. In the [two-user pressure test](../../verify-command-pressure.mjs) FLIST ran in segments 223 and 222 from the same frame at 135168. After 20 evictions both accounts used frame 131072, with just one fresh read of the command page. Guest PERM and the failed-call and monitor trials remain distinct from 781A.
* March IMPI 8.5 reloaded after a fault. The separate 8d experiment inspected and changed A and B then resumed with GREEN and 88. Those 8d local variables cannot be claimed for the missing 8.5 MDIAG. See [remaining substitutes](../781a/day/PRESERVATION.md#h05--impi-85).

## C01–C09 · Separate PDP-11

[Station results](results/station.txt) · [Hardware and setup](../../SDVS.md) · [Node 6](../sdvs/NODE6.md)

The shared RX02 reader validates the wrapper length, data offset and SHA-256 of the logical disc before use. Raw and wrapped A–D sets produced identical boot output. The rebuilt 29,184 bytes match blocks 14–70. BOOT RY0 on 11/23+ and 11/45 showed 24 directory entries and returned to WAIT at 001420. The network trial also reached DIR on the 11/45. Download packaging and the receiver are local.

The earlier console loader occasionally expired with bytes still pending in SIMH. The test now continues for at most four more intervals with no reinjection. All 25 records and 1,290 data bytes compared. The DUP trial checked both interrupt handlers, overlength, CRC failure, incorrect counts and every possible byte. DCAP produced 871 rows and 21 wires in each punch mode.

Run the following with local SIMH, its isolated DUP build, and a directory containing the four RX02 files. The last two commands require their respective prepared disc images. All traffic stays on loopback.

```
node archive/sdvs/disks.mjs "$RX02"
node archive/sdvs/node6.mjs build/toal78/dcap/DVDUPY
node archive/sdvs/supervisor.mjs "$RX02"
node archive/sdvs/supervisor.mjs "$RX02" --netboot
python3 -B archive/sdvs/station.py --probe build/toal78/dcap/DVDUPY
node archive/sdvs/trial.mjs
node archive/781a/pdp11.mjs --day --printer
```

In the last trial P2 operated during compilation, two punch retries and 24 tape requests. Next the guest created a reader listing. A local adapter blocked its bytes into packets of up to 32. Mode 3 is a laboratory convention. The [station code](../sdvs/dup.s) checks the LP11 status, requests a retry while offline and polls the restored device before acknowledging. All 375 bytes matched before release. The UDP peer supplies framing and FCS. Neither an LP11 installation at Edinburgh nor the original printer protocol follows from this result.

## A01–A10 · Running programs

[Application results](results/applications.txt) · [Converter result](results/palg.txt)

Run `npm run verify:algol` with the archive cache. PSPROG2 produced six grammars without errors. Their reports and tables agree. None agrees with JALG01S's 971 entries and entry 2178. The latter names JALGPS01 and discusses the 2960. All 33 ALGOLBM examples require an ALGOL job step. See [grammar evidence](../../DCAP.md). The [4/75 trial](../../verify-applications475.mjs) matched all 74 HANOI listing records and seven moves. POP-2 used reconstructed POPSET11. IMPI 8.5 printed 42. AI2LOGO compiled 7,625 statements and ran after cold login. The IMPTESTS trial retained the four failed compilations and ran separately compiled routines through a library. The archive utilities remain the reconstructed [VOLUMES implementation](../781a/VOLUMES.md). No original matching utility body was identified.

**A10.** Run `node archive/fidelity/palg.mjs --fetch` to retrieve the [archived PALGCONS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/palgcons.txt) if absent. Its heading prints 9 April 1973. Its catalogue date is 20 July. The converter compiled unchanged under 9/18 with options 810000. The recovered MINPERM P28/P29 handle resolution. A [local compiled module](cards.imp) supplies successive 80-column cards, a CLOSESTREAM recorder and FROMSTRI. The latter receives a string name, established by inspecting the caller's descriptor and arguments. The adapter recycles the listing buffer after each flush. The first read beyond the deck stops the trial in the adapter. The original end-of-input fault and final report are untested.

The emulator handles IOCP input selection, output selection, characters and counted strings in the flat compiler test environment. Stream 2 echoed the padded card. Stream 25 marked the spaces and equals sign with the high bit. The test checks the raw bytes before taking seven-bit text. It encloses the resulting block in an outer %BEGIN and %ENDOFPROGRAM because an isolated %END gives fault 14. The result prints 5. This exercises a translator with an IMP call in the input. It does not establish native ALGOL execution.

### A03 · Running the converter on benchmark cards

The [trial](palg.mjs) takes source between //ALGOL and //RUN from ERCC07.ALGOLBM members 13, 14, 15 and 18. All four reach MINPERM entry P38 on source card 11, `T:=CPUTIME;`. The trial stops at the entry. It does not simulate the missing diagnostic. In [PALGCONS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/palgcons.txt), A7 expects declarations until it encounters 'BEGIN'. Its unconditional string resolution at line 114 expects quotation marks that the assignment lacks. Only %BEGIN has reached stream 25 at that point.

For [ALG14](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/algolbm_alg14.txt) and [ALG15](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/algolbm_alg15.txt), a separate trial encloses the assignment in 'BEGIN' and 'END'. Both translations then reach OUTPUT(T). INPUT reads until a semicolon, so a further card containing only a semicolon lets it process the final 'END'. The test verifies that this adds exactly five bytes, %END and a newline. The [transcript](results/palg.txt) gives the resulting 327 and 446 bytes in seven-bit display form. Once the adapter recycled consumed output space, 13 and 18 also reached the final %END. Their edited translations gave 26 and 19 IMP faults. Two timing-free computations now run. See the [full corpus and compiler comparison](FOLLOWUP.md) for the edits and limits of that result.

## G01–G07 and V01–V04 · What still comes from the host

[Decoded decks](results/decks.json) · [Ordinary two-generation transcript](results/system.txt) · [Single-command transcript](results/chain.txt)

[The builder](../781a/cold/build.mjs) prepares the original pack, sparse source extents and executable seeds. The offline inventory reads the actual media. It compares P2, Director, DEMONS, BCI, the tape executives, ASSS, MINPERM and the 9,420-line compiler to their inputs. The PERMRTS and IPL decks include local gates and transformations. MAGIPLS, restore and those two decks are pinned by hash, with no claim that their complete installed bytes are archival. The executive and subsystem decks are reconstructions.

The control uses [two alternating builds](../../verify-781a-bootstrap.mjs) at 93000 and 93032 and restored 465 pages per cycle. The isolated [chain](chain.mjs) asks P2 for each following stage after verification. One SYSGEN(ALL) took 178,798,083 instructions through seven verified stages. A bad PERM symbol rejected installation. [The replay](rebuild.mjs) removes the shipped BCI and compiler pages, recovers the replacement to blank media and runs a fresh compilation on RDU B. SYSGEN(ALL) is local syntax. Neither automatic installation nor unattended restart is implied.

[Cold machine](../../docs/781a/cold.js#L156) offsets relative to 36864. The host also supplies initial load, memory, processor execution, device events, the physical RDU exchange, media containers, station input, UTC time and optional browser storage.

| Offset | Boundary |
|---|---|
| 24 | Stop with guest diagnostics |
| 2300, 2310 | Page transfer and drum wait |
| 2320, 2380 | Terminal ring and operator output |
| 2330 | Yield to the host at quiescence |
| 2340 | Discard process-private backing |
| 2350 | Generation media DMA |
| 2360, 2370 | Tape submission and wait |
| 2400 | Record dispatch before executing guest gate |
| 2430 | Advance elapsed time and return seconds |

The host still starts REBUILD, submits the one command, closes the session, selects CHANGE, exchanges the two media references, mounts the recovery tapes and starts IPL. The guest compiles, links and verifies each stage. No changes to the older EMAP, 729 or late EMAS-A installations are required.
