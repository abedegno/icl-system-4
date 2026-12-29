# The communication region on EMAS-A

Which words could a System 4 program rely on? The [Primary Subsystem
Reference Manual, §9.5.2][psrm] gives the ERCC specification as at
1 May 1970. It explicitly leaves the contents open to negotiation.
The [1976 User’s Guide, printed page 35][guide] provides a second kind
of evidence. Its sample listing for ERCC06 shows the files of an
actual login. Later programs show how individual words were used.

## The 1970 table

Word numbers are zero based. Each word occupies four bytes. This is
a transcription in abbreviated form of PDF pages 57–59. Entries in
this table describe the specification, including facilities which the
emulator lacks.

| Word | Meaning |
| --- | --- |
| 0 | Length of the communication region in bytes |
| 1 | Current top of free space, doubleword aligned |
| 2 | Head of a chain of doublewords, link followed by the current top of free space less 512 |
| 3, 4 | Current standard entry definitions and redefinitions |
| 5, 6 | Initialised common areas and redefinitions |
| 7, 8 | Unsatisfied external program references and references for dynamic resolution |
| 9, 10 | Common references and references with excessive lengths |
| 11, 12 | Addresses of EBCDIC to ISO and ISO to EBCDIC tables, 256 and 128 bytes |
| 13, 14 | Loader input descriptor address with bit 0 marking an in-core file, and LPUT output descriptor address |
| 15, 16 | Stream table and user descriptor addresses |
| 17–19 | User data control blocks, system file descriptors and user file descriptors |
| 20, 21 | Free DTFPAs and free track buffers for 7J |
| 22, 23 | Current input and output streams |
| 24 | Job control flags on entry, condition code on exit |
| 25 | Spare |
| 26 | Current user data file control block |
| 27 | Job control flags. Note S1 says that the compiler receives a copy in word 24 |
| 28 | V(VLOAD) |
| 29 | A(COM0), reading the final slashed character as zero |
| 30–32 | Satisfied external references corresponding to lists 7–9 |

## What the surviving programs establish

* [IMP 9/18](docs/imp918s.txt#L157) takes the source address from
  46, reads flags in 27 and [returns status and counts](docs/imp918s.txt#L490)
  in 24 and 47. The free space calculation using word 1 at line 166
  is marked for the IBM 370.
* [R](archive/ecsc98-1980/io.imp#L828) saves word 36, puts register 11
  there for the duration of the call and restores the old value.
  [SINT](archive/impi85/impis_sint.txt#L1172) also changes 36, and
  [uses 50](archive/impi85/impis_sint.txt#L1275) for the prompt.
  [SERVB](archive/ecsc98-1980/servb.imp#L641) independently reads the
  prompt through 50.
* [PDIAGS](docs/pdiags.txt#L60) takes the address of word 25 for
  monitor options and [sets 28](docs/pdiags.txt#L211) for a dump.
  The 1970 description would therefore be misleading for this monitor.

## What the resident login implements

The guide's listing gives SS#BGLA 16 pages with ACC 3, SS#GLA 16
with ACC 3, SS#LIB one with ACC 2 and SS#STK 32 with ACC 3.
The listing establishes one example. The local segment numbers and
placement within SS#BGLA are reconstruction choices. The index is
private and updated directly by the subsystem. The ACC 2 field alone
does not implement Director enforcement of read-only index access.

The [bootstrap](src/shared-program.ts) creates and connects SS#BGLA
before relocating the command interpreter. The communication region
starts 3,072 bytes into that file. An index save area begins at 4,096
and the interpreter's private globals at 8,192. The guest compiler
and loaded programs call the same S#COMREG map. The private extent
of 204 bytes covers words 0–50. No surviving listing establishes that
as the exact size used at Edinburgh.

The trial maintains the length, free pointer during loader allocation,
loader chains 3–5, 7 and 8, the stream table pointer in 15,
stream selections 22 and 23,
compiler flags and results 24, 27, 46 and 47, the self pointer in 29,
and stack returns in 36. Word 50 points to an empty counted string.
The [resident I/O routines](src/streams475.imp) use this table for
file input and output. Other descriptor chains and full monitor
support remain incomplete.

## Negative indices in the student interpreter

The [September 1978 listing](TOAL78.md#memory-and-interface-audit)
uses negative subscripts down to −978. It also locates PUBF at
hexadecimal 1220. These are separate observations. The listing gives
no absolute address for COMREG(0). For the student trial only, word zero is 4096 bytes
into SS#BGLA. This is the first page boundary that accommodates all
five offsets. Each address is now computed as COMREG(0) + 4 × index.

| Index | Byte offset in trial BGLA | Evidence from BCIS |
| ---: | ---: | --- |
| −978 | 184 | Counted username, supplied here by Director 160 |
| −893 | 524 | Address masked to 24 bits, compared with the entry BGLA |
| −875 | 596 | Flag saved and restored across TRACE |
| −840 | 736 | MONDIR saved and restored across TRACE |
| −752 | 1088 | CPU allowance, initialised here to 30 seconds |

The relative distances follow from the listing. The origin and initial
values are reconstruction choices. The ordinary subsystem keeps its
3072-byte displacement. Neither the public record at X'1220' nor the
earlier provisional table fixes the 1978 origin.

## The February 1978 Jobber material

I searched 30 IMP files from the [Jobber directory][jobber] for
numbered COMREG accesses, subsystem files, stack handling and loader
entries. The dates below come from individual source headers.

* [EMAIN30S][emain], 24 January, line 18 allocates words 0–63 but
  initialises word 0 to 240. Lines 218–223 set up 11, 12 and the
  address of word zero in 29. This supports the reading of the damaged
  type on page 58. COMPILE (257–280) saves 36, records the stack,
  calls through a descriptor selected via 59, then restores 36 and
  pops a SIGNAL contingency on normal return. The early error return
  precedes that cleanup.
* [ECOMP38S][ecomp], 28 February, INITLOAD (289–300) allocates
  SS#WRK and a 256 KiB SS#GLA. Words 38 and 44 hold the latter's
  start and start plus 16. Word 35 comes from masking the address of
  BASELDATA. Lines 370–410 show the hash and wraparound search.
* [EBASE7S][ebase], lines 841–851, masks the saved LNB and sets a
  diagnostic boundary. [DIAG22S][diag], 24 January, lines 8–13
  and 66–112, uses word 1 for subsystem execution level. The 1970
  4/75 manual puts the free pointer there. [EJBR24S][ejbr], lines
  458–460 and 514–522, also shows the level and stack conventions.

The ICL9 symbols, descriptor calls and stack instructions identify the
2900 environment. The conditional E and NE lines require particular
care when reading the files as one build. I found no listing here
that establishes the earlier 4/75 memory layout or supplies its missing
SIGNAL routine. The resident experiment retains the 4/75 register
convention. It does not import the Jobber descriptor table.

[psrm]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=56
[guide]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=39
[jobber]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/
[emain]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/emain30s.imp
[ecomp]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/ecomp38s.imp
[ebase]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/ebase7s.imp
[diag]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/diag22s.imp
[ejbr]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/ejbr24s.imp

### Where Jobber handles contingencies

Following the call at EMAIN30S line 278 led to three distinct parts
of Jobber. They help explain why a search for SIGNAL alone can miss
the recovery code.

* [EMAIN30S][emain], lines 735–810, limits this build to two levels.
  Word 33 locates the table, word 34 holds the depth and each entry
  occupies 88 bytes. Entry 0 saves PC and LNB. Entries 2–4 pass control
  to ONTRAPACT. Entry 5 monitors and stops, despite the comment promising
  a transfer. Entry 6 writes through the supplied address.
* [DIAG22S][diag], lines 122–221, implements ONTRAPACT. Mode 0 reads
  interrupt data, modes 2 and 3 record the old LNB and PC, and mode 4
  copies 72 bytes from the last contingency when available. Its fallback
  for an uninitialised word 33 matters during startup.
* [DIRDUMS][dummies], lines 1–7, explains why DRESUME appears to have
  an empty body. It resolves a link reference to a Director system call.
  [BASE15E][base15] lines 298–363 give a second SIGNAL implementation.
  Its recovery path calls DRESUME with the LNB, PC and an address.

The 4/75 evidence is stronger for the machine interface. March
[SINT](archive/impi85/impis_sint.txt#L1216) saves twelve registers.
[Later in the same file](archive/impi85/impis_sint.txt#L5398) it actually
uses entry 5. The [resident Director](LOAD475.md#command-recovery)
therefore keeps eight 48-byte records and a 104-byte dump. The depth
query through an IMP address follows Jobber by analogy. The allocation
of COMREG 33–34 and the two-level limit stay with Jobber.

[dummies]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/dirdums.imp
[base15]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/base15e.imp
