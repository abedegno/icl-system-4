# Checking the System 4 reconstruction

I found the [English Electric System 4-50 and 4-70 Usercode Reference Manual, Volume 1, CH30371](https://www.computinghistory.org.uk/det/30371/English-Electric-Computers-System-Manuals-4-50-and-4-70/) and the [ICL Usercode System 4 Digest, CH7053](https://www.computinghistory.org.uk/det/7053/ICL-Usercode-System-4-Digest/) in the Centre for Computing History catalogue. The photographs show the covers. I have yet to find scans of the instruction pages.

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

Keep these four files together, with their original line endings. The [test driver](perm.mjs) checks their SHA-256 digests, reads 57 supported entries from the assembler's OPS, CODE and TYPE tables and assembles both the selected extracts and the complete MINPERM listing. The sources are available from the [Edinburgh archive](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/).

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

The [IMP page](docs/imp.html) uses the [same compiler and execution loop](src/imp.ts) as the command-line tests. The page loads local JavaScript modules, including [generated memory images](src/imp-images.ts). They contain the assembled MINPERM runtime, the compiler subset and the matcher with seven selected grammar comparisons. The examples are included as editable source. The browser compiles the selected example on the user's machine. It never needs the original archive files, an external compiler or the calculator to obtain its result.

Run `npm test` to check the packaged images against the three examples and all 523 checksum values. To refresh the images from the verified Edinburgh files after changing the bootstrap, assembler or examples, run the following from the repository root.

```sh
npm run build
node imp.mjs /path/to/archive --pack
npm test
node imp.mjs /path/to/archive examples/checksum.imp
node perm.mjs /path/to/archive
```

The code editor accepts the subset described above. Step executes one machine instruction, with device service handled between instructions. Back replays the program from the beginning. Run advances at 25 instructions per second and Finish runs to the stop entry. The highlighted row shows the next instruction, with its hexadecimal address and bytes. The variable display reads fullwords from MINPERM's user storage.
