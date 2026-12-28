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

## One executable in two processes

Open [the two-process experiment](https://abedegno.github.io/icl-system-4/shared475.html)
and choose **Compile and run both**. For a local build serve `docs`
and open `shared475.html`. The page starts a fresh machine on each
run. No saved browser catalogue is used.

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
| GUEST1 | 2C0010 | 020000 | 014000 | 12 |
| GUEST2 | 2C0010 | 020000 | 011000 | 12 |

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

The trial supports one public main program and two reader slots.
It resolves resident PERM and IOCP references. Sharing an arbitrary
tree of separately compiled library files, Edinburgh's permissions
and placement policy, and a file-backed private GLA remain open.
The single-login loader below retains its own USERLIB experiment.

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
