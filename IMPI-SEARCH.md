# Searching for Edinburgh's IMP interpreter library

The public collections preserve the names of the libraries, the interpreter source and the older system routines. I could not recover an original 8e IMPIOBJ, an IMPILIB directory, or the matching System 4 implementations of IIGEN, LOAD and SIGNAL. The [guest reconstruction](src/impi8e.imp) remains separate.

## Three names, two different searches

| Name | Evidence | What it would tell us |
| --- | --- | --- |
| ECSC17.IMPILIB | [SOAP instructions](archive/impis.txt#L13722) and [DEPTFILE](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/deptfile.txt), lines 184–191 | The SOAP instructions select Robertson's library. DEPTFILE groups SOAP and IMPI together. Neither establishes that this copy contained 8e. |
| CSDEPT.IMPILIB | [Standalone guide](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impidoc.txt), line 26, and [departmental catalogue](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/contents.txt) | A directory could identify the object files used for the public commands. The guide does not specify a release suffix. |
| CONLIB.IMPIOBJ | [INTSYSS defaults](archive/impis.txt#L10038) and [RUN call](archive/impis.txt#L10650) | The launcher constructs this name. A surviving object could establish which services were linked and which were external. [INTDOC](archive/impis.txt#L14177) separately names CONLIB.IMPILIB. |

The distinction matters. APPENDLIB selects a library for command lookup. IMPI then calls RUN with a separately constructed file name. Finding either file would still leave open whether the shared system services were stored elsewhere. [IMPIT and ITEST](archive/impis.txt#L10669) also allow a local IMPIOBJT or a supplied object name. The comments at lines 973 and 1139 of [8e](archive/sints8e.txt) mention INTSYSTY. That spelling is a search lead, not proof of another file.

## What the recovery project found

Graham Toal's [project correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) records permission from Robertson on 18 February 2002 (lines 5760–5769). On 2 October Toal identified ECSLIB as a lead (16512–16520). On 3 November he was still seeking that index (21749–21752). The 22 February 2003 update reports access to IMPI and SOAP (23713–23720). It gives no object name, release suffix or tape chapter. The correspondence supports searching ECSLIB but does not establish recovery of the three requested files.

I compared the [2004 user index](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt) against the [public ECSLIB tree](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/). I read 241 of 242 indexed regular files, including all 240 text files and the LAYOUT HTML file. All 241 sizes agreed, totalling 4,869,949 bytes and 221 distinct SHA-256 values. The only missing entry was the 183-byte `emas-a/commands/createcon/ZZZ`. Its contents are unknown. The index contains no directory for ECSC17, CSDEPT or CONLIB. The separate [CONLIB listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/conlib.list) does not enumerate archived files.

Internet Archive metadata returned no result for IMPILIB, IMPIOBJ, ECSC17 or INTSYSS. Wayback catalogue queries returned no successful captures for the three account prefixes under Edinburgh's users tree or the missing ZZZ path. This only covers those spellings and locations.

## A second witness to the calling convention

The [language collection](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/impi/) has three SINTS listings.

* [8e](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/impi/impi8e.imp) matches the project's 282,529 bytes exactly. Its second location supplies no independent build.
* [8d](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/impi/impi8d.imp) differs from the IMPIS member by a NUL and a space on line 1337. [The separate INTSYSS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/impis/intsyss.txt) matches that member of IMPIS byte for byte.
* [8.5](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/impi/impi8.5.imp) bears the header `2-5-77 20.20 SINTS`. Lines 577–579 pass a byte count to IIGEN. Lines 307, 774 and 801 declare SIGNAL and use it to remove and stack handlers. Lines 985–994 declare the six-argument LOAD and request S#I8PERM. These calls corroborate 8e. The listing contains no bodies for these system routines. An unchanged compile under IMPS 9/18 with 0x810040 failed. MAIN is used at line 5228 without the table declaration found at the start of 8e. The [separate 8.5 experiment](IMP85.md) tests the two omitted sections against both earlier listings and supplies them in memory.

## The exact names on the 2900 reel

The [Edinburgh boot tape](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/boottape.bin) has seven counted S#LOAD names and four counted S#SIGNAL names. Raw counts include apparent references and repeated pages. Following procedure chain 1, as identified by [OBJANAL6S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/eutils/objanal6s.imp) line 332, yields [195 procedure entries](impi-2900-exports.tsv) including one of each.

| Entry | Record offset in image | Link value | Descriptor word |
| --- | --- | --- | --- |
| S#SIGNAL | 0x1807A4 | 0x37784 | 0x020006A0 |
| S#LOAD | 0x171E9C | 0x36E7C | 0x020003B0 |

The load-data header at 0x171948 starts with 14 and points to 0x377D8. The inferred mapping uses physical pages 0x171 and 0x180 with a 32-byte bias. Every backward link lands on an aligned record whose counted name and padding end at the next record. The final link is zero. This recovers a procedure directory, not the complete executable. There is no IMPI, IMPIP or S#IIGEN in this chain.

At expanded offset 4640 the [tape distribution](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/emas2900boot.tar.gz) contains 502,454 bytes identical to [TOTAL0115S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp). The complete boot binary starts at 508928. The accompanying SS 1.15 source declares LOAD with a 31-character name, type and flag at line 8432. SIGNAL saves a program counter and local name base at lines 671–695. SINTS 8e expects a 15-character name, type, destination address, two bounds and flag. It passes a saved register area to SIGNAL. The 2900 procedures cannot be substituted on that evidence. The source and binary have not been proved to be the same build.

## Following Robertson beyond ECSLIB

The department's [interpreter entry](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/deptfile.txt) associates P. Robertson with ECSC17. The [project correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) calls it PSR's Impi at line 16520 and Peter Robertson's IMPI at 23716. [Robertson's thesis](https://www.gtoal.com/imp77/psrthesis/psrthesis.txt) supplies the full name Peter Salkeld Robertson.

ECSC17 is an unreliable author identifier across collections. [NEWUSERS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/generals_newuserss.txt) line 42 pairs it with Gordon Hughes. [FROMJGH](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/fromjgh.txt) copies EDWIN files from that account. Neither gives a handover date. The [HASPS source](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/generals_hasps.txt) includes ECSC17.IMP77SPECS. The [DEC-10 manual](https://history.dcs.ed.ac.uk/archive/dec10/imp/3b35b.mem.html) also refers to ECSC17.LISTVARS. These are useful search terms. I found no evidence linking another personal account to the missing objects.

The [DEC-10 collection notes](https://history.dcs.ed.ac.uk/archive/dec10/README.txt) credit the compiler to Robertson and the runtime library to Keith Farvis. Its [installation instructions](https://history.dcs.ed.ac.uk/archive/dec10/imp/instal.doc.txt) identify IMPLIB.REL and PERMS.IMP for TOPS-10/20. IMPLIB.COM supplies the runtime sources. I found no plain-text evidence for the Edinburgh IMPI library in the [tape image and extracted files](https://history.dcs.ed.ac.uk/archive/dec10/imp/) examined. Packed PDP-10 text can evade this check.

In [Graham Toal's IMP77 collection](https://www.gtoal.com/imp77/) I searched 114 expanded members of Imp77_Core_Environment.tar, i16s103.zip, i32s103.zip, imp-1.03.tar.gz and clib.zip. No member name or content contained IMPILIB, IMPIOBJ, ECSC17, IIGEN, SINTS, INTSYSS, I8PERM, CSDEPT or `CONLIB.` in case-insensitive ASCII. The [1976 pass one](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/imp77/pass1-1976.imp) identifies itself as R. D. Eager's Kent DOS adaptation. The [architecture collection](https://www.gtoal.com/imp77/history/arch/) lists ARM, Interdata, PDP-11, Perkin-Elmer, VAX and x86. These checks leave renamed files and private holdings open.

## Repeating the search

[The inventory](impi-search.tsv) gives each URL, original byte count, SHA-256 and match counts. It includes overlapping sources, catalogues and distribution copies. The two GitHub snapshots are pinned by commit. The scanner reads local inputs only.

```sh
python3 scan-impi.py boottape.bin emas2900boot.tar.gz recovered-directory > results.json
```

The scanner examines ASCII and CP037 at arbitrary offsets, preserves binary name lengths, checks the four-word INTPERMS header and decodes the procedure chain only for the known image digest. For gzip it scans the expanded stream, including tar headers. Nested compression, missing pages, split strings, other encodings and renamed files can evade these checks. A positive control on the reconstructed 8e image found all eleven counted names and the PERM header at byte 4424. That local image is excluded from the inventory.

The most useful outstanding evidence would be a contemporary library listing or link map for IMPILIB and an account export including archived files for ECSC17, CSDEPT or CONLIB. An object with the 8e banner and a byte-oriented IIGEN would merit examination even under a different name.

## The missing master monitor

I found two independent references to S#MDIAG in ERCC07. Neither contains its implementation.

* [NPROC19S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/nproc19s.txt) is dated 5 December 1977. Line 7 declares three integer arguments, PCOUNT, FAULT and INF. At line 1443 the .M command calls `MDIAG(OLDREG-4,0,0)`. That places the saved counter immediately before register zero, consistent with [SINTS 8e](archive/sints8e.txt#L7425) passing SIGAREA+4. The adjacent .A command at lines 1445–1449 loads registers 4–15 from COMREG(36) and branches through register 15. This independently supports the interpretation of that cell as a recovery context.
* [IBM_IPERM97S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/ibm_iperm97s.txt), lines 858–864 and 890–892, loads the address of UPC and two arguments into registers 0–2. It loads registers 12–14 from MDIAGEP and branches through 14. The descriptor includes the counted name `0753234D44494147` (S#MDIAG). This is evidence for the call convention only. I found no corresponding body in the other ten indexed ibm_ files. In particular, [IBM_IMP01S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/ibm_imp01s.txt) describes a different four-argument NR interface at lines 1638–1660, with an explicit LNB and a descriptor at GLA+40.

[8e](archive/sints8e.txt#L688) defines a three-word DIAGFM record for the dictionary, register 9 and the diagnostic pointer. It [marks the pointer](archive/sints8e.txt#L1061) at GLA+4 with X'60' and [fills the record](archive/sints8e.txt#L1133). The [1977 listing](archive/sints85.txt#L647) does the same. The earlier [PDIAGS](archive/impis.txt#L10775) maps language numbers above five to zero. A convincing replacement would have to account for the interpreter's language tag, data layout and return context.

The later [NDIAG07S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/ndiag07s.txt) and [NDIAG40S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/ndiag40s.txt) still print “MDIAG FAILS”. Both take a fourth argument and use LNB. Their language 6 cases say “NO TRACE CODE” and “OPTCODE” respectively. The four [ERCC07](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/) PDIAGS variants also require LNB. I excluded these as replacements.

A second pass over 6,182 regular members of the six distributions in [the inventory](impi-search.tsv) (emas2900boot, imp80-tmp, emas2900, EMAS3-Revived, imptoc and emas2) found none of `I8DIAG`, `S#MDIAG`, `MDIAG(`, `DIAGFM`, `MONITORCONTEXT` or `BRKR9AD` after uppercasing and removing ordinary spaces. That search covers readable spellings in those members. It cannot rule out packed files or differently encoded objects. The [working reconstruction](IMP8.md#local-variables-in-8e) still relies on the IMPIS monitor.

### Other names for the master monitor

The [additional inventory](mdiag-search.tsv) records 18 downloads from ERCC07, ECSC01 and ERCS07, including the compiler sources whose opening comments mention MDIAGS in Edinburgh's [user file catalogue](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html).

* [MUPERMS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/muperms.txt) is P. Stephens's release 8 PERM for SIM2. The release number alone does not identify the interpreter. P31 branches to MONITOR. Lines 158–174 place MONITOR, TODIAGS and several other labels at the same IDL instruction. There is no variable printer there.
* [PIMP01S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/pimp01s.txt) and [PIMP02S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/pimp02s.txt) both mention MDIAGS at line 21. Following the symbolic name MDEP from lines 30–31 to the %MONITOR branches at 2787 and 2793 identifies their actual external reference as S#NDIAG. [PERQ_IMP01S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/perq_imp01s.txt) shares the comment.
* [MINDIAGS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/nrsrce_mindiags.txt) and [NDIAG06S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/nrsrce_ndiag06s.txt) take the extra LNB argument. In NDIAG06S language 6 selects the no-trace path. [RTNDIAG](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/ds20imp_rtndiag.txt) identifies itself as a shortened Pascal runtime variant. [GLDNDIAG11S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/gbits_gldndiag11s.txt) targets the Gould PN6000.

I also searched the 18 files and the 6,182 distribution members described above for contiguous ASCII, CP037 and hex spellings of S#MDIAG, S#I8DIAG, BRKR9AD, DIAGFM, MONITORCONTEXT and ROUTINEMDIAG(. No matches were found in this set. It excludes the already identified callers and IMPIS. This does not rule out a differently named, packed or unindexed implementation.

The [8e experiment](IMP8.md#explicit-monitors-and-faults-inside-diagnostics) now reads the tagged record in the guest. Its handling of a diagnostic failure is reconstructed. No original 8e MDIAG body was recovered.
