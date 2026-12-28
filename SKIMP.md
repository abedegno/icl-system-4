# Running Edinburgh’s SKIMP compiler and interpreter on the 4/75

Open [SKIMP](docs/skimp.html) and select **Compile and run**. The first example prints 42. Choose **Load loop**, leave 10 in the input field and run again. The program adds the integers from 10 down to 1 and prints 55. Both examples are new. **Load Hanoi** opens an adaptation of Rees’s published exercise.

IMP 9/18 compiles the two archived IMP programs on the emulated 4/75. SKIMPS then compiles the example for a teaching machine. Its output is a listing containing source text, analysis records, assembly instructions and tables. SKIMPAIS finds the assembly in the listing, resolves labels, fills its simulated store and executes the instructions. Its [instruction loop](docs/skimp/skimpais.txt#L261) runs on the emulated 4/75. The program counter in `STOPPED AT` belongs to that teaching machine.

## Reproducing the standalone run

From the project directory with Node.js 22 and the project dependencies installed, run

```sh
npm run build
node skimp.mjs
node skimp.mjs docs/skimp/sum.in docs/skimp/ten.dat
node --test skimp-tests.mjs
```

To compare the two views of the stream, run

```sh
node skimp.mjs docs/skimp/sum.in docs/skimp/ten.dat raw > /tmp/SKIMPO.raw
node skimp.mjs docs/skimp/sum.in docs/skimp/ten.dat listing > /tmp/SKIMPO.input
wc -c /tmp/SKIMPO.raw /tmp/SKIMPO.input
```

The browser shows both views from the same run. It marks NUL, form feed and trailing spaces for inspection after execution. The command line emits the actual characters, including NULs in the interpreter’s label table.

## What happened to the spaces?

The decisive evidence is the second edition of the *Edinburgh IMP Language Manual*, June 1974. The [preface](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/IMP/Edinburgh_IMP_Language_Manual.html) identifies the ICL 4/75 and IBM 370/158 implementations.

* [Printed page 10.4, scan 73](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/IMP/Edinburgh_IMP_Language_Manual.pdf#page=73) describes line reconstruction on input. It suppresses right-hand spaces and marked characters. READCH bypasses this processing. READSYMBOL and numeric READ receive reconstructed input.
* [Pages 15.1–15.2, scans 101–102](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/IMP/Edinburgh_IMP_Language_Manual.pdf#page=101) explain the asterisks in the code table. The scan marks both NUL (0) and form feed (12). The cross-reference to section 16 on page 10.4 points past the actual table.
* [Page 10.7, scan 76](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/IMP/Edinburgh_IMP_Language_Manual.pdf#page=76) gives default margins of 1 and 80 for streams without system-specific settings. This reconstruction uses that default for the examples.

The two programs illustrate why these rules mattered. [OUT](docs/skimp/skimps.txt#L1325) prints every byte of a packed word. For a two-letter label such as PR that includes two leading zero bytes. [PRINT NAME](docs/skimp/skimps.txt#L1364) deliberately emits two spaces after a name. [SKIMPAIS](docs/skimp/skimpais.txt#L191) expects a newline immediately after the E of WRITE. Passing every byte directly to READSYMBOL produced syntax and I/O name errors in the initial experiment.

| Example | Raw bytes | NULs | Form feeds | Right-hand spaces | Input bytes | Result | STOP address |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Multiplication](docs/skimp/answer.in) | 7,387 | 8 | 2 | 10 | 7,367 | 42 | 13 |
| [Loop](docs/skimp/sum.in) with 10 | 9,776 | 8 | 2 | 16 | 9,750 | 55 | 23 |

The [character probe](docs/skimp/read.in) reads two symbols and prints their decimal values. Given A, NUL, three spaces and LF, it prints 65 and 10. Given A, space, B and LF, it prints 65 and 32. With A, NUL, B and LF, it prints 65 and 66. This tests both kinds of suppression independently of assembly syntax.

These are emulator measurements. The manual establishes the input behaviour. It leaves open whether a particular installation also discarded padding on output. The [later EMAS 2900 subsystem SS 1.15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp) filters characters on both paths. Its explicit end-of-line trimming around line 2878 concerns terminal output. That code cannot establish the bytes stored in a 4/75 character file.

## Evidence and reconstruction

The [ECSC04 account](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/) supplies [SKIMPS](docs/skimp/skimps.txt), [SKIMPPS](docs/skimp/skimpps.txt) and [SKIMPAIS](docs/skimp/skimpais.txt). The local runner checks their SHA-256 hashes before use. IMP 9/18 reports 1,491 and 662 statements respectively for the compiler and interpreter. The compiler and interpreter also match the files of the same names in the [SKIMP language collection](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/). The October 1979 SKIMPAI listing there has a different interface. Its date cannot be assigned to this pair.

[SKIMPS](docs/skimp/skimps.txt#L31) defines stream 1 as SKIMPPS+SKIMPI and stream 2 as SKIMPO. [SKIMPAIS](docs/skimp/skimpais.txt#L40) opens SKIMPO on stream 1. After checking the fault count it [selects stream 0](docs/skimp/skimpais.txt#L212) for program input. The [tests](skimp-tests.mjs) also pass an undeclared variable to the compiler. SKIMPAIS reads the nonzero fault count and prints its own refusal.

The [batch controller and stream adapters](src/skimp.ts) are reconstructed Usercode. TypeScript prepares the combined grammar and source deck, provides the input data, compiles and links both images in one standalone address space and starts the CPU. The first MINPERM P6 exit records the end of SKIMPO and starts SKIMPAIS. Guest instructions build a separate input view from the stored bytes. The second exit stops the CPU. No host parsing, copying or relaunch occurs between stages.

This standalone path uses memory-backed streams and a fixed two-command sequence. Its input is reconstructed at selection or definition time. The terminal path below uses the login catalogue.

## Paged EMAS terminal

### Mk II and SKIMPAI

Log in with `GUEST1` and `DEMO` at the [paged terminal](docs/terminal.html). Select **Load SKIMP Mk II** once. Enter the following commands separately.

```text
.SKIMP HANOI
FILES
.SKIMPAI 3 1 3 0
```

The compiler saves MK2OUT. Enter `LIST MK2OUT` to inspect the actual listing in the catalogue. You can reload the page and log in again before starting SKIMPAI. The input gives three discs, starting peg 1 and destination peg 3. Zero ends the series of problems. Expect seven moves and `STOPPED AT 50$, 395 INSTRUCTIONS EXECUTED`. Try `.SKIMPAI /TR 0` to trace just the initialisation and exit.

Use `REPLACE` to overwrite MK2OUT. The following pair reproduces the trace, registers and stack on page 73 of Rees’s manual.

```text
.SKIMP TEST REPLACE
.SKIMPAI
```

The other listing examples use `.SKIMP TESTL,LEX,ANAL REPLACE`, `.SKIMP TESTE,EXPR REPLACE` and `.SKIMP TESTT,TAGS REPLACE`. Use the same compiler command with an upper-case source deck saved in the editor. Existing example decks are retained on import. The earlier SKIMPS and SKIMPAIS commands have separate files.

**What runs in the login.** The [terminal extensions](src/terminal.ts) start two independent activities in the existing login. Both run under the paged scheduler. The [guest stream code](src/skimp-mk2.ts) connects an input file using Director operation 7 and reads from the mapped text. The compiler disconnects the deck, creates the output alias with operation 162, connects in mode 3 with operation 1 and writes the listing into that mapping. Operation 2 disconnects it. The login publishes the file on completion. SKIMPAI subsequently opens the catalogue listing on stream 2 and switches to the command’s numeric input on stream 1.

**Reconstruction limits.** The dotted commands, MK2PS grammar name and MK2OUT alias for OUT.lis are local conventions. The [startup code](src/skimp-guest.ts) verifies the compiler or interpreter sources in the catalogue, invokes the standalone IMP 9/18 build and prepares the linked activity image. It reuses the MINPERM string routines packaged with #IMPIOBJ. The guest builds its grammar tables from the staged MK2PS bytes. SKIMPPSL stays in the activity’s scratch space. One catalogue output segment is available. The host supplies the input line up front and displays terminal output when the activity yields. No host code copies the listing from one command to the next.

The [paged tests](skimp-paged-tests.mjs) compare the entire stored listing against the standalone output, remove the compiler and decks before restart, and run SKIMPAI using the retained listing. Two logins on one scheduler exercise separate catalogues with identical output names. An incomplete source deck during replacement leaves the previous listing intact.

### Earlier SKIMPS and SKIMPAIS

Log in to the [terminal](docs/terminal.html) with `GUEST1` and `DEMO`, then press **Load SKIMP sources**. A new catalogue receives SKIMPS, SKIMPPS, SKIMPAIS and the loop example as SKIMPI. An existing SKIMPI is retained. SKIMPS includes the original end-of-medium character (decimal 25) after its final statement.

```text
.SKIMPS
FILES
.SKIMPAIS 10
```

The first command creates SKIMPO. The last command assembles that stored file and prints 55. Reloading the page and logging in again between the two commands exercises the persistent catalogue. Use `.SKIMPS REPLACE` to overwrite an existing listing deliberately. To enter another example, use the ordinary terminal editor on SKIMPI. Program input follows `.SKIMPAIS` on the same line.

The dots denote local terminal extensions. [Terminal startup](src/skimp-guest.ts) retrieves the required archived listing, verifies its digest and runs IMP 9/18 to build that activity. TypeScript prepares the activity, mounts the input allocation, reserves the destination through the existing login and supplies the program input. The guest runs with the login’s process record and paged memory. The two commands have separate lifetimes.

* SKIMPS defines its grammar and source as a single stream. Guest code reconstructs the grammar provided at startup, then appends the input view of SKIMPI obtained through file operation 7.
* The guest opens SKIMPO through operations 162 and 1, writes through the mode-3 mapping and disconnects through operation 2. The resident login publishes the file on orderly completion. This implementation supports one output segment, including the 16-byte working header.
* SKIMPAIS reopens the saved file for reading. Its own code checks the compiler fault count, assembles the instructions and selects stream 0. It can run from SKIMPAIS and SKIMPO alone.

The [regression test](skimp-tests.mjs) compares the saved listing byte for byte with the standalone run, restores the login and executes it. It also verifies replacement, removes the compiler, grammar and input from a disposable test catalogue, and executes the saved Hanoi listing.

## Stream semantics and limits

[Printed page 10.2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/IMP/Edinburgh_IMP_Language_Manual.pdf#page=71) describes the loss of unread characters when a partly consumed input line is left behind. Switching output finishes a partial line. [Page 10.7](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/IMP/Edinburgh_IMP_Language_Manual.pdf#page=76) distinguishes reselecting an open stream from reopening a closed one.

The [shared Usercode](src/emas-stream.ts) implements line reconstruction for both SKIMP paths. Its separate two-file IMP harness exercises DEFINE, SELECT INPUT and OUTPUT, READCH and NEXTCH, READ SYMBOL and NEXT SYMBOL, SET MARGINS and CLOSE STREAM. [Compiled tests](stream-character-tests.mjs) check raw NULs, spaces, line boundaries, wrapping, rewind, replacement, input exhaustion and rejection of a close on an active stream.

The harness binds INPUT to stream 1 and OUTPUT to stream 2. It reports an exhausted input as fault 9 to the caller. It does not yet deliver a trappable IMP event. Switching to raw access inside an already reconstructed line is unsupported. Its output formatting is applied on selection and exit. SKIMP uses its own narrower stream adapters and default input margins. Other terminal programs retain their existing runtimes.

## HANOI in a resident EMAS-A login

Serve the built `docs` directory and open
[the resident terminal](docs/terminal.html?loader=475). Choose
**Run example session** or log in with `GUEST1` and `DEMO`. In a
fresh catalogue choose **Load SKIMP Mk II**, then **Build and run HANOI**.
The build takes several minutes on some machines. The button submits
these ordinary commands in order.

```text
IMP SKIMPAS,SKIMPAO
IMP SKIMPBS,SKIMPBO
IMP SKIMPCS,SKIMPCO
IMP SKIMPDS,SKIMPDO
IMP SKIMPES,SKIMPEO
RR(SKIMP,HANOI,OUT)
IMP AIS918,AIO
IMP HDVS,HDVO
RUN HDVO
```

The five compilation units come from the Edinburgh archive. The
[guest loader](src/load475-shared.imp) resolves their external routines
and data through SS#LIB. RR passes `HANOI,OUT` to SKIMP. The compiler
reads the reconstructed SKIMPPS grammar twice, produces the phrase
listing SKIMPPSL and writes OUT. Enter `LIST OUT` to inspect the
listing that SKIMPAI reads. The final line reports zero faults.

The loader preserves the [1979 transcription](docs/skimp/mk2/skimpai.imp)
as SKIMPAI. AIS918 is a separate [syntax adaptation](src/skimp-mk2.ts)
for IMP 9/18. The [source importer](src/skimp-guest.ts) also supplies
a short new IMP driver HDVS and a data file HDATA containing
`3 1 3 0`. The driver defines stream 1 and calls SKIMPAI with `OUT`.
The interpreter reads the listing, assembles it and executes the
teaching-machine instructions on the emulated 4/75.

```text
 1 3
 1 2
 3 2
 1 3
 2 1
 2 3
 1 3

STOPPED AT 50$, 395 INSTRUCTIONS EXECUTED
```

Edit HDATA to change the problem, then enter `RUN HDVO` again. After
a fresh login, `INSERTFILE(AIO)` restores the interpreter entry in the
temporary library. No compiler is needed to repeat the run. To keep
the original listing, give a new compilation a different output name
and rename SKIMPPSL first. The guest refuses to replace an existing
stream output.

### Sources and reconstruction choices

The [surviving I/O source](archive/ecsc98-1980/io.imp#L414) routes
SELECT INPUT and SELECT OUTPUT through IOCP operations 8 and 9.
The [modular compiler](docs/skimp/skimpas.txt#L125) specifies the
counted STREAMnn names. Its [second pass](docs/skimp/skimpas.txt#L177)
selects stream 0, closes stream 3 and selects it again. That sequence
requires the association to survive the close. The [1974 manual][lines475]
describes discarded input and completed output on a change of streams.

The [resident routines](src/streams475.imp) implement that subset in
IMP. Director calls 169 and 170 connect and disconnect catalogue files.
Service 162 creates an output file at close. The routines keep a private
table for the duration of a command, pointed to by COMREG(15), and
record selections in 22 and 23. They stage up to one segment per file.
The [resident stream package](LOAD475.md#terminal-and-file-streams)
supports independent input and output lists for R and trappable end of
input. SKIMP uses its direct DEFINE interface. The buffers, file size
limits and command error return are local. READ accepts signed
decimal integers. The file service treats the later interpreter’s
`.lis` suffix as a request for the corresponding listing in the
eight-character catalogue. It preserves double quotes in the grammar.
Applying the 1974 erase-character rule there would destroy the quoted
keywords.

Run `node verify-streams475.mjs` to exercise stream selection, margins,
rewind, padding, invalid operations and existing-file protection.
`node verify-applications475.mjs` compiles the applications in two
concurrent logins, compares all 74 HANOI records against the published
example and checks the moves and instruction count. The three other
decks also reproduced the 31, 51 and 37 records listed below in separate
resident trials with the corresponding options. These comparisons
cover numbered records, including repeated addresses. They do not
establish identical page layout or a recovered Edinburgh stream library.

[lines475]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/IMP/Edinburgh_IMP_Language_Manual.pdf#page=71

## Running the five Mk II modules

[Open Mk II](docs/skimp-mk2.html) to reproduce the four listings in [D. J. Rees, *SKIMP Mk II*, Appendix 1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/Skimp_MkII.pdf#page=58). HANOI runs on opening the page. TEST runs the monitor example. The three listing-only examples show SKIMPPSL beside the compiler output, including the dictionaries and the reduced grammar. For a local run after building the project, use

```sh
node skimp-mk2.mjs TESTL
node skimp-mk2.mjs TESTE
node skimp-mk2.mjs TESTT
node skimp-mk2.mjs HANOI
node skimp-mk2.mjs TESTL --phrases
node --test skimp-mk2-tests.mjs
```

| Deck | Printed pages | Options | Matching object records | Faults |
| --- | --- | --- | ---: | ---: |
| TESTL | 56–57 | LEX, ANAL | 31/31 | 0 |
| TESTE | 58–59 | EXPR | 51/51 | 0 |
| TESTT | 62–63 | TAGS | 37/37 | 0 |
| HANOI | 64–66 | None | 74/74 | 0 |

The 193 records include 164 instructions, 25 FILL directives and four constants. The [tests](skimp-mk2-tests.mjs) compare the sequence, addresses and all operands. Preserving repeated addresses matters because FILL patches an earlier instruction without consuming a word. The tests also compare the lexical and analysis records, expression trees and tags as ordered tokens. They remove line wrapping, omit handwritten annotations and check the source echo separately. The compiler prints SOURCE and OBJECT where the book prints FILE, echoes upper case and puts procedure parameter tags on the same line. The printed pages and output files differ in layout.

### How the comparison was made

The [input decks and object records](docs/skimp/mk2/) and [diagnostic and grammar references](archive/skimp/mk2/) come from the [HTML transcription](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimp_ii.html#app1), checked against the scan. The decks use upper case and a new line after each statement. The compiler receives only the deck, grammar and options. The browser loads the reference records after compilation. The scan has SHA-256 `b0ef3ae828409e56b00801825c5f53a112fffa1ced515da2120a415fe7becbf7`.

| Printed page | Readings from the scan where the HTML differs |
| --- | --- |
| 56–57 | The FORMAL alternative for R is 2. The source says %result, the analysis starts with 1/STATEMENT, and the CONST record at 23 uses commas. |
| 64 | Both BAL instructions at 19 and 29 use WK. |
| 65 | SUB at 32 ends in zero. The LDA of 6 is at 34. The FILL for branch 9 is at 41. |
| 66 | Address 58 reads STR,ACC,STP,2. |

### What runs on the 4/75

The five local files [A](docs/skimp/skimpas.txt), [B](docs/skimp/skimpbs.txt), [C](docs/skimp/skimpcs.txt), [D](docs/skimp/skimpds.txt) and [E](docs/skimp/skimpes.txt) match the [ECSC04 archive](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/) byte for byte. IMP 9/18 compiles them separately. The [reconstructed loader](src/skimp-mk2.ts) places each object in its own code and global areas. It resolves routine references to code base, global base and entry address, and adds each data definition’s address to the compiler’s original displacement. This preserves the lower bounds of the shared arrays. Execution starts at the external SKIMP entry with a counted parameter string.

MINPERM supplies the [string resolution routines](src/imp-resolution.ts) used to separate filenames and options. Guest Usercode implements the subset of DEFINE, S#IOCP, CLOSESTREAM and SETMARGINS needed by this four-file job. SKIMPAS reads the grammar twice, closing and reopening stream 3 between passes. The original IMP code builds the dictionaries, parses the examples and emits the listings. This standalone run uses flat memory. The job layout, loader and stream library are reconstructions. The original build commands and library version remain unknown.

The output is assembly for the SKIMP teaching machine. The earlier SKIMPAIS accepts a different dialect. By default the command-line tool stops at the listing. Use `--run` to pass it to SKIMPAI. The match establishes compatibility on these examples and leaves the exact compiler revision open. For instance, the [October 1979 listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimpas.lis) has a larger analysis array than the ECSC04 source.

### Recovering SKIMPAI

[The scan, PDF pages 104–109](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/Skimp_MkII.pdf#page=104), contains a 307-line listing of SKIMPAI.IMP compiled on 30 October 1979 at 10:38:02 by Computer Science IMP77 6.01. The [archived listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimpais.lis) and [recreated source](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/recreated/skimpais.imp) agree after removing listing furniture. They share differences from the printed pages. The file named skimp-mkii-ais.imp elsewhere in the same directory contains the earlier dialect.

The [online text](archive/skimp/mk2/skimpais.imp) and [numbered listing](archive/skimp/mk2/skimpais.lis) are preserved. The [working transcription](docs/skimp/mk2/skimpai.imp) follows these five readings from the scan. The tests check the line numbers of every difference.

| Source line | PDF page | Printed reading and effect |
| ---: | ---: | --- |
| 23 | 104 | A space follows /TR inside the quotes. The command argument is `/TR OUT`. |
| 114 | 105 | `select input(1)` switches from the assembly listing to program data. The online copy has `trace=0` here. |
| 133 | 106 | TRON also resets TRACEN, the count of trace addresses printed on this line. |
| 153 | 106 | A dollar sign follows the stop address. |
| 211 | 107 | External 9 prints symbol 12. The apparent fall-through to external 10 is preserved. |

[skimpai918](src/skimp-mk2.ts) converts the transcription in memory for the older compiler. It folds case outside strings, translates loop forms, numeric literals and exponentiation, declares OPEN INPUT and supplies the external routine and file terminators. This is a source port. The printed object sizes describe the 1979 IMP77 build. The surviving listing does not establish an original 4/75 build of this version.

### Running the assembler and interpreter

```sh
node skimp-mk2.mjs HANOI --run 3 1 3 0
node skimp-mk2.mjs HANOI --run 0 --trace
node skimp-mk2.mjs TEST --run
```

The reconstructed loader places SKIMPAI alongside the five compiled objects with its own globals and stack. At the compiler’s first %STOP, guest Usercode closes the listing and transfers control to the SKIMPAI entry. OPEN INPUT connects OUT.lis on stream 2 to the compiler’s output bytes. SKIMPAI reads the dollar-delimited records, resolves FILL chains and loads its 4,096-word simulated store. It reads the fault count before starting interpretation. Input stream 1 supplies the data and output stream 1 receives the results. No host code parses the listing or computes the moves during execution.

[HANOI](docs/skimp/mk2/HANOI.in) reads the disc count, starting peg and destination peg, then loops for another problem. Zero ends the run. With three discs moving from 1 to 3 the output is

```text
 1 3
 1 2
 3 2
 1 3
 2 1
 2 3
 1 3

STOPPED AT 50$, 395 INSTRUCTIONS EXECUTED
```

The 395 instructions are the interpreter’s count for this input. Tests check each move for one through seven discs. Seven discs take 127 moves and 6,515 instructions. Eight discs reach the original 10,000-instruction check after 194 moves. The limit is unchanged.

Rees published the HANOI assembly listing. For an independent check of execution, [Appendix 3, pp. 71–73](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/Skimp_MkII.pdf#page=71) includes the [TEST deck](docs/skimp/mk2/TEST.in) and its [trace and monitor output](archive/skimp/mk2/TEST.output). The scan shows BNG at 25 and 14 as the fourth traced address, where the HTML reads BHG and 11. The tests compare all 32 object records and the output tokens, including 132 traced addresses, five registers, the stack with squares 1 through 100 and the stop at 26 after 143 instructions. They also exercise compiler faults, invalid mnemonics and the interpreter’s own instruction limit. The other opcodes and external functions have not all been verified.

## Rees’s exercises and compiler variants

D. J. Rees’s [SKIMP Mk II, appendix 1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimp_ii.html#app1) contains TESTL (lexical and syntactic analysis), TESTE (expressions), TESTT (tags) and [HANOI](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimp_ii.html#app1.basicexample). [Appendix 2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimp_ii.html#app2) proposes extensions including switches and loops. [Appendix 3](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimp_ii.html#app3) describes the teaching machine’s assembler and interpreter.

The [Hanoi deck](docs/skimp/hanoi.in) transcribes the program from pages 64–66 in upper case with three added external routine specifications. Mk II has built-in I/O names. The earlier SKIMPS compiler requires those declarations. Choose **Load Hanoi** in the browser or run

```sh
node skimp.mjs docs/skimp/hanoi.in docs/skimp/hanoi.dat
```

Input `3 1 3 0` moves three discs from peg 1 to peg 3, then terminates. The test checks all seven moves and the final stack. The earlier compiler uses full-stop delimiters and BR registers. The printed Mk II listing uses dollar delimiters and DR registers. Their instruction addresses differ.

| Material | Finding |
| --- | --- |
| [ISKIMPS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/iskimps.txt) | Its banner identifies the Interdata compiler, dated 12 November 1976. IMP 9/18 compiles 1,534 statements. It has an embedded phrase table and writes object bytes through OUTFILE. Its target differs from the SKIMPAIS machine. |
| [SKIMPS-OLD](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimps-old.txt) | Includes routine declarations before the main block. Unmodified, it first produces fault 35, too many routine levels, at lines 929 and 1032 under IMP 9/18. The filename alone does not date it. |
| ECSC04 SKIMPAS through SKIMPES | Each compiled separately with 473, 267, 99, 339 and 184 statements respectively. The 43 data references all have matching names among 16 definitions. Of 59 routine references only DEFINE, S#IOCP, I#PERM, SETMARGI and CLOSESTR require definitions outside these modules. |

Run `shasum -a 256 -c archive/skimp/mk2/SHA256SUMS` to check the five compiler modules and the interpreter sources, then `node skimp-modules.mjs docs/skimp` to repeat the link inventory.

### Which grammar?

Graham Toal’s [24 February 2002 message](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) gives a [surviving link to skimp.gram](https://www.gtoal.com/athome/edinburgh/skimp/skimp.gram). His [README](https://www.gtoal.com/athome/edinburgh/skimp/README) identifies it as a manual transcription made before the archive CDs yielded the source files. The [preserved transcription](archive/skimp/skimp.gram) matches the [31 August 2002 capture](https://web.archive.org/web/20020831121209id_/http://www.gtoal.com:80/athome/edinburgh/skimp/skimp.gram) byte for byte. Its SHA-256 is `7e0e9d5c193097ad3a707fa9d1634b381bd590a6094dc8ad4b239e9444f46c6c`.

The [modular reader](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/skimpas.txt) scans for double-quoted keywords, stops at a dollar sign, closes the stream and reads it again. The transcription has no terminating dollar sign and quotes the arrow as a keyword. [Figure 3.2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimp_ii.html#fig32) gives a literal arrow. The archived SKIMPPS has a different format altogether. Even [recreated/skimpps.txt](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/recreated/skimpps.txt) matches the earlier grammar byte for byte. The [reconstructed input](docs/skimp/mk2/grammar.txt) changes the arrow to a literal and adds a final dollar line. The tests compare all 302 reduced grammar entries with [Figure 3.5](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimp_ii.html#fig35) and all 18 keyword and 26 phrase entries with [Figure 3.6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/skimp_ii.html#fig36).

The Mk II job supplies printable characters and line feeds with double quotes intact. The [IMP manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/IMP/Edinburgh_IMP_Language_Manual.html) describes double quote deletion on System 4 and lists its abolition in the appendix on 2900 IMP. The earlier emulator stream tests retain the System 4 rule. The Mk II reader explicitly looks for double quotes via READ SYMBOL. Its success here cannot establish that this source ran with the ordinary June 1974 System 4 stream settings.

## Searching for the original library

I searched the [catalogues and source collections in the earlier library survey](impi-search.tsv), including the user listings, the 2900 tape and subsystem sources. This pass looked for S#IOCP (including counted names), S#READ, SYMTOCH, CHTOSYM, IOCP procedure declarations, LINE RECONSTRUCTION and IIGEN. A loader reference by itself establishes a dependency. It does not supply the procedure.

* The [archived IMP compiler](docs/imp918s.txt#L6627) explains how it generates IOCP calls. [Lines 6680–6688](docs/imp918s.txt#L6680) select entry 18 for NEXTCH and 2 for NEXT SYMBOL. [MINPERM](docs/minperms.txt#L606) contains the S#IOCP reference. These are direct System 4 witnesses.
* [NIOCP15S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/niocp15s.imp), marked 10 August 1977, has separate raw and symbolic buffers. Switch 6 marks input characters and trailing spaces. Its double-quote deletion loop is commented out. The active code uses 2900 instructions and the defaults are 72 input columns and 120 output columns. Its output translation table also differs from this experiment’s raw trace. This is useful comparative evidence for how implementations diverged.
* [TOTAL0115S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp) declares machine 2980. Its input and output translations, and the [later TOTAL0302LS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0302ls.imp), belong to the successor system. The [ECSC04 IMPIOCPS listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/impiocps.txt) starts with a module importing another stream interface.

I have not identified a runnable 4/75 S#IOCP implementation. The 1974 rules and the 9/18 call sites remain the basis for the guest routines above. A contemporary subsystem listing or a known 4/75 library member with matching loader records would be the most useful comparison.
