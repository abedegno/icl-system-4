# ERCC06, ERCC27 and the missing 4/75 base

I found a 2900 subsystem build that records four ERCC06 source names.
Neither BASE11S nor BASES appears in its build history. The one
contemporary document naming both files is an example of how to
rename a file during transfer.

## How far the names can be traced

[Roderick McLeod's Utility Note 4, 9 February 1978][note] describes
VTAPE on the 4/75. It gives ERCC06.BASE11S as an example input and
ERCC06.BASE11S(ERCC27.BASES) as an example with a new name on tape.
A 2970 operator could use VOLUMS TRANSFER to restore such a tape.
There is no reel number, chapter number or successful transfer report
for this example. A search of a tape catalogue should include the
destination name even if the source name is absent.

The [December 1976 guide, p. 45][guide] uses ERCC27.BASEFILE in a
FILEANAL example. That is a third spelling with no demonstrated
relationship to the other two. The [WHOIS printout][who] associates
R.McLeod with ERCC06 and S.Shaw with ERCC27 on the **2972**. It
cannot establish account assignments on the 2970 in February 1978.
ERCI06, the account in the [VOLUMS history](VOLUMS18.md), differs
by one letter.

I checked the [account index][index] and [combined extracts][extracts],
the [SM inventory][sm], the [DVD comparison][dvd], ERCC04 listings,
the unpacked [Edinburgh boot distribution][boot] and members of
[emas2.tgz][kent]. I also checked the paths in the
[emas2900][github] and [EMAS3-Revived][revived] trees.
I found no matching file. The combined extracts cover parts of files.
A path inventory cannot detect an unnamed member inside an image.
Neither account has its own directory in the public user index.
The [archive release notes][release] explain the limits of that index.

## A surviving build from McLeod's account

The [partial BASEOBJECT recovery](BASEOBJECT.md) maps 32 pages and compares
the recovered instructions and diagnostic tables with TOTAL0115S.

On [boottape.bin][bin], the partition header at 0x166000 gives a
directory offset of 0x3e250. The three directory records at physical
0x178250 name BASEOBJECT, OPTIONFILE and BASEDIR. The partition
timestamp decodes to 24 January 1980 at 13:57:38. Compare the
[MAKEBASEFILE description][util] at lines 947–987. The partition's
outer filename is unverified.

The object history starts at tape offset 0x159160. The following are
recorded timestamps, not necessarily compilation dates. Every name
in both columns has the prefix ERCC06.

| Input object | Recorded source | Timestamp |
| --- | --- | --- |
| SSPARTPD_SSLD06Y | SSLD06S | 1979-05-28 14:29:24 |
| TOTAL0111Y | TOTAL0111S | 1980-01-24 13:57:02 |
| SSPARTPD_EDIT22Y | EDIT22S | 1979-12-20 12:47:31 |
| SSPARTPD_HDEDIT18Y | HDEDIT18S | 1980-01-03 15:01:45 |

The image also contains the counted string SS 1.11 at 0x17542c.
The surviving [TOTAL0115S][total] identifies itself as SS 1.15.
It contains SIGNAL at line 671, LOAD at 8432, NDIAG at 10366 and
INDIAG at 10552. That makes TOTAL0111S a candidate for the earlier
**2900** routines. The combined object gives no per-entry attribution
to the four source files. The digits 11 in BASE11S and TOTAL0111S
do not establish common ancestry.

### Linkage evidence

Following list 1 from the object's load data finds 195 procedure
definitions. These four also have matching name and address records
elsewhere in the image. The last column gives the physical offset
of the length byte of the first matching directory record.

| Entry | Physical link record | Area and offset | Directory record |
| --- | ---: | ---: | ---: |
| S#LOAD | 0x171e9c | 0x020003b0 | 0x17ec01 |
| S#SIGNAL | 0x1807a4 | 0x020006a0 | 0x17f231 |
| S#NDIAG | 0x171cc0 | 0x020003b8 | 0x17fc95 |
| S#INDIAG | 0x171cac | 0x02000ff8 | 0x17f349 |

There is no S#MDIAG in the chain. Area 2 denotes the global area.
The directory addresses agree with a base of 0x840000 plus the low
24 bits of each entry value, consistent with TOTAL0115S lines
1758–1769. These are descriptor addresses. The 2900 interfaces
differ from [IMPI's System 4 requirements](EMASA-LINKS.md).

Run `python3 verify-ercc06.py boottape.bin --list` to reproduce the
history and list all 195 entries. The [verifier](verify-ercc06.py)
checks the image hash and reads selected, noncontiguous pages using
the [object analyser's layout][obj]. Even the name RESTORE straddles
two physical pages. It checks for both spellings in ASCII and CP037.
The first word of BASEOBJECT is inconsistent with its length.
No missing code pages or header words have been supplied.

## The May 1973 draft

[Harry Whitfield's inventory][harry] lists both the Primary Subsystem
Reference Manual of 1 May 1970 and the draft System 4-75 EMAS
Subsystem Reference Manual of May 1973. The [first mail archive][mail1]
and [second mail archive][mail2] carry the same 26 January 2001
message with the same Message-ID. They document one reported holding.
McLeod's separate store-box list in the second archive names the
**Primary** manual, with no date.

The [JHB scan directory][jhb] contains the Primary manual. Its page
footers read P.S.R.M. 1.5.70. The [Whitfield staging directory][stage]
has no identified copy of the draft. The [ERCC box inventory][trove]
includes the April 1974 paper and the June 1979 2900 Subsystem Writer's
Manual. Neither is the requested title. An Internet Archive metadata
search for the manual title with EMAS or Edinburgh, and for the two
transfer filenames, returned no items. The whereabouts of Whitfield's
paper copy after 2001 remain open.

The most useful enquiries are for a VTAPE chapter list or 2970
TRANSFER log naming ERCC27.BASES, and for the title page and contents
of Whitfield's May 1973 draft. A title page would let us compare
unidentified scans by report number, editor and revision date.

[note]: https://www.gtoal.com/history/20160812_131914.jpg
[guide]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=49
[who]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ecslib/whoisall.log
[index]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt
[extracts]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html
[sm]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/LS.txt
[dvd]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/diffs.txt
[release]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/README
[boot]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/
[bin]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/boottape.bin
[kent]: https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz
[github]: https://github.com/MisterWibble1974/emas2900/tree/bec376fd59e2808249fd0d36525f29dea1796f0e
[revived]: https://github.com/FlyGoat/EMAS3-Revived/tree/b4da0962bd527699581f4c1b7f6d9eb68e71b55d
[util]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/ssutil24as.imp
[total]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp
[obj]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/eutils/objanal6s.imp
[harry]: https://www.gtoal.com/history.dcs.ed.ac.uk/history/HarryWhitfield/index.html
[mail1]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2001-2002.txt
[mail2]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt
[jhb]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/
[stage]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/Whitfield/
[trove]: https://www.gtoal.com/history/ERCC_Trove_index.html
