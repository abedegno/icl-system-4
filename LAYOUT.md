# Printing Edinburgh’s manuals on the 4/75

The 1974 PDP-16 project guide survives as [LAYOUT input][guide].
Two guest runs produce 84 pages, including three introductory pages and
printed pages 1 to 81. The page after 37 begins with ARTHUR fault messages.
The last page describes FLO. We have no independent 1974 printout to check
the original pagination or identify the precise version used then.

## Try it in the browser

[Open the LAYOUT terminal](https://abedegno.github.io/icl-system-4/layout.html).
Choose **PDP-16 guide** for the full run or **LAYOUT manual** for the
seven-page HLAYDCLS deck. The buttons enter commands in the larger
late EMAS-A terminal. The browser supplies the source files. The guest
runs the July formatter. The printer displays carriage returns as
overprinting and splits pages on form feed. Download text to keep
the raw controls, including the trailing eject.

To try the editor yourself, enter these four lines in a fresh session.

```text
E(SAMPLE/COPY)
I/HELLO /
%C
LAYOUT(COPY/DOC)
```

Save the disc at the command prompt and reopen it to continue with
`LIST COPY`. Closing the page loses unsaved files. The disc is a JSON
snapshot of the terminal catalogue. The browser does not boot the
separate disc with Graham’s interpreter.

Use `npm run build:layout-browser` with the cached sources to regenerate
the decks. With Chrome and playwright-core available, run
`npm run verify:layout-browser` to exercise the editor, both manuals,
raw output, PDF page count and disc reload.

## Two print runs

The larger terminal runs [LAYOUT dated 21 July 1977][july], recovered
from a compiler listing. The trial loads ARTHMANS unchanged, logs in and
issues `LAYOUT ARTHMANS/OUT`. The result is 90,678 bytes. The terminal’s
reconstructed DEFINE checks for a final $E, so the September LAYOUT
manual, which ends in @E, needs the other terminal.

The separate disc with Graham Toal’s interpreter uses [QLS][qls] from
CSDEPT.LPD. One output file cannot hold the entire document. FIRST and REST
each contain a single control line before the untouched ARTHMANS deck.
The directives are `$A FINISH=40` and `$A START=41`. The [manual][js]
describes both controls. The guest generated 42,226 and 48,460 bytes.
Removing the first run’s final blank eject before joining gives 90,679
bytes. Eight lines differ from the July run in the number or position
of spaces. All other lines match, including the overprinting controls.

## LAYOUT printing its own instructions

| Source → archived print | Program | Guest bytes | Archived bytes | Content pages |
| --- | --- | ---: | ---: | ---: |
| [HLAYDCLS][hs] → [HLAYDOC][hd] | HLAYOUTS | 14,784 | 14,750 | 7 |
| [JLAYDCLS][js] → [JLAYDOC][jd] | QLS | 37,763 | 37,773 | 13 |

Both text comparisons match after removing underscore marks and splitting
on whitespace. H differs in blank lines, justification and underlining.
J lacks one leading newline and nine underscores above “directives” on
printed page 6. PLS dated 27 September 1977 gave the same J output as QLS.
The tests preserve the guest bytes, including the differences.

## Repeating the trial

Run from the repository root. The build uses the generated emulator in
docs. The first command downloads missing archive extracts and verifies
their hashes. Verification starts fresh guest sessions and can take several minutes.

```sh
node archive/layout/compile.mjs --fetch
node archive/layout/rebuild.mjs
node archive/layout/install.mjs
npm run verify:layout
python3 archive/layout/print.py
```

For a cached rebuild use `npm run build:layout`. The last step requires
ReportLab and pypdf. It renders carriage returns as overprinting and
form feeds as page boundaries. It drops the empty trailing eject. The
font and paper are modern choices. The PDFs in build/toal78/layout/manuals
are new renderings of guest output.

For a keyboard session use `npm run terminal:layout`. Try these lines.

```text
APPENDLIB(CSDEPT.LAYOLIB)
.CPULIMIT(5,0)
LAYOUT(JLAYDCLS/JDOC)
LAYOUT(FIRST/PART1)
LAYOUT(REST/PART2)
QUIT
```

The initial limit of 30 guest CPU seconds interrupted longer jobs with
signal 132. The diagnostic could land in the active document stream.
The example requests five minutes through the command interpreter.
QUIT saves the local session to build/toal78/layout/session.disc.
Use a fresh login with CSDEPT.HLIB for HLAYDCLS and CSDEPT.PLIB to
test PLS. The [departmental file list][dept] identifies LAYOLIB
and ISKMPLIB. It calls the old entry OLAYOUT. HLAYOUTS exports LAYOUT,
so the trial isolates it and PLS in local HLIB and PLIB libraries.
The choice of QLS for LAYOLIB, REDLIB and the installation procedure
are reconstructions.
These are experiments in the late EMAS-A environment only.

## What REDUCE recovered

The [group’s REDUCE][reduce] program calls SET STREAMS with three names.
Its immediately following selectors identify input 1, output 2 and
report 3. [The trial adapter](archive/layout/adapt.mjs) reconstructs
only this call. Formatted integer reads now consume the same line as
READSYMBOL. The local PRINTTEXT gate uses the current output cursor
and limit so inline strings reach the selected file. Streams 77–79
occupy three slots. DEFINE failures still leave the command environment.

```text
APPENDLIB(CSDEPT.REDLIB)
REDUCE(ARTHPS/ATBL,ARPT)
REDUCE(SIMPS/STBL,SRPT)
REDUCE(ARTHALT/ALTBL,ALRPT)
QUIT
```

The unchanged SIMPS produces all 150 MAIN, 391 SUB and 312 LITERAL
values embedded in SAM. The unchanged [ARTHPS][grammar] produces 171,
475 and 357 values. [ARTHUR][arthur] contains 174, 481 and 368.
Its literal table includes the missing ten letters “andsaveovf” and
line 1549 describes the operation. The expression statement consumes
another phrase after AND'. Its two alternatives yield 2 and 0.

[ARTHALT](archive/layout/decks.mjs) adds that optional phrase to the
expression assignment and places its declaration immediately after
AND'. All 1,023 values now agree. The name SAVE' is conjectural.
REDUCE’s unused-phrase warnings survive in the reports. Neither
the grammar comparison nor the adapter supplies the original SET STREAMS.

### Rebuilding and running both parsers

After building the [PDP-16 trial](PDP16.md) and the LAYOUT disc, run
`npm run verify:regenerated`. Guest REDUCE writes new tables. The
[build script](archive/layout/regenerate.mjs) replaces the declarations
and prefixes SAM’s array names with S. The host drives the emulated
IMP 9/18 compiler and the packing and installation steps. A separate
disc in build/toal78/regenerated holds the result.

All six packed objects match the corresponding local builds from the
embedded tables byte for byte. The guest reproduced the ARTHUR listing
after normalising version and spacing, both SAM outcomes (A and 3F),
37 WOMBLE rows, the FLO chart and the dump. This comparison uses the
same experimental change from CONSTSTRING to OWNSTRING for DATA BUS
on both sides. The [departmental record][dept] mentions OPT, NO TRACE
and a version taken on 13 October 1976. Our OPT build has no original
object for comparison.

## ISKIMP and the archive search

The [1976 ECSC04 source][isk] identifies the target as Interdata.
The [CSDEPT member][newisk] omits the banner and four-byte sum and
sets the file end to CA+20 instead of CA+24. In CSDEPT.ISKMPLIB,
`ISKIMP(TINY,ICODE,ILIST)` compiled an integer assignment with zero
reported faults. All 36 bytes after the 20-byte header match the
listing. ISKIMP exits with
%STOP, which also ends this trial login. The trial saves pending
OUTFILE data at successful command cleanup.

After `npm run verify:layout`, run
`node archive/layout/interdata.mjs /path/to/id16` with
[SIMH id16](https://github.com/simh/simh/tree/master/Interdata).
The test deposits the 36 bytes at address zero on the 7/16 model.
The first instructions overwrite the first halfword with 030E (BFCR).
BAL saves the return address in R14 and branches to that halfword.
After ten instructions R13 is 0024 and the halfword at 0038 holds
0003, the value assigned to I. Two more instructions leave PC at
0024 and PSW at 8000 (wait). Addresses are hexadecimal. This tiny
program needs no external routines. The model and direct deposit
are test choices. Edinburgh’s loader and runtime remain unidentified.

The [8/9 listing evidence](LATE-EMAS.md) concerns OLDALGS, not SAM.
The [compiler probe](archive/layout/compiler.mjs) reproduces 26 faults
on ZX and one on DATA BUS with and without OPT on 9/18. The check
at [line 7075](docs/imp918s.txt#L7075) rejects constant destinations.
The catalogue, local extracts and compiler directory search did not
locate IMP 8/9. The SAM workaround remains experimental.

Run `python3 audit-arch475.py --content` after populating the
[archive cache](NEWCLI.md#the-arch475-catalogue). The [content index](arch475-content.tsv)
checks all 283 payload hashes and records likely declarations and
literal mentions. It is a lexical search. Listings, split names and
comments can mislead it. No SET STREAMS implementation was identified.

The public catalogue still has 17 unlocated type 4 records under nine
names. [PRELOGOS][pre] creates a 4,096-byte LOGOINIT and initializes a
directory count. This fits ECMI04.LOGOINIT by name and size, without
proving identity. Five sources mention EXEC26 and LOAD42. The EXEC26
records have 2,236 bytes each. Their contents remain unavailable.
LOGODIR and LOGOFILE have directory and data uses. The roles of LLIB2,
LOGO1 and LOGOFIL1 remain uncertain. No type 4 payload was inferred
from its filename or run as executable code.

## Other applications

`node archive/layout/review.mjs --fetch` checks five source hashes
and compiles each unchanged with IMP 9/18 and OPT. These are compile
tests only. No object is installed or executed.

* [MODELS][models] (1977) and [QUEUES][queues] (1978) both export MODEL.
  The first takes a string and the second takes no arguments. Both
  need MESSAGE and conversion services. The [surviving listing][modell]
  records an IMP80 compilation of MODELS in 1982, so its presence in
  this directory alone cannot date that build to the 4/75.
* [IMCASSS][imcasss] and [DCAPAS][dcapas] compile separately. The
  [Model 70 microprogram][imcs] and [instruction names][iops] are leads
  for Interdata research. Neither identifies an ISKIMP runtime.
* CSDEPT.GAMEFPD member FULLGAME contains several entries and a
  CHECKSTUDENT routine. The probe leaves its checks intact.
* [ECSC98][ec98] and [ECSC03][ec03] list corresponding TITUS members,
  including CTS, POSNS1, TEXT, TEXTU and WDS. Requests for CTS and TEXT
  returned HTTP 403. Identity and purpose remain unconfirmed.

[models]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/models.txt
[queues]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/queues.txt
[modell]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/modell.txt
[ec98]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/
[ec03]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/titus/
[imcasss]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/imcasss.txt
[dcapas]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/dcapas.txt
[imcs]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/imcs.txt
[iops]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/iops.txt
[dept]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/deptfile.txt
[guide]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/pdp16pd_arthmans.txt
[july]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_layout.txt
[qls]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/lpd_qls.txt
[hs]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/lpd_hlaydcls.txt
[hd]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/lpd_hlaydoc.txt
[js]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/lpd_jlaydcls.txt
[jd]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/lpd_jlaydoc.txt
[reduce]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/pdp16pd_reduces.txt
[grammar]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/pdp16pd_arthps.txt
[arthur]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/pdp16pd_arthur.txt
[isk]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/iskimps.txt
[newisk]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/iskimppd_iskimps.txt
[pre]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/prelogos.txt
