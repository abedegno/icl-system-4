# Two PDP-11 PERMs from Edinburgh

The [Edinburgh RX02 images](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/)
preserve two versions of the shared DEIMOS runtime. Both still execute.
Neither gives us a documented replacement for the trap handler in the
[ERCC IMP-11 7.10 experiment](IMP11.md).

## What would identify the missing runtime?

[SK11V, lines 2180–2208](archive/imp11/sk11v.imp#L2180-L2208) gives the
same startup sequence twice, once as assembly text and once as binary
generator calls. The compiler names PERM, STB and SYSSTK as external
symbols. It emits TRAP 9 followed by three words for UNDER, SWT and CT0.
UNDER is the number of bytes below the first display. Trap numbers here
are decimal. The [octal listing](examples/imp11/sum.lst) shows exactly
what the runtime has to consume.

| Address (octal) | Words (octal) | Meaning |
| --- | --- | --- |
| 001122 | 104411 000024 000070 000066 | TRAP 9 and three parameters |
| 001132 | 104404 020003 | TRAP 4 and block information |
| 001214 | 104405 | TRAP 5 for STOP |

Kent's [ITRAP V01.02](https://gtoal.com/history.dcs.ed.ac.uk/archive/languages/imp11-tmp/earlyimp11/itrapsrc.asm)
by A. L. Ibbetson and R. D. Eager (April–May 1976) does install a handler
at vector 034. Its dispatch table selects input on 4 and output on 5.
It rejects 9 as illegal. The associated [PERM](https://gtoal.com/history.dcs.ed.ac.uk/archive/languages/imp11-tmp/earlyimp11/permsrc.asm)
uses those DOS conventions.

The [ERCM09](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-a/dimp11y/perm11%23rel.txt)
and [ERCM11](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm11/emas-a/perm11%23rel.txt)
files named PERM11#REL differ in size (8,371 and 1,840 bytes respectively).
The first contains P#SIGNAL and P#MONITOR, the second $GO$.
[LINK11](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/iprogsou_link11.txt)
looks for $GO$. The [IMP11 guide](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm10/imp11manual.txt)
describes IMP77 on the 2970. None of this establishes the required trap
dispatch. The [archive notes](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/readme.txt)
distinguish the early SKIMP-derived compiler from Robertson's IMP77.

## Recovery from disk A

[FSLSIS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/old/fslsis.imp)
describes the logical disk layout. Block numbers and byte offsets below
are decimal. The images already contain 512-byte logical blocks. The
descriptor table starts at block 88 and the 64 directories at block 97.
The [reader](deimos-perm.mjs) checks each directory and slot against
the low 12 protection bits and compares the full protection word at each
block, including the generation. It rejects cycles and shared blocks.

| File | Directory / slot | Blocks | Start within chain | Tape bytes | Loaded bytes |
| --- | --- | --- | ---: | ---: | ---: |
| [PERM1Y](archive/imp11/deimos/PERM1Y.bin) | 8 / 10 | 291–296 | 662 | 1,801 | 1,662 |
| [PERM2Y](archive/imp11/deimos/PERM2Y.bin) | 8 / 17 | 363–367 | 0 | 1,797 | 1,658 |

The saved slices run from the first absolute record to the last checksum.
Each contains eleven contiguous data records starting at octal 020000,
five zero bytes between records and a final transfer record with address 1.
Every record sums to zero modulo 256. The odd transfer address supplies
no executable entry point.

After removing record framing, the entire PERM2Y image matches bytes
starting at offset 14,144 in the reserved area of A, B and C. The entire
PERM1Y image matches at 13,888 on D. D also has a directory entry for
PERM1Y at 16 / 10. Its seven blocks (961–967) contain only 00 and 04.
The reserved copy is the evidence for the code on D.

## Comparison with the assembler source

[PERM2S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/new/perm2s.asm)
identifies itself as PERM0S version 12 for the PSR compiler, 23 April 1980.
The normal entry is at 020010 and the kill entry at 020000. The word at
020026 points to SGETID in both images. Both contain the exact sequence
`EMT GETID / MOV R0,R1 / RTS PC` there. DEIMOS uses EMT vector 030.

A useful distinction comes at the very end of the source. TIMEP and DATEP
are consecutive labels with no intervening storage. PERM2Y points both
at 023172, just beyond the loaded bytes. PERM1Y points at 023164 and
023170, leaving two words for time and three for date. This ties PERM2Y
more closely to that listing. A complete reassembly comparison remains open.

## Repeat the checks

Place rx02a.bin through rx02d.bin in one directory. The current archive
and the extracted [older ZIP](https://gtoal.com/athome/edinburgh/deimos/deimosdisks.zip)
both work. The latter has 32-byte EMAS headers and trailing space.
The verifier checks the logical image hashes and both archived tape slices.

```sh
node deimos-perm.mjs /path/to/disks
DEIMOS_RX02=/path/to/disks PDP11=/path/to/pdp11 node --test imp11-tests.mjs
```

The four images yielded 47, 52, 14 and 52 file chains. The SIMH tests
use an 11/45 and map virtual 160000 to scratch RAM at physical 040000.
The tests supply artificial register values and a task ID. With empty
output streams the kill path reaches PON after 20 instructions. All
addresses and registers below are octal.

| Image | Normal entry reaches GETID | Kill entry reaches PON |
| --- | --- | --- |
| PERM1Y | 020042 | 022474 |
| PERM2Y | 020044 | 022500 |

At GETID, R5 holds the supplied parameter 001234. At PON, R0 holds
162424 (the byte-swapped ID 012345), R1 holds service 2, R3 holds
177776 (−2) and SP has returned to 010000. Execution stops before
each EMT. These tests exercise the original instructions up to the
DEIMOS service boundary. They do not boot DEIMOS or execute a user
program under either PERM.
