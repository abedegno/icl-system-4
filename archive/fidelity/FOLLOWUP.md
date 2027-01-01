# Testing the ten open questions

These tests run off-line. The packaged 781A machine and the earlier EMAP and 729 installations are unchanged. The ALGOL grammar experiments use the project's separate late subsystem laboratory. Dates attached to an archive entry are catalogue dates.

## A03 · Which parts of ALGOL survive?

### Two different S4ALGPS files

The [9 June 1977 entry](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/s4algps.txt) starts with 37 built-in phrases. The [25 July 1986 entry](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/s4algps.txt) starts with 39. The latter adds LHSQBRK and RHSQBRK to APP, LABAPP, BPAIR and CBPAIR. In [ALG00S](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/alg00s.txt), BIP 1038 and 1039 accept square brackets or the paired spellings (/ and /).

Both ALG00S and [ALG01S](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/alg01s.txt) attribute their tables to OLDPS on 29 August 1985. The catalogue date of the later grammar therefore cannot be used as its creation date. I compiled [TRIMP_OLDPS](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/trimp_oldps.txt) unchanged with IMP 9/18 and ran it twice through the guest command interpreter. The standalone OLDPS source uses EMAS3 calls and an alias declaration that 9/18 rejects. The executable comparison uses a compatible surviving generator variant. It does not identify the executable used in 1985.

| [Guest results](results/oldps.txt) | CLETT bytes | SYMBOL integers | SS | Comparison with both compilers |
|---|---:|---:|---:|---|
| 1977 entry | 257 | 713 | 1929 | Different |
| 1986 entry | 253 | 713 | 1929 | All values agree |

Both runs warn that NAMELIST is unused. [The comparison](oldps.mjs) checks output against the separate report stream before comparing every numeric value with the compiler listings. The IBM-specific includes in those listings prevent attribution of the backend to Edinburgh's 4/75.

The other surviving generator, PSPROG2S, stores literal characters differently. [Five complete matches](results/grammar.txt) establish that ALGOLPS6, 7, 8 and 9 correspond respectively to NRALG06S, NRALG07S, ALGOL60S and both NRALG08S and NRALG09S in the [ERCC07 collection](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/). ALGOLPS5 and 6 have the same length and start index. Only 6 reproduces NRALG06S. JALG01S names a separate JALGPS01. The seven matches across two generator formats validate the generators without supplying a March 1974 compiler.

### What ran on the 4/75

[PALGCONS](EVIDENCE.md#a03--running-the-converter-on-benchmark-cards) is an ALGOL-to-IMP converter. [The trial](palg.mjs) gives the guest the source cards after //ALGOL and before the next control card. Its local adapter stops when a further card is requested. [All 33 results](results/decks.tsv) include the number of cards read and output bytes before any edits.

* 22 reached the next read beyond the deck. Adding a semicolon card in a second trial allowed pending input to be processed. All 22 then produced IMP compilation faults.
* Nine reached P38, the resolution failure entry. Four of those stop on the CPUTIM assignment outside a BEGIN block.
* ALG46 and CALG46 stopped at PC 2003228 on card 32. Their 430-byte comment including its semicolon exceeds the 255-byte input capacity. Replacing only that comment with an empty comment in diagnostic copies lets both finish reading and produce 2,828 bytes each. Nine decks contain an overlong unit, including three which finish reading. Their output is unreliable even if the machine continues.

For ALG14 and ALG15 the [separate edited trials](results/palg.txt) enclose the CPUTIM assignment in a block and append a semicolon card. IMP reports fault 16 on CPUTIME and OUTPUT. Adding declarations from the later ALG00S intrinsic list produces 24 and 31 statement objects respectively. Their imports are S#CPUTIM, S#OUTPUT and I#PERM. The eight-character truncation matters when searching the archive. The later 2900 tape contains S#CPUTIME. JALG01S even specifies a second argument for OUTPUT. These declarations establish a compile test only.

Removing the timing procedure, variable, calls and output in separate copies lets the original computations finish. The partition run checks the index and stored value of all 28,628 assignments against an independent enumeration. The sort checks all 2,000 descending integers in guest memory. Neither run simulates the missing clock or reports a benchmark time.

### Repeat the archive tests

Run from a built checkout with the [ARCH4/75 cache](EVIDENCE.md) present. The archived source downloads are optional when cached. The corpus table goes to standard error.

```sh
node archive/dcap/algol.mjs --fetch
node archive/fidelity/grammar.mjs --fetch
node archive/dcap/algol.mjs --cached --oldps --fetch
node archive/fidelity/palg.mjs --corpus --fetch
```

## H10 and S12 · Drum transfers and the six streams

[Report 4, scan 8](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=8) gives one unsynchronised channel group of three drums with four pages per track and a 20 ms revolution. [Scan 30](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=30) describes the controller missing the inter-record gap on track changes. The authors inserted three dummy records per track and used numbers 0, 2, 4 and 6. These numbers alone do not give angular offsets or the time to start a command.

The [RCA 70/567 specification, scan 4](https://bitsavers.trailing-edge.com/pdf/datapro/datapro_reports_70s-90s/RCA/70C-712-01_7007_RCA_Spectra.pdf#page=4) gives 5,161 bytes per track and 333,000 bytes/s. Edinburgh needed 16,384 payload bytes per track. The 70/567 cannot supply the missing timing. [Report 7, table 1](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.ocr.txt) gives 860 K bytes/s. Evenly spaced 5 ms slots at that rate leave 237–349 microseconds per page after transferring 4,096 bytes, depending on K. Headers and gaps must also fit. This is a conditional budget, not a measured switch delay.

The [observer](windows.mjs) counts transfer completions inside Night. It excludes the 122 earlier completions included in the previous cumulative drum counter. An adjacent pair has no gap between model windows. Site numbers group four logical pages into a track. Nothing here measures physical seek or head-switch time.

| [Run](results/windows.jsonl) | Pages | Adjacent pairs | Same track | Different track | P1 / busy |
|---|---:|---:|---:|---:|---:|
| Short control | 1,755 | 731 | 181 | 550 | 7.77% |
| Short with overlap | 1,758 | 408 | 58 | 350 | 7.87% |
| Precompiled long loops with overlap | 717 | 176 | 45 | 131 | 80.87% |

All adjacent pairs use the same drum. For the control the time axis of the selector excludes non-P1 instructions. The overlap run advances it during those instructions too. Re-run with `node archive/fidelity/profile.mjs --windows short resident`. The three results agree with the previous measurements on every prior field. A change of track with adjacent windows could succeed if the payload finishes early enough. Charging every such pair a missed revolution would assume the very controller behaviour we are trying to measure.

**What can timing alone explain?** Holding the retired work and instruction costs fixed, eliminating every idle and forced wait would give P1 exactly its current share of busy time. Even that limit falls below 85% for all three workloads. The real machine's instruction mix, job decks, arrival times and counting interval are unknown. Report 4 gives its 65 pages/s figure under interactive load. Its overnight paragraph gives no corresponding page rate. The [Report 7 benchmark](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.ocr.txt) replays two hours of terminals with think times on a PDP-11/45. The [seven ERCS07.BENCH members](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/) include VAX750 results, direct I/O tests and a memory test. None identifies the overnight run.

## D10 · Two descriptions of the disc

[Rees, scan 24](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=24) prints 1,024 cylinders per device and **521** per quadrant. The latter is inconsistent with both the device count and 40,960 pages divided by 80. Equal halves give 512. Report 4 scan 8 prints **1,023** cylinders per device. It gives 32 tracks of 2½ pages, agreeing on 80 pages per cylinder. Both readings were checked on the scans.

The [address calculation](geometry.mjs) alternates even and odd cylinders, advancing by two when a segment crosses a cylinder boundary. With two devices the [test](checks.mjs) round-trips 163,840 page positions for 1,024 cylinders and 163,680 for 1,023. In the latter case the smaller quadrant on each device loses 80 pages. Device numbering and the even-first convention are local. The papers leave open whether 1,023 is a count, an upper address or a different installation. No sector image with known account contents was available to decide.

## R11, B12, A04 and G08 · Looking inside binaries

I transcribed the 16 code and static data size pairs from [Whitfield and Wight, tables 2 and 3, scan 8](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=8). The seven resident rows total 97,152 code bytes, consistent with the paper's rounded 95K. The article was received in 1972. Those lengths may have changed before March 1974.

[The scanner](signatures.mjs) tests for adjacent big-endian size words, a four-word Usercode header followed at its load-data offset by a count of six, and the first 32 instruction bytes assembled from each of MAGIPLS, DUMPSRCE, MINPERMS and INTPERMS. The latter four are positive controls for the header reader. An assembled buffer can extend beyond the declared length. A truncated declared file fails the test.

Run `node archive/fidelity/signatures.mjs` on the local archweb, raw-objects and gt-objects caches under build/fep78 plus the [2900 tape](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/) and four [RX02 discs](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/). On this checkout 251 files yielded 248 distinct byte sequences, 20,671,575 bytes and no matching header, size pair or instruction sequence. A separate [counted-name search](results/signatures.txt) found eight file and pattern combinations. This is a search of contiguous bytes. Interleaving, stripped headers and relocation can defeat it. The papers do not require the two sizes to be consecutive in an object.

* **R11** still needs a revision-matched Supervisor and Director. The printed [714 and 703 listings](../../729-LINK-HISTORY.md) would be valuable for comparison even though they precede this system.
* **B12** still needs the subsystem link map and corresponding objects. The early table distinguishes ACP/BCI, EDCP, FPD and BCLL. A later interpreter alone cannot establish those revisions.
* **A04** has a more precise search key. FORTE is listed at 7,749 statements with 0x10058 code bytes and 0x14D0 static bytes. [LFULLFORT](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/lfullfort.txt) opens with an ERCS08 F77REL compilation dated 25 November 1987. The catalogue of procedures in [IBM's FORTRAN IV E manual](https://bitsavers.trailing-edge.com/pdf/ibm/360/fortran/C28-6603-2_OS_Basic_FORTRAN_IV_E_Programmers_Guide_1966_upd_196811.pdf#page=13) lists FORTEC, FORTECL, FORTELG and FORTECLG. Scan 79 shows EXEC FORTEC. My earlier identification of a bare EXEC FORTE there was incorrect. Neither source supplies [the Edinburgh example](../781a/day/CARDS.md) or ERCC06.IMPR and ERCC06.FPROG.
* **G08** needs a dated IPL and compatible system and generation media. [MAGIPLS](../../TAPE.md) locates a tape Supervisor. DUMPSRCE emits a core dump. Neither identifies the installation tapes.

### What the FORTE hits mean

Six counted FORTE strings survive in the 2900 tape. Repeating the [BASEOBJECT extraction](../../BASEOBJECT.md#reproduce) places the export at GLA 0x0C50 and identifies partition PC 0x110AE. Its diagnostic record is at 0x2EF24. The code page is missing. The next entry, HAZARD, starts only 134 bytes later. The later [TOTAL0115S lines 6147–6155](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp) save the options word, clear ZERO, call COMPILE with ICL9CEZFORTRAN, then restore the options. The counted compiler name occurs at byte 1,538,859 of the raw tape. This is evidence for a command wrapper, with no claim of byte identity across releases. Neither a 4/75 compiler nor the example programs can be recovered from that command entry.

## R12 · Build files

The [Edinburgh directory](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/) and [mirror](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/) both listed the same 781 filenames. Their [parent](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/) has additional files. [BOOTGEN1S](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/bootgen1s.txt) describes a 1988 Ecode generator. [REBOOT7](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/reboot7.txt) and [REBOOT8](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/reboot8.txt) compile Pascal modules. [EMASLINK2](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emaslink2.txt) retains ICL9CEZIOPT and produces IOPT02Y. [USYSGEN00S](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/usysgen00s.txt) discusses triples and target code generation. None gives the 781A Supervisor link order, library revisions, resident origins or IPL controls. Keep the [guest rebuild](../781a/RECOVERY.md) distinct from Edinburgh's installation procedure.

## C10 · Checking the other end of the link

The [SUPPSS comparison](EVIDENCE.md#r01r10--files-and-provenance) rules out that deck for the 1974 station. [DUP11EICL](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/erteburr_dup11eicl.txt) is dated 23 February 1980. [RJES8](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/fepb_rjes8.txt) identifies a 2900 server and records a change from NSI to a byte stream. The [EMAS-A directory build file](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-a/b_rjesx.txt) names RJESX2. [Its source](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-a/x25/rjesx2.txt) explicitly targets X.25 and the 2900. [NODEMON3S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/nodemon3s.txt) maps the Node 6 graph to target 7. This is an index for a statistics package. It cannot specify a station address. No matched 4/75 peer or 1974 trace emerged.
