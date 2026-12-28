# Looking for the System 4/75 Supervisor and Director

**Director 714 and CEDRIC 703** were both reported as surviving printouts in 2001. The published system inventory identifies CEDRIC as part of the resident Supervisor. I found neither listing in digital form. We do have an operational record of **EMAS 729** and a later experiment identifying the precise versions of four components on a second System 4/75.

## Evidence from working systems

The [1969 specification](EMAP-INDEX.md), the December 1970 reference copies and the production system need separate dates. Whitfield and Wight describe [a major file system redesign beginning in 1970 and two subsequent rewrites](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=7). The design of the resident Supervisor proved more stable. This distinction matters when comparing names and interfaces.

### The August 1972 machine

The [metering printout for 24 August 1972, Table 6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=11) identifies the running system as EMAS 729. It records actual traffic on numbered services. Among them are 29 for drum requests, 50 for CPU dispatch, 57 for program errors or supervisor calls, 59 for page turns and 97 for process startup. [Table 7](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=12) groups the measurements by function. Only services observed in this run can be checked this way. Neither table identifies the Director revision running that day.

[Whitfield and Wight, Table 2, printed p. 335](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=8) supplies names to look for on listings, link maps and system volumes. The sizes are hexadecimal byte counts for the published configuration. They could change between builds.

| Module | Role | Code bytes (hex) |
| --- | --- | ---: |
| SPAM | Paging | A370 |
| CEDRIC | Communications | 23C8 |
| PART | Parameter traffic and operator control | 3F88 |
| FAST | Disc, drum and volume loading | 26E0 |
| TAPE | Magnetic tape | 32A8 |
| SLOW | Slow peripherals | 1520 |
| PERM | Resident assembly support for compiled routines | 618 |
| DIRECTOR | Paged file and communications services | 9600 |
| DEMONS | Paged login, accounting, spooling and background job initiation | C978 |

DEMONS is particularly important for the emulator. The 1969 design assigns console admission to JOBS. The published implementation places login in DEMONS. The report also records Supervisor linking in under a second, a complete generation in under ten minutes and frequent rebuilds. Those timings describe development practice. I found no corresponding 4/75 generation command file.

Two other checks distinguish this implementation from the earlier design.

* [Printed pp. 336–337](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=9) show the first request for each resident service entering MAIN-Q in arrival order. Later requests hang from that service. Paged recipients have separate queue heads in the same 192-block pool. The [diagram on p. 337](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=10) places the destination service and activity at byte offsets 0 and 2, source service and activity at 4 and 6, an unused halfword at 8 and a chain link at 10. The 20-byte payload starts at 12. A reply returns the source activity as its destination activity. The 1969 confirmation experiment uses a different header.
* [Printed p. 334](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=7) reports a magnetic tape dump followed by a fresh IPL in less than a minute. EMAP C7 describes reserved immediate storage. The report does not say whether a separate intermediate dump was taken.

### What to expect on the system disc

[D. J. Rees, *The EMAS Director*, pp. 2–5](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=8) describes loading Supervisor from a replaceable disc and paging system processes from that disc. The shared Director code came from the copy associated with DEMONS. [Figure 1 and the description on p. 4](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=11) locate shared I/O buffers in segment 1, the private master segment in 2 and Director code in 3. The latter comprises a loader, IMP runtime support and the main program. The loader resolves references and enters the main program. [Page 13](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=23) describes attaching the file-system segments 4–31, then the selected subsystem code and its private data starting at segment 32. These are virtual addresses. They do not give physical disc offsets.

[Rees, pp. 17–18](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=27) gives a concrete restart test. Rebuild the disc allocation bitmap from the file indexes, check user identities and file lengths, flag duplicate page allocations and clear old connection modes and counts. The system could skip this scan for an unavailable disc or a full tape restore. This is a different recovery problem from replaying an interrupted message.

[Rees, pp. 18–19](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=28) also explains how DEMONS validated a console login. Supervisor looked for a process already running for that user before creating one. Director recorded the console number in either case. The [September 1971 reference manual, pp. 24–25](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=24) distinguishes starting a process from joining one. [Section Z4, p. 91](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=91) gives the associated reports. A new process receives report 1 with the reason, base GLA address and first free segment. Every successful console attachment produces report 6 with its console number.

### Report 4 and the 1972 scheduling boundary

The [ancientgeek EMAS papers directory](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/) has two scans under slightly different filenames. Both covers identify **EMAS Report 4**, N. A. Shelness, P. D. Stephens and H. Whitfield, *The Edinburgh Multi-Access System Scheduling and Allocation Procedures in the Resident Supervisor*, reprinted 1977. They count as a single witness. The smaller scan has paired pages, sometimes in reverse printed order.

* [The introduction](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/EMAS_System_Scheduling_and_Allocation_Policies_in_the_Resident_Supervisor.pdf#page=4) distinguishes the summer 1972 system described in reference W2 from a subsequent substantial Supervisor rewrite. [W2 in the bibliography](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/EMAS_System_Scheduling_and_Allocation_Policies_in_the_Resident_Supervisor.pdf#page=2) is Whitfield and Wight.
* [The CPU discussion](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/EMAS_System_Scheduling_and_Allocation_Policies_in_the_Resident_Supervisor.pdf#page=11) looks back at the single run queue and the choice of thirty milliseconds before describing two queues. [Printed pp. 11–12](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/EMAS_System_Scheduling_and_Allocation_Policies_in_the_Resident_Supervisor.pdf#page=15) describe the circular selection table and the original wait for unallocated pages to exceed the selected allocation. These passages informed the [729 scheduler](docs/729schedules.txt). The later allocation policy and added category fields are excluded.
* [The standard subsystem, p. 217](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=5) identifies the compiler command arguments, SS#LIST default and optional printer route. The paper was [received in January 1974](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=1). It constrains the experiment without dating the command syntax to 729.

### System 4 programs filed under emas-2900

The [ERCC07 directory](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/) holds two System 4 assembly listings alongside IMP918S and MINPERMS. The instruction sequences identify the machine family. Neither listing supplies a date or a production release number. The directory timestamps describe archive copies.

* [DUMPSRCE](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/dumpsrce.txt) is a dump **writer**. Its initial channel commands preserve pages 0 and 1 before loading the program backwards. It saves 136 scratchpad words, corrects the saved P3 R7, uses ISK at 512-byte intervals and writes the rest of core in 4,096-byte records. The final record contains scratchpad and keys. The constant of 254 remaining pages implies a 1 MiB configuration. The listing also tests for an address error at the next page. This is distinct from a surviving tape containing a dump. SHA-256 `4dcca2478bf7d59b1c15034c3c9a3393e99ea1f2b151847aa0020610e81a0fef`.
* [MAGIPLS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/magipls.txt) loads a magnetic tape supervisor. P3 issues transfers and waits in P2. After the tape mark it tests for a 26-byte chapter header starting with hex 001A0000. In that format it skips 26 records and uses chained reads to discard the first 24 bytes of each 4,120-byte record. With plain 4,096-byte records the probe has already consumed a record, so it skips 25 more. The first supervisor page lands at 12288. The loader takes a copy of the first 16 bytes, uses the first word shifted right 12 as the additional page count, then adds 12288 to each of the first three words. They supply P2 R11–R13. R14 and the PC take the relocated second word. It also deposits translation tables at hex 1600. SHA-256 `66f7f9ffb59324a0a652c207dab64178a8e0c0c04d9b76bdef55ddc34f214010`.

The [full tape experiments](TAPE.md) now execute both complete listings. The [isolated entry experiment](docs/magipl-entry.uc) tests only the register transfer using a synthetic header and the mask and state constants in MAGIPLS. The [regression test](729-tests.mjs) checks P2, the entry address and R11–R14. A candidate tape could now be checked against the skip counts, page header, relocation and entry instructions. The contents of that supervisor and its relationship to resident EMAS remain unknown. The disc IPL is independent.

### What survived in the later subsystem

The [standard subsystem paper](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=2) calls the file component FDP and the logical file interface EDCP. The [published user extracts](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html) did not yield an identified 729 listing for either, BCI or BCLL. These extracts only show parts of files.

The following paths are relative to [emas2.tgz](https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz). Line numbers count from one.

| File | Evidence |
| --- | --- |
| `subsystem/total0302ls.imp`, 10813 | BCI is exported as S#BCI. The following conditional distinguishes two loaders. |
| `subsystem/system/ecce62jms.imp`, 116–118 | The author credits the 4/75 version of Hamish Dewar’s editor, version 2.1 dated 8 March 1977. |
| `subsystem/omfutils/batape2s.imp`, 2–3 | The author records moving the program from the 4/75 to the 2970 on 2 May 1978 and changing the file interface. |
| `enginr/tapecop6s.imp`, 1–4 | Both tape checks support 4/75 and 2900 media. The comment dates from June 1980. |
| `volumes/vols20r.imp`, 3116 and 3133–34 | The restore path detects a 4/75 type suffix and suppresses incompatible permissions. |

These are useful leads for identifying media and comparing command interfaces. The later editor and tape ports cannot establish what ran in August 1972.

### An apparent Director source match

The [source directory](https://www.ancientgeek.org.uk/EMAS/Sources/) contains a 4.2 MB archive. Its [README](https://www.ancientgeek.org.uk/EMAS/Sources/README) calls it EMAS-2. I inspected [emas2.tgz](https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz), SHA-256 `b506c579a04f54d612c30f7e237c493ab01ea97ada7bb60bac9e2b938377a426`. It contains `director/b01conn.imp` and `director/b02direct.imp`, two names resembling the XOUT build references below. However, `director/a01intro.imp` explicitly describes EMAS 2900 and a 32 MB virtual memory. The S-series build directions in `supervisor/sup29gs.imp` are another warning. No module from this archive was imported. A filename match alone cannot establish the target of XOUT.

[Graham Toal’s account of the collection](https://retrocomputingforum.com/t/32-bit-virtual-computers-remade-with/1061/50) confirms that multiple generations of EMAS material coexist. I found no authenticated Director 714, CEDRIC 703, Supervisor link map, 729 generation deck or boot volume in this pass. The [January 2001 discussion of the listings](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) also mentions a reference dump. Its date and identity relative to the December 1970 copies remain unconfirmed.

### A second set of revision numbers

Bill Laing mentioned a thesis in [his account of 2 March 2002](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) (lines 10317–10349). The [scanned title page](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=1) identifies John Colin Adams, *Performance Measurement and Evaluation of Time-Shared Operating Systems*, Edinburgh, 1977. The OCR misreads his middle name.

[Table 3.1, August 1975](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=104) records tests on ERCC’s **B** machine with 32 simulated users, three drums and a pseudo-drum. All twelve runs used **EMAS 814, Volumes 834 and Demons 877**. Runs A–D used **Director 871** and E–L used **Director 872** after a correction. This gives us two precise combinations of component revisions to ask for. It also shows why a search for a single release number across all modules can miss relevant files.

[Figure 2.1 and Table 2.3](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=63) give the process-state diagram and event numbers for the standard trace monitor. Events 5, 6 and 8 distinguish faults served from three storage levels. Events 18, 19 and 20 separate creation, the start of logout and final removal. Event 26 records a supervisor call, 28 records exit from Supervisor and 32 samples queue lengths every ten seconds. These are useful comparisons for emulator traces. The identifiers belong to the monitor and must be kept separate from service numbers. [Table 6.1](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=256) is explicitly for a simulation.

The scheduling diagrams reveal a change worth preserving. [Whitfield and Wight, Fig. 6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=16) show four queues for admission to core and one round-robin run queue with a maximum slice of 30 ms. [Adams, printed p. 12](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=22) describes five core queues with selection shares of 39, 17, 5, 2 and 1 out of 64, followed by two run queues. The first can pre-empt the second. The thesis does not establish when that change was introduced.

## Three collections to trace separately

### The December 1970 reference copies

[Harry Whitfield’s inventory](https://www.gtoal.com/history.dcs.ed.ac.uk/history/HarryWhitfield/index.html) records the December 1970 reference copies. EMAP/41.5/0028 identifies the July reference **manual**. Using that number as a tape accession would be a mistake. Other concrete leads are the Technical Committee minutes EMAP/41.0/0001–0051, reports EMAP/41.5/0001–0034 and the operators’ manuals dated 22 January 1970 and October 1976. The minutes may record the intended recipients. I found no corresponding deposit register.

In [Early IMP documents, 26 February 2002](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) (around line 10181), Whitfield recalled that Computer Science had been asked to retain the system at the end of external support. He was unsure whether the tapes survived or could be read. He also expected ERCC and Computer Science to have filed project documents. This gives us a department to search, without establishing that a transfer took place.

The departmental handover lists, tape registers and disposal or migration records may identify a volume even where the public catalogue has no entry for EMAS. Search Edinburgh Multi-Access Project, EMAP, EELM, ICL, Computer Science and Edinburgh Regional Computing Centre. The [checked 4-75 EMAS scan](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20%28checked%29.pdf) is a Primary Subsystem manual.

### Alex Wight’s first archive tape

In [Some 4/75 goodies!, 20 December 2002](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) (lines 22791–22813), Graham Toal reported that Andrew McKendrick had kept the first 1972 archive tape’s contents through successive media changes. An early all-IMP compiler from 1970 was among the recovered files. A file can be older than its archive volume.

[ALLIMPC1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/allimpc1) is a surviving candidate for comparison. Its release heading dates it to 1 May 1970. Its SHA-256 is `9055bf56e2ba07bf5aa41d92a0765a97acc68490a887a952b2d08887c5b53cd9`. Establishing the tape of origin needs a catalogue or extraction log. The [.bin files in McKendrick’s staging directory](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/McKendrick/README.txt) came from paper tape.

[Graham Toal’s working copy](https://gtoal.com/tmp/for_fiona/allimpc1.imp) has SHA-256 `afd6a06d98e638b98f23dfb02d1d1278cb4e0698e83409094b047634d765c568`. Only lines 2999–3001 differ. One continued comment becomes three comment lines. Running both copies through IMP 9/18 with `compileArchive` produced identical object sections and link records for 6,314 statements. The compilation logs and step counts differ. This establishes equivalent compiler output while leaving the tape provenance open. The extensionless file alongside it is a MIPS Linux executable built from C, as the [Makefile](https://gtoal.com/tmp/for_fiona/Makefile) explains. The [LPUT experiment](https://gtoal.com/tmp/for_fiona/lput.imp) prints selected output areas and marks some interpretations as tentative.

The [2900 Release 10 source](https://gtoal.com/tmp/for_bob/nrimp10s.imp.orig) differs from Bob Eager’s `compilers/imp/nrimp10s.imp` only by 22 blank lines and a final control-Z in Eager’s file. [Toal’s notes](https://gtoal.com/tmp/for_bob/README.txt) describe the limitations of the C translation as a syntax checker.

[Wight’s EMAS Report 5](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%205.ocr.txt) describes the file archive in March 1974. MANAGR maintained indexes by quadrant. Look for FINDFILE and RESTORE records, volume and chapter numbers, an 80-byte chapter header, a metadata page and 4,120-byte blocks with 24 identification bytes and 4,096 data bytes. These are clues for examining a dump. The 1972 format could differ. Recovery of selected user files establishes neither a boot tape nor a complete set of system sources.

The [2002 correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) records the EUCS move to CD storage in January (lines 1249–1267) and access to the archive and an account-name register by 2 October (lines 16492–16520). Laing recalled a common archiving service that let users restore 4/75 files on the 2900 (lines 10329–10332). It is worth checking migration records for files that retained a System 4 origin under a later account. The [release note](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/README) limits the public collection to material released by owners, with further exclusions. A missing filename in that collection cannot establish loss.

### David Rees’s printouts and account

In [DJR’s listings, 27 January 2001](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2001-2002.txt) (lines 969–994), Toal passed on Rees’s account of three printed listings.

| Listing | Date | Significance |
| --- | --- | --- |
| Director 714 | 30 June 1972 | Specific System 4-era Director revision to request |
| CEDRIC 703 | 2 June 1972 | Resident communications module identified in Table 2 above. The table gives no revision number. |
| EMAS 2900 kernel | 26 February 1980 | Later machine |

Rees had no machine-readable copies to hand. In the [2002 correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt), search for “We have access to the EMAS archive!” (3 November, line 21700) and “trawled for goodies” (around line 22740). Rees’s account yielded System 4 SKIMP. Toal reported that permission had been obtained and the archives of Rees, Jeff Tansley and Peter Ross searched. The messages do not inventory every file. A collection of printouts could have followed a separate route.

## Checking apparent matches

The [public user index](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt) covers released material. Machine-specific includes, instructions and banners are more useful than filenames.

| Candidate | Evidence |
| --- | --- |
| [SUP23S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/sup23s.txt), [SUP24NS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/sup24ns.txt), [SUP29CS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc01/sup_sup29cs.txt) | EMAS 2900 and SUP29 identifiers |
| [ISUP12FS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/isup12fs) | IBM page zero, EMAS/370 |
| [SYS_SUP009](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/sys_sup009.txt), [010](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/sys_sup010.txt), [011](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/sys_sup011.txt) | PDP-11 instructions and processor status address |
| [EMAS-A START](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/Emas-a/start.txt) | Three aliases |
| [XOUT](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/xout) | Director build commands naming d.b01conn and d.b02direct. The file lacks their source and a confirmed 4/75 target. |
| [EMASGEN01S and EMASGEN02S extracts](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html) | The first defines target instruction codes. The second discusses the IMP compiler’s internal operands. Neither extract supplies a System 4 boot-volume build procedure. |

Compare a new listing against the [173 entries in the specification index](EMAP-INDEX.md) and the contemporary module names above. A match to the design alone cannot identify a production revision. Record the listing header, date, module name, target instructions and any linker map before assigning a release.

## Draft enquiry for Edinburgh University Archives

The [Heritage Collections enquiry service](https://library.ed.ac.uk/heritage-collections/using-the-collections/enquiries-service) can check unpublished handlists and may be able to supply photographs. For the printed listings, the title page and last page with any revision or compilation details would be the most useful first request.


Could you check the Computer Science and ERCC departmental records or point me to the custodian of the following material?

* The December 1970 EMAP System 4/75 reference copies of source and system, including transfer lists, tape labels or disposal records.
* The catalogue or chapter list of the first 1972 EMAS-A file archive volume, later copied by Andrew McKendrick, and any successor EUCS media catalogue, CD archive export or 2002 extraction inventory.
* David J. Rees’s printed listings of Director 714 (30 June 1972) and CEDRIC 703 (2 June 1972), or any associated System 4 Supervisor, CONTROL3, CONTROL4 or MAIN listings.
* System disc directories, link maps, generation decks or dump analysis records for EMAS 729 on 24 August 1972, especially SPAM, PART, CEDRIC and FAST.
* The August 1975 ERCC B-machine performance experiment, including EMAS 814, Volumes 834, Demons 877 and Director 871 or 872. A system generation log or the correction made between runs D and E would help identify the right versions.

I would welcome a shelfmark, a photograph of a title page or a referral to the current custodian. A list of system filenames and version dates would be useful even if access to the files is restricted.

### Bob Eager’s assessment of the surviving systems

[Bob Eager’s lecture index](https://www.bobeager.uk/emas/index.html) separates the 4/75 papers and preliminary user manual from the 2900 implementation material. His [November 2022 CCS slides](https://www.bobeager.uk/emas/EMAS.pptx) (17 and 33–40) and [March 2025 codeHarbour slides](https://www.bobeager.uk/emas/EMAS_codeHarbour.pptx) (29–37) explain his choice of EMAS 2 for reconstruction. He considered the original 4/75 operating system source probably beyond reach. This assessment leaves open the survival of individual listings and compiler sources. It gives no inventory of the EUCS optical archive.

The missing assembler and tape boot block he identifies concern the 2900. The 2025 slides report partial execution of CHOPSUPE on his simulator. These are dated project reports, separate from the later MisterWibble1974 build. For the relevant part of the recorded lecture, [start at 1:00:50](https://youtu.be/khnu7R3Pffo?t=3650).
