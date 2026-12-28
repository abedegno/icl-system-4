# Late EMAS-A utilities

[Graham Toal’s notes](https://github.com/abedegno/icl-system-4/issues/1)
pointed to a quick syntax checker for use from an editor. The surviving
[ECCE source](docs/edsrc21.txt#L763) shows exactly where it runs.
After EDINNER returns, E reads the rest of the command. If the four
letters following C are HECK, E passes the edited bytes to CHECKINNER.
It then follows its usual path to save the file, even after a diagnostic.

The [first sheet of the printout][first] identifies the file as
`ECSC10_CHECK`, listed on 14 November 1977 at 17.15.15. The ERCC 4-75
EMAS banner names Graham Toal, ECMU26, Alison House. The [last sheet][last]
has the same job number, W#5934, and shows ST19, SELECT OUTPUT(19),
CHECKINNER and the conditional OK message. This identifies the print job
and dates the listing. It leaves authorship and the original release date
open.

The [terminal](docs/terminal.html) runs these tools in the login process.
They belong to a separate supplement to the reconstructed system.
Neither the 1969 design nor the EMAS 729 image loads this supplement.
The 1970 compiler experiment below runs separately again.

## Try the commands

Use NEW SMALL to save the following uppercase IMP. Choose unused output
names. SOAP with no destination can replace its input.

```imp
%BEGIN
%INTEGER I
I=3
%ENDOFPROGRAM
```

```text
CHECK(SMALL)
SOAP(SMALL/.TT)
SOAP(SMALL/PRETTY)
LIST PRETTY
E(SMALL/COPY)
%CHECK
```

CHECK prints ` OK`. SOAP indents the assignment and prints `I = 3`.
The editor prints ` NO FAULTS` and saves COPY. To test the fault path,
save BAD with three lines, `%BEGIN`, `X=1` and `%ENDOFPROGRAM`.
Run `CHECK(BAD/FAULTS)` and `LIST FAULTS`.

```text
   2 |X=1
*NAME?
```

Use `E(BAD/.N)` and `%CHECK` to check a buffer and discard the result.
A clean check only describes what this checker recognises. Use IMP to
test the compiler itself.

LAYOUT sets documents. Save TEXT with the two lines below, then enter
`LAYOUT(TEXT/DOC)` and `LIST DOC`. The first page contains “hello world”
followed by blank lines to the page boundary.

```text
HELLO WORLD
$E
```

## CONFER and DESK-CALC

At the [terminal](docs/terminal.html), log in as `GUEST1` with password
`DEMO`. Enter the following lines one at a time. Each dollar sign ends
an input section. The final E returns to the command interpreter.

```text
CONFER
G
S -> N V
$
D
N:CAT,DOG
V:RUNS
$
D?
A
CAT RUNS
$
E
```

The [March 1977 recogniser][confers] builds a dictionary and prints a
parse tree with S above N and V, and CAT and RUNS underneath. Define
the grammar and dictionary before using `D?`. The archived program
unconditionally visits dictionary slot 1. With no classes, PRINT CLASSES
requests a cycle from 1 to 0 by 1. Our cycle check reports this and
returns to the command interpreter.

The [9 March listing][conferl] gives IMPS 9/14 and default options.
IMP 9/18 reproduces its 807 statements, 25,336 code bytes, 408 bytes of
globals, zero private data bytes and 2,080 bytes of diagnostic tables.
There is no object comparison.

```text
DSKCLC
WRITE(2+3)
WRITE(SQRT(2))
WRITE(LOG(2))
WRITE(SIN(1))
%FINISH
```

Expect 5, 1.414214, 0.693147 and 0.841471. The terminal also accepts
`DESKCALC`. These command names are local choices. The [source][dsk]
prints an update date of 26 May 1972. Its survival in a later collection
does not establish that EMAS 729 supplied this command.

The [build](make-interactive.mjs) compiles both main programs unchanged.
It links them ahead of time in the late terminal only. The guest resets
their writable areas and stack before entry and returns through a
private STOP gate. P17 and P23 follow TVC1 and ABC10 in the later
[IBM PERM][iperm] with local return and error paths. The processor
executes the floating register instructions, including LPDR, LER and
LCER. No JavaScript calculator, parser or maths callback runs on input.

### Where the mathematics comes from

[AROUT33S][arout] records LCG combining ALGLRTS and MATHFNS on 2 July
1976. The surviving text includes changes through April 1980 and inline
2900 instructions. The [1978 IROUT27S][irout] declares the functions it
expects from another module. Neither file establishes the contents of
the System 4 library.

[ERCC07.PORTENV03_MATHS][maths] selects M88K but retains branches for
IBM hexadecimal floating point. Comparing the printed constants against
AROUT33S gives 15 matches for the sine and cosine polynomials, eight for
tangent, six for log and seven for exp. All 16 EXP2 entries match too.
AROUT33S uses 2900 instructions and a starting table for square root.
The portable IBM branch uses a linear starting estimate and Newton
iteration. The [separate SQRT source][sqrt] shares the starting constants.
The [F77REL library][f77] is a separate lead. D. B. Taylor dates that
double precision source to February 1986.

[The extraction](make-maths.mjs) keeps the common trigonometric routines
and selects the IBM branches of LOG, SQRT and EXP. It removes later
alias syntax, expands constant initialisers for IMP 9/18 and supplies
a diagnostic exit. The hexadecimal values of GREATEST and LEASTDIV
also appear in AROUT33S. These six routines are a related Edinburgh
implementation. We have no verified copy of the 4/75 exports or their
error handler. The six aliases are private to this experiment.

[Numeric services](examples/desk-services.imp) are reconstructed. They
handle signed decimal input, truncation, fractional parts and ordinary
fixed-point output. Exponent input, large magnitudes, exceptional
arithmetic and exact original field formatting remain unverified.
The tests check example answers at the calculator's displayed precision.
The January 1977 [CONVS listing][conv] supplies NINT, TOR, DTOR and
the powers of ten. Run `node verify-convs.mjs DIRECTORY/savssl_conv.txt`
to test these on the standalone CPU with local declarations and traps
for error paths. The probe gets 300 for 3@2 and zero for @-99. For
−12.5 followed by a comma the hexadecimal result is C1C7FFFFFFFFFFFF,
one last-place unit short in magnitude. This discrepancy remains open.
These conversions are separate from the calculator's READ service.

### Five listings from 29 May 1974

[JOANNEL][joanne] contains five IMPS 8/9 compilations with OPT.
The comparison uses numbered and continuation rows and strips only
leading spaces needed to fit the 72-column input. Counts and code sizes
are independent checks.

| Source | 8/9 statements | 9/18 statements | 8/9 code bytes | 9/18 code bytes |
| --- | ---: | ---: | ---: | ---: |
| OLDAML4S | 1,864 | 1,864 | 26,032 | 25,840 |
| OLDAML5S | 2,413 | 2,413 | 36,760 | 36,688 |
| OLDALGS | 2,334 | 26 diagnostics | 40,888 | — |
| OLDAMLS | 56 | 56 | 728 | 728 |
| DSKCLCS | 1,462 | 1,461 | 16,768 | 16,856 |

OLDALGS declares ZX as a constant short integer. All 26 diagnostics are
FAULT 29 on aliases to ZX. Changing only CONST to OWN in memory gives
2,334 statements and 40,928 bytes. This changes the storage semantics.
The standalone DSKCLCS used
by the terminal produces 16,808 code bytes with OPT, a further reason
to distinguish the two copies.

### Algebra at the terminal

Enter these lines separately at the late terminal.

```
AML
A=3*X+2*X
%SIMPLIFY A
WRITE(A)
B=X*X
%DIFF B %WRT X
WRITE(B)
%FINISH
```

The first calculation gives `5*X`. J. M. Officer uses this simplification
in [*The Design and Implementation of a Language for Manipulating Algebraic Formulae*](https://era.ed.ac.uk/server/api/core/bitstreams/a654739d-0281-45c4-8e1d-804e6dc0dd46/content#page=120),
University of Edinburgh PhD thesis, 1971, chapter V, §5.13.2. The
second gives `2*X`. A fresh invocation forgets both assignments.

The [four extracts](archive/late-emas/) match the JOANNEL listing rows.
Each also matches its standalone ECSC03 file after removing whitespace
and NULs. That comparison confirms the spelling of the suspect tests
and declarations. It cannot tell us which objects Edinburgh linked.

The [build](make-aml.mjs) applies the following changes in memory.

* OLDALGS uses OWN for ZX. A six-line test reproduces fault 29 for
  `X==ZX` with or without OPT on 9/18. The 8/9 listing accepted the
  original declaration. We have yet to locate that compiler.
* OLDAML5S exports FORM for OLDALGS and imports PTR1 and PTR2 as short
  integer arrays to match their definitions in OLDAML4S.
* INFIX masks the top two flag bits of the formula length, following
  SKIP. For `2*X` it was reading a length of 0x8007 instead of seven
  and running past the formula.
* The OLDAMLS main loop now diagnoses zero from ANALYSE. The archived
  condition rejected one, the success value returned by OLDAML4S.
  The build also removes listing indentation inside the opening banner.

These are experimental repairs. The local linker resolves shared data
and array bounds before boot. The guest runs the IMP code. A fault can
return to the command interpreter through P22, losing the AML session.
The original fault recovery remains incomplete.

### June 1978 editor

The [29 June 1978 ECCES][ecces] identifies itself as V2.02. Its 798
statements compile unchanged. The local name `E78` leaves `E` bound to
the March 1977 source. Try `E78(SUM/COPY)`, `I/HELLO/`, then `%C`.
Use `PEEP(COPY)`, `P`, `%C` to see the first line and leave without
saving. For a new file, use `E78(NEWONE)`, `G`, a line of text and
`%C`. As with E, `%CHECK` can save even after errors.

The [SERVS listing][serv] defines MESSAGE, CONN, NEWNAME, GET INFO and
OBEYINT at lines 80, 94, 156, 175 and 951. [IOS][io] defines CREATE
and TRIM at lines 718 and 825. The [adapter](examples/editor78.imp)
implements a subset. The editor connects SS#ETEMP, updates its header,
trims it and requests a rename. The temporary file lives in a private
buffer. Only the completed output reaches the guest catalogue.
Inputs are local text files up to 65,531 bytes. Empty results cannot
be published. Cross-user copies and partition members are rejected.
SERVS calls CONMEMBER and NEWPDFILE, but the surviving declarations
do not establish the member layout or replacement procedure.

The [OBEYINT extract](archive/late-emas/obeyint.imp) comes from SERVS
lines 951–981. The browser can queue identifiers while waiting for a
line. The reconstructed [Director 220](src/terminal-boot.ts) handles
a single console, eight records and a fixed transfer buffer for A = −2.
OBEYINT polls before requesting the next editor command. To abandon
an edit, press Esc, submit STOP and enter `P` to reach the next poll.
OBEY instead requests an action. STOP works there too. The nested RR
command loader is unavailable. In DSKCLC, store `1 WRITE(123)` and
try `%DO 1` before and after queuing HLT. The original EXECUTE calls
TESTINT before running the stored line.

`RECAP` and bare `PEEP` use the June viewer. The local SS#WRK contains
the first 16 KiB of supplement output since login, excluding the viewers.
Logoff clears the length and pending identifiers. This is only a partial
console record.

### LAYOUT and the PDP-11

The [DMPHILP2 document][docum] tests LAYOUT across the old 64 KiB
boundary. The guest processes 74,985 bytes, starting at page 71 and
ending with the acknowledgements and page 127. Output contains 87,793
bytes including 58 form feeds. This is a reproducibility check against
our output. The document describes PDP-11 work and survives in the
ERCM09 2900 directory.

The [PDP-11 cross compiler directory][pdp] contains SK11V dated 28 April
1978 and RUNE dated the following day. SK11V uses HALFINTEGER and
dynamic DBIN. Replacing HALFINTEGER by SHORTINTEGER in a separate probe
gives 4,713 statements. Signedness matters for PDP-11 words above
32767. RUNE supplies SETS and the IMP11 driver. DBIN6 supplies DBIN.
DUMPBIN merely prints a diagnostic, also present in the combined May
source. The [standalone IMP11S job](IMP11.md) now combines these modules
with the ASS11 writer and a test trap handler. Its absolute tape ran
on a simulated PDP-11/45.

A second [DUMP BIN in ERCM09](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/iprogsou_ass11.txt)
has the same parameter list as SK11V. Lines 8–28 write little-endian
words and a checksum on stream 3, then select stream 2. Run
`node verify-dumpbin.mjs DIRECTORY/iprogsou_ass11.txt` to compare the
extract and execute it with SHORTINTEGER on the standalone 4/75.
The test captures 01000a0000013412ffffb0 and 010006000002f7.
Negative START simply returns. The match is evidence for the calling
convention. We cannot identify this as the exact 1978 companion.

The shared data checks exposed a four-byte discrepancy. SK11V declares
the source text as T(1:300), while DBIN6 imports T(0:300). The combined
[May source][pdp] has an active OWN array at line 9 and comments out
the one-based declaration at line 1122. Using the May bounds in a
separate 9/18 build gives the expected 1,204 bytes. That resolves the
only size mismatch. Execution exposed a problem with that change.
DBIN6 starts at M1−1, so matching the bounds broke inline directives.
The running job keeps the April declarations, binds DBIN and CREADF
at load time and supplies the remaining services through MINPERM and
a fixed stream adapter.

CREADF6 branches past code explicitly marked for System 4 and reports
that real numbers are unavailable on the 2900. The two assignments
returning the halves of the result are commented out. Run
`node verify-creadf.mjs DIRECTORY/creadf6.imp` to bypass that branch
and reinstate the assignments in memory. On the 4/75 the surviving
conversion produces 40C0 0000 for 1.5. This tests one constant only.
The source rejects exponent notation.

### Repeating the comparisons

After `npm run build`, put these public files in one directory, preserving
their bytes and filenames. Run `node verify-late.mjs DIRECTORY --layout`.
Omit the last option to skip the full document run.

* [ECSC03][dir] supplies conferl.txt, joannel.txt, ecces.txt, savssl_serv.txt savssl_io.txt, oldalgs.txt, oldaml4s.txt, oldaml5s.txt and oldamls.txt.
* [ERCC07][arout] supplies arout33s.txt. [ERCM09][docum] supplies docum_dmphilp2.txt.
* [DEIMOS][pdp] supplies sk11v.imp, may2imp11.imp, creadf6.imp, rune.imp, dbin6.imp and dumpbin.imp.

## Sources and reconstruction

| Guest code | Evidence | Treatment |
| --- | --- | --- |
| CHECK and CHECKINNER | [Transcription][check] of the November 1977 listing | Kept the transcription intact. The calling convention fits E. The precise revision available in March 1977 is unknown. |
| E and EDINNER | [8 March 1977][ed] | Complete source including the outer command. |
| SOAP | [31 March 1977][soap] | Recovered from the 9/14 listing with NOTRACE,OPT. |
| LAYOUT | [21 July 1977][layout] | Recovered from the 9/15 listing with OPT. |
| TTY | [26 January 1977 CONVS][conv], lines 78–89 | Extracted the routine and added %ENDOFFILE. It recognises terminal names when checking short output arguments. |

[Build code](make-ecce.mjs) checks source hashes and compiles the objects
with IMP 9/18. For the two printouts the extraction keeps continuation
rows and removes only enough initial spaces to fit the compiler’s
72-column input. [Listing verification](ECSC03.md#test-the-surviving-listings)
compares the local sources with the printouts and reports differences in
object sizes. SOAP code is 72 bytes longer. LAYOUT code has the recorded
length. The original object bytes are unknown.
Pass the downloaded CONVS file as a second argument to check the TTY
extraction too, using `node verify-ecsc03.mjs DIRECTORY savssl_conv.txt`.

The build links the commands ahead of time. The guest BCI calls TOOLS
through a private vector and temporarily installs MINPERM routines for
text, numbers, spaces and string resolution. A private segment at 15
holds the late commands and copies of the initial writable areas for
SOAP, LAYOUT and CHECK. The guest restores those areas between calls.
This address and the entry vector are local choices. SYSGEN still needs
the packaged supplement. An older installed BCI needs rebuilding.

[IOS][io] lines 385–398 resolve streams through ISTREAM and OSTREAM
before IOCP 8 and 9. Lines 706–717 pack margins for IOCP 12 and 13.
The output message says 132 although the test permits 160.
[Our port](examples/ecce-port.uc) has a single file input, terminal
output, checker output 19, document output 78 and null output 79.
It accepts LAYOUT’s normal 1–160 and 1–132 margins. The full subsystem
stream tables and arbitrary margin changes remain unrecovered here.
[The IMP adapter](examples/ecce-services.imp) requires a final standalone
$E line and LF termination for LAYOUT. An exhausted file returns to the
BCI instead of inventing further input. No tidy file or spooler is provided.

Use simple local names of up to eight characters. LAYOUT accepts up to 131,072 input bytes.
CHECK accepts 65,531 and SOAP 65,515 with its private header.
The checker’s optional statistics and debug switches and SOAP options are
disabled. CPU time returns zero. [ECCE limits](ECSC03.md#reconstructed-services-and-limits)
also apply to catalogue replacement and terminal output.

## Which Director and loader?

Michaelson’s [ECSC03 directory][dir] mixes generations. In particular,
the two copies of SERVCS in OLDSUBSYSS and SUBSYSS are byte-identical
and dated 30 July 1986. Their directory names alone cannot date an interface.

* [DIRLDR][dld] describes startup through B, signal entry with B zero,
  and a jump patched 32 bytes into the object. Its LNB, LSS and LXN
  instructions identify 2900 code. Applying that patch on the 4/75
  would be unjustified.
* [Loader Interface][loader] explicitly cites the EMAS 2900 User Guide.
  Its linear order is system entries, private loads, active directory,
  subsystem base directory and SEARCHDIR. Base-directory loads survive
  until RESETLOADER or session end. These details have been kept out of
  the 4/75 lookup rules.
* CFILE members DDESTROY2, DDISCONNECT, DFILENAMES2 and DPERMISSION
  give declarations. ENTFORM and UINFF describe records. None establishes
  the corresponding 729 service numbers or field offsets.
* [GET USNAMES2][names] includes an implementation. It checks AV(FSYS),
  uses SYSAD(NNTKEY,FSYS), scans 341 twelve-byte slots in 4096 bytes
  and copies entries whose counted name has length six. Each entry has
  a name, KB byte and index number. This is a useful test for later
  archive images. A matching layout alone cannot identify a user or
  establish a 4/75 directory format.

## Release 5 listings

Download [ALLIMPC1][compiler], [ack.lis][ack] and [allimpc1-77.lis][all].
After `npm run build`, run the following with fresh output filenames.

```sh
node release5.mjs allimpc1.txt ack.lis ack-code.lis
node release5.mjs allimpc1.txt allimpc1-77.lis compiler-code.lis
```

IMP 9/18 compiles the 1 May 1970 Release 5 source. The resulting compiler
runs on the emulated 4/75 with a host service bridge. Ackermann comes
from the numbered source rows in Graham’s SPARC comparison listing.
For the larger test, the compiler reads ALLIMPC1 itself. The harness
joins %C continuations, preserves a three-line comment, applies Graham’s
control setting and keeps five comment lines for the alternative settings.
It checks source lines against the listing ignoring spaces. Compiling
the extracted listing source independently gave the same results.
The same archived INTEXTS decoder used by IMP runs at each RECODE call,
before the compiler reuses its code buffer. The harness uses CA for the
full address and checks the decoder’s low 16 bits.

| Input | Source lines | Exact C rows | Diagnostics |
| --- | ---: | ---: | --- |
| Ackermann | 10 | 65 of 65 | 11 statements compiled successfully |
| Compiler | 4,273 | 25,603 of 25,603 | FAULT 16 at 2620 NEARLAB, 3224 RR and 3925 LDLINK |

The comparison includes addresses, hexadecimal words, mnemonics, operands
and spacing. It excludes other record types. The compiler reports 97,536
code bytes and 111,360 total bytes, as in the reference. Graham’s listing
reports 7,082 statements successfully compiled. Our three diagnostics
arise on the CNAME path. The verifier checks
these separately so a change is visible. Matching code rows do not
establish a clean self-build or an identical object file.

### What happens to the three names?

At line 1642 of ALLIMPC1, scope exit resets NEXT to the saved dictionary
position and clears pointers strictly greater than NEXT. An entry equal
to NEXT can still point into the space where PNAME is about to write
a new name. PNAME writes the characters before looking up the name.
It can therefore find a match in its own scratch storage and skip the
step that advances NEXT. Another name can overwrite those characters.

I traced LETT during each declaration in the unmodified compiler.
FARLAB overwrote NEARLAB before the compiler finished reading the
parameter list. The same thing happened twice more. At first use,
the compiler assigned each spelling a new location. CNAME found
a zero tag in each new slot.

| Name | Declaration offset | Next spelling at that offset | First use offset | WORD slot at first use |
| --- | ---: | --- | ---: | ---: |
| NEARLAB | 2281 | FARLAB | 2327 | 2571 |
| RR | 2288 | PTYPEP | 2307 | 2593 |
| LDLINK | 2288 | JJ | 2300 | 2478 |

Offsets are bytes into LETT. For the specific 9/18 build used here, the
addresses of LETT, WORD and TAGS are 73200, 103000 and 111192. The
length byte has just been stored at code offset 5028 in PNAME. At code
offset 54482 in CNAME the compiler is about to call FAULT. Other builds can
move these trace locations.

Run `node release5.mjs allimpc1.txt allimpc1-77.lis --trace TEST.imp`
with [the separate compiler input][testimp] to observe the three overwrites.
This retains the original control lines. All 25,603 C rows match and
the same three faults occur.

Run `node release5.mjs allimpc1.txt allimpc1-77.lis --test-scope` to
test that explanation separately. It changes only the in-memory compiler
copy from `WORD(W1)>NEXT` to `WORD(W1)>=NEXT`. The input program stays
the same. All three faults disappear. The modified compiler reports
7,071 successful statements, 97,600 code bytes and 25,609 C rows. Its
first difference is at 0000E14C, in the assignment involving NEARLAB.
An independent experiment checking identifier lengths in PNAME left all
three faults and all 25,603 original C rows unchanged.

This implicates dictionary reuse in the emulated run. It does not explain
why Graham’s listing shows a successful compilation with the shorter
code. The normal run retains the archived comparison.

[first]: https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/EDINBURGH_REUNION/Gordon_Brebner_documents/checkimp/check001.jpg
[last]: https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/EDINBURGH_REUNION/Gordon_Brebner_documents/checkimp/check019.jpg
[check]: https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/EDINBURGH_REUNION/Gordon_Brebner_documents/checkimp/check.imp
[ed]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/edsrc21.txt
[soap]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_soap.txt
[layout]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_layout.txt
[conv]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/savssl_conv.txt
[io]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/savssl_io.txt
[dir]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/
[dld]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/cfile_dld02s.txt
[loader]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/loaderman_binterf.txt
[names]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/cfile_getusnames.txt
[compiler]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/imp/allimpc1.txt
[ack]: https://gtoal.com/imp-experiments-sparc/imp-tests/ack.lis
[all]: https://gtoal.com/imp-experiments-sparc/imp-tests/allimpc1-77.lis
[confers]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/confers.txt
[conferl]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/conferl.txt
[dsk]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/dskclcs.txt
[joanne]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/joannel.txt
[ecces]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/ecces.txt
[serv]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/savssl_serv.txt
[arout]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/arout33s.txt
[irout]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/irout27s.txt
[iperm]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/ibm_iperm97s.txt
[maths]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/portenv03_maths.txt
[sqrt]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sqrt.txt
[f77]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-a/f77rel/mlib9/dpmfndds.txt
[docum]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/docum_dmphilp2.txt
[pdp]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/skimp-cross-compiler/
[testimp]: https://gtoal.com/history.dcs.ed.ac.uk/archive/languages/imp-icl475/TEST.imp
