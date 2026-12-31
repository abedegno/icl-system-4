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
relocates a private copy of the GLAP. The [guest call sequence](src/call918.imp)
and [Usercode entry](src/call918.uc) save the caller’s registers and
enter IMP at its connected address in segment 44. The login keeps
its Director and the shared BASEFILE connected throughout. On return the login disconnects the
compiler through Director 170 and saves the object. RUN uses the guest
loader and a private copy of the local object in that same process.

| Login | PID | Command | Entry frame | Private GLA frame | Object bytes | RUN output |
| --- | --- | --- | --- | --- | --- | --- |
| GUEST1 | 2 | `IMP SUM,SUMO` | 020000 | 01D000 | 200 | 55 |
| GUEST2 | 3 | `IMP LETTERS,LETTERSO` | 020000 | 014000 | 208 | ABCDEF |

The [console driver](src/shared-run.ts) queues both commands before
the first compiler instruction. On one emulated CPU the logins took
125 alternating turns in compiler code. The shared file needed 72
page reads and no writes with a 16-frame pool. Frame addresses are
hexadecimal and depend on scheduling. The [test](verify-shared-compiler.mjs)
checks the original process records and job count through IMP and RUN.
It also gives one user an undeclared name. That login gets fault 16
in SS#LIST while the other can still run LETTERSO.

The [guide, pp. 50–51][stack] describes listings and library updates.
The trial defaults to SS#LIST and accepts a named third argument.
Recompilation removes the previous entry points before calling IMP.
Successful compilation inserts the new entries unless PARM(NOENTRIES)
is set. REMOVEFILE and INSERTFILE also work explicitly. The
[PARM subset](src/shared-parm.imp) covers NOENTRIES, NOLIST and MAP.
Bare PARM resets the selection. A source can occupy up to five segments.

The host mounts the public file and supplies terminal input. The
register hand-off, private PERM workspace, output buffers and segment
numbers are reconstruction choices. The Edinburgh entry sequence
remains unknown. MANAGR also uses the in-process compiler to prepare the public
objects. A short bootstrap process provides the compiler file. The
standard terminal and the older private loader retain their child jobs.

## Two live terminals and a shared BASEFILE

Choose **Start terminals** on the same page, then **Compile both**.
Enter `RUN OBJ` at each console. The same file name gives different
results because the catalogues are private. Use `E(SUM)` and
`E(LETTERS)` to enter ECCE. Type `%C` at each prompt to save.
The consoles accept independent commands. The browser passes input to
each process and yields between batches of Supervisor slices. P2 selects
the runnable process. Reloading the page discards both catalogues.

The [build](make-load475.mjs) separates the interpreter’s code and
constants from its linkage records and writable data. The bootstrap
uses the space formerly occupied by WAITIMP to connect MANAGR.BASEFILE
through Director 169 in mode 6. P1 executes the shared instructions in
segment 230. Its loader still relocates private data for every login.
The emulator supplies a separate 16-frame bank for the public basefile.
In the [console test](verify-resident475.mjs) both users entered the
interpreter through physical frame `040000`. Logging off released one
connection while the other remained open.

The [1976 guide, p. 58][limits] describes standard commands in an
always-loaded basefile. The later [2900 listing][total], lines 1829–1849,
keeps BASEFILE and T#BGLA connected. The 2900 *Program Loader Manual*,
Technical Aspects, lines 96–140, describes Director entering the
subsystem and a separate user stack, with a 252 KiB hardware limit.
That limit belongs to the later machine. I found no corresponding
4/75 startup listing. The packaging, address, frame pool and bootstrap
are local. The [1976 listing][flist] gives the 4/75 spelling SS#BGLA.
The Director creates it before the first command. Both processes enter
the same interpreter with register 13 addressing their own globals in
SS#BGLA. See the [COMREG table and Jobber comparison](COMREG475.md).

The [editor build](make-ecce.mjs) puts code and constants together and
records which complete pages the two readers can share. The last
partial page, all writable globals, and the editor port stay private.
The test observes both ECCE sessions executing through the same page
table frame, saves different files with `%C` and checks both logins
still have their original process records. This grouping of editor
modules in a common frame pool is local.

### Command recovery

R and RR register the command return as the first of eight environments.
A compiled IMP program can install another handler through `S#SIGNAL`.
The [test program](verify-activities475.mjs) follows the register save in
[March SINT](archive/impi85/impis_sint.txt#L1216). It deliberately divides
by zero, receives 104 in R2 and prints the result from its own handler.
A second login continues using its own IMPI variables throughout.

The [May 1970 Primary Subsystem manual, §9.1.2][acp] describes entries
0–3. The [September 1971 Director specification, Z3.4.1][director218]
describes all seven operations. The two guest Directors now assemble
the [same recovery code](src/signal475.ts) with different entry and
return sequences. On a trap P3 records the interrupted counter and
general registers. The Director completes the 104-byte dump, restores
R4–R15 and branches via the new R15. R1 identifies the dump in private
SS#BGLA, R2 gives the weight and R3 carries extra information.

| Entry | Operation in the resident experiment |
| --- | --- |
| 0 | Copy the twelve saved registers. Return flag 1 if all eight levels are occupied. |
| 1 | Remove one or all requested levels. The application wrapper protects the command return. |
| 2 | Deliver the weight and extra word to the latest handler. |
| 3 | Return to the outermost handler, discarding intervening levels. |
| 4 | Repeat the last weight and extra word at the next level. |
| 5 | Transfer directly to the supplied register set. |
| 6 | Query the depth, including the command return. |

The [two-login test](verify-resident475.mjs) also checks invalid addresses
and an operator interrupt while another user runs a program. The browser
sets a request byte. Guest code handles it on a clock return. The command
boundary, internal SVC 252, fresh dump on repeat and the application
wrapper are reconstruction choices. The [compiler gate](ACP475.md#interrupting-imp)
now installs its own recovery point before it enters the shared text. The original S#SIGNAL and March MDIAG remain missing.
The [Jobber comparison](COMREG475.md#where-jobber-handles-contingencies)
explains why the 2900 recovery code cannot supply the missing body.

### Terminal and file streams

The [archived R](archive/ecsc98-1980/io.imp#L812) calls STREAMS and
selects input 1 and output 1. For a program that reads an integer and
prints its successor, `R SUMO(NUM/ANSWER)` reads NUM and creates ANSWER.
With 41 in NUM the [stream test](verify-streams475.mjs) reads back 42.
`R SUMO(NUM/TT)` prints the result at the terminal. `R SUMO(.TT/.NULL)`
waits at `DATA:` and discards the result. Enter `.EOF` at that prompt to
signal end of input. The prompt and escape are local.

[IO](archive/ecsc98-1980/io.imp#L414) distinguishes virtual stream
numbers from device selections. Its [STREAMS](archive/ecsc98-1980/io.imp#L663)
splits the argument at the slash. The [guest subset](src/streams475.imp)
maps the two lists independently, with a pool of 15 numbered file
descriptors and one segment per buffer. It also accepts direct DEFINE
calls as used by SKIMP. A plus sign chains input files, as in
`R PAIRO(NUM+MORE/TT)`. The guest connects each file in order and
stages up to 65,531 bytes in total. It rejects chains containing a
terminal or null device, following [IO lines 505–520](archive/ecsc98-1980/io.imp#L505).
For output, [IO records the name after &](archive/ecsc98-1980/io.imp#L596)
in LISTDEV and [calls T on close](archive/ecsc98-1980/io.imp#L772).
This is evidence for a subsequent listing request. The guest omits
that request, simultaneous output duplication and device allocation. READ handles signed decimal integers. The guest
requests a console record through the same wait used by the editor.

The [1970 manual, pp. 9-29 and 9-30][iocp] gives the IOCP failure
weights. End of input (140), a substitute character during line
reconstruction (144), an unknown IOCP operation (148) and undefined
selection (152) can enter an IMP handler. The command handler reports
`Stream error` if the program has no handler. File creation errors
still take the command error return.

[acp]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=47
[iocp]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=54
[director218]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=73

### Archived applications

Run `node verify-applications475.mjs` after the build. One user compiles
the five original SKIMP Mk II modules. The other compiles POP2V11S
(2,210 statements, 27,680 object bytes) and the March 1978 IMPI
utilities (64 statements, 1,040 bytes). The test checks the process
records and job count. The [single terminal](docs/terminal.html?loader=475)
also has source buttons for SKIMP Mk II, POP-2 and [AI2LOGO](EDINBURGH.md#ai2logo-in-the-resident-login).

SKIMP needs external data. The [1970 diagrams][data] locate list 4
definitions relative to the linkage area and list 5 references relative
to the GLAP. The resident [PACKOBJ and UNPACK](src/program-file.ts)
use those bases, the address and length fields and the format flag.
The extra doubleword carrying the IMP 9/18 reference slot is a local
extension. The loader adds the address to the existing slot value so
array lower bounds survive. Two separately compiled test pairs import
VALUE and print 41 and 42 in their respective logins.

The [resident HANOI run](SKIMP.md#hanoi-in-a-resident-emas-a-login)
uses the guest DEFINE, SELECT INPUT and OUTPUT, SET MARGINS and CLOSE
STREAM routines. RR now passes a counted argument after the entry name.
`RR(SKIMP,HANOI,OUT)` compiles HANOI to a catalogue file. The guest
compiles an IMP 9/18 adaptation of the 1979 interpreter and the driver,
then runs them against that listing. The interpreter reports 395
instructions and prints all seven moves. With an empty argument,
`RR(SKIMP)` still reaches the original parameter check.

### IMPI and POP-2 in one login

In the late EMAS-A terminal type `IMPI`, then `WRITE(6*7,1)`. Return
with `%ENDOFPROGRAM`. This uses the [March 1978 package](IMP85.md#what-is-reconstructed).
Five members of the seven-file recovery go into #IMPIOBJ. LAYOUT and
SOAP build separately. A divide fault reaches the interpreter, which
prints `MDIAG unavailable` and accepts another statement.

The [same test](verify-activities475.mjs) reserves DECLS with
`IMPI(/DECLS)` and runs [two procedures](examples/imp8-sendto.in).
`$SENDTO DECLS` saves the procedures. After returning to the command
prompt, `IMPIP(DECLS)` reloads them. Calling TWICE changes 20 to 22.
The second login cannot see DECLS.

Choose **Load POP-2 + reconstructed dictionary**. Enter these lines.

```text
IMP POP2V11S,POP2OBJ
POP2
rev([1 2 3]) =>
.END
```

The guest compiles the archived interpreter, loads the object and
boots it with the [reconstructed POPSET11](docs/ecmi05/popset11-reconstructed.txt).
The result is `** [3 2 1]`. After a new login, use
`INSERTFILE(POP2OBJ)` if the temporary index is empty.

Both activities retain the process record, page tables, catalogue and
BASEFILE connection. The shared profile keeps SS#LIB, SS#BGLA, SS#GLA
and SS#STK below segment 152. The Supervisor relocates the activity
above them and selects its Director page in segment 153. On return it
releases the activity frames and re-enters the login through RECEIVE.
The interpreter's working storage is private to the login. The
[application test](verify-applications475.mjs) alternates the two
interpreters twice and checks the original process record.

The two virtual entry pages now use the same physical Director frame
at different times. TypeScript prepares the activity area and attaches
the console. The guest transfers the March interpreter from #IMPIOBJ
and expands MINPERM. See [activity control](ACP475.md) for the transfer
and the remaining host support. We have no
Edinburgh listing that establishes this arrangement. The standard
terminal keeps its earlier layout. EMAS 729 and the separate 1969
reconstruction do not use this installation.

[flist]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=39
[data]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=32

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

The [guide, pp. 49–50][sharing] names SS#GLA and SS#STK. In the
[trial Director](src/shared-program.ts) each login has private catalogue
entries for those files, SS#BGLA and SS#LIB. Services 162, 165, 169, 170 and 172
create, enlarge, connect, disconnect and inspect them. The two GLAs and stack use mode 3. The index reports mode 2. They expire at logout.

SS#GLA starts at segment 132 and grows from one segment to the
[twelve-segment limit][limits]. SS#STK starts at 144. The command
interpreter uses the bottom of the stack and IMP enters 8 KiB above
it. The [guide, pp. 124–125][options] specifies two
segments by default and a range of two to eight. `OPTION(STACK=4)`
records the next login’s size. `OPTION(?)` shows the active size.
Log off and back in to apply the change. The browser retains the option
alongside the catalogue. Session files beginning SS# expire at logout.

The test requests an array of 40,000 integers. The reconstructed
MINPERM [P13 check](docs/permrts.txt#L64) rejects it with two segments
and the same object runs with four. The local error return uses P6.
It covers array allocation failures. Recovery from a smashed stack remains untested.

[Pages 55–58][libraries] describe a 4,096-byte index with 238 cells,
16 appended indexes and a 16-level search limit. The
[SS#LIB implementation](src/shared-index.imp) uses 16-byte cells for
files and entries. The layout is local. I could find no 4/75 hash
listing. The algorithm and linear probe come from the later 2900
[TOTAL0115S][total], lines 7484–7490 and 7713–7756, adapted to 238 cells.

An earlier example survives in the 2900 Jobber source
[ECOMP38S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/jobber/ecomp38s.imp),
marked 28 February 1978. Lines 370–410 use the same padding string,
three-word calculation and wraparound probe when searching SSBASEDIR.
The number of cells comes from the directory. Lines 289–297 put the
address of SS#GLA in COMREG(38) and the first free byte in COMREG(44).
The 256 KiB allocation and ICL9 entries belong to the 2900. These
details support the comparison without establishing the 4/75 layout.

The [library commands](src/shared-library.imp) have 16 append slots.
The compiler sessions can create named indexes with USERLIB. The
guest stores offsets within the page so an index can move between
virtual addresses. Appended indexes are searched depth first. The
public trial uses this format for BASELIB, MATH and OTHER. It still
has windows for four public indexes and four object segments.
Cross-account two-cell names and the original overflow diagnostic
are missing. The BCI’s built-in command table is separate. The compiler and
library demonstrations use separate mounts. The [1971 Director manual, pp. 67–68][connect]
supplies the mode, duplicate connection, segment conflict and
disconnect conventions. The directory bytes and placement windows
are reconstructed. The later [editor’s FDP call](docs/neweds.txt#L871)
uses operation 7 for read-shared input at a different interface.

[options]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=128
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
| GUEST1 | 2C0010 | 020000 | 00F000 | 12 |
| GUEST2 | 2C0010 | 020000 | 009000 | 12 |

The reader count went from 0 to 1 to 2 to 1 to 0. The 248-byte file
needed one page read and no writeback. Both jobs executed while two
connections were open. In a second run the first user executed 20,000
instructions in COUNTO before the second issued R. The second user
continued executing after the first disconnected. The [verifier](verify-shared-program.mjs) checks the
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
RR(SAY)
R(TOBJ1)
```

RR prints `HELLO`. R prints `BEFORE HELLOHELLO`. TEST declares SAY as
dynamic. Its first call connects GOBJ1 and patches the reference. The
second call uses the new address directly. IMP registers SAY in SS#LIB automatically.
The browser saves this catalogue separately. Choose a named USERLIB
before compilation to keep its entries across sessions.

### Earlier private loader

The [previous terminal](https://abedegno.github.io/icl-system-4/terminal.html?loader=private)
keeps the original browser storage key and the private BCI. Its IMP and
RUN commands use child jobs. To reproduce the older example enter
`USERLIB(LIB1)` and `INSERTFILE(GOBJ1)` before RR and R.
The following notes describe that version.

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
on failure. Object files produced by the earlier private loader's PACKOBJ cannot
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
returns to the command interpreter. For MONITORSTOP and local variables
see the separate [two-account BCIS experiment](NATIVE-MONITOR.md).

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
