# IMP Interpreter 8.5 on the System 4/75

The [March 1978 terminal](https://abedegno.github.io/icl-system-4/terminal.html?imp=8.5) uses the seven-member
[IMPIS recovery](archive/impi85/) identified by Graham Toal in
[issue 1](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8157035720).
All seven members build from their archived bytes. No 8d or 8e interpreter
member supplies missing code. The system services are partly reconstructed.

Open `terminal.html?imp=8.5` on the emulator site. Log in as `GUEST1` with
password `DEMO`, enter `IMPI`, and wait for the version 8.5 banner and
`%BEGIN`. Try these statements one at a time.

```imp
%INTEGER N
N=6*7
WRITE(N,1)
NEWLINE
%ENDOFPROGRAM
```

The interpreter writes 42 and returns to the command prompt with
`#CLOSE#`. The 8.5, 8d and 8e terminals keep separate browser storage.
This is a late EMAS-A experiment, separate from EMAS 729.

## Three launchers in four archive records

[Graham’s follow-up](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8158733338)
led to a second copy. The wrappers give the following details.

| File | Tape | Archive label | Date recorded |
| --- | --- | --- | --- |
| [ECSC98.IMPIS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/impis2) | ACL037 | ARCH4/75 | 16 March 1978 |
| [ECSC03.IMPIS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impis2) | CM0007 | ARCHIVE | 11 October 1987, 23.59.22 |

The 4,096-byte wrapper encloses a 389,120-byte partitioned file. The two
inner files differ at one zero-based offset, 21 in the header, DE in
ECSC98 and DC in ECSC03. Its meaning is uncertain. All seven members are
identical. The later wrapper provides no evidence of a second source
revision. The earlier one dates the archive to two days after the SINT
compilation. Neither gives a production installation date.

I used [dearch.c](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/archutils/dearch.c)
and [fromemas.c](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/archutils/fromemas.c)
to extract the members. The verifier independently reads the big-endian
directory at offset 387,536 and checks each member after its 32-byte header
against the [checksums](impi85.sha256). SINT retains both embedded NULs.

The adjacent files named `impis` preserve two site-specific launchers.
[ECSC98 on ACP223](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/impis)
is dated 11 June 1980 and [ECSC03 on AM0407](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impis)
is dated 25 September 1987. Their members have a different directory
order. Six still match the March build exactly. INTSYS changes just
two lines. The ECSC03 copy is dated 2 May 1980 at 09.41 and sets
the owner to ECSC03. The ECSC98 copy is dated 7 May 1980 at 08.13
and sets it to ECSC98. The hard-coded owner is on line 289 in both.
With OPT each gives 310 statements, 3,312 code bytes, 712 + 200
global bytes and 368 diagnostic bytes. Those totals match the 7 May listing in [PUBIMPIL](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/pubimpil.txt).
ECSC03 archived the older source last, so choosing the newest tape would miss the May 1980 change.

## What the compiler reproduced

The [build](imp85.mjs) runs IMPS 9/18 on the emulated 4/75. The release
column identifies the compiler on each [Edinburgh printout](ECSC03.md).
All six statement counts, section sizes and warning lists agree.

| Member | Release | Options | Statements | Code | GLAP + private | Diagnostic tables |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| SINT | 9/16 | OPT | 6,287 | 68,280 | 1,784 + 288 | 11,216 |
| INTSYS | 9/15 | Defaults | 310 | 6,792 | 776 + 200 | 3,128 |
| INTEXT | 9/14 | NOTRACE, OPT | 284 | 2,416 | 232 + 0 | 1,304 |
| UTILIT | 9/14 | NOTRACE, OPT | 64 | 840 | 192 + 0 | 8 |
| LAYOUT | 9/15 | OPT | 708 | 10,032 | 528 + 568 | 1,008 |
| SOAP | 9/14 | NOTRACE, OPT | 922 | 9,800 | 944 + 2,496 | 3,320 |

The [9/18 compiler](docs/imp918s.txt#L303-L319) reads COMREG(27).
Bit 23 selects IMPS. Bit 16 selects OPT, disabling checks, checked switches,
line numbering and unassigned-variable tests. Bit 6 independently disables
trace diagnostics. I used 0x800000 for the launcher’s defaults, 0x810000
for OPT and 0x810040 for NOTRACE, OPT. I found no historical 9/16
compiler or SINTO binary to compare. Matching totals support these choices
but cannot establish identical instructions.

### Where the extra 480 bytes came from

Recompiling text extracted from the [SINT listing](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_sint.txt)
gave 68,760 bytes. The printer added indentation even where a quoted
string continued across a line break. Feeding that text back into IMP
made those spaces part of the string. Restoring just the leading spaces
on 70 continuation lines reduced the result to 68,280 bytes. The entire
code section then matched the code from the recovered source under the
same 9/18 compiler with OPT. This accounts for the discrepancy without
assuming a change in optimisation between compiler releases.

## The seventh member

[INTPERM](archive/impi85/impis_intperm.txt) is Usercode. The surviving
[4/75 ASSS](docs/asss.txt) reports 1,360 bytes of code, 88 of GLAP and 64
of load data, as in the [31 March 1977 assembly](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/impil_intperm.txt).
The 16-byte header brings the file to 1,528 bytes. All 147 symbols agree
after subtracting the printout’s 0x1000 origin from relocatable addresses.
The five absolute EQU values stay unchanged.

The [later EMAS3 ASSS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas3/xautils/asss.imp)
uses IPUT. The build adapts aliases, half-integer spelling, a conditional
monitor statement and the trust directive in memory. Its output buffer
extends past PEND. The two emulated assemblers and the TypeScript assembler
agree on every byte through PEND. The guest receives the 4/75 ASSS result.
The verifier captures the assembler’s output record in the emulator.
No original object file was available for a byte comparison.

## What is reconstructed

The local `#IMPIOBJ` package contains SINT, INTSYS, INTEXT, UTILIT,
INTPERM and a [small replacement for missing subsystem services](src/impi85.imp).
LAYOUT and SOAP compile independently as utility commands. The build
does not link them into the interpreter or install them over the terminal’s
existing commands.

The surviving INTSYS chooses ECSC98.PUBIMPIO on machine A and
ECSC03.PUBIMPIO otherwise. The replacement GET INFO selects A. The
guest RUN service recognises that name and enters the resident SINT.
This reproduces one startup path without recovering Edinburgh’s public
library. The package, loader, file and signal interfaces and parts of
the shared runtime remain reconstructions. In particular, the checked
switch dispatch used by INTSYS needs P7. MINPERMS leaves it empty.
The [replacement](src/imp8.ts) implements the fullword table described
in [SWITCH](docs/imp918s.txt#L1699) and [CANAME](docs/imp918s.txt#L6975).

UTILIT supplies FAULTS and PAGE. This PAGE defines the printer as
`.LP` and returns while it is still selected. The reconstructed guest
stream service accepts that name, saves the printer cursor on return
and restores terminal output.

The [system library investigation](IMPI85-LIBRARY.md) traces both paths into MDIAG and tests a surviving 1980 GET INFO with the March launcher.

The archive lacks MDIAG and VAGRANCY. A fault reports
`MDIAG unavailable` and returns through the saved context. There is no
variable dump. Some external entries, including mathematical functions,
remain unresolved. Guest SYSGEN and the 8d user library extension are
disabled for this volume. Building the package still requires the offline
tools.

## Repeating the checks

Run `npm run verify:march`. The [test](verify-march.mjs) rebuilds the
package and checks it against the guest file. It runs the array and loop
example, exercises restart and fault recovery, saves ADD and TWICE through
`$SENDTO`, then boots a new terminal from the saved catalogue. After
`IMPIP(DECLS)`, calling TWICE changes N from 20 to 22.

For the external comparisons, keep all four impis and impis2 files plus impil_intperm.txt
under their original paths below `sm/EMAS` in a local archive directory.
Put the six ECSC03 impil_*.txt compiler listings together in a second
directory. After the build, run
`node verify-march.mjs /path/to/archive /path/to/listings`.
This also checks the tape wrappers, directory entries, symbol values,
warning lists and the indentation experiment.

## Earlier experiment using the May 1977 listing

The [Edinburgh listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/impi/impi8.5.imp) opens with `2-5-77 20.20 SINTS`. It prints “IMP Interpreter version 8.5”. It contains two gaps at precisely the points where 8d and 8e suppress listing output. Filling them from 8e gives a working interpreter. We have no original 8.5 object against which to check the result.

The [archived bytes](archive/sints85.txt) include two NULs. The file is 310,135 bytes and has SHA-256 `9b8cb0f4e434d1c2b4b8d9f2f91b4d08fc3249981bcbd76b840a439440910434`. The date is taken from the text. It cannot establish when Edinburgh installed this version or which compiler built it.

### Comparison with the March printout

[Graham Toal](https://github.com/abedegno/icl-system-4/issues/1) pointed us to
[ECSC03.IMPIL_SINT](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_sint.txt).
The header records a compilation of SINTS to SINTO on 14 March 1978 at
22.42.23 with ERCC IMPS release 9 version 16 and `PARM(OPT)`. Source
line 421 identifies version 8.5. Lines 813 and 6573 give STREAM ten
characters, enough for ST79. This dates one build of 8.5. It leaves the
compiler used for the May 1977 copy and for 8e unidentified.

The two sections missing from the May copy appear at numbered lines 7–415
and 1406–1436. Their contents match the 8e donor sections after whitespace
removal. The two copies differ elsewhere. The May reconstruction compiles
6,290 statements and the March listing records 6,287.

Save the linked listing unchanged and run
`node verify-imp85.mjs /path/to/impil_sint.txt`. The verifier checks the
digest, removes the print columns, keeps C continuation lines and trims
leading indentation to fit the compiler margin. It compiles the March
copy without inserting either donor section.

| Build | Statements | Code | GLAP | Diagnostics |
| --- | ---: | ---: | ---: | ---: |
| 9/16 listing, OPT | 6,287 | 68,280 | 1,784 + 288 | 11,216 |
| 9/18 experiment, OPT | 6,287 | 68,760 | 1,784 + 288 | 11,216 |

The indentation experiment above explains the extra 480 bytes. For execution this earlier verifier
uses the existing 9/18 OPT, NO TRACE configuration and the reconstructed
8e environment. Both copies pass the monitor, restart and procedure tests.
After `$SENDTO`, the paged terminal reloads ADD and TWICE and returns 22
from an initial 20. The installed volumes remain unchanged.

### Repeat the listing experiment

Run `npm run verify:imp85` from this directory. With the project already built, run `node verify-imp85.mjs`. The [verifier](verify-imp85.mjs) expects three unsuccessful compilations before the successful one. Everything happens in memory. This test leaves all three packaged terminals unchanged.

1. IMPS 9/18 stops reading a line after column 72. See [the input routines](docs/imp918s.txt#L8679) and [the second read path](docs/imp918s.txt#L8852). In the unchanged listing the continuation on physical line 305 falls outside that margin. The first syntax error concerns I8INIT. Line 443 loses the end of the DIAG TAB declaration.
2. On each of 405 overlong indented lines remove only as many leading spaces as needed to fit, or all leading spaces if that still leaves more than 72 characters. Seven names remain undefined. They are BINAMES, FAULTTEXT, MAIN, SUB, LITERAL, NEM and OPC. NEW CELL also uses a bare return inside an integer function at lines 2482–2491.
3. At the two standalone `%ENDOFLIST` markers on lines 6 and 1020 substitute the corresponding sections through `%LIST` from [8e](archive/sints8e.txt#L2). The first section, lines 2–417, is identical across 8d and 8e, all 23,935 bytes. It includes the grammar, diagnostics, opcode tables and `%TRUSTEDPROGRAM`. The [second section](archive/sints8e.txt#L1449), lines 1449–1482, contains BINAMES. The only difference between the earlier versions is five trailing spaces across four lines. Omitting just the trust directive leaves one compiler error, fault 30.
4. Compile with both sections intact using option word `810040` in hexadecimal. This follows the [departmental entry](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/deptfile.txt) for OPT, NO TRACE. The dates and exact compiler revision for that instruction remain uncertain. Repeating the compilation with 8d as the donor produces byte-identical output across all five sections and identical linkage records.

Indentation might be significant in continued string literals. Even identical earlier tables could have changed in 1977. The verifier retains those assumptions explicitly.

### Comparing the three listing experiments

These figures describe SINTS alone. The 8d column uses the project's default 8d options. Both other columns use the departmental options. All three use the same emulated compiler.

| Observation | 8d | 8e | 8.5 experiment |
|---|---:|---:|---:|
| Compiler statements | 6,696 | 6,293 | 6,290 |
| Code bytes | 68,312 | 64,200 | 64,616 |
| Initialised global bytes | 1,968 | 1,784 | 1,784 |
| Fourth section bytes | 7,704 | 7,464 | 7,480 |
| Fifth section bytes | 400 | 288 | 288 |
| Link records | 139 | 124 | 125 |
| SET FILE stream capacity | 3 | 10 | 10 |
| IIGEN size argument | Pages | Bytes | Bytes |
| External lookup | FDP 28 | S#LOAD | S#LOAD |
| Signal interface | Local via S#AGENCY | S#SIGNAL | S#SIGNAL |
| COMPARE RT definition | Present | Present | Absent |

The only change in counts grouped by link kind and name between 8e and the experiment is one more anonymous kind 18 relocation, 84 instead of 83. The [loader](src/impi-load.ts) adds the address immediately after the code section for this kind. The named dependencies match. There are genuine source changes too. The [8e consistency check](archive/sints8e.txt#L7002) and its two calls disappear in 8.5, although COMP P LIST remains.

The verifier runs arithmetic (42), an external data reference (INTSIZE defaults to 16), the archived HEX routine (0000002D), and the [array and loop example](examples/imp8.in) (1, 4, 9). It also checks that division by zero enters the monitor, that Q at the compiler prompt is ignored, and that the interpreter prints the cancellation message and repeats the version banner after `$RESTART` through [service 218](IMP8.md#signal-delivery). It then mounts the experimental image in a disposable terminal, saves ADD and TWICE with [the original command](examples/imp8-sendto.in), and reads DECLS back through IMPIP. Starting at 20, TWICE gives 22.

These results establish compatibility for those cases. The experiment retains the six companion units, INTPERMS, and the [reconstructed system interfaces](IMP8.md#the-guest-system-routines) used by the 8e terminal. It supplies no missing Edinburgh library binary.

The experiment uses the same [reconstructed monitor entry and depth](IMP8.md#local-variables-in-8e) as 8e. Its [RECOVER label](archive/sints85.txt#L833) and [COMREG(36) handoff](archive/sints85.txt#L6697) survive. The monitor now reports both `INTSIZE = 16` and `N = 0`. The [stack placement](IMP8.md#external-variables) puts the external pointer slot in a segment accepted by the original address checks. The verifier requires both values.
