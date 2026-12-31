# What survives of the subsystem

The January 1980 Edinburgh tape preserves a **complete 4,096-byte default
OPTIONFILE**. This is an EMAS 2900 default from subsystem 1.11. It
documents a later implementation. The System 4/75 user file layout and
the original FLIST command body remain unidentified.

## Reproducing the tape result

Download [boottape.bin][tape] and run `python3 verify-ercc06.py boottape.bin`.
The [partition verifier](verify-ercc06.py#L36-L54) checks the tape hash,
directory and three members. The default file starts at partition offset
0x39250. Its first 3,504 bytes are on the same page as the end of
[BASEOBJECT](BASEOBJECT.md). The final 592 bytes share a page with the
beginning of BASEDIR. The pages lie 128 KiB apart on tape.

```python
from pathlib import Path
from hashlib import sha256
from struct import unpack

tape = Path('boottape.bin').read_bytes()
opt = tape[0x159250:0x15a000] + tape[0x179000:0x179250]
assert sha256(opt).hexdigest() == '1fd997d82eae308dd02822efde3cb07fa38695f09f4148436a9620a5fb3f3fe2'
words = unpack('>1024I', opt)
assert words[:4] == (4096, 32, 4096, 9)
assert words[5] == 0x26d4f86a
assert words[8] == 4
assert words[14:17] == (72, ord('('), ord(')'))
assert opt[256:263] == b'\x06SS#DIR'
```

The timestamp field decodes to 10 November 1979 at 15:33:42. The enclosing
partition dates from 24 January 1980. The second fragment consists entirely
of FF bytes. Its position follows from the partition map, so identical
padding elsewhere could not establish that placement independently.

The later [TOTAL0115S][total] record CONTF (lines 80–90) fits these bytes.
The offsets below are decimal, relative to the start of OPTIONFILE.

| Offset | Field | Observed |
|---|---|---|
| 32 | MARK | 4 |
| 56 | ITWIDTH | 72 |
| 60, 64 | LDELIM, RDELIM | 40, 41 |
| 68, 72 | JOURNAL, SEARCHDIRCOUNT | 0, 0 |
| 256 | MODDIR | SS#DIR |

Lines 1852 and 4408–4442 connect the basefile default, fall back to it
when the user's SS#OPT cannot be connected and compare versions when it
can. Lines 6726–6733 write parentheses or space and newline as two
integers. The 1979 bytes confirm the parenthesis pair. Neither the default
nor the later source tells us where [Graham's BCIS](archive/toal78/bcis.imp#L156-L160)
obtained OPT(18) and OPT(22). Those arguments alone do not establish
byte offsets, bit positions in a specific word or a version number.

## Revisiting the 4/75 catalogue

I checked the [206 dated records](arch475.tsv) and searched the
[283 available payloads](arch475-payloads.tsv) obtained by
[audit-arch475.py](audit-arch475.py). The search treated each member
separately, uppercased Latin-1 and CP037 readings and required non-letter
boundaries on both sides of each name. This avoids counting ENDOFLIST.

* FLIST occurs as an identifier in SINT and related listings, and as an
  array in ERCS07.FR and ERCS07.FS2. None defines the file command.
* OPTIONFILE occurs in the [SOAP formatting program](archive/impi85/impis_soap.txt#L1125-L1128)
  and its listings. The routine processes formatting options.
* SS#LIB is real evidence. [SERVB](archive/ecsc98-1980/servb.imp#L231-L241)
  restores it with USERLIB. ECSC98.HELPTEXT and HELPFILE describe RSTR.
  The call establishes a name and use, without revealing index bytes.
* The scan found no separate tokens SS#OPT, QUICKSEARCH, FULLSEARCH,
  NOBRACKETS, BASEFILE, BASELIB, LIBINFO or FLSORT. It cannot detect
  fragmented names, stripped binaries or unavailable records.

The [wider catalogue][cat] has 44 SS#OPT headers for 21 distinct
account/date pairs across six accounts. All give type 9, start 0x20
and end 0x1000 under ARCHIVE. None carries ARCH4/75. ECSC02.FLISTQ and
FLISTQ2 are text records dated 28 June 1989. Their contents could not
be verified. A directory named emas-a is insufficient to identify their
target. The [17 outstanding type 4 records](NEWCLI.md#the-arch475-catalogue)
include LOGO data and a possible GT42 program. No record there can
currently be identified as a System 4 BASEFILE.

## FLIST and its successor

The [October 1972 manual, printed page 16][manual72] specifies alphabetic
listing and an archive protection marker. Keep that session separate.
The [1976 guide, printed pages 35–36][files] specifies one user-created
file per line by default, an asterisk before a cherished file, an optional
device or new output file and a second argument V or ALL. It explicitly
requires rejection of an existing output filename. ALL includes owner
and public permissions, page counts and the current connection mode.

There is evidence for a later descendant. In [TOTAL0115S][total] the
entry at line 5866 is FILES. The nested FLSORT comment at 5891–5894 still
names FLIST. It halves power-of-two gaps, comparing record names and
swapping entire records. FILES calls it at 6096. Lines 6104–6127 distinguish
archive requests from cherished files and report kilobytes. Those details
differ from the 4/75 guide. The [1980 object](BASEOBJECT.md) exports FILES
at partition PC 0x1000c and OPTION at 0x12e16. Both entry prologues lie
in missing pages. The names survive through linkage and diagnostics.

## What follows a failed call

The [1976 guide, printed page 91][imp] explicitly associates an unresolved
EXTERNAL routine with a warning at load time and an illegal-call message
followed by MONITORSTOP if invoked. [Printed page 58][dynamic] describes
first-call loading. Neither passage gives a distinct 4/75 diagnostic for
a missing DYNAMIC routine. [Chapter 21][options] also describes OPTION(?)
in terms of effective options and defers changes until the next login.

The later object distinguishes the two failures. In the [1.11 recovery](BASEOBJECT.md#reproduce)
the entry prologues for S#DYNAMICREF and S#UNSATREF survive at partition
PCs 0x1a3b4 and 0x1a594. In BASEOBJECT-21fe0.part the counted string
contents begin at partition offsets 0x23646 (unsatisfied reference),
0x23665 (attempted call), 0x2368e (dynamic suffix) and 0x2369b (load
failure). Subtract 0x22000 for positions in that part. In [TOTAL0115S][total]
lines 8989–9026 the two paths issue different messages and both reach
NDIAG followed by STOP. This supports diagnosing the failing program.
It cannot establish the 4/75 register restoration sequence or the exact
wording of a dynamic failure.

[tape]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/boottape.bin
[total]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp
[cat]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt
[manual72]: https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/Bob_Eager/EMAS_Manuals/User_Manuals/Edinburgh_Multi_Access_System_User_Manual.pdf#page=17
[files]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=39
[dynamic]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=62
[imp]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=95
[options]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=128
