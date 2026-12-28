# Which file services did EMAS 729 have?

Two changes can now be dated to **October 1972 at the latest**. Users could have files shorter than a segment and could accept or refuse ownership of a file. Both features appear in J. G. Burns’s [*EMAS User Manual*, first edition][burns]. The [metering run][run] places 729 on 24 August. No source examined here dates either change precisely enough to assign it to that build.

Harry Whitfield’s [inventory](https://www.gtoal.com/history.dcs.ed.ac.uk/history/HarryWhitfield/index.html) of [26 January 2001][inventory] lists preliminary and first editions of the manual, dated April and October 1972. The cover of the Edinburgh scan identifies the latter. Its [preface][preface] credits D. J. Rees, H. Whitfield and A. S. Wight with the system and warns that parts of the manual were already obsolete. Its [references][refs] still cite the September 1971 System Reference Manual (SRM) and describe G. Millard’s subsystem manual as in preparation. A reference to the SRM therefore cannot establish that the earlier service numbers and parameters were unchanged.

## A contemporary test case

Burns gives a [worked FILEINFO example][matrix] for MATRIX. The file occupies seven pages, starts at segment 58 in the caller’s memory, and has three users sharing it for reading. The owner has permission F and everyone else has 8. The example marks the file for archiving.

Combining that example with the [1971 service formats][info] gives the following **derived** test inputs and expectations. These are separate observations a reconstruction can check. The example illustrates command output, so it cannot tell us how many Director calls produced the display.

| Observation | Expected result under the 1971 field definitions |
| --- | --- |
| 172 from the connected owner | FLAG 0, SEGMENT 58, PAGES 7, MODE 6, VMS 3 |
| 172 from another permitted process with no local connection | FLAG 0, SEGMENT 0, PAGES 7, MODE 6, VMS 3 |
| 174 in the owner’s process | Segment 58 corresponds to zero-based record 26, byte offset 520. Only one segment is needed. Its mode word at offset 536 is 6. |
| 167 for the owner | Permission F. The permission mask and connection mode are different fields. |
| Archive marker | The 1971 reply for 172 has no archive field. Rees later includes archive status and permitted modes in [file information][disconnect]. |

Creating that seven-page file would have violated [B1.1][names] and [Z3.2.3][create]. Both require whole segments of 16 pages. Whitfield and Wight’s paper, received in October 1972, independently gives [4,096-byte file units][units] and records [two further rewrites of the file system][rewrites] after the initial simplification. Rees describes [growth and truncation][growth] between one and 1,024 pages.

## Reading the service sheets

For ordinary [SVC 254 calls][svc], the first 12 bytes of the floating-point register record include the service number. The final 20 bytes hold the parameters. Offsets below count from byte zero of the whole record. They follow from the SRM’s counted strings and alignment rules.

| Services | Evidence and limits |
| --- | --- |
| [160–161][slots] | Slot 0 returns the process owner and cannot be set. Slots 1 and 2 name the base code and GLA. Slots 3–7 are available to the subsystem. [B2.1][start] specifies R0 at the GLA and the initial instruction address 16 bytes into the code file. [Rees][header] places subsystem identifiers in the persistent index header. He does not give seven field offsets. |
| [162–164][create] | The first simple name occupies bytes 12–20. A length word starts at 24 for create. Rename’s second counted name starts at 21. A connection anywhere prevents destruction or renaming. |
| [165][increase] | The 1971 request supplies an increment in whole segments, expressed in pages. The reply declaration reads `LENGTH, NEWLENGTH`, yet the following table defines FLAG 0–7. Preserve this ambiguity when transcribing the listing. Flags 6 and 7 distinguish a connection elsewhere from insufficient adjacent virtual space. |
| [166][increase] | The 1971 call transfers ownership directly and resets permissions to F for the recipient alone. By [October 1972][offer], OFFER without a recipient revoked a pending offer and ACCEPT could supply a new name. [Rees][transfer] adds that offering blocks further use by the sender. His list numbers 14 and 15 are descriptive ordinals. Neither source assigns new SVC numbers. |
| [167–168][permissions] | An eight-character name and six-character user, each with a count byte, place the permission word of 168 at offset 28. [Burns][matrix] uses an empty user parameter for everyone at command level. [Rees][union] combines the owner or individual mask with the general mask by inclusive OR. The command syntax does not establish the special user encoding at SVC level. |
| [169–171][connect] | Connect takes two halfwords at 28 and 30, segment and mode. Modes 2 and 3 are private, 6 and 7 shared. Shared connections must agree on mode. [Z3-8][annotation] has a handwritten 7 beside an apparent top-segment overflow condition. Its date is unknown. Disconnect returns position and size in segments. Change mode takes a full word at 28 and lists invalid segment as flag 5 despite having no segment argument. |
| [172–174][info] | File information separates local position from global mode and connection count. [173 and 174][maps] take the address of a writable array of 20-byte records. The last word is pages for 173 and mode for 174. The former returns a count bounded at 100 in this edition. The latter returns only FLAG and fills 96 slots for segments 32–127, repeating a file across its segments. The scan jumps from Z3-10 to Z3-13. The visible text gives no empty-slot encoding. |

## What to look for in a listing or dump

[Rees’s figures 2–4][layout] give a way to test a candidate index page before assuming a particular disc origin. A 128-byte header precedes 128 descriptors of 24 bytes each, then 224 four-byte list cells starting at byte 3200. The resulting capacity exceeds the 1971 limit of 100 in service 173. Do not size a 1971 caller’s buffer from the later descriptor count.

* Relative to a descriptor, the nine-byte name starts at 0, owner and general permissions at 9 and 10, mode at 11, connection count at 12 and archive flags at 13. The two-byte fields at 14, 16, 18, 20 and 22 hold the transfer recipient, spare field, page count, permission link and page locator.
* A permission cell packs four access bits and a twelve-bit user number, followed by a two-byte link. [Rees’s text][header] specifies page-relative links. A single-section file can hold its disc position directly in the descriptor. Treating every page locator as a link would misread small files.
* [Rees identifies SYSTEM as user 2][system]. Cross-check that identity and the subsystem files in an index against any surviving generation job. Burns describes [LIST transferring a copy and SEND relinquishing the original][spool], and distinguishes [weekly and daily archives of cherished files][archive] from private copies. A file archive could omit recreatable objects or temporary system files even if the installation used them.

The [correspondence about Director 714][inventory] identifies a printed listing dated 30 June 1972. I found no scan of that listing or generation record connecting it with 729. The most useful pages would be the dispatch table around 166, the bounds checks in 162 and 165, the reply stores in 172 and the generation job’s Director input name. An April 1972 manual would let us check whether the later command behaviour already existed before the listing date. See [the preservation record](PRESERVATION.md) and [the Supervisor link evidence](729-LINK-HISTORY.md).

[burns]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAS%20User%20Manual%20%28checked%29.pdf#page=1
[preface]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAS%20User%20Manual%20%28checked%29.pdf#page=4
[refs]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAS%20User%20Manual%20%28checked%29.pdf#page=48
[matrix]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAS%20User%20Manual%20%28checked%29.pdf#page=18
[offer]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAS%20User%20Manual%20%28checked%29.pdf#page=22
[spool]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAS%20User%20Manual%20%28checked%29.pdf#page=25
[archive]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAS%20User%20Manual%20%28checked%29.pdf#page=42
[run]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=11
[units]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=5
[rewrites]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=7
[names]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=15
[start]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=21
[svc]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=61
[slots]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=63
[create]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=64
[increase]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=65
[permissions]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=66
[connect]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=67
[annotation]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=68
[info]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=69
[maps]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=70
[union]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=16
[growth]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=17
[disconnect]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=18
[transfer]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=19
[system]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=20
[layout]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=21
[header]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=23
[inventory]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2001-2002.txt
