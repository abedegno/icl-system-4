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

Use simple local names of up to eight characters. CHECK and LAYOUT
accept at most 65,531 input bytes, SOAP 65,515 with its private header.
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
