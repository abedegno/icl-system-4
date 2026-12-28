# Which EMAS-A file supplied MDIAG, LOAD and SIGNAL?

The strongest lead is a printout of **LIBANAL(MANAGR.BASELIB)** from
the 4/75. The [December 1976 User's Guide, printed page 59][lib]
says LIBANAL lists each object file with its program and data entries,
then the appended indexes in search order. Follow those indexes too.
If an entry resolves to a combined object such as MANAGR.BASEFILE,
we still need its link listing or build commands to identify the input
module. A release-specific copy matters because the base could change.

I found the instructions for producing that report, but no surviving
output for MANAGR.BASELIB or build map assigning any of the three names
to a System 4 source file.

The [ERCC06 tape investigation](ERCC06.md) traces the transfer names and
identifies four source modules in a surviving 2900 build.

## Where to look

* The [1974 subsystem paper, Fig. 5 and accompanying text][paper]
  puts most subsystem components in MANAGR.BASEFILE. MANAGR.BASELIB
  indexes its entries and can point to other libraries. The paper
  leaves the location of these three entries open.
* [NPROC19S][proc] lines 840–845 and 877–880 pair MANAGR.BASEFILE
  with MANAGR.BASELIB and MANAGR.NEWBASE with MANAGR.NEWLIB. Look for
  **both pairs**, particularly test installations. SS#LIB also occurs
  in the reset sequence as the user's load and modification library.
* The [guide's FILEANAL example][file] names **ERCC27.BASEFILE**.
  FILEANAL on an object lists its routine and data entries. In
  [Utility Note 4, 9 February 1978][transfer], Roderick McLeod gives
  **ERCC06.BASE11S(ERCC27.BASES)** as a VTAPE example. The first
  name is on the 4/75 side. The second is the name to put on tape for
  the 2970. Search for both spellings. These are examples, with no
  evidence of a completed transfer or of what BASE11S contained.
* [Pete Stephens, 12 March 2002][mail] identifies McLeod and Tony
  Gibbons as maintainers of the standard subsystem. [Harry Whitfield's
  inventory, 26 January 2001][whitfield] lists a **May 1973 draft
  System 4-75 EMAS Subsystem Reference Manual** separately from the
  May 1970 Primary Subsystem manual. I could not locate that draft.
* [SERVA in SYSS2][syss] lines 241–318 contains a local LIBANAL
  inside command L. It prints filenames and appended indexes. It
  omits the per-file entry lists described in the guide. A printout
  from L alone would leave the symbol ownership question open.

The [public account index][users] has no ERCC06 or ERCC27 directory.
I found neither example file in that index or the [mirror inventory][ls].
These inventories cover released material and cannot establish loss.

## What the surviving objects tell us

This is a reconstruction from unchanged sources assembled or compiled
on the emulator. Numbers are decimal byte offsets of static reference
descriptors in each module's own global area. A dash means no such
reference. None of the rows defines any of the three system entries.

| Input | S#MDIAG | S#LOAD | S#SIGNAL |
| --- | ---: | ---: | ---: |
| [NPROC19S][proc], 5 December 1977, recompiled with OPT | 160 | — | 352 |
| [March set](IMP85.md), SINT | 1716 | 828 | 588 |
| INTSYS | — | — | 280 |
| INTPERM | 60 | — | — |
| [March 1980 SYSS2][syss], IO | — | 1324 | — |
| [June 1980 SYSS][june], IO | — | 1308 | — |
| SERVB in both sets | — | 984 | 764 |
| SERVC in both sets | — | — | 804 |

SERVC line 71 declares SIGNAL. That is its only occurrence in each
source, yet the compiler emits the reference. In contrast, NPROC19S
lines 937 and 939 call SIGNAL, and line 1443 calls MDIAG. Recompilation
establishes the references for the selected compiler options. We lack
an original NPROC19S object for comparison.

The [PUBIMPIL assembly listing][print] provides an independent check.
At hexadecimal origin 1000, PERMGLA is at 1560. The static chain
starts at EXREF1 and continues to EXREF2 at 1598. MONAD at 159C
is the three-word slot for the loader to fill. The counted name at
15AC reads S#MDIAG. Thus 159C − 1560 = 3C hex, or 60 bytes.
The listing gives no address for the body of MDIAG.

## Recognising a candidate

The [1970 manual, §§9.1.2 and 9.3.1][primary] groups SIGNAL under
activity control (ACP) and LOAD under program access control (PACP).
These headings are useful search terms. The manual's LOAD takes
five arguments. [March SINT](archive/impi85/impis_sint.txt) lines
1418–1427, 1922 and 2386 use six and distinguish E and D.
[SERVB](archive/ecsc98-1980/servb.imp#L580) names the last three
outputs LDLEVEL, UNSATLIST and FLAG. [IO](archive/ecsc98-1980/io.imp#L814)
also uses F. For MDIAG look for three integer arguments and the
[interpreter frame conventions](IMPI85-LIBRARY.md).

Three later finds explain why matching names alone are unreliable.

* [LINK29H][link] requests a map and includes ERCC08.NDIAGZZ in a
  Supervisor build. It is a command file. It contains no resulting map.
* [ALIB14S][alib] lines 651–680 has a four-argument SIGNAL which
  uses the 2900 LNB convention and delegates to SGNL.
* [TOTAL0115S][total] contains SIGNAL at line 671, three-argument
  LOAD at 8432 and four-argument NDIAG at 10366. The [Kent distribution][kent]
  also preserves subsystem/link.txt with ss0302_mload44cy and
  ss0302_mfdiag15y. These are leads for the 2900 subsystem only.

## Repeat the comparison

Follow the [five-file instructions](IMPI85-LIBRARY.md#reproduce).
Save [nproc19s.txt][proc] and [pubimpil.txt][print] unchanged in
a second directory. Both directories can be the same.

```sh
node verify-impi-library.mjs /path/to/five-files /path/to/two-listings
```

The verifier checks the archive digests, compiles both public sets
and NPROC19S, follows INTPERM's static chain and compares the printed
addresses and name bytes. It excludes the emulator's service
reconstruction from the table. No guest library is installed.

[lib]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=63
[file]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=49
[transfer]: https://www.gtoal.com/history/20160812_131914.jpg
[paper]: https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=4
[proc]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/nproc19s.txt
[print]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/pubimpil.txt
[syss]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/syss2
[june]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/syss
[mail]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt
[whitfield]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2001-2002.txt
[users]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt
[ls]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/LS.txt
[primary]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=47
[link]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/link29h.txt
[alib]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/alib14s.txt
[total]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp
[kent]: https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz
