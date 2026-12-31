# Building a replacement system disc on late EMAS-A

The first guest built an output disc on a blank drive. The second booted
from it and repeated the installation on another blank drive. Both read
the same 409,600 system bytes and ran HELLO with a result of 55. The
catalogue, account indexes and personal files stayed on the existing
file store. This is a repeatable boot of the reconstruction. It still
depends on host software and some binaries from the previous system.

The [later two-user installation](LATE-RESIDENT.md) adds guest-assembled Supervisor and Director extensions to this baseline.

## What Edinburgh did

[Whitfield and Wight, tables 2 and 3 and the accompanying timings](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt)
distinguish resident Supervisor components, paged Director and DEMONS,
and the subsystem. The short Supervisor link time and the timing for a
complete generation refer to different operations. [Rees, introduction](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=8)
describes the system RDU, loading Supervisor and paging the system
processes. The account file store survives a system replacement.
[Millard, Rees and Whitfield, p. 218](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=6)
describe testing a private subsystem by starting a fresh process. The
[1977 command listing and installation evidence](SYSTEM-GENERATION.md)
support keeping that operation separate from an IPL.

These papers establish the division of responsibilities. They leave
the production medium, record offsets, module order and operator
commands for a particular late installation unresolved. Nothing here
changes EMAS 729 or uses the 1969 RELOADER design as a late operating
procedure. The filenames BOOTS, DIRS, SUPERS and RDUJOB are local.

## Installation and checks

After the [wide and maintenance builds](LATE-WIDE.md#repeating-the-build)
run `npm run verify:late-rdu`. Allow several minutes. The [job](verify-late-rdu.mjs)
creates the source files in a disposable copy of installed.disc. The
first run also rebuilds the compiler and PERM. The second run uses only
the saved catalogue to compile the installer and assemble the three
decks again. To check existing outputs run `node verify-late-output.mjs`.

| Guest input | ASSS size in bytes | Destination |
|---|---:|---|
| [DIRS](docs/dirs.txt) | 6,332 | Two padded Director pages |
| [SUPERS](docs/supers.txt) | 4,844 | Supervisor fragments in the initial track |
| [BOOTS](docs/boots.txt) | 8,208 | IPL, channel commands, loader and final page |
| Existing system blocks | 393,216 | Six blocks including the guest-built compiler and runtime, retained manager and IMPI |

The [installer](archive/newcli/makerdu.imp) uses the existing ASSS
in RGEN and the [local SYSGENS scatter list](docs/sysgens.txt#L470-L496).
The deck's fourth word at +12 supplies the size check because direct
assembly has no preceding catalogue length. Assembly space starts
cleared and unused space remains zero. The supervisor overlay order
matters. The zeroed output occupies virtual segments 238–244. The
first 16 KiB and the six following full segments make up the drive.
The unused gap never replaces the live account indexes.

[Startup controls](verify-late-output.mjs) compare the entire drive,
including unused bytes. The processor makes nine reads. The last two
load X'3300'–X'3FF7' and X'9000'–X'BFFF'. Clearing the first track on
a disposable copy causes a disc-command failure. It cannot quietly
boot the regular terminal instead.

Run `npm run verify:late-callers` after the maintenance build to repeat the next two experiments.

## Executing in both BASEFILE segments

[The separate linker trial](verify-late-crossing.mjs) relocates PACK's
scratch buffer to segment 214 and pads the code before the last module.
BCIS starts at X'210000'. The linked size is 83,504 bytes, the GLA
template starts at 76,360 and the linkage table at 81,872. A trace
limited to the second segment below the GLA observed 3,165 instructions
during #LISTSFI, IMP and R. The original entry still runs at X'200010'.
The deliberate gap tests addressing and relocation. There is no evidence
that Edinburgh aligned BCIS this way. The two-user page now runs this layout.

## Monitor evidence

The [guest trial](verify-late-frames.mjs) tests the same application
both nested and split across two object files. The [line reader](archive/newcli/line-trap.imp)
passes the block and line to Edinburgh's ITRAP. At line 7, block 1
misses and block 3 stops. Two users inspect INNER concurrently. The
[frame reader](archive/newcli/frame-control.imp) follows the saved R13
when the caller has a different GLA. INDIAGS writes a line word during
traceback, so the reader saves and restores the immediate caller's word
around PDIAG. The test deliberately calls $MONITOR before $UP. One user
resumes with RED 88 and the other with BLUE 11. Deeper mixed-module
chains have not been established.

The [8d control](verify-late-impi.mjs) with `--expression` runs
`MON_A=MON_A*8` through the original expression compiler and resumes
with GREEN 88. That test transfers one object to a separate 8d terminal.
The two-user reader still lacks the original expression compiler. No
8d code has been relabelled as a recovered 8.5 monitor.

[IMP 9/18 DTABLE](docs/imp918s.txt#L3995-L4015) excludes arrays and
selects types 1, 2 and 5. The [object test](verify-late-diags.mjs) adds
an array element and a record field and prints 15. The emitted table
names SCALAR and omits ARRVAL, RECVAL and ITEM. The [corrected block search](LATE-RESIDENT.md#why-monitor-was-silent) also lets %MONITOR print SCALAR in that example. The table inspection
checks the object directly. It does not justify synthesising type or
bounds information.

## The ERCC07 evidence

[TESTSUBSYS.DAT](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/testsubsys.dat)
contains a counted provenance stream beginning with Link version 40
(fused). Run `node verify-ercc07-origin.mjs DIRECTORY` with testsubsys.dat and takeout in that directory. [The reader](verify-ercc07-origin.mjs) checks the file digest,
then reads the tag and byte count of each field. All 22 object names
match the order in [TAKEOUT](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/takeout).
Each one has a matching source name under EMAS-A::SUBARC and an ERCC
IBMImp80 Release 4 Version 14 compiler stamp dated September 1987.
Twenty include SSOWNF3. This dates the compiler version, not the build.
The EMAS-A qualifier alone cannot identify a 4/75 executable.

[XOUT](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/xout)
gives five Director compilation pairs and an OBEY D.LINK step. Three
stems occur in the [EMAS-2 Director directory](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/director/).
B01CONN, B02DIRECT and C04XOP match. C05DIAG and B07SS are missing.
B07ARCHIVE has a different name. [A01INTRO](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/director/a01intro.imp)
explicitly describes the 2900. Neither the shared stems nor the proximity
of XOUT to TESTSUBSYS establishes a System 4 link recipe.

The reader also pairs all 22 .S, .OPTY and .L copy instructions in
TAKEOUT. S24 and S25 alone lack a recorded SSOWNF3 inclusion. OPT402L
is copied separately as LASTSS.FIXLISTING. These instructions give
useful filenames for a search. The listings themselves remain missing.

[ICOM8S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/icom8s)
uses a 1900 epoch for its time-of-day clock. Reading the four-byte
tag 6 values as seconds from that epoch puts each source before its
object. Seven object values fall on 31 July 1987, earlier than the
September compiler stamp. S05 gives the latest apparent object date,
21 April 1990. Until we have the field specification, these are
tentative readings. They cannot date the link or establish ancestry
from the 4/75 subsystem.

## Fidelity audit of the baseline path

| Boundary | Evidence and remaining intervention |
|---|---|
| Initial pack | [Factory](archive/toal78/format.mjs) assembles the seed on the host. Provisioning stages text once. The second generation imports no decks. |
| Installation | Guest IMP and ASSS build the drive. [DiscMachine](archive/toal78/disc.mjs) supplies two memory windows, persists the output at logout and combines it with the file store. These are emulator conventions. |
| IPL | [TimeShare](src/timeshare.ts#L239-L249) supplies ordered fields, the channel address and boot profile. Guest channel commands determine read destinations. The physical RDU geometry remains unknown. |
| Supervisor | [SUPERS](docs/supers.txt) contains reconstructed machine code. [SharedProgram](src/shared-program.ts#L546-L575) installs the trap gate, patches process bounds, interrupt flags and counters. Guest P2 dispatches. The host advances slices, attaches page mappings and delivers channel completions. |
| Director | [DIRS](docs/dirs.txt) supplies startup pages. [SharedProgram](src/shared-program.ts#L796-L845) still supplies service code and patches entry paths. [Index service](archive/toal78/disc-director.mjs) is assembled on the host. An exact build of DIRS does not rebuild these extensions. |
| Catalogue | Guest service calls select and connect LASTBASE. [Index geometry](archive/toal78/index78.mjs), continuation slots, page backing, permission storage and saved-file packing are local. |
| Login and terminal | [DiscMachine.login](archive/toal78/disc.mjs) constructs a Terminal, supplies demo credentials and starts the session. [StudentMachine](archive/toal78/machine.mjs) moves a template and installs the local public record. Browser workers provide input and observe execution. |
| Subsystem | The guest links the reconstructed modules with the photographed BCIS fragment. [PACK](archive/toal78/pack.imp) uses local import handling, offsets and compact linkage records. This trial retains a previously built LASTBASE. |
| Compiler and PERM | Edinburgh's surviving compiler and MINPERMS are inputs. LPUT, the recovery driver, runtime adapters, scattered file layout and PERMRTS remain local. The manager and IMPI binaries pass through unchanged. |
| Monitor | Archived ITRAP, IMPMON, UNTRAP and PDIAG execute in guest code. BREAKIN, the decimal reader, frame navigation and limited assignment parser are reconstructed. The full expression control uses a separate machine. |

This audit covers the exercised late-A boot, compiler, linker and
monitor path. Other device trials and commands outside that path have
not been audited instruction by instruction.
