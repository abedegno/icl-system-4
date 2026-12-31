# Rebuilding the late EMAS-A subsystem

The [two-terminal disc](docs/libraries.html) contains the IMP support
sources, BCIS, ENTRY, the guest linker and a working subsystem. The
following experiment runs only on that disc. It makes no changes to
EMAS 729 or the 1969 reconstruction.

The [extended experiment](LATE-WIDE.md) uses two segments and a
different working connection. The instructions below apply to the
one-segment browser installation.

## Reproduce the build

Run `npm run verify:late-sysgen` with Node.js 22. Allow several minutes.
The [first test](verify-late-sysgen.mjs) clears the bodies of the packaged
support objects, JOINO and PACKO on a disposable copy. It keeps their
directory slots. A failed compilation must stop the build. Otherwise
LINK can silently reuse an old object on a normal disc.

For a manual run, start GUEST1 on a fresh disc. Enter these lines
individually and check that every IMP command reports success.

```
.CPULIMIT(5,0)
USERLIB(BUILD)
PARM(NODIAG)
IMP(SRC0,MOD0)
IMP(SRC1,MOD1)
IMP(SRC2,MOD2)
IMP(SRC3,MOD3)
IMP(SRC4,MOD4)
IMP(SRC5,MOD5)
IMP(SRC6,MOD6)
IMP(JOIN,JOINO)
IMP(PACK,PACKO)
IMP(BCIS,BCIO)
USERLIB(SS#LIB)
LINK(RELINK)
#SETBASE(NEXTBASE)
QUIT
```

Quit the other terminal, save the disc and reopen it. On GUEST1,
`#LISTSFI` should name NEXTBASE. Compile `IMP(HELLO,ANSWER)` and
run `R(ANSWER)` for 55. GUEST2 has its own selection. The test repeats
the build on the new machine with AGAIN and LASTBASE and compares every
byte up to the end offset in the two base files. The disc images
themselves have different catalogues.

Two failures helped establish the recipe. The original short allowance
interrupted compilation with weight 132. A separate failure occurred
when automatic library maintenance put MOD6 in the application index.
It exports R and LOAD. A subsequent R reached the wrong copy and the
processor stopped on an unsupported instruction. Keeping the support
objects in BUILD avoids that ambiguity. The spellings, CPU allowance,
module order and target names describe this reconstruction. They are
not a recovered Edinburgh build script.

The [second test](verify-late-tools.mjs) clears five more object bodies
on a copy. It recompiles PROBES, LIBSRC, FLSRC, MONRT and the unedited
PDIAGS member. A new machine mounts the result, lists files and library
entries, runs ECHO and compiles a program whose monitor reports X = 37.
The resulting discs are under `build/late-sysgen/`. To repeat the tools
stage on the first generation, run `node verify-late-tools.mjs NEXTBASE`.

### What the boot still needs

The running seed BASEFILE, IMP 9/18, the existing Supervisor, Director,
PERM and bootstrap remain dependencies. The tests do not call the
factory image builder or assemble ENTRY on the host. The guest
[PACK](archive/toal78/pack.imp#L87-L125) assembles ENTRY and resolves the
modules into the new file. The host supplies a fresh emulated machine
and disc backing. Director reads the selected name from the saved index.
This establishes a repeatable subsystem build from a working installation.
It leaves the bare-machine bootstrap unresolved.

The [Director report](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=16)
describes connecting the base files starting at segment 32. The
[student listing](archive/toal78/bcis.imp#L143) uses X'200010' for
the code origin. Neither establishes a one-segment maximum for the
whole file. In this implementation the [disc adapter](archive/toal78/disc.mjs#L14-L30)
stores an eight-byte prefix and up to 65,528 more bytes per slot.
[PACK](archive/toal78/pack.imp#L165-L216) checks that limit explicitly.
The [current layout](LIBRARIES-A.md#what-stays-resident) uses 65,496
bytes of the body, leaving **32 usable bytes**. Relaxing the link
check alone would let an image overlap the next extent.

## Debugging an object built on the late disc

Run `npm run verify:late-linkage`. The [interpreter test](verify-late-impi.mjs)
uses PARM(MON) with the [nested example](examples/imp8-frames.imp).
That local switch enables the archived [9/18 call to S#IMPMON](docs/imp918s.txt#L7811-L7822)
under the example's control directives. The test copies FRAMEO into a
separate 8d terminal and checks byte identity before invoking IMPI.
There is no source transfer or second compilation of FRAMES.

The [original interpreter commands](examples/imp8-frames.in) stop INNER
at line 7. $UP selects OUTER, where A changes from 11 to 88. $DOWN
returns to INNER, where B changes from BLUE to GREEN. $MONITOR shows both
frames and $RESUME prints GREEN 88. The 8d interpreter supplies this
coroutine. The [8.5 external routines](archive/impi85/impis_intext.txt)
declare monitor data but lack the [8d IMPMON body](archive/impis.txt#L12768-L12795).
The two-terminal machine still uses WATCH for explicit %MONITOR requests.
It does not have an in-process IMPI monitor.

The [lifetime test](verify-late-lifetime.mjs) calls a dynamically linked
STEP twice from TWICE. Two accounts alternate four invocations. Each
prints 1 2, and the Director's reader count falls to zero between calls.
This distinguishes live private data from [physical page reuse](COMMAND-PRESSURE.md).
The [1976 guide, p. 58](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=62)
describes the first-call cost. The trial cannot establish Edinburgh's
retention policy between commands.

## Looking for a surviving PERM binary

The [scanner](scan-native-perm.mjs) checks the source hashes of MINPERMS
and MUPERMS, then assembles them with the DSECT directives removed to
obtain offsets. It excludes the work areas after PEND. At every halfword
from offset 372 to PERMGLA it takes a 24-byte window containing at least
ten distinct bytes. This gave 702 distinct patterns. A second check
looks for 24 or more unconditional R12 branches in 32 consecutive slots,
allowing the destinations to change. A locally assembled MINPERM control
gave 517 matches and 32 branches at offset 16. The built-in tests also
move the image, change branch destinations and isolate a short fragment.

A [third test](archive/newcli/perm-patterns.mjs) follows ten candidate
instructions from each halfword boundary. It retains register and base
fields and masks the twelve displacement bits of based operands.
It requires five different opcodes, three or more based operands and
at least 30 bytes. The control yielded 338 fragment matches against
380 distinct patterns. Tests change all masked fields and corrupt the
first opcode. A data word can resemble an instruction, so a match still
requires disassembly and identification.

The search covered **262 distinct inputs totalling 22,167,693 bytes**.
No check found a match. The count includes text, containers and
overlapping tape data. Different code generation, fragmentation or
character conversion could hide a copy. Several requests to the
[ECSC03 archive](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/)
including servilib, servilib2, clio.dat and ioo.dat returned HTTP 403.
Their contents remain unknown.

To check new material run `node scan-native-perm.mjs FILE ...` with the
MUPERMS deck cached at `build/fep78/archweb/ercc07/emas-2900/muperms.txt`.
The default run uses the local ARCH4/75 cache from
`python3 audit-arch475.py --fetch`, [additional downloads with SHA-256
hashes](archive/newcli/perm-inputs.txt) relative to `build/fep78/`, and
[boottape.bin and emas2900boot.tar.gz](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/)
in that directory with the prefix `os_emas_emas2_boottape_`. It expands
gzip before comparing whole inputs by digest.

## Evidence for the library index

[LIBANAL in PUBSYSL](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/pubsysl.txt)
walks 16-byte cells from byte 288, recognises F and S, takes the shared
owner from the next cell and reads the append boundary at byte 24.
It does not follow the chains needed to establish the hash function.

The scanner found eight possible headers. Four in the inflated archive
repeat the same data 508,928 bytes later than in boottape.bin. The
headers at 1,161,889 and 1,180,065 both point to one apparent F cell
at 1,198,705. Its name starts with non-text bytes 80 00 in hex.
The other pair at 1,498,609 and 1,521,009 share a single apparent V
filename at 1,539,697. All four fail the first appended filename check
at byte 32, with lengths 0, 20, 129 and 0. None establishes a usable index.

The wraparound search in [TOTAL0115S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp)
and the 251-bucket in-memory chains in the 1987 EMAS 2900 Program Loader
Manual belong to later systems. The 4/75 library hash remains provisional.
