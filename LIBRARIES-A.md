# Two users of one EMAS-A library

GUEST1 compiles a command and permits GUEST2 to use it. GUEST1 appends `GUEST1.MATH`. GUEST2 indexes `GUEST1.TESTO` directly. The Director resolves the name
and connects the same disc extent in each process. The guest loader leaves
the instructions there and relocates the global area (GLA) separately for
each caller.

This is a separate late EMAS-A experiment with the student interpreter.
It combines evidence from 1976 to 1980. It makes no claim about the
library format of EMAS 729 or the 1969 design.

## Browser trial

[Open the two guest terminals](https://abedegno.github.io/icl-system-4/libraries.html)
and select **Run example** on a fresh disc. The page sends the three pairs
of records shown below. You can also type them yourself.

| GUEST1 | GUEST2 |
|---|---|
| `USERLIB(LOCAL)` | `USERLIB(LOCAL)` |
| `APPENDLIB(GUEST1.MATH)` | `INSERTFILE(GUEST1.TESTO)` |
| `MYTEST(A)` | `MYTEST(B)` |

The guest chooses the first available connection. GUEST1 uses segment 222
for MATH and 223 for TESTO. GUEST2 needs only segment 222 for TESTO.
Chrome showed X'DF0000' and X'DE0000' mapping the same code frame at
X'21000'. Each counter reached 10000. The [test](verify-bcis-sharing.mjs)
first runs both users through MATH, then changes only GUEST2's index
and verifies relocation, private GLAs and unchanged object bytes.

**Send** resumes just that terminal. **Send both** queues both records
before the next slice. One [browser worker](archive/newcli/library-worker.mjs)
runs one 4/75 and its guest run queue. The keyboard controls and physical
address display are modern instrumentation. The display checks the same
backing page and physical frame in both instruction traces, then reads both
private frame records at the same instant. Addresses can vary between runs.

Type `QUIT` on both terminals to save the disc. Reopen it with **Open disc**
and select `USERLIB(LOCAL)` in both sessions. The saved indexes retain the two different routes to MYTEST. All processing stays in the browser. The supplied
disc is embedded in the page and opening a local copy works offline.

Run `npm run build:bcis-sharing` to rebuild and verify the guest disc and
package the standalone page. With an existing verified disc, run
`node library-browser.mjs` to update the browser code alone.
With Chrome and the optional `playwright-core` package installed, run
`node verify-library-browser.mjs` to test the page offline. Pass a page
URL as the first argument to test a deployment.

## Local keyboard switch

From the project root, run `npm run verify:bcis-sharing`. The rebuild takes
several minutes. It leaves the disc with GUEST1's compiled command in
`build/toal78/libraries.disc`. Run `node library-terminal.mjs` to log both
users into one machine. Prefix each line with the terminal number and
a space. The switch strips this prefix before the guest reads the line.

```text
2 LIBANAL(GUEST1.MATH)
1 USERLIB(LOCAL)
2 USERLIB(LOCAL)
1 APPENDLIB(GUEST1.MATH)
2 APPENDLIB(GUEST1.MATH)
1 MYTEST(A)
2 MYTEST(B)
2 REMOVELIB(GUEST1.MATH)
2 INSERTFILE(GUEST1.TESTO)
2 LIBANAL
2 MYTEST(C)
1 QUIT
2 QUIT
```

To start two commands together, put both numbered records on one line
with a literal tab between them. For example, in a shell run

```sh
printf '1 USERLIB(LOCAL)\t2 USERLIB(LOCAL)\n1 APPENDLIB(GUEST1.MATH)\t2 APPENDLIB(GUEST1.MATH)\n1 MYTEST(A)\t2 MYTEST(B)\n1 QUIT\t2 QUIT\n' | node library-terminal.mjs
```

The keyboard switch works on a temporary copy by default. To save a new
disc give it two paths, for example
`node library-terminal.mjs build/toal78/libraries.disc build/toal78/next.disc`.
Both users must quit. An existing output file is never overwritten.
Use the new path as the first argument on the next run.

## What survived

The [1976 Users’ Guide, printed pages 55–59][guide] gives a 4,096-byte
index, 238 hash cells, two cells per foreign file and room for 16 appended
indexes. The search follows each appended index and its descendants before
moving to the next sibling. The 16-level recursion limit is a separate
constraint. The [permission examples on printed pages 38–39][rights]
give the shared-read bit as 8 and the default as RS.

The useful reader is in [ECSC98.PUBSYSL][pub], SERVAS statement numbers
213–261. It is a **local routine inside L**. The listing bears the date
4 March 1980 and the archive identification is [ARCH4/75][ident].
It shows how to read several fields even though the writer is missing.

| Bytes | Evidence in SERVAS |
|---|---|
| 0–3 | The reader subtracts 288 from the end offset and divides by 16 to find the number of cells. |
| 24–27 | The end offset of the append list. The first name starts at 32. |
| 32–287 | Counted names at 16-byte intervals, in search order. |
| 288–4095 | Each LRF record contains a flag byte, a counted name of up to eight characters, then three short integers FL, CL and HL. |
| Flag F | Local file name. |
| Flag S | File component of a foreign name. The next cell contains the owner. |

The 1977 [SERVS source][servs] also calls PERMITLIB with CANCEL or a
hexadecimal permission. The guide says that a permission applies to the
index, existing objects owned by the same user and later insertions.
Our [guest commands][tools] implement these cases for the two-account
pack. LIBANAL prints entries and append order to the terminal. The
guide's optional output file, wildcard user groups and separate LOADLIB
and MODLIB selections seen in 1980 are outside this experiment.

## Login options and case

On a fresh disc try these commands as GUEST1.

```
IMP(MYLIST,MINE)
LIST(HELLO)
OPTION(NOBRACKETS,FULLSEARCH)
OPTION(?)
```

LIST prints the HELLO source. OPTION reports BRACKETS and QUICKSEARCH,
the choices in effect at login. Quit both terminals, save and reopen
the disc. Enter `LIST HELLO`. Your replacement prints `USER LIST HELLO`.
Use `OPTION BRACKETS,QUICKSEARCH` to restore both defaults for the
next login. GUEST2 keeps its own settings. The interpreter's `$B`,
`$NB`, `$FULL` and `$QUICK` affect only the current session.

[Chapter 10](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=62)
gives QUICKSEARCH as the default for commands read by the interpreter.
The resident shortcut covers USERLIB, PARM, LIST, IMP, LINK and RUN in
this build. Other commands use the loader. To test a personal override,
use LIST as above. The guide gives no reason to extend the shortcut to
procedure calls from a running program.

[Graham's comments](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8242757559)
and [follow-up](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8245564459)
prompted this trial. [Chapter 21 of the Users' Guide](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=128)
gives the next-login rule. [BCIS](archive/toal78/bcis.imp#L156-L160)
samples OPT(18) and OPT(22) at startup. The build replaces the stub in its working
copy with [a guest reader](archive/newcli/readopt.imp). [OPTION](archive/newcli/option.imp)
is an ordinary IMP command in TOOLS. Its 16-byte SS#OPT record, OPT1 tag,
bit assignment and query display are local choices. The recovered
[2900 default OPTIONFILE](SUBSYSTEM-BINARIES.md) comes from a later
system. The 4/75 record layout is still unknown. Only the four keywords
above are implemented. The guest validates the complete request before
writing. Older saved discs retain their own commands and BASEFILE.

* The terminal login wrapper folds the account name and compares the
  demonstration password literally. The browser supplies fixed accounts.
* The [1976 guide, printed page 25](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=29)
  gives the TCP an upper-case default. The browser uses [that input
  convention](archive/toal78/tcp78.mjs) independently at each terminal.
  Select Lower mode to preserve case, including quoted source strings.
  In the shared example, try `mytest(Mix)` in Upper mode and
  `MYTEST(Mix)` in Lower mode. The outputs start with MIX and Mix.
  The selectors are modern controls. The direct record tests bypass the TCP.
* With case preserved, BCIS starts with SHIFT=1. `ECHO(Mix)` preserves the argument and
  `echo(Mix)` fails command lookup. After `$SHIFT`, `echo(Mix)` prints
  `[MIX]`. `$NOSHIFT` restores the starting behaviour.
* File lookup compares the resulting name literally. A source saved as
  `MiXeD` cannot be listed as `MIXED`. The OPTION routine folds its own
  keywords. No global conversion is applied to source records.

## Did a dot mean RUN?

[Graham recalls this shortcut in some interpreters](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8245564459).
[IMP 9/18](docs/imp918s.txt#L295) confirms his recollection of S#GO.
The [4/75 R listing][pub] at statements 747–772 loads by file with type
F, selects streams, saves COMREG(36) and enters through R12–R14.
The [photographed BCIS](archive/toal78/bcis.imp#L278-L292) sends a dot
to DOTCO and explicitly rejects an unrecognised name. The surviving
[later CLIS](archive/newcli/GT_NEWCLI_CLIS.txt#L41-L50) calls CALL COMM.
Neither supplies the missing DOTCO body. The two-terminal build keeps
`R(PROG)` and `RUN(PROG)`. The test checks `.PROG` under both search
modes and exercises the experimental alias `.DEF(PROG,R)` with
`.PROG(PROG)`. An implicit RUN fallback remains unverified.

## Compilation and missing procedures

Run `npm run verify:bcis-behaviour` to exercise the packaged disc. The
[trial](verify-bcis-behaviour.mjs) uses NEW, IMP, LIBANAL and R at the
guest prompt. The existing SRC1 calls INDEX475 and PUTINDEX before
CALL918 and inserts exports after a successful save. Replacing TESTER
with a main program removes MYTEST. A deliberately faulty replacement
also leaves the old entry absent. The [1972 filename rule](archive/subsystem72/README.md)
is confined to the separate 1972 trial.

| Missing NOWHERE declaration | Call reached | Observed result |
|---|---|---|
| DYNAMIC | No | Prints DONE and returns to BCIS |
| EXTERNAL | No | Reports an unsatisfied reference, prints DONE and returns |
| EXTERNAL | Yes | Warns during loading, reports an illegal call and traces the stack |
| DYNAMIC | Yes | Reports an illegal call on first use and traces the stack |

The [guest invocation routine](archive/newcli/invoke.imp) preserves the
application stack until [Edinburgh’s PDIAGS](NATIVE-MONITOR.md) has had
a chance to print the frames. Both R through LOADCO and the direct RUN
route return to the command loop. Try **Trace a missing IMP routine**
on the two-terminal page. Use a fresh disc for the new command and
monitor objects.

The test compiles the missing NOWHERE routine in the same login. The
unchanged caller now prints HERE and DONE. Removing the provider from
the library makes the next run fail again. This checks that a binding
cannot survive the command that owned it.

The [manual and the later 2900 object](SUBSYSTEM-BINARIES.md#what-follows-a-failed-call)
distinguish load-time warnings from run-time failure. The documented
EXTERNAL diagnostic is also used here for DYNAMIC as a reconstruction.
The guest runs the December 1974 PDIAG and INDIAGS routines. The
connection from the missing-call gate is local. Compile with
`PARM(NODIAG)` for a command-level error without a stack trace. Use
`PARM` to reset the compiler options.

## FLIST and shared memory

The guest compiles [FLIST](archive/newcli/flist.imp) into FLOBJ during
disc preparation. Try `FLIST`, `FLIST(,V)` or `FLIST(FLFILE)`. The last
command creates a character file. Repeating it refuses to overwrite that
file. Read it with `LIST(FLFILE)`.

The command obtains filenames from Director 173 and excludes SS# names.
It adapts [Edinburgh's later FLSORT](SUBSYSTEM-BINARIES.md#flist-and-its-successor)
to sort pointers to directory entries. The seven-column layout is local.
CHERISH flags, ALL statistics and printer routing require further work.
Unsupported output devices and options are rejected.

The [pressure test](COMMAND-PRESSURE.md) compiles a second copy into a
shared library. Four alternating calls used one physical page with one
initial read. Compilation evicted that page. The first subsequent call
retrieved it and the other user reused it. The test measures the local
frame allocator. Edinburgh also tracked pages in transit and working sets
across core, drum and disc.

## Checking the hash

The [1976 guide, printed page 55][guide] specifies hashing and the
capacity. SERVAS enumerates the cells without following CL or HL.
[ECSC04.HASHS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/hashs.txt)
uses 171 instruction mnemonics and 64 buckets. It describes a different
table. I found the padding string in two 2900 listings, TOTAL0115S and
[TOTAL0302LS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0302ls.imp).
That establishes a later implementation only.

[The collision test](verify-library-hash.mjs) independently computes the
trial hash from the first three big-endian words of the padded counted
string. ITEM31, ITEM1508 and ITEM1518 all start at cell 237, counting
from zero. The guest wraps the second entry to cell zero, removes the
first file, finds the second after a cold mount and reuses cell 237.
These checks establish what this guest writes. They cannot authenticate
the original hash.

[scan-library-pages.py](scan-library-pages.py) looks for a 4096-byte
end offset, a plausible append boundary and counted F or S names.
A scan of the cached ARCH4/75 directories, four RX02 images in two
representations, the 2900 boot tape and the two GT objects found no
candidate in 242 files. A reassembled MATH page returned TESTO at cell
zero. Split headers, empty tables, transformed records and non-ASCII
names can escape this scan.

## Reconstruction choices

* [The index code][cells] uses the later [TOTAL0115S][total] hash at
  lines 7484–7490 with a modulus of 238. Linear probing, deleted cells,
  E and U flags, a one-based file cell number in FL and unused CL and
  HL are local choices. The original hash and link chains remain unknown.
  The local LH75 marker and bytes 8–23 for inherited public and named
  grants are private to this trial. The older browser trial has different
  cells. The formatter rebuilds its indexes from source.
* [The build][build] compiles MOD1, MOD4, MOD6 and BCIS and links a 65,496-byte
  BASEFILE. USERLIB stays resident. The guest compiles LIBSRC into LIBOBJ
  and indexes it in TOOLS. APPENDLIB, REMOVELIB, INSERTFILE, REMOVEFILE,
  PERMITLIB, MODIFY and LIBANAL reach it through the ordinary loader. The TOOLS
  fallback is experimental. These are reconstructed commands. No original
  TOOLS library or Edinburgh installation procedure is implied.
* [P2 Usercode][channel] checks the account index and the shared-read bit,
  counts connections and releases them by extent. The local call marker,
  seven retained windows at segments 222–228 and one temporary window at
  229 are emulator conventions. Private reads alone do not permit these
  shared connections. Only qualified names use this path. This limits the
  number of foreign files retained during one search. Public files must
  fit in one segment.
* The [disc adapter][disc] reassembles each cold extent's eight-byte prefix
  and body before login. Both processes fault pages from that generation.
  Grants affect subsequent connections immediately. Publishing changed
  **contents** requires logout and a new cold mount. Concurrent replacement
  of connected files, write locks and recovery of abandoned reader counts
  on abnormal process exits are unverified. This trial does not implement
  a general multi-user writable store.

## How to tell whether the users really share code

The [test][test] queues both terminal records before the next processor
slice. It observes the two Director reader counts, samples the active page
tables while both users execute [the counting loop][count] and checks both
private frame records at one scheduling boundary. The code frame must
equal the frame cached for TESTO's actual extent. Each user prints 10000.
The test also checks that no shared frame was written and that the reader
counts return to zero.

The same sessions compile HELLO and MYLIST concurrently through #IMP918.
The test exercises denied connections, duplicate insertion, permission
withdrawal and restoration. After logout it independently reads the S cell
and its neighbour and the append-list end from saved sectors. A second
cold machine then invokes MYTEST through the saved foreign entry.

[guide]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=59
[rights]: https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=42
[pub]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/pubsysl
[ident]: IMPI85-LIBRARY.md#what-pubsysl-contains
[servs]: archive/ecsc03-1977/servs.imp#L446-L447
[total]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp
[tools]: archive/newcli/tools.imp
[cells]: archive/newcli/index80.imp
[build]: archive/newcli/build-share.mjs
[channel]: archive/toal78/library-channel.mjs
[disc]: archive/toal78/disc.mjs
[test]: verify-bcis-sharing.mjs
[count]: archive/newcli/count.imp

## Command files and resident code

On the [two-terminal page](docs/libraries.html), try these lines in a fresh session.

```
NEW(JOB)
ECHO(FIRST)
MODIFY(PROBEO,COPYO)
CLOSE
ECHO(LAST)
.END
OBEYFILE(JOB)
```

BCIS dispatches ECHO and MODIFY. The latter reads CLOSE from JOB in
response to its Operation prompt. Expect [FIRST], Linked COPYO and [LAST].
The guest handles every record, including the return to terminal input.

The [December 1976 guide, printed page 124](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=128)
allows commands and data in the same file, four levels of nesting and
output redirection at the outer level. ELOGOS30 also declares
[OBEYFILE with a string parameter](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/elogos30.txt).
Our [guest implementation](archive/newcli/obey.imp) supports local
text files with lines up to 135 bytes. It ignores nested output arguments
and accepts a new local output file or .TT at the outer level. Try
`OBEYFILE(JOB,REPORT)` followed by `LIST(REPORT)`. The guest reserves
output stream 15 and saves through FLUSH475 on return. The existing file
check takes place at close. A failed save leaves the previous file intact,
but commands in the batch may already have run. A missing input file
discards the pending output and abandons the stack. A missing command
reports its error and the next record runs. The local file-service reply
area starts at 14336, after the directory records. This keeps the compiler's
SS#LIST save acknowledgement out of pending terminal output.

The guest reads a record at each WAIT475, releasing
segment 33 before dispatch. It cannot reproduce a synchronous subroutine
call that must finish the whole file before returning to an IMP caller. In the
[regression test](verify-late-session.mjs) the calling program prints
RETURN before the queued file prints [NEST].

[Graham's account](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8191433265)
identifies dot aliases and dollar commands as student extensions.
The command file test combines the existing experimental .DEF and $DEF
with OBEYFILE. The later [NEWCLI](archive/newcli/GT_NEWCLI_BCI.txt#L154-L159)
translates @file to .OBEY. The [2900 subsystem][total] distinguishes
FSTARTFILE and BSTARTFILE. I found no equivalent login-file rule in the
photographed BCIS startup or the guide's OPTION list. Login continues
to read the saved options and prompt for a command. No user file runs
implicitly.

See [rebuilding the late subsystem](LATE-SYSGEN.md) for the cold boot,
PERM search and transfer of a program file to the 8d debugger.

### What stays resident

The [test](verify-late-session.mjs) follows TOALBASE's extent in the
Director index and reads the linked procedure chain. In this build
the code starts at byte 16, the GLA pattern at 58,408 and the linkage
table at 63,896. The end offset is 65,496, leaving 40 bytes in one
segment. The local catalogue prefix consumes eight of those bytes. The previous build left 392. These offsets describe our pack.

| Resident name | Entry offset from code start | Role |
|---|---:|---|
| OBEYFILE | 26,696 | Push a private input cursor |
| WAIT475 | 27,812 | Obtain a file record or wait for the terminal |
| USERLIB | 36,212 | Select an index |
| COMB475 | 38,704 | Call JOINO for LINK and MODIFY |
| LINK475 | 39,316 | Process the link recipe |
| LOGIN475 | 40,856 | Establish process bindings |

The [builder](archive/newcli/build-share.mjs) omits the unused local
RR wrapper and moves the MODIFY dialogue into LIBOBJ. WAIT475 and COMB475
are service bindings. LINK remains available during the initial build.
The two users retain separate cursor stacks in their private data.
This division tests [Graham's description of command loading](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8245564459).
An Edinburgh BASEFILE link map would let us check the actual division.

For the other new example, open **Inspect a suspended IMP program** on
the page. See [native diagnostics](NATIVE-MONITOR.md#inspecting-a-suspended-program)
for the limits of WATCH and the evidence for the PERM entries.
