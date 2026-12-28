# What survives of IMP Interpreter 8.5

The [Edinburgh listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/impi/impi8.5.imp) opens with `2-5-77 20.20 SINTS`. It prints “IMP Interpreter version 8.5”. It contains two gaps at precisely the points where 8d and 8e suppress listing output. Filling them from 8e gives a working interpreter. We have no original 8.5 object against which to check the result.

The [archived bytes](archive/sints85.txt) include two NULs. The file is 310,135 bytes and has SHA-256 `9b8cb0f4e434d1c2b4b8d9f2f91b4d08fc3249981bcbd76b840a439440910434`. The date is taken from the text. It cannot establish when Edinburgh installed this version or which compiler built it.

## A second copy with a dated compiler listing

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

The extra 480 code bytes remain unexplained. For execution the verifier
uses the existing 9/18 OPT, NO TRACE configuration and the reconstructed
8e environment. Both copies pass the monitor, restart and procedure tests.
After `$SENDTO`, the paged terminal reloads ADD and TWICE and returns 22
from an initial 20. The installed volumes remain unchanged.

## Repeat the experiment

Run `npm run verify:imp85` from this directory. With the project already built, run `node verify-imp85.mjs`. The [verifier](verify-imp85.mjs) expects three unsuccessful compilations before the successful one. Everything happens in memory. The packaged terminals remain 8d and 8e.

1. IMPS 9/18 stops reading a line after column 72. See [the input routines](docs/imp918s.txt#L8679) and [the second read path](docs/imp918s.txt#L8852). In the unchanged listing the continuation on physical line 305 falls outside that margin. The first syntax error concerns I8INIT. Line 443 loses the end of the DIAG TAB declaration.
2. On each of 405 overlong indented lines remove only as many leading spaces as needed to fit, or all leading spaces if that still leaves more than 72 characters. Seven names remain undefined. They are BINAMES, FAULTTEXT, MAIN, SUB, LITERAL, NEM and OPC. NEW CELL also uses a bare return inside an integer function at lines 2482–2491.
3. At the two standalone `%ENDOFLIST` markers on lines 6 and 1020 substitute the corresponding sections through `%LIST` from [8e](archive/sints8e.txt#L2). The first section, lines 2–417, is identical across 8d and 8e, all 23,935 bytes. It includes the grammar, diagnostics, opcode tables and `%TRUSTEDPROGRAM`. The [second section](archive/sints8e.txt#L1449), lines 1449–1482, contains BINAMES. The only difference between the earlier versions is five trailing spaces across four lines. Omitting just the trust directive leaves one compiler error, fault 30.
4. Compile with both sections intact using option word `810040` in hexadecimal. This follows the [departmental entry](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/deptfile.txt) for OPT, NO TRACE. The dates and exact compiler revision for that instruction remain uncertain. Repeating the compilation with 8d as the donor produces byte-identical output across all five sections and identical linkage records.

Indentation might be significant in continued string literals. Even identical earlier tables could have changed in 1977. The verifier retains those assumptions explicitly.

## Comparing the three builds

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
