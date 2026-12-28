# VOLUMS 18C in the Edinburgh 2900 image

The [Edinburgh binary](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/boottape.bin) preserves parts of a linked VOLUMS object dated **28 November 1979**. A separate log at 0x119020 records VOLUMES 18C starting on 31 March 1980 at 11.26.31. These dates describe different events. The binary provides no evidence that a specific tape conversion ran.

## Repeat the extraction

Use a new output directory. The [extractor](extract-volums18.mjs) verifies the exact input SHA-256 before writing anything. It is specific to this image.

```sh
curl -L --fail https://history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/boottape.bin -o boottape.bin
node extract-volums18.mjs boottape.bin volums18c
```

The manifest records decimal offsets, hashes, object areas, names, references and relocations. The first five hexadecimal digits of each fragment filename give its offset in the object. The entry listing shows the object and image offsets in hex and decodes only the recognised procedure prologues. There is no zero filling or replacement code. The extraction cannot be booted or relinked as a complete object.

## ERCI06 build evidence

The [2002 recovery note](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/README) describes the tape. Its image contains interleaved pages. A contiguous read starting at the object header would silently incorporate unrelated data.

The object history uses type 4 for an object name, 6 for its timestamp and 1 for a source name. The [object analyser](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/eutils/objanal6s.imp) describes the tags and shows the date as last altered. The [subsystem date routines](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0302js.imp) at lines 12422–12460 decode the old positive format. All nine filenames have the ERCI06 prefix.

| Object | Recorded timestamp | Source named in history |
| --- | --- | --- |
| SSLD05Z | 1978-09-25 12:20:34 | None listed |
| SSINIT8Z | 1979-08-02 11:30:24 | SSINIT8S |
| EXRTN10Z | 1979-10-16 16:03:14 | EXRTN10S |
| VOLS18Z | 1979-11-28 16:14:04 | VOLS18C |
| TAPELIST5Z | 1979-11-19 10:27:23 | TAPELIST5S |

The header timestamp follows the VOLS18Z timestamp by 195 seconds. The source names are metadata. No associated IMP text was recovered. The [public account catalogue](https://history.dcs.ed.ac.uk/archive/os/emas/users/index.txt) lacks an ERCI06 directory. The [release policy](https://history.dcs.ed.ac.uk/archive/os/emas/users/README) limits what can be inferred from that absence.

## How the pages were identified

1. At 0xE7000 the object header specifies type 1, logical end 0x36FED, allocated length 0x37000, linkage offset 0x35888 and object map offset 0x36EAC. Those offsets land on the expected records in image pages 0xFF and 0xF3. The two pages join across a linked list. The map assigns 184,408 bytes to the code area, which includes embedded constants.
2. Walking the chains gives 44 procedures, 19 data entries, 98 static procedure references and 19 data references. Their sum agrees with the stored count of 180. Five relocation blocks contain 229 requests. The history follows the seven-area map.
3. The loaded global area spans image offsets 0xE65F0–0xE6FFF and 0xF9000–0xF9DBF. All 44 procedure locations resolve to E1 descriptors with code addresses in the segment beginning at 0x800000. These are relocated bytes. The separate 18C string at 0xF9DF0 lies beyond the GLA.
4. Six pages have a unique alignment across all named entry offsets on each page. The extractor checks the module-relative INCA adjustment where present, followed by LDB, STD and STLN. The PC-relative loads converge on four module diagnostic locations. See the [2900 instruction decoder](https://github.com/MisterWibble1974/emas2900/blob/bec376fd59e2808249fd0d36525f29dea1796f0e/emulator/src/cpu.c) and [opcode table](https://github.com/MisterWibble1974/emas2900/blob/bec376fd59e2808249fd0d36525f29dea1796f0e/emulator/tests/emas_opcode_table.json).
5. CONTROL at logical 0x74E0 refers to 0x29A00 through the instruction at 0x74E8. The displacement is 0x1128C halfwords from that instruction. Only one IDIA marker occurs at page offset 0xA00, at 0x10BA00. This places the 4/75 string at logical 0x295EB. Internal procedure references to the same marker suggest five further pages. The final one ends with a length byte of 20 matching the next page’s SECURE INVALID STATE message. These six placements are **inferred**. The string does not establish which permission checks this build executed.

| Evidence | Logical page numbers in hex | Corresponding image pages |
| --- | --- | --- |
| Exported entries | 00, 01, 02, 06, 07, 2A | E7, 113, 154, 118, 109, 103 |
| Diagnostic references and literals | 08, 0E, 19, 27, 28, 29 | 153, 163, 164, 155, EE, 10B |

37 entry starts have matching bytes. DUMP, S#NDIAG, NCODE, NEWTAPELIST, GETTAPE, ADDTAPE and REMOVETAPE remain unresolved. The first group covers 24,544 code-area bytes after the 32-byte header. The second adds 24,576 tentative bytes. Even together that is only 26.6% of the code area. A procedure may continue onto a missing page.

## Edinburgh’s transfer programs

[Roderick McLeod’s Utility Note 4, 9 February 1978](https://www.gtoal.com/history/20160812_131914.jpg) documents VTAPE and READVTAPE on the 4/75. Its example transfers **ERCC06.PD8_VTAPE04S** under the destination name **ERCC06.VTAPE**. This looks like a source member. The example establishes a search name, without proving its contents or direct descent to Kent. ERCC06 and ERCI06 are distinct.

The note describes an optional starting chapter, file renaming with parentheses, partitioned members and a .END terminator. The [Kent VTAPE5](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/managr/vtape5.imp) writer shares those conventions and defaults to TRANSFER. It declares version 2 internally. [VTAPE06S](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/eutils/vtape06s.imp) declares version 6, uppercases input and preserves CHERISH status. Neither identifies the Edinburgh file it was adapted from.

Sandy Shaw’s [first page](https://www.gtoal.com/history/20160812_131953.jpg), [second page dated 7 June 1978](https://www.gtoal.com/history/20160812_132001.jpg) and [operator instructions](https://www.gtoal.com/history/20160812_131946.jpg) identify a second route.

| Machine | Object | Procedure and role |
| --- | --- | --- |
| 4/75 | CONLIB.COPYTOY | COPYTO70 registers files for transfer |
| 4/75 | UTILTY.MT70Y | NEWCOPFILE initialises the log and TRAN70 writes the transfer tape |
| 2970 | UTILTY.TRANS4Y | READFILES converts tape contents and delivers files to owners |
| 2970 | UTILTY.CONFILEY | CONFILE converts an individual file and calls ANALYSE |

The contemporary spelling is UTILTY. The subsystem also has an unrelated integer-address function CONFILE. Look for the external string-parameter routine. Neither transfer note identifies which utilities were used for [archive compaction](VOLUMES.md#where-the-compacted-system-4-archives-went).

## McArthur and ERCC15

The [VOLUMS 20F printout](https://www.gtoal.com/history/20160812_130519.jpg) places C. McArthur on **ERCC15**. It lists VOLUMS20F members SSLD05Z, VOLS20F, VLINK20, INFO and V20T, and specifies supervisor module TAPE75. The [20E note](https://www.gtoal.com/history/20160812_130527.jpg) is signed 17 November 1981. A later [ERCC07 link script](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/linkv7.txt) independently names ercc15:itape.Y6 for a different machine generation. It supports an association with tape software.

Surviving work includes [Volumes Note 1](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Volumes.pdf), [SHOWTAPE, April 1981](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/eutils/tapeutilsrc/showtapes.imp) and [operator display changes, September 1982](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/gutils/oper.imp). No evidence found assigns ERCI06 to McArthur. Request both account histories separately.

## Leads from scanned pages

The local search index `EMAS-scan-index.html` lives outside the repository. It covers 156 PDFs in [Bob Eager’s bulk collection](https://www.ancientgeek.org.uk/EMAS/EMAS_Stuff.tar.gz), 14 further PDFs in the [live directories](https://www.ancientgeek.org.uk/EMAS/), 18 selected [backup PDFs](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/found/) and all 345 JPEGs in the [ERCC Trove](https://www.gtoal.com/history/ERCC_Trove.zip). Of 6,127 page and photo records, 46 yielded no text. The rest include duplicates and imperfect OCR. The same sheet in a combined volume and an individual note counts as a single witness.

### The 2970 benchmark tapes

[ERCC28, the ERTE scripts and BENCH1](F1.md) follows the account and workload evidence through the 1980 session list and the surviving ERCM09 files.

[Benchmark Note 2, 14 November 1978](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Benchmark.pdf#page=2) describes BECKON moving the files of a 4/75 benchmark process to ERCC28 on the 2970. MAKEVCON generates an OBEY file for a VOLUMS transfer tape. [Note 3, pages 4–5 of the PDF](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Benchmark.pdf#page=4) identifies the utility tape F1UTIL as a copy of ERCC28 and directs the operator to insert BENCH_VTAPE01Y after loading it. F1PROC carries the benchmark process files. Compare [the photographed checklist](https://www.gtoal.com/history/20160812_131853.jpg) and [utility descriptions](https://www.gtoal.com/history/20160812_125333.jpg).

Search both F1UTIL and FIUTIL, F1PROC and FIPROC, and ERCC28.BENCH_VTAPE01Y. This is a lead to a 2970 object. Its relationship to ERCC06.PD8_VTAPE04S on the 4/75 and Kent’s WRITEVTAPE remains open. No image of either labelled reel was identified.

#### Where to look for the benchmark programs

The most useful retrieval request is for **the entire partitioned file ERCC28.BENCH**, including the directory. A catalogue could list it once without naming any members. [Edinburgh's released user files](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/) omit ERCC28. The [release note](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/README) limits the collection to material released by its owners. That leaves the contents of the original archive open.

| Target | Evidence and limits |
|---|---|
| F1UTIL | The first reel to request. Note 3 restores ERCC28 from it. The operator inserts UPDATY, MAKEY, MTSUPPY and VTAPE01Y, then makes BENCH available to MANAGR for F1PROCY. Note 2 describes object members. Source availability is unknown. |
| BECKON | Note 2 describes packing each 4/75 ECSB account into a partitioned file with the same name and transferring it to ERCC28. The setup checklist gives no member name for BECKON. Search for ECSB11 and neighbouring files as evidence of the transferred collection. |
| MAKEVCON | MAKEY is a plausible object name by comparison with UPDATY and UPDATEPD. No observed directory or entry table confirms the association. The [single-set instructions](https://www.gtoal.com/history/20160812_125333.jpg) specify BENCH1 and UTILTY. The [multi-set instructions](https://www.gtoal.com/history/20160812_131903.jpg) ask for a volume label. BENCH1 is another search term, with no proof it was the same physical reel as F1PROC. |
| F1PROC | The workload could be regenerated from ERCC28 via MAKEVCON and OBEY. The [photographed setup](https://www.gtoal.com/history/20160812_131853.jpg) uses 11–47 and the issued note uses 11–48. A search requiring account 48 could miss a set. |
| MANAGR.F1SCRIPT | An independent lead for the scripts. Neither reel description promises a backup of MANAGR. |

#### What survives on the EMAS reel

[Gordon Hughes's read report](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/README) gives the physical label as EMAS. The [boot image](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/boottape.bin) contains these ASCII strings at zero-based file offsets, measured at the first character.

| Offset | Contents |
|---|---|
| 0x17339B | MANAGR.F1SCRIPT_ including a trailing partitioned-file member separator |
| 0x1733AC | MANAGR.TESTOBEY,.LP as described in Benchmark Note 1 |
| 0x18B4A5, 0x18B4AA, 0x18B4AF, 0x18B4B4 | Four consecutive length-prefixed strings ECSB, ECSE, ECSF, ECSG between CHECKCOMMAND and GETLINE |
| 0x11F9F5, 0x1CB9F5, 0x1E09F5 | BENCH followed 56 bytes later by Benchmark_Output in each case. Compare the [spooler queue configuration](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/spooler/conf60.txt) at lines 611–613. These hits are poor evidence for a BENCH file. |

[BASE15E](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/base15e.imp) lines 125–126 explicitly associate operator startup with MANAGR.F1SCRIPT. Lines 1471–1475 delete benchmark output. The image preserves the script prefix but does not establish how a member was chosen. [TOTAL0115S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp) documents D/TESTSTART, reason 3 and termination after FSTARTFILE at lines 6–11, 375 and 3207. Treat those as separate evidence.

[VTAPE5](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/managr/vtape5.imp) lines 84–90 declare seven tape calls. All seven appear with matching parameters in [MTSUPP10S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/eutils/mtsupp10s.imp) lines 302–342. The latter credits McLeod at ERCC in 1978 and Eager at Kent in 1980. This explains why a tape writer and support library would be installed together. It cannot identify the 1978 objects byte for byte.

#### Repeating the search

Run `python3 find-benchmark.py boottape.bin` on an unpacked image or supply several loose files. The scanner reports offsets of the matched text, so F1SCRIPT itself starts seven bytes after MANAGR.F1SCRIPT_. ASCII and uppercase EBCDIC matches are leads. A VOL1 prefix alone cannot authenticate a reel. For contiguous big-endian partitioned files it checks the type, directory extent, member name, relative offset and inner file bounds against TOTAL0115S lines 161–165, 1103–1122 and 1659–1675. Fragmentation, tape framing or compression may prevent recognition. Run `python3 benchmark-tests.py` for synthetic intact, truncated and corrupt examples.

I searched 2,395 local files from the EMAS source distribution, ERCC07 material and ancillary archive extracts, plus the boot image, published user catalogue and OCR notes. The BENCH1 catalogue matches include Pascal and Fortran benchmarks. No reel image, ERCC28 directory or requested program body was identified. The search excludes unreleased accounts and unexamined physical holdings.

### Other cross-checks

* [Operations Note 1, 7 March 1978](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Operations.pdf#page=1) already assigns System 4 tape reloads to VOLUMS. It does not specify which tape variants it could read.
* [Utility Note 11, 9 October 1978](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Utilities.pdf#page=15) gives W. Laing’s ERCC20.TAPECOP2Y and ERCC20.MAG3Y for CHECKTAPE and COPYARCH. The note documents preservation of chapter numbering across failed reads. [Utility Note 20](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Utilities.pdf#page=60) puts SHOWTAPEY in ERCC15.
* [System Note 5, 17 April 1978](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/System.pdf#page=10) names Roderick McLeod’s ERCC06.NR_PACKDTS and corroborates the date bit fields used above.
* The [operator manual contents, sections 6.7–6.8](https://www.gtoal.com/history/20160812_132301.jpg) distinguish TRAN4 from TRAN70 by destination. The reverse direction also used a routine called READFILES.
* The [17 March 1982 release note](https://www.gtoal.com/history/20160812_130454.jpg) names ERCC15.TAPE75S. A [2900 handler listing under ERCC07](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sup28dsrce_tape75s.txt) and [its build commands](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sup28dsrce_makeopt.txt) preserve the member name in SUP28DSRCE. The SSERIES switch and recording mode bits agree with the release notes. The separate ERCC15 original is unavailable for byte comparison.
* The photograph [indexed as a mailer message](https://www.gtoal.com/history/20160812_130511.jpg) preserves McArthur’s 5 November 1982 VOLUMS 20L announcement to A. McKendrick and names ERCC15.V20L. This is evidence of distribution, not a copy of the file.
