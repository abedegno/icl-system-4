# Edinburgh IMP-11 on the System 4/75

The April 1978 compiler identifies itself as **ERCC IMP-11 COMPILER 7.10**.
The [source deck](examples/imp11/sum.imp) produced a [165-byte PDP-11 absolute tape](examples/imp11/sum.bin).
[The listing](examples/imp11/sum.lst) shows the IMP statements and the octal words emitted by the compiler.
SIMH loaded this file, took the entry address from its final record and ran the program on an emulated PDP-11/45.

## Repeat the experiment

From the repository root, after the usual project build, choose an unused output name.

```sh
node imp11.mjs examples/imp11/sum.imp result.bin > result.lst
cmp result.bin examples/imp11/sum.bin
cmp result.lst examples/imp11/sum.lst
```

With [SIMH](https://github.com/simh/simh) installed, start `pdp11` in the same directory and enter

```
set cpu 11/45
load result.bin
ex pc
step 5000
ex 176-200
quit
```

The step count is a ceiling. The program halts before it expires.
The following addresses and values are octal.

```
PC: 001110
HALT instruction, PC: 000110 (JMP (R0))
176: 000012
200: 000067
```

Location 176 holds I, which finishes at 10 decimal. Location 200 holds
J, which finishes at 55. The HALT is at 106. SIMH shows the following
word because the PC has advanced. No register deposits, memory patches
or manual start address are needed.

Run `node --test imp11-tests.mjs` for the compiler and tape checks.
Set `PDP11=/path/to/pdp11` in the environment to include the execution
test. With SIMH 4.0-0, revision 990b3881, six separately compiled decks gave
these decimal results.

| Variation | Final I | Final J |
| --- | ---: | ---: |
| Sum 1 through 10 | 10 | 55 |
| Sum 1 through 5 | 5 | 15 |
| Sum 1 through 100 | 100 | 5,050 |
| Sum 10 down to 1 | 1 | 55 |
| Add I only when I exceeds 5 | 10 | 40 |
| Enable line traps with %CONTROL 5 | 10 | 55 |

Changing the expression to reference an undeclared K produces Edinburgh
fault 16 on statement 25. The driver rejects the job before writing the tape.

## What runs where

[The launcher](imp11.mjs) checks SHA-256 digests of the [archived modules](archive/imp11/)
from the [DEIMOS cross-compiler directory](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/skimp-cross-compiler/).
IMP 9/18 runs on the emulated 4/75 to compile them. The launcher resolves
external names and shared data before entry, including the dynamic DBIN
and CREADF requests. This is a standalone job using the project's MINPERM
environment. It does not install a command on EMAS 729 or the late terminal.

* [RUNE](archive/imp11/rune.imp) dates from 29 April 1978. IMP11A sets
  bit 0. IMP11S sets bit 13 and selects the binary path in SK11V.
  The driver enters IMP11S with `SOURCE,BINARY,LIST`.
* [SK11V](archive/imp11/sk11v.imp) dates from 28 April 1978. Its parser,
  symbol tables and generator run on the 4/75. [DBIN6](archive/imp11/dbin6.imp)
  assembles the instructions, handles inline octal words and fixes branches.
* The directory's DUMPBIN prints a diagnostic. We use the matching
  routine from [ERCM09's ASS11](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/iprogsou_ass11.txt),
  lines 8–28, promoted to an external procedure. Its provenance as the
  exact April companion remains unproved.
* A [local IMP adapter](examples/imp11/driver.imp) recognises the job's
  fixed file definitions and uses blank date and time placeholders.
  [System 4 Usercode](examples/imp11/streams.uc) handles the input and
  stream switches. Stream 5 contains the source listing and stream 6 the
  octal listing. Stream 3 contains the bytes written by DUMP BIN.
  We capture the byte stream before physical F80 blocking. The host checks
  the records and writes those bytes unchanged.

### Why the April bounds matter

SK11V declares T(1:300). DBIN6 declares T(0:300) and starts scanning at
M1−1. Binding both first elements to the same address makes the scanner
see the character following the asterisk. Changing both lower bounds to
zero made the sizes agree but left the scanner looking at the asterisk.
Even `*.=1000` then failed to relocate. The launcher preserves the April
declarations and accepts this one specific size mismatch. This is an
inference from execution. We have no surviving 1978 loader for comparison.
Use short lines and avoid long continuation chains. DBIN6's last declared
element lies beyond SK11V's array.

### Changes during compilation

The original files remain byte-for-byte intact. The build removes CR
and a terminal control-Z where present, maps HALFINTEGER to signed
SHORTINTEGER and applies two repairs to SK11V in memory.

1. At L914 the final constant table needs its PDP-11 address. CA counts
   bytes in the host buffer. We apply the compiler's earlier expression
   `CA-LASTCAREL+LASTRELADDR` to CT0 and its relocation address while
   keeping CA as the buffer offset.
2. SCONST aliases 32-bit COT entries as 16-bit words. Direct output
   interleaved upper and lower halves and omitted later constants.
   After listing, the guest packs one low halfword per constant in
   increasing order, followed by the stack address.

The sum tape has four data records and a transfer record. Each count
includes the six-byte header and excludes the checksum. The sum of all
bytes of each record, including the checksum, is zero modulo 256.

| Start (octal) | Payload bytes | Contents |
| --- | ---: | --- |
| 000000 | 6 | MAIN, ENDCO and SYSSTK |
| 000034 | 44 | Trap vector and test handler |
| 001110 | 70 | Compiler-generated instructions and parameters |
| 001216 | 10 | Constant table and stack address |
| 001110 | 0 | Transfer address |

## Limits of the reconstruction

The first 19 lines of the example are a new test harness using DBIN's
own inline notation. The numeric words install a TRAP vector at 034.
The handler saves R0, reads the trap number through the stacked PC,
halts for TRAP 5, skips three inline words for TRAP 9 and skips one
for the block and line traps used here. It restores R0 and executes RTI.
It assumes those specific calls. The arithmetic, conditional branches
and loop come from IMP statements. The handler contains no calculation
of the answer.

Keep the harness when trying comparable integer programs. These tests
do not establish a general PDP-11 PERM. Procedure calls, I/O, real
arithmetic, larger addresses and arbitrary inline directives remain
unverified. CREADF6 still contains the 2900 rejection path for nonzero
real constants. The separate [conversion probe](verify-creadf.mjs)
exercises the surviving System 4 code in isolation. I found no original
Edinburgh tape for a byte comparison.

## The search for the PDP-11 PERM

We recovered [two DEIMOS PERMs](DEIMOS-PERM.md) from Edinburgh RX02 disks
and ran their normal and kill entries in SIMH. They use a different calling
convention. The sum example still carries its test handler. A candidate for
the 7.10 runtime must explain TRAP 9 and its three inline words, TRAP 4
on block entry and TRAP 5 at STOP.
