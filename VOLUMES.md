# Finding System 4 files in later EMAS archives

**The first tape survives in the historical record. Its present location is unknown.** On 20 December 2002 Graham Toal reported receiving 4/75 files from Andrew McKendrick. He identified a 1970 all-IMP compiler as one of the files on the first tape written by Alex Wight’s archiver in 1972. McKendrick had arranged for the contents to be copied forward as media changed. The message gives neither a reel serial nor a catalogue reference. See [Some 4/75 goodies!](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt), lines 22791–22813.

[ERCC07/ALLIMPC1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/allimpc1) is a comparison file. Its release heading and [digest](PRESERVATION.md) help identify copies. The public directory timestamp is from 2008. A catalogue entry or extraction log would be needed to attribute this copy to the 1972 tape. Text conversion or changes in padding could alter the digest.

## Read a copy locally

The [TypeScript reader](src/volumes.ts) runs separately from the emulator. It never starts a guest or applies permissions. Run these commands from the repository with Node. The generated JavaScript is included.

```sh
node recover-volumes.mjs hunt export.bin
node recover-volumes.mjs tap capture.tap
node recover-volumes.mjs pages aligned.bin
node recover-volumes.mjs arch '#ARCH'
node recover-volumes.mjs btapenew BTAPENEW
node recover-volumes.mjs indexbackup INDEXBACKUP
node recover-volumes.mjs tap capture.tap new-directory '#ARCH'
node --test volumes-tests.mjs
```

Use `hunt` first on an unfamiliar binary export. It searches every byte offset for a complete TFHF header page or a structurally plausible Director index. It makes no assumption about where the payload is stored. Unpack containers and compressed files first. Inputs must fit in memory.

Use `tap` for the [emulator’s framed tape format](src/tape.ts), with little-endian lengths, even padding and zero-length tape marks. Use `pages` only for known consecutive 4,096-byte pages starting at offset zero. Flat files lose physical boundaries and cannot prove which pages were consecutive on tape.

Both modes print JSON. An optional fresh output directory receives a manifest, SHA-256 digests and files named by zero-based record number, counting marks. Contiguous TFHF chapters yield a `.header` and a `.pages` file, retaining padding. A failed size, boundary or label check prevents that extraction. The optional final argument supplies an index. With a good checksum, `matches` lists descriptor offsets agreeing on serial, chapter, owner, filename and page count. A match leaves the contents and date to be verified. Keep the original capture and restrict access to the output, which may contain personal information.

## Wight’s predecessor

[A. S. Wight, The EMAS Archiving Program, EMAS Report 5](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%205.ocr.txt), lines 135–167 and 193–222, describes the service in March 1974. Sixteen months of operation puts its start around November 1972, consistent with Toal’s account. Wight also mentions an earlier, simpler system. No evidence fixes a particular month or establishes the first reel’s exact layout.

MANAGR and ENGINR ran the backup and archive programs. MANAGR held an index for each file system quadrant. FINDFILE looked up entries. RESTORE sent VOLUMES a tape address and required the file identity to agree before adding the file to the user’s index. The operator’s printed run log could also locate files. Wight explicitly describes separate dumps for the Supervisor and MANAGR files. A missing Supervisor in a user archive would be unsurprising.

| Evidence | Physical sequence | Reader behaviour |
| --- | --- | --- |
| March 1974 service, 800 bpi, nine tracks | 80-byte chapter header, one metadata block, up to 1,024 file blocks. Each block contains 4,096 data and 24 identification bytes. | Save a candidate as a raw `.chapter` including the header and all 4,120-byte blocks. The placement of the identification bytes is unresolved. |
| Proposed 1,600 bpi replacement, figure 2 | 80-byte volume label, then for each file a mark, one identifier page, another mark and data pages. Two final marks. | Flag the local pattern only. A single-page file followed by another file can mimic it. No automatic joining across marks. |
| VOLUMS 20R restore path | One header page followed by the stated number of data pages, with one tape mark per file. | Check the header and page run. Keep the metadata separate. |

The 26-byte header in [MAGIPLS](TAPE.md) belongs to a different use of the medium. The reader does not treat arbitrary 4,120-byte records as user files.

## The surviving program family

In [his 2 March 2002 account](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt), lines 10324–10334, Bill Laing distinguishes his rewrite of Wight’s backup program from his subsequent work on VOLUMS. He describes restoring files from EMAS A and B on the 2900. His recollection about maintaining the crash analyser is tentative.

The following paths are in [Bob Eager’s EMAS 2 source distribution](https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz), SHA-256 `b506c579a04f54d612c30f7e237c493ab01ea97ada7bb60bac9e2b938377a426`.

* `enginr/mag5s.imp` bears Laing’s name and the date 28 September 1978. CHAP POSN uses relative tape positioning and an extra forward step after a backwards seek. CDM added bulk movement and reverse mark skipping in March 1979.
* `enginr/tapecop6s.imp`, 20 June 1980, explicitly supports 4/75 and 2900 tapes in CHECKTAPE and FCHECKTAPE. Lines 34–40 and 306–314 corroborate the common header and chapter checks. The copy path can create NONAME/DUMMYEMPTY placeholders after a read failure. Preserve any such entry as evidence of a gap.
* `volumes/vols20r.imp`, 23 January 1984, is the sole version identified in the distribution’s volumes/readme.txt. Its change log dates the 4/75 restore fix to 14 March 1980. See lines 676–681, 3046, 3112–3134, 3799–3828, 4406 and 5180–5197.
* `enginr/dump29es.imp`, version 29E of 9 May 1984, implements PRINT DUMP for a 2900 store image. `gutils/dumparch.imp` instead dumps a connected #ARCH index. Neither establishes the implementation of Laing’s 4/75 crash analyser.
* [EMAS 3 VOLUMS 1U](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas3/volumes/s1u.imp), 9 June 1986, lines 836–842, 3527 and 3547, retains the header prefix and 4/75 exception. Later fields include an EMAS version and file index. This is a later witness to compatibility. The original 4/75 VOLUMS and Wight’s program remain unlocated.

### Earlier documentation of the tape format

[C. D. McArthur’s Volumes Note 1](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Volumes.pdf#page=2), dated 16 March 1979, describes version 17A facilities. [Printed page VOL1-16](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Volumes.pdf#page=17) independently confirms the 80-byte VOL1 label, a tape mark, chapters separated by marks, and two final marks. Each chapter starts with the header page followed immediately by the data pages. EPAGES excludes the header. The declared header fields agree with the later 20R map below. This dates the documented 2900 format to March 1979. The original 1972 layout remains unverified.

The [cover note](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Volumes.pdf#page=1) qualifies the [recovery design](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Volumes.pdf#page=14). The nightly secure tape existed, but this version had yet to add backup entries to users’ #ARCH indexes. RECREATE therefore produced no REPLACE requests. For later backup entries the design compares the entry date with the tape’s last write-ring mount to detect reuse. This check requires the corresponding tape inventory. The local restore command only compares the descriptor and header dates.

[ERCC User Note 54](https://www.ancientgeek.org.uk/EMAS/ERCC_User_Notes/ERCC_User_Note_054.pdf#page=4), September 1985, describes restoring the most recent copy by default and selecting an older copy by date. In the source bundle, subsystem/seprtn14s.imp lines 3042–3064 parse the 2900 file and date arguments. Director’s b07archive.imp DRESTORE at line 791 resolves the tape serial and chapter for VOLUMS. AWAITRESTORES in seprtn14s.imp lines 2834–2838 uses an empty filename to wait in a batch job. The [April 1980 conversion guide](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Service.pdf#page=4) lists ARCHIVE and RESTORE among 4/75 commands. The 2900 code demonstrates a later implementation of that interface.

### Tape header map

Offsets are decimal from the start of the header page. The reconstruction uses big-endian words and length-prefixed printable strings. The physical VOL1 label is separate. VOLUMS translates its first 80 bytes to EBCDIC, with the serial at bytes 4–9. TIPL and STIPL labels occupy 264 bytes. The reader also accepts translated ASCII labels.

| Byte offsets | Fields and interpretation |
| --- | --- |
| 0, 7, 14 | Tape serial, user, filename. The filename reserves 16 bytes including the length. Restore accepts 1–11 characters. |
| 30, 39, 48 | Date, time, type. Each has eight characters of capacity. A type ending in 4/75 permits an empty time and causes VOLUMS to ignore incompatible permissions. |
| 57–59 | Three spare bytes |
| 60, 64, 68 | Chapter, data page count, file system. The reader uses Director’s chapter range 1–4,095, VOLUMS page range 1–4,096 and file system range −1–99. |
| 72, 76, 80, 84, 88, 92, 96 | PERMS, OWNP, EEP, ARCH, CODES, SSBYTE, CCT |
| 100, 104, 108, 112, 116 | Three words labelled spare in 20R, then RECORDS and OFFERED TO. The writer puts CHECK PAGES at 100. The remaining permission area is retained verbatim. |

The `system4` flag records only the suffix test. A file copied through another system could lose this marker. No creation date or machine identity can be inferred from its absence.

### Indexes and backup inventories

* Director’s `c03formats.imp` defines FF and AFDF. In `b03user.imp`, SET FILE INDEX places the permission area at 128. Read SDSTART, PDSTART and FDSTART at 0, 4 and 8. Owner is at 32, size in half KiB at 39, name at 40 and file system at 52. MAXFILE at 60 gives the byte limit. If zero, SUM uses the size byte multiplied by 512. Sum the big-endian halfwords modulo 65,536 excluding the four-byte checksum at 84.
* `director/b07archive.imp` defines the six-digit base-36 serial, compact date and descriptor traversal. From FDSTART, each 32-byte descriptor has a name at 0, unsigned serial at 12, pages at 16, date at 18, last restore at 20, six status bytes at 22–27 and chapter at 28. Type at 27 is 0 for archive or 1 for backup. Date packs years from 1970 above four month bits and five day bits. Skip empty and .NULL slots.
* In 20R, BTAPENEW uses the start pointer at byte 4. NEXT and LAST precede 256 serial/date pairs of 16 bytes. Walk NEXT through the slot before LAST, wrapping at 256. See lines 699–701 and 7749–7762.
* INDEXBACKUP stores file system, count, date and time at 32, 36, 40 and 49. Each user record from offset 60 occupies 708 bytes. It preserves account metadata. Individual file contents must come from elsewhere. See lines 6501–6523 and 6651–6668.

## Search record and next enquiry

A byte scan of 1,408 local ERCC study files, 57 further Edinburgh downloads and 911 regular files from the EMAS 2 distribution covered 69,735,746 bytes. It found no complete recognised TFHF page, structured #ARCH index or matching framed tape. These counts include source material and possible duplicates. The [released user collection](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/README) is selective. The [McKendrick staging files](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/McKendrick/README.txt) concern paper tape. The [EMAS 2](https://github.com/MisterWibble1974/emas2900) and [EMAS 3](https://github.com/FlyGoat/EMAS3-Revived) repository trees contained later VOLUMS sources. I found no identifiable first-reel image in either listing. The reader has only been tested on synthetic positive examples.

The [2002 correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) records the EUCS CD jukebox transfer (1256–1267), account register (16512 onwards), access through McKendrick, Keith Farvis and Gavin Gray (21709–21717), and release restrictions (22745–22746). It does not identify a CD containing the first reel. The most useful enquiry for [Edinburgh Heritage Collections](https://library.ed.ac.uk/heritage-collections/using-the-collections/enquiries-service) is therefore about the migration records.

> Could you help trace the first EMAS A archive tape written by Alex Wight’s service in 1972? Graham Toal reported on 20 December 2002 that Andrew McKendrick had preserved its contents through successive media transfers and supplied copies including a 1970 all-IMP compiler. I’m looking for the original or successor volume serials, MANAGR chapter listings, operator printouts, EUCS CD jukebox cross-references or a December 2002 extraction log. ERCC07 and ALLIMPC1 are possible search terms. A catalogue reference or the name of the service holding those records would be very helpful.

## Restoring one file and recognising system dumps

The [EUCS investigation](EUCS.md) follows the later optical archive. For a framed tape and matching Director index, choose the byte offset printed by `arch` for a specific descriptor. In this example 544 is a synthetic test offset.

```sh
node recover-volumes.mjs arch '#ARCH'
node recover-volumes.mjs restore capture.tap '#ARCH' 544 new-directory
```

The read-only ArchiveDrive model uses the emulator’s tape records. Its operator prompt follows 20R lines 424–430 and 2808. A read claim requests a tape without a write ring. OPEN TAPE in enginr/mag5s.imp starts at chapter zero and moves past the label. For a backwards seek CHAP POSN crosses one extra mark backwards, then crosses one forwards. Further reads in the same chapter advance one page at a time. The manifest records these signed moves. The model omits physical retries, concurrent claims and the operator queue. It introduces no guessed System 4 device commands.

The restore command requires a valid index checksum, matching VOL1, serial, chapter, owner, filename, date, page count and final tape mark. It writes a new file with all page padding intact. The date equality is a conservative forensic choice. The command does not re-create a user or install a file into a running guest.

### Where the compacted System 4 archives went

An [ERCC operating note on moving users between the 2980 and 2972](https://www.gtoal.com/history/20160812_124903.jpg) places compacted 4/75 tape pairs alongside existing 2970 and 2980 pairs when users came together on the 2980 in summer 1980. This establishes a migration route for the collection. The page gives no individual serials and does not identify McKendrick’s files. The [manual cover](https://www.gtoal.com/history/20160812_124207.jpg), [contents](https://www.gtoal.com/history/20160812_124221.jpg) and [introduction](https://www.gtoal.com/history/20160812_124233.jpg) survive online. The introduction says the special run was intended to convert all retained 4/75 archive files for the 2980 and new dual 2972 systems. It describes routine annual compaction separately. The photographed pages give no year for the special run.

#### Tracing the paper copy

In [Kirsty Lee’s account of the Edinburgh appraisal and Graham Toal’s comment](https://www.dpconline.org/blog/wdpd/name-that-item-in), the Centre for Research Collections reports examining more than 200 boxes from IT Infrastructure, including paper and magnetic media. Toal links his [photographic inventory](https://www.gtoal.com/history/ERCC_Trove_index.html) and tentatively identifies Rachel Hosker as the recipient of material he handed over. The [box list](https://www.gtoal.com/history/20160812_133730.jpg) identifies Box 5 as containing EMAS manuals and Box 6 as including ERCC documentation. Neither number is a confirmed archive reference. The connection between the two collections remains unverified at item level.

The [Trove ZIP](https://www.gtoal.com/history/ERCC_Trove.zip) central directory contains 345 JPEGs. All 344 filenames in the index are present. The extra [112817(1) photograph](https://www.gtoal.com/history/20160812_112817%281%29.jpg) shows the EMAS 2900 Journal System. No further pages were identified. Internet Archive metadata searches for “archive tape compaction” and “ERCC Trove” returned no matches. Direct Edinburgh catalogue searches timed out. [Heritage Collections](https://library.ed.ac.uk/heritage-collections/collections-and-search/archives) also holds manual finding aids.

Request sections 2–8 and appendices A–D. Section 6 gives the planned tape mount order, section 8 lists NO tapes, Appendix C lists programs and Appendix D explains conversion failures. These would help identify the actual Edinburgh converter. The 1983 Kent compact8s.ems package alone cannot establish which programs Edinburgh used.

* **Class 1.** The initial set had primaries at the 2980 site and secondaries at the future 2972 site. User indexes recorded just the primary. On transfer, staff changed those references to the other reels and reversed each pair in the 2972 list.
* **Class 2.** Each host subsequently created its own pairs. The other site stored the secondaries without automatically adding them to its list. Seek both hosts’ copies of `VOLUMS.TAPEPAIRS` alongside user archive indexes. Record host, date and pair order before comparing lists.
* **Evidence of contents.** Failed writes and checks could leave entries in the list. Verify the chapter against the user index and actual tape header. Never infer the second serial by incrementing the first.

[MANAGR pairsmaint.imp](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/managr/pairsmaint.imp) lines 338–369 implement REVERSE PAIRS on a local copy. The free and used chain heads occupy offsets 32 and 36. Records start at 40, with two eight-byte IMP string fields and a four-byte link. Follow the used chain from offset 36 using one-based indices until zero. Check bounds and cycles. The maintenance source declares 1,000 slots while [VOLUMS 20R](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/volumes/vols20r.imp) lines 320, 703–705 and 7992–8026 allow 1,500. Preserve the distinction when identifying a recovered version.

### Which programs performed the Transition run?

The photographed introduction specifies a target format. It leaves open whether separate jobs converted file headers, payloads or user indexes. Appendix C is still needed to identify the jobs. No surviving program examined explicitly claims the Transition run.

| Source | Evidence and limits |
| --- | --- |
| [ENGINR.TAPECOP6S](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/enginr/tapecop6s.imp) | CDM dates the two checkers to 20 June 1980. CHECKTAPE and FCHECKTAPE understand both families. COPYARCH lines 188–214 change the output serial in the input buffer, preserve chapter numbering and copy the data pages. The normal path preserves the incoming type and time. This could duplicate a 4/75 chapter without converting it. |
| [ENGINR.MAG5S](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/enginr/mag5s.imp) | Implements the six tape operations declared at TAPECOP6S lines 22–30, including BULK MOVE. Lines 307–383 handle retries and page writes. A lower-level library, with no policy on archive formats. |
| [VOLUMS 20R](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/volumes/vols20r.imp) | SPOOLFILE accepts blank time for a type ending in 4/75 and suppresses incompatible permissions (3112–3134). The ordinary writer sets a fresh date, time and type (3799–3816). A restore followed by re-archiving could therefore change metadata. No Transition job tying those paths together was located. |
| [MANAGR.VTAPE5](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/managr/vtape5.imp) and [EUTILS.VTAPE06S](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/eutils/vtape06s.imp) | WRITEVTAPE is a 1980 Kent adaptation of an ERCC program. It connects an online input file and constructs a VOLUMS header. Seek the ERCC antecedent. The input interface alone does not explain how to read old reels or rebuild indexes. |
| [MANAGR.TARCH11](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/managr/tarch11.imp) | CDM records a substantial rewrite on 12 November 1982. MOVE ARCHIVE INDEX and RESTORE ARCHIVE INDEX call ACREATE2. COPYARCHIN handles indexes, unlike ENGINR’s COPYARCH. Earlier revisions are worth seeking. |
| [EUTILS.COMPACT8S](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/eutils/compact8s.txt) | R. D. Eager, Kent, 1983. WRITE PAIR lines 1538–1595 check existing metadata, change chapter and serial, then copy pages to both outputs. The writer preserves type and time. Its error numbers should not be substituted for Appendix D. |

**Catalogue checks.** Searched the 911 files in the [Kent distribution](https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz), including a whitespace-insensitive pass for header fields and compaction terms. Checked the [public user inventory](https://history.dcs.ed.ac.uk/archive/os/emas/users/index.txt), [previews](https://history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html) and ERCC04 listings. The [2900 listing](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc04_emas-2900) has XARCH and XARCHY, each 8,192 bytes dated 2 August 1982. Their names do not establish their purpose. Edinburgh’s TAPECOP6S, MAG5S, TARCH11 and COMPACT8S match the Kent copies after normalising line endings and trailing control-Z. They are one body of evidence.

**Earlier build to request.** The boot image below groups ERCI06.SSINIT8S, EXRTN10S, VOLS18C and TAPELIST5S at file offsets 0xF3F39–0xF3FCF. The VOLUMS history (lines 180–185 and 203–206) identifies these four module families, dates the requirement for TAPELIST6 and automatic pair registration to 14 August 1980, and records consolidation on 26 September. This explains the TAPELIST5 name without assuming it was a converter. Seek the ERCI06 build files and separate operator job decks. A lack of automatic pairing records in an earlier build does not rule out duplicate reels.

### Evidence in the Edinburgh 2900 boot image

[Graham Toal’s recovery note](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/README) separates the subsystem 1.15 source from the [binary boot image](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/boottape.bin). The latter is 2,654,208 bytes, SHA-256 `b158c9d82588958438ed9bd112bec6978b1281878991944a42b76bc359f51ce1`. The first 204 identical 4 KiB blocks begin with a length byte and EMPTY. EMAS begins at file offset `0xCC000`.

At `0x10B5EA` the bytes `04 34 2F 37 35` encode the length-prefixed string 4/75. The next two strings read “ BAD CHAPTER” and “BAD HEADER CHAP ”. These occur together in the header checks in [20R SPOOLFILE](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/volumes/vols20r.imp), lines 3112–3123. The binary independently corroborates the association between 4/75 and tape header handling. The marker here belongs to a group of diagnostic and program strings. It cannot identify a recovered 4/75 file.

[Partial recovery of VOLUMS 18C](VOLUMS18.md) identifies the linked object history, 37 named entry starts and a 31 March 1980 startup log. Its November 1979 timestamp predates the March 1980 permission fix. The notes also identify McArthur’s ERCC15 account and the Edinburgh transfer programs.

### Which tapes might contain system code?

* **System 4.** Wight records separate Supervisor and MANAGR dumps. [MAGIPLS and DUMPSRCE](TAPE.md) show how a loader or a core dump worked. Their existence leaves the exact MANAGR dump layout unresolved.
* **2900.** The surviving 20R history starts with changes dated June 1979. The 24 August 1979 entry places a system dump in chapter one of SECURE. On 4 December the operator gained RETRIEVE for the latest backup. The March 1980 compatibility changes and CHECKTAPE document 4/75 interchange. These dated changes provide limits on what can be assigned to the earlier system.
* **SECURE.** In 20R lines 3753–3765 and 5998–6015, the first system entry copies the IPL disc from address zero without a TFHF. The writer uses 0x500 pages (5 MiB), confirmed by SYSTEM NKB and the 20Q revision note. An older comment still says 0x400. The list also contains BTAPENEW where applicable, INDEXBACKUP and user #ARCH indexes. RECREATE at 6805 onwards uses INDEXBACKUP to rebuild account information, then uses catalogue data to request file replacements. This explains why a SECURE reel could be more useful than an isolated user reel.
* **EMAS 3.** VOLUMS 1U uses 0x800 pages (8 MiB). Its history warns that continuation reels can lack the system area. Its ordinary restore path allows 8,192 pages. The ordinary TFHF reader retains the 20R limit of 4,096 pages.

FCHECKTAPE in enginr/tapecop6s.imp lines 288–296 assumes a system area for EST and NRS prefixes. The scanner additionally requires a labelled first chapter of exactly one of the two documented sizes, a closing mark and no recognised 20R header. Output named .system-candidate is an unverified disc area. These heuristics can miss later serial schemes or damaged media. They do not identify an original System 4 Supervisor.

[ERCC11 and the first archive tape](ERCC11.md) documents McKendrick’s macro library, the SYSMAN directory entry and the surviving compiler copies.
