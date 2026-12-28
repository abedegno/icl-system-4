# Loading and unloading programs on EMAS-A

The [guest loader](src/load475.imp) can run the surviving bodies of
[IO’s R](archive/ecsc98-1980/io.imp#L812) and
[SERVB’s RR](archive/ecsc98-1980/servb.imp#L578) on the emulated 4/75.
R loads a main program by file name. RR finds an external routine by
entry name. Both call the loaded code and give the level returned by
LOAD back to UNLOAD.

The original 4/75 loader is still missing. The reconstruction runs in a
pair of paged experiments and a smaller offline test. The standard
terminal, EMAS 729, the 1969 reconstruction and the [March 1978
interpreter](IMP85.md#load) retain their existing loaders.

## Two users sharing IMP 9/18

Open [the two-user experiment](https://abedegno.github.io/icl-system-4/shared475.html)
and choose **Share the compiler**. For a local build serve `docs` and open
`shared475.html`. Each demonstration starts a fresh machine and leaves
saved browser catalogues alone.

The [December 1976 EMAS User’s Guide, p. 49][sharing] singles out
compilers as an important use of read-shared object files. A page of
code brought into store for one user can satisfy a second user’s
instruction fetch. Each user needs a private copy of the linkage and
initialised variables. The [subsystem paper, pp. 215–216][paper]
describes how the loader copies the GLAP into the GLA. Page 218
places compilers among the separate files loaded on demand.

The experiment starts with the system volume’s two-segment `#IMP918`
file. The seed is the project’s recovered IMP 9/18 build. The public
name `MANAGR.#IMP918` is local. Each login issues an IMP command and
the [guest command body](src/shared-compiler.imp) connects the same file
through Director 169 in mode 6. UNPACK reads its descriptors and PREPCODE
relocates a private copy of the GLAP. The second P2 image transfer now
supplies just four bytes, the launch address for R10. The child fetches
code from the same file pages through its own page table. The terminal
waits for the compiler report, disconnects through Director 170 and
saves its own object. RUN uses the ordinary guest BUILD path.

| Login | Command | Entry frame | Private GLA frame | Object bytes | RUN output |
| --- | --- | --- | --- | --- | --- |
| GUEST1 | `IMP SUM,SUMO` | 020000 | 015000 | 200 | 55 |
| GUEST2 | `IMP LETTERS,LETTERSO` | 020000 | 01D000 | 208 | ABCDEF |

The [console driver](src/shared-run.ts) admits both jobs before the
first compiler instruction. On one emulated processor, the jobs took
125 alternating turns in compiler code while both connections were
open. The 16-frame pool needed 67 page reads and no writes. These
counts include repeated reads after replacement. Frame addresses are
hexadecimal and depend on scheduling. The verifier checks that the
private child images contain no compiler code at the mapped address.
A second trial gives one user an undeclared name. IMP reports fault 16
and the other user still receives LETTERSO.

The parent maps the file at segment 44 and its compiler job at 28.
The two logins, child jobs, transfer plan, scratch addresses and
16-frame pool are emulator choices. The original mechanism for entering
IMP from the subsystem remains unverified. The host submits jobs and
mounts the manager’s file. The compiler uses its existing private
paged workspace. The trial accepts a single source up to five segments
and does not reproduce automatic library updates or default SS#LIST
handling described on [pp. 50–51][stack].

## Libraries, private data and release

The [library test](verify-shared-compiler.mjs) asks MANAGR to compile
four files and build three indexes using USERLIB, INSERTFILE and
APPENDLIB. The [guest loader](src/load475-shared.imp) follows the
selected index and its children depth first, then MANAGR.BASELIB.
Both users start COUNTO. Its first dynamic call loads STEP from STEPO
through BASELIB. STEP’s static reference finds ADD in ADDO through
the appended MATH index. The second call uses the patched private
call slot. Both processes print `START 12`. Selecting OTHER for just
one login changes that result to `START XX`. The other login still
starts with a fresh counter.

The test observes two readers of each of the five files, three pairs
of matching executable frames, five reads and no writes. A further
run reserves segment 44 for ALTO in one login. The same COUNTO page
then executes at segment 45 in that login and 44 in the other. UNLOAD
drops the files acquired at or above its saved level. The earlier ALTO
connection survives. Director 170 returns the original segment and
extent. Termination also releases outstanding claims and reader slots.
Unreferenced clean pages remain available for reuse or replacement.

The [guide, pp. 49–50][sharing] names the private files SS#GLA and
SS#STK. The shared R experiment backs its GLA with a private file per
login, starting with one segment and adding a second on demand.
The file is internal to the emulator and disappears at logout. The
stack still uses ordinary process storage. [Page 58][limits] describes
growth to twelve segments. The trial has space for two. It retains
UNPACK’s descriptors privately because the next file reuses the
unpacking workspace. Each file keeps its own relocated GLA and the
original public file remains unchanged.

[Pages 55–58][libraries] describe a 4,096-byte hashed index with 238
cells, up to 16 appended indexes and a 16-level search limit. No
matching 4/75 hash routine was identified. The trial reads the existing
local one-page linear index with 126 entry/file pairs and five append
slots. Its public windows allow four index segments and four object
segments. The two readers select among mounted manager indexes.
Only the manager builds them. The compiler and library demonstrations
use separate mounts. The [1971 Director manual, pp. 67–68][connect]
supplies the mode, duplicate connection, segment conflict and
disconnect conventions. The directory bytes and placement windows
are reconstructed. The later [editor’s FDP call](docs/neweds.txt#L871)
uses operation 7 for read-shared input at a different interface.

[sharing]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=53
[stack]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=54
[libraries]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=59
[limits]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=62

## One executable in two processes

Choose **Share the counter program** for the smaller trial.

MANAGR compiles COUNT with the guest IMP compiler. At logout the
[trial machine](src/shared-program.ts) flushes the process and retains
the backing segments of COUNTO from its guest directory. It registers
that one object under MANAGR.COUNTO. This mounting step is local to the
emulator. There is no second installation or compilation for GUEST2.

The [console driver](src/shared-run.ts) submits `R(COUNTO)` to both
processes before running either request. The reconstructed Supervisor
schedules them on one emulated processor. The [shared loader
adapter](src/load475-shared.imp) expands the short name to MANAGR.COUNTO
and asks Director 169 for segment 44, mode 6. The guest UNPACK reads
the linkage lists directly from that connection. The loader uses the
connected code and table addresses and copies the initial globals and
private data into the process's own general linkage area. Each archived
R calls UNLOAD. Director 170 releases only that process's connection.

[The standard subsystem paper][paper] describes the separation between
read-shared code and a private GLA. The segment and mode halfwords
follow [the earlier 4/75 Director specification][connect]. This is
evidence for the reconstruction, with no implication that the mixed
sources represent one Edinburgh release. Segment 44, the two reader
slots, selection of the manager's file and the page transfer channel
are local choices. The file uses its catalogue backing segments and
shares the [frame allocation code](src/basefile-rdu.ts) with BASEFILE.

### Evidence from a run

Both jobs increment a private counter before and after a loop. The
example prints `12` in each process. The addresses below are hexadecimal
and may change with scheduling. The code frame is read from each
active page table after the first instruction retires. The two GLA
frames are sampled together from the Supervisor frame records.

| Login | Virtual code entry | Physical code page | Physical GLA page | Output |
| --- | --- | --- | --- | --- |
| GUEST1 | 2C0010 | 020000 | 00A000 | 12 |
| GUEST2 | 2C0010 | 020000 | 01C000 | 12 |

The reader count went from 0 to 1 to 2 to 1 to 0. The 248-byte file
needed one page read and no writeback. Both jobs executed while two
connections were open. One continued executing after the other
disconnected. The [verifier](verify-shared-program.mjs) checks the
frame addresses and file bytes, rejects duplicate and wrong-mode
requests and tries a real guest store to the executable. The emulator
rejects that store and releases the failed reader. This guard is a
local protection mechanism. The original fault and diagnostic path is
still missing.

A separate 17,552-byte program exercised five file pages with four
frames. Both jobs completed after six page reads and two evictions.
The test checks the bounded console output and that no executable
page was written back.

## Try the single-login paged terminal

Open the [loader experiment](https://abedegno.github.io/icl-system-4/terminal.html?loader=475)
and choose **Run example session**. For a local build, serve the
`docs` directory and open `terminal.html?loader=475`. A fresh account
contains the IMP sources GREET and TEST. To run the example by hand,
log in as GUEST1 with password DEMO and enter

```text
IMP GREET,GOBJ1
IMP TEST,TOBJ1
USERLIB(LIB1)
INSERTFILE(GOBJ1)
RR(SAY)
R(TOBJ1)
```

RR prints `HELLO`. R prints `BEFORE HELLOHELLO`. TEST declares SAY as
dynamic. Its first call connects GOBJ1 and patches the reference. The
second call uses the new address directly. The browser stores this
catalogue and private command interpreter separately. The ordinary
RUN command still starts a child job.

### What runs in the guest

The [build](make-load475.mjs) checks the two archived source digests,
extracts R and RR verbatim and compiles them with the loader using IMP
9/18, OPT and NOTRACE. This local option choice fits the private
interpreter into the existing 180-block limit. The bootstrap linker
uses private names for the system entries. JavaScript prepares this
interpreter and supplies the initial source files. The terminal's IMP
command creates both user objects in the guest catalogue.

The single-login [catalogue adapter](src/load475-catalogue.imp) uses the existing
guest LIBRARY walk for the selected USERLIB and its appended indexes.
R opens the named object directly. RR and external references require
an indexed entry. Director 169 connects the file for reading. The
guest [UNPACK routine](src/program-file.ts) checks its linkage lists
and the adapter copies sections and records into process storage
before Director 170 disconnects it. The guest does this on demand,
including during execution. There is one connection window, so the
program runs from a private copy. Edinburgh described code remaining
connected read-shared. That distinction still matters for memory use
and simultaneous users.

The [command adapter](src/load475-command.imp) supplies a local COMREG,
saves the MINPERM resolution vectors during R and uses COMREG(36) to
return from the main program. The [output routines](src/load475-port.uc)
support PRINTSYMBOL, PRINTSTRING and PRINTTEXT. The local R and RR
command syntax accepts one name of up to eight characters. RR passes
an empty string. Full stream selection, input and monitor recovery are
missing. A missing static procedure produces a warning. Calling a
missing procedure returns an error to the command interpreter. The
adapter reports only the first warning and replaces buffered output
on failure. Object files produced by this terminal's PACKOBJ cannot
represent external data definitions or references. The offline test
covers those using the raw compiler records.

The private build uses scratch space above UNPACK's occupancy map.
The control area starts at 2457600, the private PERM at 2461696, the
GLA at 2490368 and the staged code at 2621440. Staging stops at
3145728. These addresses, the 131072-byte GLA limit and the return
gates are local choices. Commands run inside the terminal process.
Use small, trusted programs. An unhandled processor fault or an
endless loop can stop the terminal.

## Reproduce the checks

Run `npm run verify:load475` for all three experiments with Node, Python 3 and the project
dependencies installed. The [paged test](verify-load475-paged.mjs)
boots the same volume as the browser. It checks the two library
connections, main file connection, program entry, one dynamic bind
and one provider connection in that order. It checks the GLA boundary
after the archived UNLOAD call, before the adapter clears its own
entries. A competing job makes progress while the terminal incurs
page faults. No child is created for R. The test also boots a saved
catalogue, replaces GREET and recompiles GOBJ1. The unchanged TEST
object then prints `BEFORE NEWNEW`.

The [offline test](verify-load475.mjs) compiles the loader and test
programs with IMP 9/18, assembles the [first-call sequence](src/load475.uc)
and runs the resulting machine code. The host provides a resident PERM,
a register image, a tree of already connected files and the initial
calls. The guest searches for entries, copies and relocates the globals,
follows dependencies, patches calls and releases storage.

## What the callers establish

The six arguments are a counted name of up to 15 characters, a type,
a destination address and three integer variables for the level,
unsatisfied references and flag. Zero means success. The names of the
last three parameters in IO and SERVB are particularly useful because
[March SINT](archive/impi85/impis_sint.txt#L1418) reads only the flag.

| Type | Evidence | Test |
| --- | --- | --- |
| F | R loads a program and saves its stack pointer in COMREG(36). | TEST calls BUMP from a second file, reads VALUE and returns 42. R restores COMREG(36) and unloads both files. |
| E | RR places the argument at R11 + 64 and calls through R12–R14. | ECHO receives `EDINBURGH`. Its GLA is released while the caller stays loaded. |
| D | [March SINT](archive/impi85/impis_sint.txt#L6458) supplies the address of one integer. | The March wrapper obtains BUMP and VALUE. BUMP changes the integer at that address from 41 to 42. |

The offline test extracts the routine bodies verbatim. It supplies surrounding
declarations, empty stream operations, error stops and a local COMREG
map. A local P6 exit returns through the saved frame. The surviving
[MINPERMS](docs/minperms.txt) stops at TOJCL. P28 and P29 use the
original string resolution code. These tests cover the calling sequence
and loader, leaving the full command and stream environments untested.

## From the file to the first call

[Millard, Rees and Whitfield, pp. 215–216][paper] describe read-shared
code and a private copy of the general linkage area pattern (GLAP).
The loader leaves the source bytes in place. It uses the project's
staged IMP 9/18 sections and 24-byte LPUT records, so it can work
directly with compiler output. The paged adapter translates the local PACKOBJ files into that same
representation. Edinburgh's original on-disc layout remains uncertain.

LOADENTRY checks existing entries first. The test indexes model the
paper's recursive search in append order. A child of the first library
beats an entry in the second library. Here an index names files whose
exports are scanned directly. A real index associated names with files.
The supplied tree must be acyclic.

The loader publishes each file's definitions before it follows static
references. Two files can refer to each other without allocating either
twice. Once the set stops growing, the loader writes the code base, GLA
and entry address into each static procedure reference. An external
data reference receives an address plus the compiler's displacement.
Absent common data gets uninitialised space, as described in the
[EMAS Users' Guide, p. 91][guide]. A short definition, duplicate data
definition or malformed record rolls back this load. These failure
policies and the single nonzero flag are local choices.

A dynamic reference starts with its own address, an environment address
and the address of the first-call code. The register save follows
[8d SINT](archive/impis.txt#L2244). The gate leaves the argument area
intact, restores R4–R14 from the environment and invokes LOAD. The
three new words send subsequent calls straight to the provider. The
test passes 7 twice, observes 14, unloads the provider, then calls
again and observes 7 from a fresh GLA.

## Unsatisfied references

The [1970 manual, pp. 57–58][manual] describes a list in COMREG(7)
with zero address words. The later [8d CREATE DUMMY REFS][dummy]
actually follows the link at offset 0, reads a call-site address at
offset 4 and writes three words through it. [MEP](archive/impis.txt#L2445)
reads a name pointer from call-site offset 12. The experiment follows
these later instructions. It supplies one node per missing site and
returns the current list head in UNSATLIST. The six-argument callers
do not establish that final convention.

A missing initial request fails. A missing static dependency allows
the program to run until it tries the call. The test checks both paths,
then runs the original CREATE DUMMY REFS and checks its three writes
and clearing of COMREG(7). The offline test uses a stop at the missing entry. The paged test
returns to the command interpreter. Neither reproduces MONITORSTOP.

## What a load level means

The [2900 TOTAL0115S][total] lines 8432–8544 search the temporary
directory first and follow outstanding references. Lines 8972–8987
use the current GLA address as the boundary for removing files. Zero
selects the user GLA base. The 2900 has a three-argument LOAD and uses
SSCOMREG(7) as a count. Neither convention fits the surviving 4/75
callers directly.

The [1980 base object](BASEOBJECT.md) also contains S#UNLOAD at
partition address 0x1a316, diagnostic line 7989. Run
`python3 verify-unload.py` to check the following bytes using the
recovered NCODE table in the project's evidence ZIP.

| Partition address | Bytes | Decoding | Corresponding use in TOTAL0115S |
| --- | --- | --- | --- |
| 1a336 | 7a07 | LB 7 | Clear the unsatisfied count |
| 1a342 | 7a26 | LB 38 | Obtain the user GLA base |
| 1a348 | 7a2c | LB 44 | Test the current boundary |
| 1a3aa | 7a2c | LB 44 | Lower that boundary |

The sequence agrees with the later source. The operands alone cannot
identify the indexed array or establish the 4/75 representation.

Here the level is the first free address before a load. A private
40-byte record saves the previous level, file chain and COMREG heads
3 through 8. Reusing a loaded file consumes no further space.
UNLOAD restores a saved boundary, dropping that load and all later
ones. It resets retained dynamic slots that point into the released
region. Zero removes every temporary load. An unknown boundary does
nothing. The address encoding, saved record, invalidation rule and
unknown-level behaviour are hypotheses. A 4/75 listing that inspects
LDLEVEL or UNSATLIST would be a better test than another successful
call through R.

[paper]: https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=3
[guide]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=95
[manual]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=57
[dummy]: archive/impis.txt#L8993
[total]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp
[connect]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=67
