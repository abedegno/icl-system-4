# What the 2900 notes tell us about the 4/75 transfer

The strongest new lead for ERCC28 is a **directory generated from the online file indexes**. For VTAPE the most useful evidence is a handwritten instruction dated 25 April 1977. The page references below use the combined [EMAS 2900 Notes](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=1) scan, including its dividers. These are records of the 2900 and its interfaces to the earlier system. Keep them separate from the 1969 design and EMAS 729.

## Finding the person behind an account

[Director Note 12, pp. 66–67](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=66) marks each field for online or archive use. OWNER applies to both and gives a six-character account code. SURNAME is marked only for the online index. Byte 15 contains the head of a linked list in pool zero. Reading the bytes immediately following it as a name would give the wrong result. [Director Note 4, p. 26](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=26) defines DSFI item 18 as the initials and surname, up to 31 characters.

This changes which records would be most useful to request.

1. **A 2970 directory from around November 1978.** [Pages 509–510](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=509) describe MANAGR's USERNAMES command, also called LISTNNT. The all-filesystem option can create a file named USERNAMES in the caller's account. Search printed listings for the heading `Directory of Usernames` and the expression `Updated at`. [MAINT14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/managr/maint14.imp), lines 2362–2398 and 2430–2445, reads DSFI item 18 and writes initials, surname, account, filesystem and upper-case surname. It omits entries missing either name component. This is a later implementation. [Page 496](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=496) names release 7, MANAGR.MANPRGS_MAINT07, in 1981. Whether the directory option already existed in 1978 is unresolved.
2. **An online index dump or a PROBE INDEX listing.** [Page 535](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=535) identifies C. McCallum's utility. [PROBEINDEX34](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/managr/probeindex34.imp) prints the name under `OWNER IS` at line 356. Its routines at lines 1480 and 1712 explain how to traverse and print the cells. [Page 12](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=12) describes a different USERNAMES command in DIRECT, useful for finding the index's location on disc.
3. **An INACTIVE USERS report.** [Page 501](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=501) gives the last-use date, account, filesystem, surname and delivery fields. This could help with a benchmark account that fell into disuse. [Page 504](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=504) also shows why a recorded name can apply to an entire class of accounts.

### Check against the actual boot capture

Run `node verify-2900-index.mjs boottape.bin` with the [Edinburgh image](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/boottape.bin). The verifier checks the known image hash, follows the name cells, then walks each filename area from NAMSTART to NEXNAM. Offsets are hexadecimal from the beginning of the file.

| Index | Account | Surname cells | Recorded name | Tape entries and first character offsets |
|---|---|---|---|---|
| 150000 | ERCC08 | 6 → 7 → 8 → FF | P.D.STEPHENS | TAPE64Y at 1507E9 |
| 15D000 | ERCC07 | 6 → 7 → 8 → FF | P.D.STEPHENS | TAPE64S at 15D961 and TAPE64Y at 15D96A |

Both indexes point to a link array at relative offset 0x100 and a cell array at 0x240. The first name cell is at 0x240 + 4 × 6 = 0x258. This is direct evidence that adjacent accounts could carry the same name. The capture has no literal ERCC28. The [MAIL example on p. 362](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=362) associates Shaw with ERCC27 on the 2972. ERCC28 on the 2970 remains unassigned in our evidence.

The entries establish filenames only. The source and object bodies have not been recovered from these indexes. The handwritten [TAPE64A layout, pp. 443–447](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=443) describes a nearby version. The suffix A means an exact version match would require further evidence.

## VTAPE and the two transfer paths

| PDF pages | Observation | Consequence |
|---|---|---|
| [277](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=277) | The handwritten Spooler sheet dated 25 April 1977 describes process 4 accepting PRIME and RELOAD and specifies VTAPE as the writer. | VTAPE was documented by April 1977. The example has a placeholder volume name. It gives no source version or link to BENCH1. |
| [483](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=483) | On 9 February 1978 McLeod describes System 4 VTAPE feeding the 2970 VOLUMS transfer operation. READVTAPE reads the other way. A printed chapter and filename listing was kept near the 2970 backup reels. | Ask about line-printer listings alongside reels. The reference concerns backups and cannot establish that a BENCH1 listing existed. |
| [241](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=241) | By 7 March 1978 the list of VOLUMS duties includes restoring System 4 tapes. | Search both early Spooler material and later VOLUMS material for the history of the reader. No date for the handover is established. |
| [73–76](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=73), [90](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=90), [292](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=292) | The handwritten diagrams separate interactive and remote-job paths. The front-end instructions mention the 11/45 link to the 4/75. The 4/75 knew the 2970 as .P49. | Search job-control records for .P49. No evidence here determines which path BECKON used. |
| [272](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=272), [267](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=267) | The June 1978 charging routine sent dated usage and file-space records to ACCNT4 on System 4. The June 1980 revision names a different package, ACCNTS.PDCHARGE. | This is an independent account-activity trail. The earlier record format gives a code, time and charge, with no surname. |
| [488–489](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=488) | McLeod identifies the System 4 tape-mark routine WREOFMT and its successor WRITETMMT. READMT requires a supplied length on the 2900. | These names can help classify unattributed IMP listings. |
| [442](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=442), [448–456](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=448) | The handwritten TAPE62 sheet names ERCS04.TAPE62S and TAPE62Y. The later TAPE75 note describes a rewrite. | Check for an EBCDIC VOL1 at offset 0 or after six bytes with the first four zero. The [TAPE75 source](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sup28dsrce_tape75s.txt), lines 503–509, implements this check. Header recognition alone cannot prove the recording is a VOLUMS transfer. |
| [490](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=490), [495](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=495) | COPYTAPE copies a complete tape. COPYARCH changes the name in chapter headers and can preserve numbering by inserting dummy chapters. | A derivative backup may have a different serial. No evidence shows that either F1 reel was copied this way. |
| [556](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=556), [559](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=559) | TRANSFER describes a restore operation. The four managed lists cover backup, archive, export and secure volumes. | Lack of a BENCH1 entry in those lists would not settle whether the transfer tape existed. |

The [benchmark instructions, pp. 3–7](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=3) remain the direct evidence for F1UTIL and F1PROC. The [independent BENCH1 photograph](https://www.gtoal.com/history/20160812_125333.jpg) describes a fixed label. The combined volume asks for a label. No additional copy of MANAGR.F1SCRIPT, ERCC28.BENCH or the reels was identified.

## Corrections for interpreting surviving code

* **File conversion.** [Pages 322–324](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=322) describe the July 1977 design. There was space for eleven characters in the partition directory. [Page 331](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=331) gives the actual limits of eight on the 4/75 and eleven on the 2970 and discusses the need for conversion. Preserving a tape envelope does not guarantee readable member contents.
* **Object linkage.** [Page 344](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=344) lists slot 13 as zero, while [page 346](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=346) assigns it to initialisation. Both [LINK27S, line 363](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/system/link27s.imp) and [LOAD44CS, line 2495](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/load44cs.imp) follow it. Preserve nonzero values. To test whether MAKEY defines MAKEVCON, inspect the procedure entries in list 1 on [page 345](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=345). Finding a reference in lists 7 or 8 would only show that it calls the routine.
* **System files.** [Pages 491–493](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=491) distinguish the fixed Supervisor, Director and process basefiles. The Director diagram gives type 11 but the text documents a temporary copy of word 7 in word 3. Filtering solely on the nominal type risks losing examples. [Pages 470–471](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=470) describe user-file loading separately from the initial boot. [Page 475](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=475) describes a particular IPL layout. The [recovery report](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/README) records a different sequence of tape marks and files, so that image cannot be treated as a complete installation by assumption.
* **Handwritten amendments.** The 2950 DCU note has an extra allocation action on [p. 424](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=424) and a correction of the normal completion pointer from P1 to P5 on [p. 426](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=426). These are annotations to a particular 2900 variant. They are insufficient evidence for changing the System 4 emulator.

## Review record

The scan is 564 PDF pages, SHA-256 `5df971fe5e4b0349b1b084b4337a65de422a954cb6f577e44727a18e652fd339`. I visually surveyed all 564 page images in contact sheets, compared two OCR passes, and enlarged selected pages and handwritten regions. This was a survey for historical evidence, not a verified transcription of every line. Small annotations and faint characters may still be missed.

The local reading guide `EMAS-2900-review.html` in the parent workspace includes a link for each page, subject groupings and individual observations. Its search combines OCR terms and editorial notes, so a search match can originate in commentary. Always check the image. The following table gives the coverage independent of that local file.

| Pages | Material examined |
|---|---|
| 1–7 | Cover, test users, F1 utilities and installation |
| 8–70 | Director calls, commands, errors, online and archive indexes |
| 71–122 | Front end, protocol diagrams, listings, modes and plotter encodings |
| 123–126 | File transfer controls and handwritten commands |
| 127–212 | Engineering sheets, register tables, fault diagrams, handwritten TCSS, dual systems |
| 213–233 | IMP calling conventions, debugger, language changes |
| 234–239 | Scientific Jobber |
| 240–260 | Operator messages, schedule, access controls |
| 261–275 | Migration, inter-machine transfer and accounting |
| 276–316 | Spooler, queue layouts and job input |
| 317–397 | Subsystem, object tables, mail, editor, compiler options |
| 398–457 | Supervisor, memory, device handlers, tape records, service numbers |
| 458–479 | Disc locations, startup, date format and diagnostics |
| 480–545 | Dump, conversion, file maintenance, tape and editing utilities |
| 546–564 | VOLUMS operations, recovery and tape header layout |
