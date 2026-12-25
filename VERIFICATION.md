# Checking the System 4 reconstruction

The [System 4-50 and 4-70 Usercode Reference Manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf) survives as a 358-page scan in Edinburgh’s archive. PDF pages 50, 54, 64, 106–108 and 130 cover AR, SR, DR, IC, STC, LA and BXLE. The [4-70 and 4-75 CPU manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=91) describes initial loading. See [the operator experiment](EMAS.md#initial-program-load) for the channel and disc references.

### A correction found by compiling Release 5

The older compiler source exposed a divide by zero while IMP 9/18 was reading a decimal constant. The conversion used AW to add a floating-point zero with characteristic `4E`. Dropping that operand before alignment lost the scale that put the integer in the low word. The regression test adds `41A0000000000000` and `4E00000000000000` and expects `4E0000000000000A`.

[Usercode §§6.8.1, 6.8.5–6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf#page=164) cover LTDR and both forms of addition. Printed page 6-133 specifies a guard digit for short addition only. The long subtraction test checks the effect of discarding the last hexadecimal digit during alignment. [SLDA on printed page 6-37](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf#page=73) preserves the sign, shifts the other 63 bits and sets condition code 3 if a discarded bit differs from the sign. The emulator reports overflow through that code. It does not deliver a hardware interrupt.

The corrected IMP 9/18 code differs from the previous build at byte offsets 96180, 96181, 96184 and 96185. Rebuilding twice produced identical sections and link records. A self-build can reproduce a processor error, which is why the instruction tests and the earlier compiler matter.

### Earlier cross-checks

The [Computer Conservation Society's account of MONITOR](https://www.computerconservationsociety.org/resurrection/res98.htm) explains the link between System 4, RCA Spectra 70 and IBM System/360. I checked the eight instructions in this reconstruction against the [RCA Spectra 70 processor reference manual, 70-35-601, revised March 1966](https://bitsavers.trailing-edge.com/pdf/rca/spectra70/model35_45_55/70-35-601_spectra70_35-55_Mar66.pdf). The page numbers below are printed pages. Add ten for PDF pages.

| Instruction | Hex | Page | Behaviour checked |
| --- | --- | --- | --- |
| LR | 18 | 111 | Copy a full register without changing the condition code |
| AR | 1A | 118 | Signed 32-bit addition and condition codes |
| SR | 1B | 121 | Signed subtraction, including zero, negative results and overflow |
| DR | 1D | 128 | Signed 64-bit dividend, remainder in the even register and quotient in the odd register |
| IC | 43 | 162 | Replace only the low byte of a register |
| STC | 42 | 163 | Store the low byte at the effective address |
| LA | 41 | 164 | Add base, index and displacement, retaining the low 24 bits |
| BCT | 46 | 180 | Decrement before testing, branch on non-zero and preserve the condition code |

Run `npm ci` and `npm test`. The [instruction tests](test.mjs) supply literal machine bytes independently of the listing generator. One test exposed an error in the emulator's memory bounds check. A count of 1 must fall through even when the branch destination lies outside the 4 KiB mapped for the demonstration. The emulator now checks instruction addresses on fetch. This change leaves the checksum loop's results unchanged.

The comparison covers the operations used here. The demonstration uses IBM-style assembly notation and simplified error handling. It does not simulate interrupt delivery, processor states, timing or an operating system. The exact Usercode spelling, operand conventions and any System 4 differences still need checking against the English Electric or ICL pages. Even a complete manual would leave the original Swansea program to be found.

## Running Edinburgh PERM

The [TypeScript assembler](src/usercode.ts) follows the instruction dispatch in the Edinburgh assembler, Release 2 Version 1. See `SW(0)` through `SW(8)`, `GET DB` and `DXB` in [asss.txt](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/asss.txt). For example, `IC 2,0(1)` encodes as `43 21 00 00`. Register 1 is the index. The explicit base form `IC 2,0(0,1)` gives the same address with different bytes.

Keep these four files together, with their original line endings. The [test driver](perm.mjs) checks their SHA-256 digests, reads 67 supported entries from the assembler's OPS, CODE and TYPE tables and assembles both the selected extracts and the complete MINPERM listing. The sources are available from the [Edinburgh archive](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/).

```sh
npm test
node perm.mjs /path/to/archive
```

| Entry | File and lines | Result |
| --- | --- | --- |
| NPT1 | [minperms.txt](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/minperms.txt) and [muperms.txt](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/muperms.txt) 148–152, [ibm_iperm97s.txt](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/ibm_iperm97s.txt) 209–213 | All three produced identical bytes. The five instructions advanced the return address to the next halfword boundary after the inline string for all 256 lengths. Execution stops before PSTRO and any output. |
| STRCMP1 | minperms 307–324, ibm_iperm97s 506–523 | Both produced the same 56 bytes. The condition code agreed with an unsigned byte comparison of the string at R2 against the one at R1 for all 169 ordered pairs. Cases include empty strings, prefixes and 255-byte strings. |
| TVC1 and TVC2 | ibm_iperm97s 441–452 and 410–411 | For starts and ends from −8 to 8 and steps from −4 to 4, 672 calls returned the expected non-negative quotient. The other 1,929 reached RUNFLT1 with error 3. The harness assigns that external label address 768 and stops there. |

### Complete MINPERM image

Run `node perm.mjs /path/to/archive /tmp/minperm` to write the assembled memory image to `/tmp/minperm.bin` and a symbol, literal and execution map to `/tmp/minperm.json`. The optional output prefix keeps the archive and its derivatives outside the repository.

The assembler reads minperms.txt from TITLE through END. It emits 333 instruction locations, 235 symbols and four literals. The first four big-endian words give the following offsets.

| Header field | Bytes from IMP |
| --- | ---: |
| PEND | 1,824 |
| BASE | 16 |
| PERMGLA | 1,448 |
| PLOADATA | 1,768 |

PEND marks the end of the loadable portion indicated by the header. The full 2,936-byte image includes work areas and the user GLA template that follow it. The harness loads everything at zero, sets R11, R12 and R13 to WKSTART, BASE and USERGLA, and supplies a return address in R15. It checks all 45 entry branches against the source operands and all 25 page constants.

| Entry | What the full-image tests check |
| --- | --- |
| P35 | STRCMP1 repeats the 169 comparisons using the real base registers. |
| P28, P29 | NRES1 and NREND split strings, return the remainder, clear the translation table and branch on insufficient capacity. |
| P4, P14, P30 | W0 formats signed integers at six widths, PC0 repeats a character and NPT1 advances past inline text. The harness inspects the buffer at the external IOCP call and simulates a return for PC0. |
| P13 | AD0 computes array sizes, offsets and alignment in one to three dimensions. Invalid bounds and exhausted space reach the fault entry. |
| P19, P32, P40 | RTI1, NEWLINK and LINKUP relocate array and string references and avoid repeating the operation. Tests include external references. |
| URTENTRY, IDIAGS | Register saving, internal entry calculation and loading diagnostic arguments before TOJCL. |

The harness reached 325 distinct instructions directly and seven through EX. STRCEX occurs in both sets, giving **331 of 333** unique instruction locations. The emulator traps at IDL (offset 576). A BCR 0,0 after the URTENTRY return (offset 2,350) is unreachable on the tested path. Coverage measures execution, not correctness of every branch or input. Several MINPERM entries including TVC1 are aliases of the common fault routine. The successful cycle tests above use the separate IBM listing.

The assembler supports the storage directives, expressions, base selection and literal pools needed here. It omits macros and relocatable object decks. Doubleword floating constants are limited to the four values in the listing. The emulator limits EX to supported storage instructions and EDMK to the MINPERM integer editing pattern. No operating system, actual output device or original object deck was used. The archive alone cannot establish which version ran on a particular System 4 installation.

## Compiling a small IMP program

[hello.imp](examples/hello.imp) prints `Hello, Swansea!` in two calls. To reproduce the experiment, put the original [imp918s.txt](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/imp918s.txt), asss.txt and minperms.txt in the same directory. The [driver](imp.mjs) verifies their digests. The optional final argument gives the prefix for the generated Usercode listing, compiler subset binary and program binary.

```sh
npm test
node imp.mjs /path/to/archive examples/hello.imp /tmp/hello
```

The surviving Release 9 version 18 compiler is written in IMP with embedded assembly. The [TypeScript bootstrap](src/imp-bootstrap.ts) translates selected paths from that specific revision into Usercode. It supplies the control flow for a single block with literal output, integer expressions and counted loops, assigns fixed storage and assumes no live intermediate registers. It is a partial reconstruction. Building the full compiler would require a compatible IMP compiler or a much broader translator, more memory and support for EMAS services including COMREG, IOCP and LPUT.

Three emulator instances each have a separate 4 KiB address space.

1. The host splits lines and selects grammar alternatives. The first instance executes the comparison sequence from COMPARE and the original CLC instructions in the 1,842-halfword SYMBOL table. Entries 2744, 2605, 2706 and 1594 recognise BEGIN, PRINTTEXT, END and OFPROGRAM. These comparisons take 25 instructions for the sample.
2. The second instance runs 1,099 instructions in a 1,280-byte compiler subset. It scans quoted text using the TEXTTEXT path (8348–8367), emits the inline text using TEXTOUT (4741–4766) and generates calls using PPJ (8162–8174), PCONST and PLANT (779–793). The host handles buffer flushing. The result is a 42-byte program.
3. The third instance loads the program at 3000 alongside MINPERM. It executes 48 instructions including startup through P19 and two calls through P30. The driver reads the length-prefixed strings at the external IOCP boundary, returns to MINPERM and checks that P6 reaches TOJCL. It supplies no operating system or peripheral emulation.

| Offset | Generated bytes | Purpose |
| --- | --- | --- |
| 0 | `58CD005C 50FB003C 45FC004C` | Load the PERM base, save the link and initialise the runtime |
| 12 | `45F0C078 0748656C6C6F2C20` | Call P30 with seven characters |
| 24 | `45F0C078 085377616E7365612100` | Call P30 with eight characters and a padding byte |
| 38 | `45F0C018` | Stop through P6 |

The driver checks the complete byte sequence, doubled quotation marks, empty strings, lengths through 255, buffer boundaries, repeated calls and malformed input. Each statement must occupy its own line. Text is printable ASCII. The driver rejects unsupported statements. No original object file was available for comparison.

### Integer variables and counted loops

[The squares example](examples/squares.imp) computes the sum of the squares of 1 through 10. With the same archive files, run

```sh
node imp.mjs /path/to/archive examples/squares.imp /tmp/squares
```

The program prints `Sum of squares = 385`. The grammar checks take 35 instructions and the compiler subset executes 1,778 instructions. The resulting 122-byte program runs in 238 steps including MINPERM. The driver counts ten loop tests and nine backward branches.

The [TypeScript front end](src/imp-integers.ts) parses declarations, assignments, parentheses, unary signs, addition, subtraction and multiplication. It chooses instructions and reserves fullwords in MINPERM’s USERSTR for variables and temporary results. The host selects the INTEGER, CYCLE and REPEAT alternatives in the original SYMBOL table at 1441, 2649 and 2657. The emulated compiler emits the machine instructions using PRR (794–800) and the instruction-writing part of PRX (825–830). The optimiser and general expression compiler are outside this reconstruction.

In the example, R10 holds the program start and R13 holds the user GLA. The variable I lives at displacement 164 from R13 and TOTAL at 168. At offset 80 the bytes `87 12 A0 18` encode BXLE. It adds R2 to R1 and branches to offset 24 while the signed result is at most R3. The loop body executes MR and AR. WRITE loads the result into R1 and puts the width in R2. The compiler uses PPJ(4) at line 6712 to call MINPERM’s W0. The host reads the formatted string at the IOCP boundary.

The bootstrap uses the BXLE path at line 1504 for ascending loops when the final increment fits in a signed fullword. Descending loops and the upper overflow boundary use the LR, AR, CR and conditional branch sequence at lines 1491–1498. The driver tests both paths, nested loops, a single iteration, a loop crossing a compiler buffer flush and output inside a loop.

Cycle bounds and steps must be signed integer literals. MINPERM redirects the optional P17 validity check to its fault entry. The front end checks for a nonzero step, the correct direction and an exactly reachable endpoint before emitting the loop. WRITE takes an expression and a literal width from 0 through 127. The emulator does not deliver arithmetic overflow interrupts. The program and runtime share 4 KiB, with 1,080 bytes available for generated code.

### Running the checksum in IMP

Use the three archive files listed under [Compiling a small IMP program](#compiling-a-small-imp-program). From the repository root, run

```sh
npm test
node imp.mjs /path/to/archive examples/checksum.imp /tmp/checksum EXAMP002290QZ9
```

The [IMP source](examples/checksum.imp) accepts 14 uppercase letters or digits. It contains both lookup tables and all of the arithmetic. The driver supplies the fictional example above when input is omitted. The generated program is `/tmp/checksum.program.bin`. The other two files contain the compiler subset and its assembly listing.

The compiler subset executes 5,158 instructions to emit 580 bytes including the tables. The emulator runs the program in 584 steps for this example. The driver reads these results back from the emulated user storage.

| IMP variable | Value | Meaning |
| --- | ---: | --- |
| RUNNING | 3,199 | Sum of the 14 EBCDIC bytes |
| TOTAL | 26,552 | Weighted sum after adding RUNNING once more |
| REM | 402 | Remainder after division by 523 |
| VALUE | 121 | Complement reduced modulo 523 |
| LOW | 6 | Index of G in the zero-based alphabet |
| HIGH | 5 | Index of F |

The bootstrap embeds zero-based constant byte arrays in the code and branches over them. Indexed loads use IC. Integer division follows the sign extension in imp918s.txt lines 5198–5200, then DR leaves the quotient in the odd register. The host supplies one plain character per simulated IOCP operation 1. Each PRINTSYMBOL uses MINPERM P14 with a repeat count of one. This is a choice in the reconstructed compiler. The original compiler normally routed PRINTSYMBOL directly to IOCP.

The driver reuses the compiled binary for 3,091 checks. These include the worked example, all 36 allowed characters at each of 14 positions and a deterministic series of synthetic strings until all 523 remainders occur. It compares both letters with the TypeScript calculator and checks for 14 reads, 14 loop tests, 13 backward branches, three divisions and two output calls on each run. This tests a modern implementation of the inferred algorithm. It gives no evidence about which language Swansea used.

### Browser build

The [IMP page](docs/index.html) defaults to the [self-compiled IMP 9/18 object](src/imp-self-image.ts). The [browser runtime](src/imp-self.ts) uppercases ASCII source outside quoted constants and loads it into an emulated EMAS file. The compiler executes on an 8 MiB System 4 machine. The [object loader](src/imp-object.ts) applies relocations and links the compiler output on a fresh machine. The trace starts at the first instruction of the user program. Input and source edits stay in the browser.

For `EXAMP002290QZ9` the compiler reads 20 statements and executes 173,871 instructions with the full listing enabled. It emits 248 bytes of code, 168 bytes of globals and 160 bytes of shared data. The program takes 460 instructions, reads 14 symbols through IOCP, performs three divisions and prints `GF`. The variables in the table above have the same values in both builds. The tests compare the generated code's output with the calculator for one synthetic input per possible remainder.

The loader provides selected runtime services. The editor accepts up to 16,000 ASCII characters with a standalone `%ENDOFPROGRAM`. The compiler and program have limits of five million and 100,000 instructions respectively. The variable display reads the compiler’s name and tag tables for each build, including edited programs.

To refresh the packaged compiler after [reproducing the build](#reproducing-the-build), use the same archive directory.

```sh
node pack-self.mjs "$p/imp918-sections.json" "$p/imp918-self.json"
npm test
```

The earlier subset remains available from the compiler menu. It uses [the original demo loop](src/imp.ts) and [generated memory images](src/imp-images.ts) for MINPERM, the compiler subset and seven selected grammar comparisons.

Run `npm test` to check the packaged images against the three examples and all 523 checksum values. To refresh the images from the verified Edinburgh files after changing the bootstrap, assembler or examples, run the following from the repository root.

```sh
npm run build
node imp.mjs /path/to/archive --pack
npm test
node imp.mjs /path/to/archive examples/checksum.imp
node perm.mjs /path/to/archive
```

Step executes one machine instruction. Back replays the program from the beginning. Run advances at 25 instructions per second and Finish runs to the stop entry. The highlighted row shows the next instruction, with its hexadecimal address and bytes. The earlier subset reads variables from MINPERM’s user storage.

### Debugger and listing

The editor clears the short-listing flag in COMREG(27), giving `0x81007c`. The browser supplies IOCP functions 3 and 15 for character and string output. The compiler prints its own source, errors and storage summary. The emulator formats the generated bytes separately. The source listing uses the compiler’s logical line numbers. The editor counts physical lines, including blanks.

The [debug hooks](src/imp-debug.ts) are specific to the verified code digest. At CSS+58 the store of LINE follows the load from A(P−1) on source line 1292. The debugger samples R15 and CA at that point. It ignores nested speculative calls and supersedes offsets when the compiler rewinds. The file cursor at IOCP(15) ties the logical number to an editor row. Only one breakpoint per physical line is exposed. Optimisation can merge statements, and a line without emitted code may have no breakpoint. Stepping follows emitted addresses, including loop branches.

At CEND, before the compiler releases the scope, the debugger reads WORD, LETT, TAGS and ASLIST. STORE TAG at source line 8053 describes the format. The display recognises direct main-block integers and one-dimensional constant byte arrays. It follows the relocated array descriptor to read bounds and data. Nested locals, other types and register-only values lack symbolic display.

Run `node compiler-map.mjs` after building to regenerate the routine ranges. This second verified self-compile enables PRINTMAP with `0x81807e`. The monitor uses the resulting entry and end offsets to label the sampled PC. Stack use is the distance from the initial frame to R11, code is CA and written bytes are the LPUT code extent. The monitor samples once per million instructions. It can miss short calls.

## Can IMP 9/18 compile itself?

Yes. The System 4 emulator ran IMP 9/18 on its own source, then loaded the resulting compiler into a fresh machine and repeated the compilation. Both runs compiled 9,024 statements from 9,420 source lines. The five object sections matched byte for byte. The entry point (`S#GO`) and all 87 normalised relocation and link records also matched.

### Rebuilding in the browser

On the [IMP page](https://abedegno.github.io/icl-system-4/index.html), select **Compile IMP with itself**. The page fetches [imp918s.txt](docs/imp918s.txt), an unmodified copy from [Edinburgh’s computing archive](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/imp918s.txt), on demand. The 395,243 bytes include 116 bytes following the first standalone end marker. The browser checks the entire file against the SHA-256 digest below and passes it directly to the compiler without editor normalisation.

The emulator yields every million instructions so the page can update progress and accept cancellation. The rebuild has an 80 million instruction limit and a two million byte listing buffer. The packaged compiler takes 47,970,365 instructions. The browser verifies the statement count, entry point, directory, link records and every byte in all five sections before selecting **IMP 9/18 · rebuilt here**. A failed or cancelled build leaves the current compiler available. Reloading clears the browser build.

The editor recompiles the current source with the new compiler. **Finish** runs that program. **Compile & run** repeats both steps. The automated rebuild test runs the checksum and sum of squares using this new compiler.

### Reproducing the build

Run these commands from the project directory with a writable copy of the archive. Adjust `p` to point to the directory containing `asss.txt` and `imp918s.txt`.

```sh
p=../references/EMAS/PERM
npm test
node compare.mjs "$p" "$p/imp918-sections.json"
node imp-runner.mjs "$p/imp918-sections.json" "$p/imp918s.txt" --verify-fetch --self-output="$p/imp918-self.json"
node imp-runner.mjs "$p/imp918-sections.json" "$p/imp918s.txt" --replay-self="$p/imp918-self.json"
```

The [bootstrap translator](imp-live.mjs) is specialised for this source. It builds the first executable in 4 KiB banks. The [loader](imp-self.mjs) gives each compiler a fresh 8 MiB machine and runs its System 4 instructions without host callbacks for parsing or code generation. The bootstrap executable took 103,040,521 instructions to compile the source. The compiler it produced took 47,970,365 instructions to repeat the job. Both closed the object with zero reported faults and 9,024 statements in COMREG(47).

The saved JSON contains the section bytes, sizes, entry point, links and source digest in the project's own format. The final command checks the source digest and runs the saved compiler directly. It also checks the regenerated object against the saved one.

| Object section | Bytes |
| --- | ---: |
| Code | 102,080 |
| Global data | 1,256 |
| Unused | 0 |
| Shared tables | 7,184 |
| Private data including padding | 1,528 |
| **Total** | **112,048** |

* SHA-256 of the entire archived source, including bytes after the first standalone `%ENDOFPROGRAM`, is `4492a04ff9f372087fd9ed6ee7280bc7b078442cfff5adbd2eb44c08982237ce`.
* SHA-256 of the code section is `99e10f4f4ff08b5d22b4fd2c7b077a4ac6e5be86877c3a743ef6a572122729b9`.

As a separate test, both generations compiled [bootstrap.imp](examples/bootstrap.imp) to the same 136 bytes. Both copies ran for 163 instructions and finished with I = 10 and T = 12.

The verified build uses IMPS with OPT enabled (`COMREG(27) = 0x81007e`). A diagnostic build with checks enabled reported two short branches out of range in COMPARE at records 8,990 and 9,003. The emulator supplies a reconstructed EMAS file header, COMREG, selected PERM services and [LPUT](imp-lput.mjs). The tests establish reproducibility under those conditions.

### First input experiment

The first experiment exercises the compiler's input routine. Run `npm test` and then `node self-read.mjs /path/to/archive` with the original asss.txt and imp918s.txt.

[The harness](self-read.mjs) extracts 148 inline instructions from lines 8671–8680 and 8682–8785 of [imp918s.txt](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/imp918s.txt). It translates inline assembler syntax, assigns storage to the routine's variables, supplies the two original translation tables and places the file above 64 KiB in a 1 MiB address space. The browser still uses 4 KiB. The host supplies file bounds, starts each physical line in normal mode and stops before the listing and continuation code.

The emulator executed 1,045,216 instructions through the first standalone %ENDOFPROGRAM on line 9,420. The harness verified the file pointer, length and raw copy of each line, restoring the saved column 73 in a separate buffer for comparison. It also checked the keyword encoding of %BEGIN and %ENDOFPROGRAM. The chosen input spans 395,127 bytes. The 116 trailing bytes contain fragments and repeated end markers and remain in the archive copy. This test does not verify all tokenised text, multiline strings, continuation handling, syntax analysis or object generation.

The initial bootstrap runs in Node.js. Both Node.js and the browser can run the resulting compiler on its own source.

### Running the parser locally

Run `node compare.mjs /path/to/archive` after building. [The experiment](compare.mjs) assembles the inline Usercode sections of COMPARE starting at line 9064 and loads all 1,842 SYMBOL halfwords, 30 SALT entries and the HASHALT table from the original source. The emulator follows the grammar choices, calls nested phrases and builds an analysis record for each statement. The expected alternatives are used only for assertions.

FETCH AR is written in IMP. The subset compiler translates lines 8620–8629 to machine code with CHECKSP set to 1. The compiled caller uses R13 for the return link from COMPARE. It runs [READ LINE](imp-reader.mjs) in a separate machine. The host copies the tokenised input, groups continuations and supplies additional lines in quoted mode. Syntax faults stop at the fault entry. The three examples use uppercase keywords, skip standalone comments and exercise the smaller Usercode byte array routine.

| Input | Statements | Parser instructions excluding READ LINE | Deepest stack in frames |
| --- | ---: | ---: | ---: |
| hello.imp | 4 | 3,158 | 3 |
| squares.imp | 9 | 9,868 | 7 |
| checksum.imp | 20 | 33,327 | 10 |

### Parsing the compiler itself

The run reads all 9,420 physical lines in order through the first standalone `%ENDOFPROGRAM`. It produces 9,024 analysis records with zero unresolved syntax failures in 16,885,675 emulated parser instructions. The final record is `[9420, 8, 1]`. Physical lines and records differ because comments, continuations, labels and semicolons affect the count. The driver checks the final pointer on skipped comments, the statement counter and the record sequence. It also checks malformed statements, an unknown mnemonic and the IMPS switch.

The compiler declares its own instruction set at lines 6–53. [The reference implementation](imp-builtins.mjs) expands literals such as `M'CNOP'`, repeated values and signed words into a memory pool. The run checks all 121 OPC and NEM entries against a separate reading of those declarations. The translated Usercode for built-ins 1012–1020 searches these two arrays on the emulator. The parsed HASHALT, TRTABS, SYMBOL and SALT declarations also agree with the independently loaded parser tables.

The SHA-256 of the JSON array of analysis records is `79fd9101435d76f855b54d4f344ed42ea00fa3ed5a4feec84a531772a212ac18`. A separate JavaScript mnemonic lookup gave the same digest. This checks the two implementations against each other. There is no original compiler output available for comparison.

The source file remains unchanged. The harness uses the larger 2,047-slot name table allowed by line 162 and enables IMPS. The in-memory comment scan table also recognises LF because the archived table stops at TAB or semicolon and READ LINE supplies LF. The first two passes use host services for extended literals, array initialisers and pool allocation. The third pass runs those operations on the emulator. The test covers the forms present in this source. It does not establish full dialect support or historically exact floating-point rounding.

### Machine code from analysis records

Run the following from the repository root. The optional second argument saves the complete section listing and relocation report outside the public repository.

```sh
npm test
node compare.mjs /path/to/archive /tmp/imp918-sections.json
```

[The semantic pass](imp-semantics.mjs) builds 200 lexical scopes from the records. It binds formal parameters, local variables, array heads, static data and named and numeric labels. The second pass implements the three CUCS operand forms from lines 3367–3409. Forward branches use the completed label map. The driver rejects unknown names, missing labels and displacements outside 0–4095.

[The emitter](imp-records.mjs) dispatches the instruction formats in lines 3286–3366 through the [translated PRR, PRX, PSI and PSS routines](src/imp-bootstrap.ts). It compares the resulting bytes with the instruction fields packed independently. A separate Usercode assembly of FIND also matches the 42 generated bytes, using the same ASLIST slot.

| Emitter | Numeric only | With symbols | Total |
| --- | ---: | ---: | ---: |
| PRR | 138 | 0 | 138 |
| PRX | 207 | 476 | 683 |
| PSI | 29 | 16 | 45 |
| PSS | 49 | 108 | 157 |
| **Total** | **423** | **600** | **1,023** |

Some instructions have two symbolic operands. The 659 references comprise 476 storage addresses, 175 labels and eight addresses relative to the current instruction. All 183 code references land on instructions in the experimental layout. Of these, 140 point to inline instructions, five to returns, 17 to translated expressions and 21 to the additional statements described below. The driver rejects any reference that lands on a gap or outside the section.

These addresses belong to an experimental layout. Each routine has an R10-relative code section. The outer frame uses R9, nested routine frames use descending registers and static data uses R13. Parameters start at byte 64. The fixed array path assumes UNASS is off. The host supplies the frame and array pointers. This model omits full record layouts, general expression evaluation, optimisation and EMAS linkage. Untranslated statements occupy two-byte IDL traps. Their replacement will change branch offsets. A successful binding therefore establishes a destination in this layout only.

### Running compiler routines

[The execution tests](imp-functions.mjs) load 18 bodies individually, initialise registers and synthetic storage, then run through the return to the caller. They reject a body containing any gap. The 90 cases execute 859 instructions.

| Routines | What the tests check |
| --- | --- |
| FIND, FIND3 | Search four linked cells, miss a key and check the previous cell |
| POP, POP123, CLEARLIST | Handle empty and populated lists, return values and update free links |
| FROM12, FROM123, REPLACE123 | Read or write multiple fullwords with register wraparound |
| FROM1–3, REPLACE1–3 | Compile high-level IMP loads and assignments through INTEGER and ADDR, checking neighbouring words |
| TOAR4, TOAR8, FROMAR4, FROMAR8 | Transfer four and eight bytes, including the lower bound of A at index −7 |

The expression translator recognises specific analysis record forms. These tests use the generated bodies with a host calling harness. This experiment tests isolated routines independently of the full build. The JSON `binaries` map contains the tested bodies as hex, while `sections` also includes incomplete routines. The 48 isolated print fragments still run via TEXTOUT and MINPERM. The browser uses the earlier subset.

### Reproducing the six emitters

The local command above also runs a three-generation test. The [subset compiler](imp-subset.mjs) reads selected IMP source paths and uses the scope information from the analysis records. It handles integer expressions, shifts, indexed and indirect memory accesses, assignments, comparisons, conditional branches, loops and selected calls. The source ranges come from the verified IMP 9/18 revision.

| Routine | Source lines | Operation checked |
| --- | --- | --- |
| PLANT | 781–784 | Halfword write |
| PCONST | 788–792 | Fullword write using inline MVC |
| PRR | 795–799 | Register pair encoding |
| PRX | 809–830 and 802–804 | Indexed operands, combining loads and stores, MOVE BACK PC |
| PSI | 833–838 | Immediate byte and address |
| PSS | 841–848 | Two storage operands and length adjustment |

[The generation driver](imp-generations.mjs) uses the earlier bootstrap emitters to write the first six bodies. It loads those bodies on the emulator, repeats instruction selection from the IMP source, and submits the resulting operands to the compiled emitters. It repeats the process with generation two. All three sets match byte for byte, both per routine and against a separate instruction encoder. The concatenation in table order is 1,192 bytes. Its SHA-256 is `eb04a2cec8b413583dd20024894bbe66607aae54b951d323a7f9686106fbe83d`.

PRX runs with CHECKSP enabled during normal emission. With CHECKSP disabled, the tests combine two and then three consecutive loads or stores, exercise the recursive PRX call as a tail jump, and verify that a register gap prevents combining. The build assumes DCOMP is zero and omits the diagnostic print at line 815. CODEOUT is a host service. The continuous generation runs cross 20 buffer flushes through the end of parser emission. Separate tests check all six routines at byte offsets 0, 128 and 254.

Generation three also emits the 3,254-byte translated portion of the parser. This includes FETCH AR, the mnemonic and operator loops in COMPARE, calls to PNAME and the quoted text loop in TEXTTEXT. The driver restores initial parser memory and registers, installs those bytes and reads the compiler again. Both runs produce the same names and all 9,024 analysis records. The third generation separately reproduces the bytes of all 1,023 inline instructions from the section experiment.

The JSON field `bootstrapResult` contains the six images, their digest, the translated parser bytes and the linked target counts. The live parser has implementations for 22 references that originally pointed at gaps, covering 21 in COMPARE and one in PNAME. The standalone layout now translates all 22 targets. The archive visits 19. Three additional probes cover unary plus and both name-space overflow handlers. These visits establish reachability. The remaining standalone gaps still contain traps.

### Running the statement and expression compiler

Running `node compare.mjs /path/to/archive /tmp/imp918-sections.json` also builds four System 4 sections from selected parts of the archived compiler. [The bootstrap source](imp-dispatch.mjs) shows which lines come from IMP 9/18 and where the experiment supplies its own IMP statements. The sections share a work area and use R12 as their code base.

| Section | Archived lines used | What runs |
|---|---|---|
| CSS, CUI and ASSIGN | 1292–1335, 2418, 4409–4443, 4630–4665 | Read the analysis record, dispatch an unconditional statement and locate its operands |
| TORP | 70, 4862–4981 | Use the original precedence table and packed operator stacks to produce a postfix list |
| EXPOP | 5065–5122, 5563, 5574 | Walk the list, decode MCINST and dispatch integer operations to PRR and PRX |
| CUCI | 3274–3364 | Decode inline instruction formats and address operands, then call PRR, PRX, PSI or PSS |

CUCI first assembles the inline instructions of BINSERT at lines 1050–1064. TORP calls that code to append each operand or operator to a linked list. The harness supplies a free list, a short return via R7 and a trap for exhaustion. It also supplies scalar descriptors and resolves symbolic Usercode addresses. For an immediate operand, line 3304 advances four halfwords and line 3306 advances one more. In an isolated COMPARE record the entire operand occupies four halfwords. The adaptation advances three and then one. The test checks the final cursor and the instruction bytes independently.

Of the 9,024 records, 803 produced scalar assignments totalling 9,364 bytes. These include 14 assignments inside TORP and eight inside EXPOP. [The execution test](imp-assignment-tests.mjs) runs each assignment with three sets of inputs and checks the result against a separate precedence-climbing evaluator. All 2,409 executions agree. Twelve additional expressions exercise grouping, signed division, shifts and logical operations. CUCI reproduces all 1,023 inline instructions, including the 600 with symbolic operands. Nine more branch references now point to executable assignments.

The next build replaces the JavaScript translation of 20 assignments on 16 source lines in the six emitters and MOVE BACK PC. The rebuilt emitters reproduce their own images and the parser subset byte for byte. A second dispatch of all 9,024 records with those emitters gives identical results. The report stores the images under `dispatch.images`, the replacement lines and emitter images under `dispatch.hybrid`, and flags individual translated assignments with `native: true`.

This is still a partial bootstrap. The integer path uses a simplified allocator with six temporary registers, a separate stack for parentheses and unsigned literals up to 4095. Unsupported forms return without code. The general CSS layout is 4,152 bytes, beyond one base register's displacement range, although the current symbolic references fit. JavaScript still builds the bootstrap, handles declarations, scope and relocation, and translates the remaining supported special cases. General procedure linkage, nested control flow, dynamic arrays and real arithmetic remain incomplete. The browser continues to use the earlier subset.

### Conditional branches, calls and arrays

[The additional translation pass](imp-control.mjs) reads COMPARE records in seven selected scopes. It recognises single comparisons, guarded and unconditional numeric jumps, simple blocks, a counted loop, integer results, register variables, fixed one-dimensional arrays and byte access through a pointer. JavaScript recognises these records and selects instructions. The emulated emitters write the bytes. The pass removes candidate jumps whose destinations still require a trap, then recalculates the offsets.

The 21 remaining references led to 20 distinct destinations. Two branches in READLINE share one destination. [The branch tests](imp-control-tests.mjs) set the condition code to take each original branch and execute its destination with two sets of inputs. The 42 runs cover the following cases.

| Destination | References | Check |
|---|---:|---|
| Procedure calls | 5 | FAULT arguments and GET LINE return address |
| Integer result | 1 | CONSTFIND returns −1 and restores the caller |
| Counted loop | 1 | Move STPTRS entries with 2 and 15 statements held |
| Conditional block | 2 | FILEADDR selects GET LINE or the file path |
| Guarded jumps | 3 | Character boundary at A and both IMPS settings |
| Register transfer | 1 | Move QP from R6 into Q, call CONSTLIST and reload QP |
| Array and byte access | 8 | Read bytes 0 and 255 and write the ends of A(−7:800) |

The harness uses R12 for a procedure table, R1 and R2 for arguments and R15 for the return address. FAULT, GET LINE, CONSTLIST and TEXTTEXT still require services or separate implementations. The tests stop at the relevant service boundary or simulate the return. A resolved branch establishes that its target has code. Other statements farther along the same path may still be traps.

PNAME is the first complete callee exercised through this table. Calls from COMPARE lines 9290 and 9294 intern ALPHA, BETA and ALPHA as 88, 442 and 88. [The linkage adapter](imp-pname.mjs) then installs the same 270-byte section in the live parser. It moves data between the two layouts and adapts the return convention on the emulated machine. The second pass calls PNAME 1,804 times and executes 16,948,327 parser instructions. The names and all 9,024 analysis records agree with the first pass. The report records these checks under `verification` and `bootstrapResult.pname`.

### Running the complete COMPARE routine

Run `node compare.mjs /path/to/archive /tmp/imp918-sections.json` after building. The third pass uses [the linked COMPARE image](imp-compare.mjs). The routine begins at line 8861 of IMP 9/18. Its grammar tables come from the original declarations, QP occupies register 6 and the executable statements span lines 9064–9417. The bootstrap translates the IMP statements, inserts the 271 inline instructions assembled by CUCI and relocates all 173 symbolic references in this routine. The System 4 emitters produce 3,814 bytes, small enough to address through register 9.

Before the third pass, the harness overwrites the previous COMPARE code and its separate operator and mnemonic handlers with traps. It retains the compiled FETCH AR, TEXTTEXT and PNAME routines. The new code handles grammar recursion, backtracking, name lookup, mnemonic searches, operator recognition and construction of the analysis records.

| Third pass | Result |
|---|---:|
| Physical source lines | 9,420 |
| Entries to COMPARE, including comments and retries | 12,208 |
| Statements accepted | 9,024 |
| Unresolved syntax failures | 0 |
| Emulated parser instructions | 19,204,356 |
| CONST calls | 10,525 |
| CONSTLIST calls | 26 |
| PNAME calls | 1,804 |
| TEXTTEXT calls | 68 |
| JavaScript constant service calls | 0 |

[The constant routines](imp-constants.mjs) use selected paths from CONST and a replacement for CONSTLIST that writes to an aligned memory pool. The emulated code reads element widths from the analysis record, expands repeats and writes signed words, halfwords, bytes and fixed-width strings. The driver compares every record, the name table and the addresses, counts and contents of all 26 arrays against the reference passes. The record digest remains `79fd9101435d76f855b54d4f344ed42ea00fa3ed5a4feec84a531772a212ac18`.

The compiler source reaches 63 of 68 labels, counting instructions executed indirectly by EX. Additional tests reach the other five through a hexadecimal real constant, a long comment, SVC, unary plus and name storage exhaustion. Label coverage leaves individual branch outcomes and combinations of inputs untested.

The JSON fields `bootstrapResult.compare` and `bootstrapResult.constants` contain the linked images. The former includes label offsets and verification counts. The separate `sections` listing retains the earlier experimental layout and its traps. Use the linked image for COMPARE.

In the third pass JavaScript still drives READ LINE, groups continuations and supplies input. The fourth pass moves those tasks onto the emulated machine. The harness maps faults to stop conditions. Decimal real arithmetic, EMAS object output and general code generation for the entire compiler remain incomplete. The independent historical compiler binary is still missing, so the comparison establishes agreement with the earlier reconstruction.

### Parsing the raw file in one run

[The fourth pass](imp-stream.mjs) links the original READ LINE instruction sequences into the same machine as FETCH AR, COMPARE and the constant routines. A new System 4 driver handles refills, joins continuations, skips blank lines and saves each analysis record as a halfword count followed by that many halfwords. It installs the OPC and NEM table addresses when it encounters their declarations. The parser stops at the first standalone `%ENDOFPROGRAM`.

The report stores a compressed memory image under `bootstrapResult.stream.program`. The source file is supplied separately. To build the report and then replay it from the project root, run these commands with the archive directory as `PERM`.

```sh
PERM=../references/EMAS/PERM
npm run build
node compare.mjs "$PERM" "$PERM/imp918-sections.json"
node imp-runner.mjs "$PERM/imp918-sections.json" "$PERM/imp918s.txt"
```

[The replay program](imp-runner.mjs) imports the CPU emulator and Node standard libraries. It loads the image and the raw source, sets the starting registers and steps the CPU until it stops. It reads the output records only after execution. Replay requires neither the bootstrap translator nor the reference parser.

| Continuous run | Result |
|---|---:|
| Physical lines consumed | 9,420 |
| Source bytes consumed | 395,127 |
| Emulated instructions | 22,631,546 |
| Explicit `%C` continuations | 165 |
| Additional lines in quoted mode | 16 |
| Additional lines in constant lists | 375 |
| Analysis records | 9,024 |

The build checks every record, all 2,048 name slots and all 26 constant arrays against the third pass. A separate replay reproduced the same SHA-256 digest. The image also parsed the hello, squares and checksum examples in the compiler's uppercase convention. Negative tests checked an invalid assignment and premature end of file.

This is a reconstructed parser image for the TypeScript emulator. The bootstrap still uses JavaScript to translate and link the routines. The stream driver replaces the original listing and input services, and the constant routines cover the forms used in the archive. Generating and running the whole compiler from these records remains open.

### From analysis records to executable compiler routines

The same commands now build and replay a second image under `bootstrapResult.stream.backend`. [The back end](imp-backend.mjs) reuses the parser's memory. It reads the packed halfwords left by FETCH AR at byte 1,000,000. An independent read cursor checks every halfword at the point of dispatch, including statements that CSS cannot yet compile.

The queue follows lines 8579–8615 of IMP 9/18. The subset compiler translates STORE AR (8631–8650) with its SUCCESS parameter bound to the caller's I. The assembler handles the original inline Usercode for copying and compacting records. The queue uses CHECKSP = 0 to exercise lookahead. The instruction emitters retain CHECKSP = 1 so each statement can be compared separately. CSS and CUCI now use the caller's record pointer, which can move when earlier statements leave the queue.

| Comparison run with reference statement sizes | Result |
|---|---:|
| Records dispatched | 9,024 |
| Records copied by STORE AR | 6,972 |
| Compactions | 6,602 |
| Maximum statements held | 14 |
| Scalar assignments emitted | 803 |
| Inline instructions emitted | 1,023 |
| Bytes emitted | 13,494 |
| Emulated instructions including verification | 16,230,151 |

The build compares each dispatch result and every emitted byte with the earlier per-statement pass. It executes each assignment with three sets of inputs. Four complete bodies come entirely from the new output — `REPLACE123`, `FIND`, `FIND3` and `FROM123`. Each runs with five test cases. The other 14 routines in the existing 90-case suite still include code supplied by the bootstrap. Standalone replay checks the output digest, joins the emitted fragments of FIND and runs it on a two-cell list with two hits and a miss.

### Symbolic operands and declaration layout

[The layout pass](imp-layout.mjs) runs on the emulated CPU. It scans declarations, aligns storage, copies visible tags on entry to a scope and assigns label offsets within each section. The comparison run checks all 1,335 storage definitions in 200 scopes and each scope's label map against the earlier layout. That run supplies statement sizes to keep branch offsets comparable with the earlier sections. The saved image excludes the size table.

The back end translates the applicable parts of CUCS from lines 3374–3408. The source contains 476 storage references, 175 label references and eight uses of the current address. All 659 produced the expected instruction bytes in the comparison run. The reconstruction looks up tags in a dense array and finds forward labels in a separate pass. The original uses COPY TAG and linked lists of pending references. The archive contains no USING directive to exercise a different code base.

### Earlier experiment with individual fragments

The replay command above runs two further passes over the packed records. The first measures each statement. The second rebuilds the scopes and label addresses and emits code. Both run without JavaScript callbacks for individual statements, symbol lookups or relocations. JavaScript still builds the initial images, runs the emulator, loads the passes and links the regenerated routine for the repeat test.

The replay uses the parser's name pool to identify the system map COMREG. [The call compiler](imp-calls.mjs) gives it 256 words at R13 + 3072. This is a local reconstruction of the map interface. It does not run EMAS. The entry tests supply a file pointer in word 46, options in word 27 and a workspace limit in word 1. [The calls example](examples/calls.imp) exercises writes to words 24 and 47.

[The conditional compiler](imp-ccond.mjs) uses the original FCOMP table and translates selected CCOND statements from lines 5907–6033. It finds branch targets by comparing the level and polarity of successive connectors. It uses code offsets in place of synthetic labels. Tests cover all eight input combinations for each of three expressions containing AND, OR and parentheses. The remaining gaps include comparisons with complex operands, nested statement blocks and ELSE arms.

[Procedure calls between archive sections](imp-archive-calls.mjs) use a reconstructed calling convention. The layout pass chains definitions to their enclosing scope. The emitter checks up to four simple integer arguments, saves the caller's registers and loads a separately based section through R12. The small-program harness uses one R10 section and an R7 return link. A separate archive-mode test calls a later definition, makes two nested calls and checks the results and restored registers. The table counts 106 ordinary call sites and ten calls with a list head passed by reference. Some target routines still contain traps. The complete CRCALL parameter and register management code remains unfinished.

| Result for the 9,024 archive records | Records |
|---|---:|
| Inline instructions | 1,023 |
| Inline array address calculations | 5 |
| Scalar assignments | 1,037 |
| Branches, conditional blocks and conditional assignments | 267 |
| Transfers to the main block | 2 |
| Loop starts and repeats | 40 |
| Map reads, dereferences and writes | 9 |
| Other integer expressions | 2 |
| Procedure calls | 106 |
| Calls to PUSH and PUSH123 | 10 |
| Returns including BINSERT | 33 |
| Fault registration statements | 1 |
| Array declarations and element stores | 97 |
| Two-dimensional allocation and short constant initialisation | 3 |
| Stores through computed addresses | 5 |
| LPUT calls | 2 |
| Integer constant groups | 4 |
| Listing output statements | 74 |
| Global data initialisers | 34 |
| Indexed loads, address calculations and byte copies | 14 |
| No instruction emitted | 1,218 |
| Unsupported records with traps | 5,038 |

The non-emitting category includes declarations and directives whose full effects remain unimplemented. The two passes executed 47,280,624 instructions. The 37,772 output bytes include traps. The report stores the remaining gaps by grammar alternative under `bootstrapResult.stream.backend.trial.byForm`. The largest groups are 3,320 simple statements and 855 conditional statements.

### Running the compiler entry point

The startup test executes the generated code for lines 157–182 with eleven synthetic EMAS inputs and one IBM workspace limit. The checks cover the name table thresholds at 8,000, 32,000 and 409,600 bytes, the option override, allocation limits and alignment. The alternate path computes the available space relative to ADDR(TOTAL). The test reads FREE and TOTAL before their block ends because the array descriptors reuse that storage.

[The array compiler](imp-arrays.mjs) builds the bounds and calls MINPERM entry 13. The build assembles lines 176–206 and 219–250 of `minperms.txt`, relocates the scratch words and constants, and substitutes local stack checks and an IDL trap for the operating system fault path. At line 144, AVLWSP has eight rows and twelve columns. Its descriptor records a stride of eight and 96 elements. The allocation advances R11 by 192 bytes. At lines 183–185 the test checks the bounds, addresses and alignment of CC, ASLIST, LETT, WORD and TAGS. WORD and TAGS share a bounds vector and have separate data.

The emitter handles selected one-dimensional bounds and stores, plus a zero-based two-dimensional declaration with a constant first upper bound and a named second upper bound. Separate tests exercise a non-zero lower bound, byte, halfword and word elements, and two allocation failures. General subscript expressions and multidimensional access remain unfinished.

At line 241 the source registers four fault handlers. [The fault compiler](imp-fault.mjs) emits a call to PERM entry 20 followed by an eight-byte jump slot for each fault. The surviving `minperms.txt` equates FTRAP1 to CPLRERR. For this test the build assembles the later IBM implementation from `ibm_iperm97s.txt`, lines 642–676, with branches based on R12. Both source files are in the archive directory used by the build. The saved replay image contains the assembled routine.

The test starts with dirty memory, checks all 32 registration slots and executes the four saved jumps. Faults 1 and 2 reach OFL at line 742, fault 9 reaches INEND at line 741 and fault 18 reaches SUBSCHAR at line 743. It stops at those labels without running the unfinished reporting routines. It also checks that the three XC instructions at lines 280–282 clear the intended fields.

At line 284, `IMAX=(-1)>>1` converts 2,147,483,647 to a LONGREAL. The emitter follows FLOAT at lines 5714–5720. It combines the sign, hexadecimal characteristic and magnitude in memory, then adds the result to a cleared floating-point register to normalise it. The test checks the eight stored bytes against `48 7F FF FF FF 00 00 00`. The emulator implements selected long hexadecimal operations. It still lacks a complete floating-point instruction set and exception model.

### Object output and the compiler banner

At line 325, the compiler calls `LPUT(0,IMPS<<1+1,RELEASE,VERSION)`. All twelve bootstrap startup runs reach this call. The four arguments are 0, 1, 9 and 18, with the second argument changing to 3 when bit 23 of COMREG(27) is set.

[The LPUT implementation](imp-lput.mjs) is a reconstruction. The evidence comes from the assembler's output sequence in `asss.txt` lines 50–54 and the compiler's calls at lines 325, 425, 432, 500 and 775. The generated code passes the four arguments in R1–R4 and calls the service with R15 as its return link. The service runs on the emulated CPU. It opens an in-memory workspace, copies bytes by logical offset into separate code, global data, link and symbol table sections, and accepts a 24-byte directory on close. A separate IMP test exercises all four sections, gaps between writes, closure and invalid calls. The original disk format, link editing and relocation requests remain unresolved.

[The listing code](imp-listing.mjs) uses the assembled MINPERM entries P14, P30 and P4 for repeated characters, inline text and formatted integers. The build redirects the common IOCP handoff at BETA+4 to a bounded memory buffer. With 255 names and an EMAS input size of zero, the compiler prints the following text with leading blank lines and indentation omitted.

```text
E.R.C.C. IMP COMPILER RELEASE 9 VERSION 18

   255  7136
```

The IMPS option adds the final S to the compiler name. The replay checks every character including spacing, line breaks and both allocation figures.

### First instructions emitted by the running compiler

The fixed arrays that exceed the local frame keep their heads in the frame and their data on the work stack. Before the XC instructions at lines 335–347, the test follows the generated load addresses and fills the target arrays with non-zero bytes. It checks the cleared ranges, the initial register reservations and every link in the ASLIST free list built at lines 348–354.

SET PERMBASE calls PCONST at line 912. Two more calls follow at lines 356–357. The replay checks the first 12 bytes in CODE against the literal words from the compiler source.

| Bytes | Intended instruction |
|---|---|
| `58 CD 00 5C` | Load R12 from 92(R13) |
| `50 FB 00 3C` | Store R15 at 60(R11) |
| `45 FC 00 4C` | Branch and link via R15 to RTI1 |

Normal startup leaves these bytes in the buffer. A separate test starts with 248 known bytes and executes lines 356–357 again. The second PCONST call reaches the 256-byte threshold, invokes CODEOUT and writes the complete buffer to section 1 through LPUT. The test checks all 256 bytes, the reset buffer pointer and the new code address. The diagnostic RECODE call remains trapped when enabled.

### Declaring the compiler’s special names

The parser saves its constant arrays before the layout pass reuses their memory. The replay checks each saved array against the source data and restores it at its original address. [The initialiser code](imp-special.mjs) sets up the global array addresses, including adjustments for non-zero lower bounds. Small programs test indexed reads of byte, short and full integers.

At line 367 the generated compiler reads the first length byte from ILETT. The loop copies each name into CC and calls CSS. The reconstructed CSS dispatcher handles SW(19) for special names. The generated PNAME and PUSH123 routines build the name table and its linked records.

All twelve startup cases check the 54 names from SELECTINPUT to NEXTCH against an independent transcription. The replay recomputes the hash slots and probes, checks the WORD offsets and TAGS links, and compares all four words of each ASLIST record. The loop stops at byte offset 410 with the terminator 255. These checks exposed a loop error that left a stray U from SELECTOUTPUT after NEWLINE. The generated %CYCLE now updates the counter only when another iteration begins.

At line 377 two calls to TOAR4 store the long hexadecimal value of π as `41 32 43 F6 A8 88 5A 31`.

### Entering the outer block

Line 378 supplies a synthetic `%BEGIN` at source line zero. [The reconstructed Usercode dispatcher](imp-special.mjs) implements SW(12) at lines 2058–2060 and the first-entry path through RHEAD(-1) at lines 4128–4223. Since RLEVEL starts at zero, RHEAD treats the block as a routine. LEVEL and RLEVEL both become one, so CSS returns before the level-two entry point and stack checks. A separate test confirms that repeating the synthetic line-zero entry traps before allocating another level record.

The generated PUSH123 saves the enclosing scope in LEVELINF. The replay checks the saved words, the name and line tables, the reservation of R9, the 64-byte frame and the displacement recorded in SET(1). The following bytes extend the 12-byte prefix above. PCONST writes the four-byte instructions. The last two implement SETLINE for line zero when line numbering is enabled.

| Offset | Bytes | Purpose |
|---|---|---|
| 12 | `18 9B` | Copy the workspace pointer in R11 to R9 |
| 14 | `41 BB 00 00` | Reserve space for the frame size at offset 16 |
| 18 | `92 00 D0 17` | Clear the low line-number byte |
| 22 | `92 00 D0 16` | Clear the high line-number byte |

All twelve runs check the resulting 18 or 26 bytes. The generated code then sets COMREG(24) to 16 and executes lines 380–392. The replay checks the three data words and link in each of the 13 cells allocated for constants and the dummy format.

### Reading source through FETCH AR

The branch at line 395 skips the intervening routine definitions. The reconstructed linker gives label 8 at line 8575 its own R10 base and records its address at 1012(R12). The generated call at line 8578 now invokes the separately translated FETCH AR and COMPARE routines. [The Usercode adapter](imp-live.mjs) swaps the low 320 KiB between the compiler and parser on one emulated CPU. PNAME uses the compiler’s WORD and LETT tables in the saved workspace. The parser reuses a single record buffer at 0x140000. The adapter copies its halfwords into A and returns through the caller’s saved registers.

The replay links the FETCH AR vector and redirects three trap slots starting at line 8581 to a reconstructed statement queue and CSS dispatcher. These changes apply to the running copy. The 37,772-byte bootstrap image still contains 5,038 unsupported records. The first one in source order is in LOAD DATA at line 410.

Two tests measure different parts of the compiler.

* **Full input test.** Append `--verify-fetch` to the replay command below. A separate machine snapshot uses the batch parser’s empty dictionary and 2,047 name mask so that identifiers have the same numbers. The harness re-enters the main loop after each fetch, checks every halfword against the batch pass and clears STMTSHELD. All 9,024 records from 9,420 lines matched in 162,981,600 instructions. This test bypasses CSS.
* **Compilation test.** All twelve startup cases compile runtime arrays through line 185. Five fill the 256-slot name table at line 196. Seven complete 1,107 records through line 1,279, five complete 3,851 through line 4,223 and three with NNAMES = 2,047 finish all 9,024 records through line 9,420.

```sh
node imp-runner.mjs "$PERM/imp918-sections.json" "$PERM/imp918s.txt" --verify-fetch
```

| Source line | Statement | Result |
|---|---|---|
| 2 | `%BEGIN` | Enters level 2, records the S#GO entry through a limited LPUT type 11 handler and emits the block prologue |
| 3 | `%TRUSTEDPROGRAM` | Sets MARGIN to 512 and sets COMPILER when stack checks are disabled |
| 4 | `%INTEGER I,J,K` | Allocates offsets 76, 80 and 84, links three tags and emits the initialisation when enabled |
| 6–89 | Eleven constant and own arrays | Copies initialisers, creates headers and records 33 relocation requests |
| 90–111 | Own and constant scalars | Stores integer and short integer values with their tags |
| 112–150 | Local declarations | Allocates scalars, arrays, the OPTFORM field list and OPTINF record array |
| 138–139, 151 | Routine and map specifications | Creates tags for FETCH AR, STORE AR and COMREG |
| 153–155 | Nested block | Saves the enclosing level and allocates FREE and TOTAL |
| 157 | `FILE ADDR=COMREG(46)` | Reads the system map and stores the value in the live FILEADDR slot |
| 158–165 | EMAS sizing | Tests FILE ADDR, selects a name limit and jumps to label 2 |
| 166–179 | IBM sizing | Calculates free space, tries three table sizes and handles an early exit at label 1 |
| 180–181 | Common path | Caps ASL at 32,760 and rounds it down to a multiple of 16 |
| 182 | `%END` | Releases the two local names, emits the register restore and returns to level 2 |
| 183–185 | Runtime arrays | Builds four descriptors and allocates five arrays |
| 186–240 | Routine specifications | Links formal parameter lists and reserves external reference slots |
| 241–252 | Faults and initialisation block | Registers faults 1, 2, 9 and 18 and copies the 411-byte ILETT table |
| 280–320 | Initialisation | Clears three areas with XC, sets constants and file pointers and reads COMREG options |
| 325 | System routine call | Opens the object workspace through the LPUT reference |
| 326–334 | Listing | Prints the release banner and the values of NNAMES and ASL |
| 335–347 | Inline instructions and array stores | Clears compiler tables and reserves registers |
| 348–354 | Free list | Links ASLIST cells and initialises the sentinel |
| 355–367 | Local calls and initialisation | Records calls to SET PERMBASE and PCONST and loads the first ILETT length |
| 368–374 | Built-in names | Emits a WHILE loop containing a counted loop and calls to PNAME and CSS |
| 377–380 | Initial block | Emits stores including A(-7), calls to TOAR4 and CSS, the COMREG store and the next loop entry |
| 381 | PUSH123 | Passes CONSTL4 by reference and emits the shifted fourth argument |
| 741–743 | Fault handlers | Resolves the earlier P20 registrations |
| 7581–7596 | RT JUMP | Generates calls for known targets and forward references |
| 9,420 | End of program | Flushes the last partial buffer and checks for unresolved local procedures |

### Compiling the declarations

[The declaration sections](imp-declarations.mjs) run as System 4 instructions on the same CPU as the parser. The TypeScript project’s bootstrap translator builds these sections from specialised IMP and selected expressions taken directly from the archive. These include the array header calculations at lines 2353–2357, the descriptor key at 3770, the parameter count at 4331 and the tag packing at 8055–8056. The sections call the generated PUSH123 body for list cells. JavaScript installs the sections and checks the results. The reconstruction still supplies parts of CSS, the calling convention, the memory layout and object services.

The replay compares all ten initialised arrays with the previously checked constant pool and verifies zero storage for WARNINGS. It checks the relocation target and displacement of each of the three pointers per array. These are in-memory requests. The reconstruction places data directly in separate shared and private areas, omits the original constant-sharing optimisation and has no complete object-file writer or loader.

There are 233 names in the dictionary when the compiler reaches line 157, including the special names. A separate test takes snapshots after the specifications and moves the input cursor to the original headers at lines 8617 and 8631. Both resolve to their existing tags. Removing NAME from STORE AR’s formal parameter causes a mismatch. The snapshots stop before compiling either body.

### Running the generated declaration code

The replay combines the flushed code and the remaining bytes in CODE, provides an outer frame and starts just after the source block prologue. It runs the instructions through the assignment on line 157. MINPERM entry 13 handles 18 allocations with the default options and four with the tested optimisation flags. The frame sizes at the end of the assignment are 804 and 3,072 bytes respectively. The optimised version reserves more local array storage in the frame.

The AVLWSP test checks both bounds pairs, the eight-element stride and the total of 96 elements. It caught an error that placed the second dimension’s lower bound in the stride slot. The record test checks the five OPTFORM fields at offsets 0, 1, 4, 8 and 12 and the 16-byte record size.

Default compilation emits 648 bytes before line 157 and another 12 for the line number, load and store. The optimised run has emitted 362 bytes at this point. Both use the bootstrap’s R13-based COMREG window. The load matches the bootstrap instruction byte for byte. The store uses the same opcode and registers with a displacement 16 bytes larger because of the block save area and LONGREAL alignment. The replay puts a known value in COMREG(46) and verifies it at the destination identified by the live symbol table.

### Statement queue and generated branches

With stack checks enabled, CSS processes each statement immediately. With checks disabled, [the queue](imp-live.mjs) saves eligible records from A(500) upwards. It uses the original MVC and EX loops from lines 8604–8612 and 8639–8647. The dispatcher temporarily points A at the oldest record and restores the current input after CSS returns. It drains the queue before processing the block end. The replay checks the source line of each dispatched record, including repeated lines where two statements share a line.

| Measurement through line 182 | Default | Optimised |
|---|---:|---:|
| Peak records held at dispatch | 1 | 13 |
| Records saved for lookahead | 0 | 30 |
| Queue compactions | 0 | 29 |

These figures measure buffering. The original compiler’s full use of lookahead to optimise register allocation remains unimplemented. The two runs also differ in checks, diagnostics and array placement.

[The executable statement sections](imp-flow.mjs) read comparison masks from FCOMP at line 5931. They emit System 4 branches for the prefix and postfix conditions, short-circuit OR, START and FINISH, numeric forward jumps and constant unit-step cycle used here. Forward references can reach a halfword that has already left the 256-byte code buffer. The resolver patches either the buffer or the flushed in-memory section. Two jumps share the chain for label 2.

The replay executes the generated sizing block on nine EMAS inputs and four IBM workspace limits per image. Tests cover both sides of each file-size threshold, the option bit, all three early loop exits and loop completion. For example, with 20,000 bytes free the IBM path halves 3,577 to give DSIZE of 1,788. Recomputing seven times the reduced name count of 255 would give 1,785. The tests also verify that the block exit restores R10 and R11.

These sections specialise the expression forms used here. General CCOND, arbitrary loops and diagnostic tables at block exit remain unfinished.

### Runtime array allocation and initialisation

The compiler now generates code for its own five work arrays. The two names on line 185 share one set of bounds. MINPERM entry 13 runs once per name, so WORD and TAGS have distinct storage even though both headers point to the same descriptor.

| Array | Inclusive bounds | Element size |
|---|---|---:|
| CC | 0 to CCSIZE + 10 | 1 byte |
| ASLIST | 0 to ASL + 32 | 1 byte |
| LETT | 0 to DSIZE + 20 | 1 byte |
| WORD, TAGS | 0 to NNAMES | 2 bytes |

[The declaration generator](imp-declarations.mjs) walks each group of names and bound pairs. It emits loads for short and full integers and handles literal bounds, short integer constants and addition of a literal. Each descriptor occupies four bytes plus twelve per dimension. Once the last pair is known, the generator patches the dimension count in the emitted MVI. This path also handles the two-dimensional AVLWSP declaration on line 144.

[The execution test](imp-runner.mjs) saves the offsets of FREE and TOTAL before leaving their block. It checks them before the first new descriptor reuses their space. For every array it verifies the lower and upper bounds, element count, width, both data pointers and the descriptor pointer. It advances an independent stack estimate to the next eight-byte boundary and compares it with R11. All 156 executions passed across twelve compiler runs and thirteen input cases.

| Through source line | Records compiled | Default bytes | Optimised bytes |
|---|---:|---:|---:|
| 182 | 87 | 1,260 | 846 |
| 185 | 89 | 1,486 | 1,048 |
| 240 | 138 | 1,486 | 1,048 |
| 320 | 200 | 2,622 | 1,920 |
| 334 | 212 | 2,882 | 2,132 |
| 354 | 245 | 3,236 | 2,442 |
| 367 | 256 | 3,458 | 2,620 |
| 380 | 276 | 3,884 | 2,966 |
| 9,420 | 9,024 | 248,762 | 205,866 |

These counts measure the bootstrap translator’s output. The compiler itself emits the smaller object described above.

Five runs use NNAMES = 255. The last complete record in these runs is number 99 on line 195. A snapshot follows PNAME into the parser limit trap while reading the LPUT specification on line 196. All 256 WORD slots are occupied. The seven larger runs include both default and optimised builds. In the optimised run the parser has fetched 210 records when CSS finishes record 200. The extra ten are still queued.

The larger runs compile all 49 routine specifications, including mixed parameter groups, integer functions and system routines. The tests inspect parameter order, widths, alignment, passing modes and external reference offsets. CSS then emits four P20 registrations using the existing IBM PERM service. The tests check the saved vectors and jump slots.

For these seven runs all thirteen inputs also execute through line 320. The replay checks IMAX in hexadecimal floating point, the EMAS file pointers, the IBM path with no file address, and the option flags. It pre-fills the first byte of LETT and two elements of WARNINGS to verify that only the intended elements are cleared.

### Calling LPUT from the generated compiler

The first system routine call on line 325 opens the object workspace.

```imp
LPUT(0,IMPS<<1+1,RELEASE,VERSION)
```

[The live call generator](imp-live-calls.mjs) follows the stack argument path of CRCALL at lines 7370–7568. It looks up the routine tag, checks each formal descriptor and emits a store for each integer argument at its displacement from R11. It takes the external reference offset from the tag. The compiler emits the following sequence after placing the four words at offsets 64, 68, 72 and 76.

```text
STM   4,14,16(11)
LM    12,14,entry(13)
BALR  15,14
```

Here `entry` is the byte displacement of the routine’s 16-byte reference in the global data area. The replay fills the LPUT reference with a pointer to a short System 4 adapter. The adapter loads the four words into R1–R4 for the existing [in-memory object service](imp-lput.mjs), then restores the caller’s registers and returns. Both the argument frame and the service log contain 0, 1, 9, 18 for IMP and 0, 3, 9, 18 for IMPS.

All 91 executions of the larger images run the new code through line 354. The replay compares the complete MINPERM listing, including spaces, line breaks, the optional S in IMPS and both workspace figures. It fills eleven work areas with nonzero bytes before the generated XC instructions run. It then checks register reservations, each 16-byte ASLIST link and the four sentinel words.

Separate snapshots isolate calls for testing.

* Calls from lines 325, 432, 775 and 499–500 open the workspace, write known bytes to sections 4 and 1 and close it with a 24-byte directory. Setting INHCODE skips the conditional write and close. Calls with three or five arguments trap.
* The RECODE call from lines 773–774 and a synthetic two-argument IOCP call reach their respective entry traps. The tests check argument values, including the address of CODE(PPCURR), and the return link. Neither external service body is installed.

### Forward calls and routine entry addresses

[The local call code](imp-live-routines.mjs) reconstructs RT JUMP at lines 7581–7596 and the address fixups in RHEAD at lines 4177–4196. For an unresolved routine, SNDISP heads a chain of ASLIST cells. Each cell records the caller’s code base, instruction offset and short-call flag. When the body appears, RHEAD patches each call, releases its cell and replaces the head with the entry address in words. Subsequent calls can use that address directly.

A normal call reserves an add instruction before BAL. For a displacement of 0–4095 bytes RHEAD replaces the add with `LA 13,0(13)`, which leaves R13 unchanged. For a larger displacement it points the add at the appropriate PERM page constant. BAL receives the low 12 bits. A short call has no reserved add. The reconstruction traps if its target is out of range. Each halfword patch goes to the active buffer or to the copy already written to section 1.

[The execution test](imp-runner.mjs) copies the compiler state after line 367, closes the block using line 393 and reads the original PCONST and SET PERMBASE bodies at lines 786–793 and 911–916. This deliberately skips intervening source. The test supplies the PERM page constant and resumes the generated program after line 354.

* SET PERMBASE calls the now-defined PCONST. The two pending calls from lines 356–357 then run. The three writes leave `58cd005c 50fb003c 45fc004c` in CODE and advance CA and PPCURR to 12. The CODEOUT branch is not taken.
* The test repeats with 4,096 bytes of padding before the bodies and checks the instructions and execution in both layouts. An extra same-level short call is inspected in the near layout. A separate run verifies that the same short call traps in the padded layout.
* The generated loop copies the first eleven bytes after the length byte from ILETT, appends a semicolon and sets Q to the start of the text. Execution stops before PNAME on line 372.

The execution tests for RT JUMP exercise a known destination and pending references to near and distant targets. RHEAD patches the pending calls when the routine address becomes available.

### Regeneration checks

BINSERT provides a smaller test of regeneration. Its 64-byte body includes the short R7 return supplied by the reconstruction and an IDL in place of FAULT(107,0) for list exhaustion. The test relocates this body to byte 120,000, clears the original copy and points TORP at the new one. Repeating both passes reproduces all 37,772 bytes, including the traps, and the same BINSERT body.

With the earlier subset compiler, [the bootstrap example](examples/bootstrap.imp) compiles to 96 bytes and leaves 12 in T and 10 in I after 142 instructions. It calls INC ten times and branches over an assignment. Changing the comparison exercises the other path and leaves 101. Further tests cover the sum of the first ten squares (385), sign extension, byte truncation, full-word constants, incorrect argument counts and unsupported array access.

### Search for a bootstrap image

The [Edinburgh user file index](https://history.dcs.ed.ac.uk/archive/os/emas/users/index.txt) and surviving sources yielded no verified System 4 IMP 9/18 executable. The [IBM build commands](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/ibm_newimp.txt) compile IBM_IMP01S with IMP80. The [link commands](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/ibm_link.txt) combine IBMY and CSUPY into IBM01Y and retain ICL9CEZIBMIMP. This is a later IBM compiler build in the EMAS 2900 collection. I found no linked IBM01Y file or evidence that it would run on System 4. The [EMAS 2 boot tape notes](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/README) identify a 2900 image.

No historical object is available for a byte comparison with the output of the original installation.
