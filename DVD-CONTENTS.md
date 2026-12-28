# GMC82, USSOUT and the System 4 material in the EMAS catalogue

The [historical comparison](https://history.dcs.ed.ac.uk/archive/diffs.txt) records two different kinds of evidence. GMC82 and USSOUT had names on the DVD with no counterpart at those paths on the server. Another 18 EMAS paths existed on both sides and differed in content. No DVD bytes were available for this examination.

## What the two missing names tell us

**USSOUT was probably pension calculation output.** The [user index](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt) lists ERCS07's ussout.txt (16,930 bytes), uss2.txt (6,030) and rpifile.txt (1,223). The surviving [USS2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/uss2.txt) is a Pascal program named Bestpension. Its list procedure prints the best year out of three and the best three-year average out of thirteen. This is consistent with the [Universities Superannuation Scheme final salary calculation](https://www.uss.co.uk/-/media/project/ussmainsite/files/financial-advisers/mfuss-for-ifa.pdf?rev=def270bd1e9c4098b9c395aa7f47ea94#page=22).

The [RPI input](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/rpifile.txt) starts with two switches and then 8 81. USS2 reads that pair as the latest month and year, August 1981. Its longlist option writes 156 monthly rows. Some options print two copies, and the program accepts multiple cases. The size is plausible for a report but cannot identify the output. The code writes to standard output. No surviving command assigning it to USSOUT was located. Treat a recovered copy as potentially containing personal pay details.

**GMC82 remains unidentified.** The same index records ERCM09's gmc82.txt at 3,184 bytes. The April 2004 timestamp is shared by many unrelated files. The [account listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/) mixes network software, logs, papers and election analysis. The suffix 82 occurs on unrelated materials. Neither a year nor an expansion of GMC is established. Searches of the catalogue previews, the account's election files, seven dated logs, dirs.txt, files.txt and two development logs yielded no identifying reference. Neither missing file has a second entry of exactly the same size in the historical user index. There is no positive evidence for a 4/75 origin for either file.

## The 18 files that differed

[Per-file findings, sizes and SHA-256 hashes](dvd-versions.tsv) cover every EMAS line marked different. All 18 current files matched byte for byte between [Graham](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/) and [Edinburgh](https://history.dcs.ed.ac.uk/archive/os/emas/). In [Bob's emas2.tgz](https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz), seven compiler files matched exactly and the Prolog preface.ems body from section 2.1.1 to before !STOP occurs verbatim in the HTML version.

| Count | Contents | System 4 relevance |
|---:|---|---|
| 8 | IMP80 changes, three small IMP utilities, three TRIMP target files and Prolog I/O help | Explicit 2900 and PERQ targets in the compiler material. The utility routines have no distinctive 4/75 identification. |
| 3 | ECSLIB NEWUSERS, FORALL USERS and WIDELIST | 2900 collection. NEWUSERS supports a 2980 selection. No direct 4/75 identification. |
| 6 | ERCM11 IMPVIEW compiler bug notices | One records a 1982 fix. No evidence identifying the 4/75 compiler. |
| 1 | users/allfiles.html | Direct references to the ICL 4/75 and links into the interpreter collection. |

The [catalogue](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html) contains 6,651 linked preview entries. The important matches were two versions of the IMP8 guide. The tempting [emas4#mung.txt](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi02/emas4%23mung.txt) contains a file command list using DSKA: names. Its filename does not establish a System 4 code listing.

## Original IMP8 material

The [standalone guide](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impidoc.txt) and [INTDOC](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis-unpacked/intdoc.txt) identify the interactive compiler as running on EMAS on the ICL 4/75. The guide names Peter S. Robertson. Toal also attributed IMPI to Robertson in the [22 February 2003 announcement](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt), lines 23712–23720.

All twelve files in the [unpacked directory](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis-unpacked/) occur exactly once, byte for byte, in [IMPIS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis.txt). The [offset and hash manifest](impi-members.tsv) records the boundaries, excluding separators. The separately stored impidoc.txt is outside that twelve-member check.

* [SINTS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis-unpacked/sints.txt) includes CSS at line 5751 and FETCH AR at 6188. COMPARE at 3751 compares expressions. Its name alone does not identify it with the standalone compiler's parser.
* [INTPERMS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis-unpacked/intperms.txt) supplies interpreter-specific assembly, register conventions, a four-word header and an entry table. P8 dispatches a switch test, whereas the project's MINPERM P8 branches to RESETC. Substituting one table for the other would misdirect calls.
* [INTSYSS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis-unpacked/intsyss.txt) and [NEWINTPS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis-unpacked/newintps.txt) supply system routines and the phrase structure. The bundle also includes editor, diagnostics and SOAP material.

The surviving catalogue led to this source bundle. The comparison does not identify the bundle itself as a changed file, establish what changed in the catalogue, or connect the interpreter to McKendrick's 1972 reel. No Supervisor or Director source was identified in these 18 files.
