# Edinburgh IMP Interpreter versions 8d and 8e

Peter S. Robertson's [user guide](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impidoc.txt) describes an interactive IMP compiler on the ICL 4/75. Enter a declaration and the name remains available. Enter a statement and the interpreter compiles it into System 4 instructions and executes them. Start a loop and it holds the body until you type `%REPEAT`.

The default system uses 8d. For [saving procedures with `$SENDTO`](#saving-procedures-with-sendto), use the [separate 8e terminal](docs/terminal.html?imp=8e).

## Run a session

In the [reconstructed terminal](docs/terminal.html), log in as `GUEST1` with password `DEMO` and enter `IMPI` or `IMPI()`. Use uppercase IMP. After `#CLOSE`, try `FILES` at the restored command prompt. An older saved system volume can lack the command. Check `HELP` before starting.

For a standalone session from the project directory, run `npm run imp8` with Node.js 22. The first prompt includes the interpreter's own `%BEGIN`. Type the following lines in uppercase, using single quotes for strings.

```text
%INTEGER I
%CYCLE I=1,1,4
WRITE(I**2,2)
%REPEAT
NEWLINE
%ENDOFPROGRAM
```

The numbered prompts appear while the interpreter collects the loop. On `%REPEAT` it prints `  1  4  9 16`. The command finishes with `#CLOSE`.

To try arrays and two loops, run `node imp8.mjs < examples/imp8.in`. The terminal bell and initial blank line come from IMPI. In batch mode the driver omits prompts. End the input explicitly with `%ENDOFPROGRAM`.

```text
   IMP Interpreter Version 8d

SQUARES  1  4  9
#CLOSE
```

## Change a suspended program with MON

Start `IMPI` in the default 8d terminal on a fresh system volume. The volume includes [FRED](examples/imp8-mon.imp), a new example compiled separately from the interpreter. It sets X to 17, adds one on line 5 and prints X. Enter these lines at the interpreter prompt.

```text
%EXTERNALROUTINESPEC FRED
$TRAP 5
FRED
WRITE(MON_X,3)
NEWLINE
MON_X=42
$MONITOR
$RESUME
$IGNORE
FRED
%ENDOFPROGRAM
```

The break comes **before** line 5. The first read gives 17. After the assignment, `$MONITOR` reports the suspended routine and its local value.

```text
ENTERED FROM LINE 5 OF RT/FN/MAP FRED STARTING AT LINE 1
X = 42
```

The following `NO LOCAL VARIABLES` refers to the interpreter's basic level. On `$RESUME`, FRED adds one to the edited X and prints **43**. After `$IGNORE` removes the trap, the next call prints **18**. The optional second argument in `$TRAP 5,1` restricts the break to a block starting at line 1.

Run the same session locally or supply a different external routine as the first argument.

```sh
node imp8.mjs < examples/imp8-mon.in
node imp8.mjs examples/imp8-frames.imp < examples/imp8-frames.in
```

In the [second example](examples/imp8-frames.imp), INNER stops on line 7 with B equal to 'BLUE'. [The commands](examples/imp8-frames.in) use `$UP` to select OUTER and change A from 11 to 88. After `$DOWN` selects INNER again, they change B to 'GREEN'. The two resumed routines print `GREEN 88` between them.

### Compile and debug a saved routine

In the [8d terminal](docs/terminal.html), enter `NEW FRAMES`, paste [this IMP source](examples/imp8-frames.imp) into the editor and choose **Save source**. Keep its line breaks. Use unused names for FRAMES and FRAMEO. Then enter each of these lines separately.

```text
IMP(FRAMES,FRAMEO,MON)
IMPI(,FRAMEO)
%EXTERNALROUTINESPEC OUTER
$TRAP 7
OUTER
PRINTSTRING(MON_B)
NEWLINE
$UP
WRITE(MON_A,1)
NEWLINE
MON_A=88
$DOWN
MON_B='GREEN'
$MONITOR
$RESUME
%ENDOFPROGRAM
```

The compiler saves FRAMEO in your catalogue. You can log in again and start at `IMPI(,FRAMEO)`. The empty first argument selects the usual interpreter size. Use `IMPI(1,FRAMEO)` to request the larger size associated with `IMPI(1)`. OUTER is the entry name declared in the source. Renaming FRAMEO leaves that entry name intact.

The original [guide](archive/impis.txt#L14723) asks for a diagnostic compilation and a pair of %CONTROL statements around the lines to be trapped. The third operand `MON` on IMP and the object operand on IMPI are local extensions. The [guest BCI](src/bci.ts) selects the option and [PREPCODE](src/compiler-port.ts) sets COMREG(27) to X'800038' for that compilation. Ordinary two-argument compilations retain their previous settings.

### Call a routine in another catalogue file

In the default 8d terminal, use `NEW ADD` to save [PLUS](examples/imp8-plus.imp) and `NEW CALL` to save [DOIT](examples/imp8-caller.imp). Keep the line breaks in PLUS. Enter these commands separately.

```text
IMP(ADD,ADDO,MON)
IMP(CALL,CALLO,MON)
USERLIB(TOOLS)
INSERTFILE(ADDO)
USERLIB(MYLIB)
INSERTFILE(CALLO)
APPENDLIB(TOOLS)
IMPI
%EXTERNALROUTINESPEC DOIT
$TRAP 5
DOIT
$MONITOR
MON_N=90
$IGNORE
$RESUME
DOIT
%ENDOFPROGRAM
```

DOIT calls PLUS twice with 30 and 60. PLUS adds an invocation count held in an OWN integer. The first call stops in PLUS with N equal to 30 and COUNT equal to 1. The monitor also identifies DOIT at line 3. Changing N to 90 gives **91 62** on resume. A second DOIT prints **33 64**. The count survives all four calls. The caller refers only to PLUS, so renaming ADDO leaves the example working.

To compare static binding, replace `%DYNAMICROUTINESPEC` with `%EXTERNALROUTINESPEC` in CALL and recompile just that file. PLUS then loads when SINTS processes the specification of DOIT. The same example works without the MON option if you omit the breakpoint and monitor commands. Cross-file `$UP` currently reports `break: ? ( 0 ) line 0` in both variants. `$DOWN` returns to PLUS. The archived source has been left intact.

After a reload, select `USERLIB(MYLIB)` again and start at `IMPI`. The catalogue saves both indexes and the link between them. The choice of head lasts for one login. Try `REMOVELIB(TOOLS)` and repeat the call. DOIT still loads, but the first call to PLUS fails. Restore the link with `APPENDLIB(TOOLS)`. The same library selection governs [ordinary commands and RUN](EMAS.md#managrbaselib-and-command-replacement). The 8e interpreter experiment has separate resident tables.

#### Evidence for the commands

[The Standard EMAS Subsystem, p. 216](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=4) describes one page per index. The loader searches the current index, then each appended subtree in order, before MANAGR.BASELIB. [Appendix 2](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=7) gives the four command descriptions. An [Edinburgh housekeeping listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/enter.txt) shows the commands in use. Lines 327–352 select a library, copy objects, insert them and return to ENTERLIB. The archive labels that copy 2900. It corroborates the command sequence. It gives no System 4 byte offsets.

#### What the Edinburgh code does

[IMP 9/18, GXREF and CXREF](docs/imp918s.txt#L4057) emit LPUT kind 12 for static routine references and 13 for dynamic references. Both reserve sixteen bytes in the global linkage area (GLA). [Millard, Rees and Whitfield, pp. 215–216](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=3) describe lists 2 and 3. [Appendix 1](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=6) identifies R11 as the free stack pointer, R12–R14 as the code base, GLA and entry address, and R15 as the return link.

1. [SINTS initialisation](archive/impis.txt#L2244) saves R4–R14 and records the addresses of DYNAMIC LOAD and MEP. [The external declaration](archive/impis.txt#L3535) supplies that environment and entry to FDP 28, type E.
2. For PLUS the guest loader puts the reference's own address, the supplied environment and DYNAMIC LOAD in the first three words. Word four points to the counted name. The [archived handler](archive/impis.txt#L2462) saves the stack and return link, reads the name through word four and calls FDP 28 again.
3. **SINTS itself writes the three replacement words.** It reloads the saved stack and branches to PLUS. The [tests](imp8-tests.mjs) observe the handler once and PLUS four times. On this build the initial triple is X'05E06C', X'050860', X'200BEE'. It becomes X'340000', X'04E000', X'340000'. The name pointer survives. These addresses belong to the emulator build.
4. A missing dynamic routine prints `dynamic loading of PLUS fails`. A missing static routine goes through [CREATE DUMMY REFS](archive/impis.txt#L8993) and [MEP](archive/impis.txt#L2445) and prints `invalid call on PLUS` when called. Both paths deliberately execute a zero halfword. The processor delivers weight 88 and [SINTS recognises SPECIAL INT](archive/impis.txt#L2373). The interpreter accepts another command.

#### Which parts are reconstructed

The [guest IMP file commands](src/file-commands.ts) create or select the head with USERLIB. INSERTFILE records published entries and their object filename. Reinserting a file replaces its associations. A conflicting entry in the same index leaves the saved page unchanged. APPENDLIB and REMOVELIB change the list of children. Neither deletes files.

The physical format is a reconstruction. Each 4,096-byte page holds the length, the local signature `L475`, then entry and child counts at offsets 8 and 12. Up to five counted child names start at 16. From offset 64 each 32-byte slot contains counted entry and file names at offsets 0 and 12. At 8d IMPI startup and before ordinary command dispatch the guest walks up to 16 levels, skips revisited pages and keeps the first association for each name in a working index of up to 126 names. Resident routines stand in for the base library. The original IMPILIB layout and Edinburgh FDP implementation remain missing.

Two local conveniences are `USERLIB()` to clear the selection and `IMPI(,OBJ)` to search OBJ first. With no selected library, that explicit object form also searches catalogue export records in directory order. Plain IMPI without a selected library uses the packaged routines.

The [evidence for IMPI running inside the login process](IMPI-PROCESS.md) includes the system manual, the subsystem designers' description and the original call to RUN. The [IMP loader](src/impi-load.ts) copies the working index from a read-only mapping at X'500000' to X'380004'. When FDP 28 needs a new file the loader asks Director to connect it in mode 6 at segment 81. It reads the linkage lists, stages the sections and disconnects. [LIBCALL and LIBBACK](src/impi-runtime.ts) switch between the caller and loader. The activity keeps the login’s process number and P2 slot throughout.

The [reload test](imp8-tests.mjs) observes CALLO opening at the declaration and ADDO on the first DOIT, with stream 9 open throughout. The same test exercises a deleted object whose name remains in the library.

Local limits are 512 KiB for the working index, length word and fetched objects together, 25 loaded user units, 8 KiB of globals per unit and 256 KiB of code and shared tables across units after the first. The first unit has its own 128 KiB code slot. PACKOBJ cannot store external data records of kinds 14 and 15. Use RUN for main programs. Use the current packaged system if an older saved BCI or loader predates these extensions.

### What survives

The [interpreter guide](archive/impis.txt#L14723) specifies scalar access and the two %CONTROL statements in FRED. The build uses IMPS 9/18 with a locally chosen option word of `0x800038` to retain line numbers and diagnostics. [SETLINE](docs/imp918s.txt#L7801) generates the call to [S#IMPMON](archive/impis.txt#L12767). On a match, that routine saves the frame and returns control to SINTS. [SET UP MONITOR](archive/impis.txt#L8227) selects the frame, and [the original command handlers](archive/impis.txt#L8527) move between frames and restore the saved registers. The archived [PDIAG](archive/impis.txt#L10690) and [INDIAGS](archive/impis.txt#L10920) print the stack for `$MONITOR`. These sources run unchanged. The separate 8e listing lacks this suspension path.

The [reconstructed runtime](src/impi-runtime.ts) resolves resident procedures for FDP 28 E and implements the part of FINDEP used by [PDIAG's ENTER](archive/impis.txt#L10862). Both search counted names in the guest loader's routine table. FINDEP returns a pointer four bytes before the three descriptor words that ENTER copies. There is no library fetch on a miss. The standalone launcher packs one small external module alongside the seven archived units. Its sections, header and link records must fit in the remaining 1,020 bytes of the local container. The browser volume already contains FRED. Older saved volumes may lack it.

## Source and assembly

The [preserved IMPIS file](archive/impis.txt) is a byte copy of the [Edinburgh archive on Graham Toal's mirror](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis.txt). It contains control characters and embedded NULs. The [manifest](impi-members.tsv) records offsets, lengths and SHA-256 digests checked against all twelve [separate files](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis-unpacked/). The launcher checks the archive and each member before building. No source rewriting is needed.

The assembler checks its supported mnemonics against [Edinburgh's ASSS](docs/asss.txt). It accepts the complete [INTPERMS listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis-unpacked/intperms.txt), including the origin gaps, doubleword literal and external references. There are 382 instructions and 34 branch vectors. The first four words give byte offsets from IMP.

| Header word | Value | Meaning |
|---|---:|---|
| PEND | 1,696 | Length of the loadable file |
| P0 | 16 | Start of the branch table |
| PERMGLA | 1,544 | Start of PERM's global area |
| LOADDATA | 1,632 | Load information |

The listing continues to offset 1,812. The final 116 bytes describe the user's global area. Loading them as part of the PERM file would contradict its header. The loader reads the entry name S#I8PERM and follows the reference list to S#I8IOCP and S#I8DIAG. The regression hash in [the tests](imp8-tests.mjs) identifies our assembly. No contemporary executable was available for comparison.

## What executes

The project's self-compiled IMP 9/18 runs at system volume build time or on each standalone launch. The [guest loader](src/impi-load.ts) links the following seven archived modules for 8d. In 8e the separate SINTS replaces the first row and a [reconstructed guest module](#the-guest-system-routines) supplies four system interfaces. The build also adapts the [monitor depth in I8INIT](#local-variables-in-8e).

| Source | Statements reported by IMP | Code bytes | Role |
|---|---:|---:|---|
| SINTS | 6,696 | 68,312 | Interactive compiler and execution loop |
| INTSYSS | 582 | 6,144 | IMPI command, setup, file requests and runtime I/O |
| INTEXTS | 329 | 2,720 | External routines and monitor support |
| NEWEDS | 810 | 6,664 | Editor routines |
| PDIAGS | 325 | 3,504 | Diagnostic routines |
| VAGRENS | 124 | 2,048 | VAGRANCY trace analysis |
| UTILITS | 135 | 2,672 | FAULTS and PAGE |

With no argument the launcher enters IMPI with an empty parameter. Its RUN request transfers control to SINTS. IIGEN queries II#CODE, receives the missing-file flag, requests 40 pages and connects three segments. SINTS creates the user's global area, registers the runtime, compiles the implicit block and requests input. On exit control returns to the original command for cleanup.

MINPERM supports the outer IMP modules. INTPERMS supports the instructions generated at the prompt. They have different entry tables. Their global areas must also remain separate from the interpreter's own data. For example, SINTS writes a stop vector through the pointer at offset 96 in its global area. Pointing that at the caller's globals overwrites the minus-one mask used in address calculations.

The [squares example](examples/imp8.in) executed 200 instructions in the II#CODE work area and 229 in INTPERMS. It visited P0, P1, P10, P11, P18, P23 and P27. These counts are from the emulated program counter. The host supplies input bytes and collects output. SINTS parses the statements, produces machine code and drives execution.

## How the terminal reaches IMPI

The preserved [INTSYSS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impis-unpacked/intsyss.txt) defines the external routine IMPI with a one-character parameter. IMPI sets INTSIZE for digits 1 through 9. SINTS adds 24 pages and IIGEN rounds the requested pages up to whole segments. For example, `IMPI(1)` requests 56 pages and `IMPI(9)` requests 184. The guest code makes those decisions.

1. The reconstructed [BCI](src/bci.ts) sends the name and argument through the existing external command path. [Director](src/terminal-boot.ts) searches user exports first. If none matches, its System 4 instructions compare the name with the five exports in the installed file.
2. The terminal handles local requests 244 (IMPI), 245 (VAGRANCY), 246 (FAULTS), 247 (PAGE) and 248 (IMPIP) by asking Director to connect `#IMPIOBJ` read-only through service 169. It takes the counted file from the connection window and disconnects through 170. A missing export leaves the command unresolved.
3. The [guest loader](src/impi-load.ts) reads the linked module inputs from those bytes. In the default 8d build the first 122,136 bytes hold a local header, the nonzero spans of two runtime pages, the S#INT substitute, the 1,696 loadable bytes of INTPERMS, and the eight sets of compiler sections and raw LPUT records. Retaining the records preserves external data links of kinds 14 and 15, which the terminal's ordinary PACKOBJ cannot represent.
4. The original IMPI routine calls `RUN` with `CONLIB.IMPIOBJ`. A reconstructed System 4 routine checks the requested name and transfers control to the resident SINTS entry. IMPI prints `#CLOSE` and requests removal of `II#CODE` when execution finishes.

The name `#IMPIOBJ`, container, search order and requests 244–248 are local conventions. We have no evidence for this on-disc layout at Edinburgh. The separate EMAS 729 experiment is unchanged.

### Rebuilding IMPI in the guest

The [system build](README.md#rebuild-and-boot-the-system-volume) starts with source files. The offline [extractor](imp8.mjs) checks the [IMPIS member offsets and hashes](impi-members.tsv). For 8d, IMP 9/18 compiles SINTS, INTSYSS, INTEXTS, NEWEDS, PDIAGS, VAGRENS and UTILITS. Edinburgh’s ASSS assembles INTPERMS into a 1,696-byte file at 254000. I8EXTS supplies the local [FRED monitor example](examples/imp8-mon.imp). The [8e terminal](docs/terminal.html?imp=8e) substitutes the surviving 8e SINTS, an adapted INTSYSS with separate monitor depth storage, [compatibility routines](src/impi8e.imp) and a matching [loader](src/impi-load.ts). It reuses the 8d INTPERMS.

The local LPUT option preserves all five sections and their 24-byte link records before PACKOBJ loses link types 14 and 15. The guest writes a text file beginning with LPUT and encodes each byte as two letters A–P, high nibble first. This lets the catalogue carry arbitrary binary records. The compiler reads the original source bytes, including NUL padding. The reconstructed settings for COMREG(27) are X'81007C' for LPUT, X'810040' for LPUTOPT (8e SINTS) and X'800038' for LPUTMON (8d FRED).

[SYSGEN](docs/sysgens.txt) follows the catalogue chains, checks section lengths, link types and the five command exports, and reads the version from the compiled SINTS banner. It combines the new PERM pages, the reconstructed S#INT service, INTPERMS and the eight compiled members. It relocates the guest-compiled I8LOADO and writes both directory entries. The terminal still mounts the volume and stages the activity at launch.

The [verification run](verify-system.mjs) erases the old library and its directory entries before rebuilding. Byte equality with the project’s offline build checks that the two build paths agree. We still lack an Edinburgh copy of ECSC17.IMPILIB, CSDEPT.IMPILIB or CONLIB.IMPIOBJ against which to check the reconstructed loader, file format and build procedure.

## Loading in P1

The [offline build](src/imp8.ts) uses IMP 9/18 to compile a reconstructed loader and packages it with the existing Usercode bootstrap. The local header gives the file length (130,992 bytes for 8d and 127,896 for 8e) at offset 0 and the end of the object records at offset 12. The additional counted names start at 122,588 (IMPIP), 122,600 (PAGE), 122,612 (FAULTS) and 122,624 (VAGRANCY). For 8d with catalogue loading, byte 122,635 selects loader version 3. Its bootstrap relocation table occupies part of the spare space between byte 4,120 and the integer service at 4,368. The byte at 122,636 identifies the packed runtime format (2). Offsets 122,637 and 122,638 hold ASCII D or E and the module count. The 8e object records end at 119,328. Byte 122,639 records the initial stack segment (16). A zero selects the older low stack to match the limit in an existing loader. Both loaders start at 122,640. The file ends at the first destination address in the bootstrap's INIT record. The activity image supplies the blank pages in which the bootstrap lays out the code and globals. Older 8e system snapshots reference retired service addresses. Use Restore packaged system in that terminal to replace the system image.

P1 starts the loader with the file at virtual address 3,145,728. The first pass places the sections, records exported procedures and data, and applies the stack and address relocations. It follows the reference chain in INTPERMS to bind S#I8IOCP and S#I8DIAG. The second pass resolves static calls and external data references. For the packaged bootstrap units, type 13 calls use the [Usercode DYNAMIC entry](src/linkage.ts), which patches the calling descriptor on first use. All bootstrap modules are already present. User modules use the [8d handler](#call-a-routine-in-another-catalogue-file). Missing library services stop the job if called.

The evidence for the record kinds comes from the [IMP 9/18 compiler](docs/imp918s.txt) and the bytes it emits. The placement, symbol tables, bootstrap and precise binding sequence are reconstructions. There is no claim that this is Edinburgh's original loader source.

### Communication region and common data

The [1970 Primary Subsystem Reference Manual, pp. 57–58](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=57) describes lists in the communication region. The [guest IMP loader](src/impi-load.ts) constructs them from LPUT records. These are counts of list entries at an ordinary IMPI prompt. A name can occur in more than one import.

| COMREG | Purpose | 8d | 8e |
| --- | --- | ---: | ---: |
| 5 | Initialised common data, including INTSIZE | 16 | 15 |
| 6 | Duplicate definitions | 0 | 0 |
| 7 | Unresolved procedure references | 20 | 21 |
| 8 | Calls bound on first use | 16 | 13 |
| 9 | Unresolved common data | 0 | 0 |
| 10 | Requests longer than the definition | 0 | 0 |

In list 5, the link is followed by the data address, length in bytes, two zero words and the counted identifier. The loader checks kind 15 imports against this list. FDP 28 X in 8d and LOAD D in 8e both follow it at run time. The tests change one name in the list and show that neither interpreter can then find INTSIZE, even though the export table is intact. Older installed loaders still have the previous lookup path.

The manual leaves some details open. The reconstruction uses 32-byte slots at 933888, holds the dynamic descriptor address in the second word of list 8 and rejects a bad data link before starting the application. In list 7 the manual specifies zero address words. [8d CREATE DUMMY REFS](archive/impis.txt#L8993) actually writes through the second word, so 8d supplies the descriptor address there. 8e keeps it zero. The list of dynamic calls records the original imports. The existing DYNAMIC routine still patches the descriptor and does not remove the list entry. The procedure table and library indexes remain separate. No missing mathematical library routines have been supplied.

### Activity stack file

[The standard EMAS subsystem, p. 213](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=1) describes a temporary stack file. The [guest Director](src/impi-runtime.ts) connects one at segment 16 before entering IMPI. It starts at 16 pages and grows to 54 when RUN enters SINTS. The command utilities can start at the full size. Director walks the list 6 chain on both requests and changes every upper limit from `0x110000` to `0x136000`. The original interpreter uses that second limit when it constructs its own register tables.

[TemporaryDisc](src/storage.ts) backs the file with private disc pages beyond the twelve application extents. Evicted stack data travels through the same synchronous or drum path as other files. Director drops the connection before returning to the terminal. Process retirement also releases the pages on cancellation or failure. A test writes the last word, drains the cache and reads it back while the process image still holds zero there.

The STACK descriptor, service entry, addresses, size and trigger for growth are local conventions. The manual establishes a changeable limit and a file-backed stack. It does not establish this allocation schedule. This is one extension at program entry, with no automatic extension after a running program exceeds its limit. Earlier installed loaders without a chain head retain their process-backed stack. A fresh browser profile loads the current packaged image without replacing an existing volume.

## The II#CODE work file

In the [preserved source](archive/impis.txt), SINTS requests the file around line 2032. INTSYSS defines FDP at 10060, IIGEN at 10603 and the cleanup call at 10655. The table follows the ordinary new-file path.

| FDP entry | Original request | Reconstructed Director action |
|---|---|---|
| 5 | Get file information | Search the temporary directory. Return flag 3 if absent. |
| 162 | Create the requested number of pages | Reserve a chain of 16-page extents and retain the exact file length. |
| 1 | Connect in mode 3 | Check IIGEN's segment count and publish the backing addresses to the pager. |
| 3 | Destroy on return from RUN | Remove the connection and free the directory chain. |

The [Usercode Director](src/impi-runtime.ts) receives the original 36-byte request block through a local SVC 254 convention. Its private directory has twelve 24-byte entries. Each owns a disc extent. With the default 40-page file the Director links three slots and maps them in reverse allocation order. Access stops after page 40 even though the extents hold 48 pages.

The [temporary disc](src/storage.ts) stores pages separately from the process image. Both the synchronous channel and the drum use the guest's extent table. Disconnecting a file writes back dirty pages and removes the virtual mapping. IMPI destroys II#CODE on exit. II#DATA can pass to the next command. Each interpreter has its own private volume. Its files stay out of the terminal catalogue and saved snapshots.

### Reusing a work file

[IIGEN](archive/impis.txt#L10603) takes a page count on entry and returns a byte address in the same variable. When the file exists, it reads four words from FDP 5 giving the starting segment, page count, mode and number of connected virtual memories. A disconnected file has a zero starting segment.

* If the size differs, IIGEN disconnects with FDP 2, passes the signed difference in pages to FDP 6 and reconnects with FDP 1. [COMPRESS](archive/impis.txt#L12095) also uses FDP 6 while the file is connected. Growing a connected file requires space immediately after it. Flag 7 reports a blocked extension. Shrinking discards the pages beyond the new end.
* If the size agrees and the file is connected read-only in mode 2, IIGEN requests mode 3 with entry 171. Its address stays the same. The pager checks stores even when the page is already in core.
* [CONNECT INPUT](archive/impis.txt#L872) calls FDP 7 for shared reading. The reconstruction records mode 6 and refuses a change to mode 3 with flag 3. Only one virtual memory can see the private volume. Cross-process sharing, shared writing and owner permissions remain outside this implementation.

The [System Reference Manual of 1 September 1971, Z3.2.3–6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=65) requires multiples of 16 pages for Director creation and extension. IMPIS asks for 40 pages and can pass a negative change. The reconstruction keeps the requested length and rounds only the physical allocation. FDP 3 also removes a live connection on IMPI exit, whereas Director service 163 rejects a connected file. These are interpretations of the agency interface. The original translation from FDP requests to Director calls remains unknown.

[Sections Z3.2.10–13](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=68) describe the modes, disconnection, mode changes and information fields. The directory layout, first-fit virtual addresses, eight-character local names, 192-page capacity and SVC handoff are reconstruction choices.

### Tracing through INTPERMS and METER

Run `node examples/imp8-trace.mjs` to inspect a nested call. The [example](examples/imp8-trace.in) enables tracing before declaring the routines so SINTS generates the monitoring entry. OUTER calls ADD, which prints 3. After `$TRACE OFF` the [reader](examples/imp8-trace.mjs) inspects the connected II#DATA file before the process exits. One run gave these cumulative readings.

```text
Event  Routine   Est. CPU ms  Page turns
enter  OUTER            1179         207
enter  ADD              1183         208
exit   ADD              1195         211
exit   OUTER            1195         211
```

In the browser, enter the same lines at the IMPI prompt. The guest prints the program output. The table comes from the separate reader.

[DEFINE TRACE](archive/impis.txt#L8340) requests 64 pages for II#DATA alongside 40 pages for II#CODE. [INTPERMS P33](archive/impis.txt#L9895) calls METER on routine entry and return. It writes both records itself. Switching tracing off fills in the 16-byte header and 128 nine-byte name slots. The records start at byte 1,168. Four eight-byte records put the end at 1,200. A comment in RTMON names II#DUMP, but both SINTS and the surviving analysis program use II#DATA.

The high bit of the first word marks entry. The remaining 31 bits give CPU milliseconds. The second word combines a routine index in the first byte with the low 24 bits of the page count. [VAGRANCY, dated 17 May 1974](archive/impis.txt#L12946), reads these fields and attributes the differences to nested calls. The first table displays the raw samples before VAGRANCY applies its overhead deductions.

#### What the readings mean

[Z3.1 and Z3.3.2 of the September 1971 manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=72) describe a twelve-byte prefix followed by CPU milliseconds, page transfers and owned file pages. The [reconstructed Director](src/impi-runtime.ts) recognises service 214 (hex D6) and returns these three integers at offsets 12, 16 and 20. RTMON actually reads offsets 12 and 28, the low words of FPR2 and FPR6. Director therefore copies page turns to offset 28 as well. This reconciles two sources of different dates. It leaves the precise later METER layout unresolved.

* **CPU time** is estimated. [Whitfield and Wight, Table 1, printed p. 332](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=5) give sample 4/75 instruction times. The [clock](src/meter.ts) uses midpoints where two times are listed, interpolates around STM of eight words and MVC of sixteen bytes, and estimates missing instructions. It charges completed instructions from process selection through the guest services, sampling at Director entry. It excludes idle waits and work while another job is selected. This leaves dispatch overhead and asynchronous service attribution approximate. The scheduler still uses instruction quanta.
* **Page turns** count successful page reads and writes through the paging channel, charged to the page owner. This includes drum hits. A page fault can lead to a read and a dirty write. Console access and direct file disconnection bypass the channel.
* **File pages** count reserved 16-page extents on the private volume, including disconnected files. The example reserves 112 pages for 104 logical application pages. METER includes the 54 stack pages for a total of 166. This omits any other files owned by the terminal user.

The [tests](imp8-tests.mjs) compare all four records with the floating-point register replies for both synchronous paging and a three-page drum. They check that another interpreter can run while the first interpreter's CPU clock stays still. Traced functions returning integer 42 and real 0.5 also pass the caller's checks. Formatting the real with `PRINT(HALF,1,2)` reaches an unsupported RR instruction with tracing either on or off.

### Running the original VAGRANCY analyser

In the [terminal](docs/terminal.html), enter `IMPI`, then the lines in [imp8-trace.in](examples/imp8-trace.in). Wait for `#CLOSE` and enter `VAGRANCY` at the command prompt. `JOBS` lists the interpreter and analyser as separate processes. To see the raw samples alongside the report, run `node examples/imp8-trace.mjs`. The same run that produced the four samples above continued with this output.

```text
***   ANTI-VAGRANCY AIDS FOR USERS MK.1    ***
***   PAGEFAULTS AND CPUTIME(MILLISECS) PER ROUTINE CALL ***
***   PAGEFAULT CHARGE(2 CPU MILLISECS) REMOVED FROM CPU TIME   ***

ROUTINE     CALL  EXIT  CPUTOT   PTTOT   CPUAV   PTRNAV    PTURN/SEC
ADD            1     1       2       3    2.000    3.000     1500
OUTER          1     1       0       1    0.000    1.000 ZERO CPU
```

[The original VAGRENS member](archive/impis.txt#L12946) exports VAGRANCY. IMP 9/18 compiles all 5,234 bytes unchanged. Its OLDFILE routine connects II#DATA in mode 3 through FDP 1. GATHER follows nested entries and exits, charging time to the active routine. ADD used 12 estimated milliseconds and three page turns. The analyser subtracts two milliseconds per turn and two per entry or exit, leaving 2 ms. OUTER's own 4 ms falls below those charges. The original code clamps negative totals to zero. The browser can show ZERO CPU for both short calls because the paging and scheduling configuration affects the samples.

At the final output wait the [pager](src/timeshare.ts) drains dirty drum and core pages. The [private disc](src/storage.ts) retains the directory chain and backing blocks of II#DATA with connection addresses and modes cleared. The [launcher](src/imp8.ts) commits them on normal IMPI termination. Cancellation leaves the previous copy intact. A later job gets its own copy and Director chooses the connection address. The analyser receives no pointer into the departed interpreter. Before a trace exists the original command reports connection failure 3.

The file belongs to the terminal process, or to a single standalone TimeShare. Its four extents still count towards the 192-page private volume. A new trace can reuse them. The file stays outside FILES and saved snapshots and does not survive a browser reload. This lifetime and storage layout are local choices. The source establishes the need for a file accessible to a subsequent command.

### Saving a VAGRANCY report

After closing IMPI with a completed trace, enter these commands at the terminal prompt.

```text
VAGRANCY(PROFILE)
LIST PROFILE
```

With no argument or with `.TT`, VAGRANCY prints the report on the terminal. A saved report survives a terminal snapshot and reload. The underlying II#DATA trace stays with the live terminal. To replace a previous report explicitly, enter `VAGRANCY(PROFILE,REPLACE)`.

### Writing a catalogue file from IMP

Enter these lines at the [terminal](docs/terminal.html). The interpreter supplies the initial `%BEGIN`.

```text
IMPI(/RESULT)
SELECTOUTPUT(9)
WRITE(6*7,1)
NEWLINE
SELECTOUTPUT(0)
%ENDOFPROGRAM
LIST RESULT
```

The listing contains 42. To do the same thing from a file, use `NEW WRITER` to save the [five IMP statements](examples/imp8-writer.in). Enter `IMPIP(WRITER/RESULT,REPLACE)` to replace RESULT. Stream 0 returns output to the console. Stream 9 holds one text file of up to 65,520 bytes. The input and output names must differ.

The slash binding and `,REPLACE` are local terminal conventions. The terminal strips them before calling the archived routines. A name may contain one to eight letters or digits. Existing names are protected by default. Replacement is limited to a single segment of text. An unused output assignment leaves the catalogue unchanged.

#### Evidence and reconstruction

[The original analyser](archive/impis.txt#L13083) defines STREAM09, selects output 9 and sets margins 1–132. [CONNECT OUTPUT in the archived editor](archive/impis.txt#L899) shows FDP 162, FDP 1 in mode 3 and a four-word header containing the end offset, start offset, capacity and zero. The editor destroys and recreates an existing file on flag 3. That sequence is evidence for the editor. The archive does not establish how the missing stream service handled existing VAGRANCY reports.

The following steps describe the reconstruction.

1. The [terminal](src/terminal.ts) passes a counted destination name and replacement flag to [terminal Usercode](src/terminal-boot.ts). WROPEN asks Director for information (172), creates a new entry if needed (162) and connects in mode 3 (169). The multi-user Director holds the claim during execution.
2. The [stream routine](src/impi-runtime.ts) requests a 16-page file and connects it in mode 3. Its Director marks the matching extent for output. IMP writes from offset 16. The [pager](src/timeshare.ts) routes dirty pages to the terminal connection window.
3. The guest records the end offset and issues FDP 2. The [storage layer](src/storage.ts) drains the mapped pages on disconnect. P2 returns control to the terminal. On success, RECEIVE checks the header, moves the text down to make the terminal's five-byte header and issues service 170. This is why FILES labels the result SOURCE.
4. If the job fails, is cancelled or leaves the stream unused, the terminal disconnects without writing back the window. It releases a fresh reservation through service 163. An existing file keeps its old contents. The multi-user snapshot omits unfinished reservations.

The host emulates the pager, assigns the connection to the running program and persists the browser snapshot. The terminal never receives a report string to save. A standalone analyser with no terminal parent can still return its private report to the caller.

[Tests](imp8-tests.mjs) disable the terminal text helpers, compare a report with terminal output and exercise the two paging paths with a 5,500-byte file. The [shared machine test](multi-tests.mjs) checks the claim from another terminal and restarts before and after publication.

## Saving procedures with $SENDTO

Open the [8e terminal](docs/terminal.html?imp=8e), sign in with `GUEST1` and `DEMO`, then enter `IMPI(/DECLS)`. Enter the [example](examples/imp8-sendto.in) one line at a time.

```text
%INTEGER N
%ROUTINE ADD
N=N+1
%END
%ROUTINE TWICE
ADD
ADD
%END
$SENDTO DECLS
%ENDOFPROGRAM
```

The interpreter reports `2 procedures output to file DECLS`. The terminal publishes the file after `#CLOSE`. At that point you can reload the browser and log in again. Run the following lines to compile the saved declarations and call TWICE.

```text
IMPIP(DECLS)
N=20
TWICE
WRITE(N,1)
%ENDOFPROGRAM
```

The result is 22. The file holds source text. The assignment to N happens in the new session. [Robertson's guide](archive/impis.txt#L14525) describes the order of declarations and procedures and the final `%ENDOFFILE`. The original [8e SEND TO routine](archive/sints8e.txt) at line 1350 writes the text and closes stream 79. The local terminal requires the destination at startup because the console must reserve its writable connection before entering IMPI. Use `IMPI(/DECLS,REPLACE)` to replace an existing text file.

### Where the last digit went

[The call in 8d SINTS](archive/impis.txt#L8461) supplies `79`. [SET FILE](archive/impis.txt#L8329) prefixes `ST` and assigns the result back to a parameter declared as `%STRING (3)`. [IMP 9/18 STRINGOP](docs/imp918s.txt#L2951) uses a fixed move for a short destination when the source length is unknown. In the optimised build the length check is disabled. The [regression trace](imp8-tests.mjs) captures the following bytes at entry to CLEAR in a plain session.

| Location | Bytes in hexadecimal | Meaning |
|---|---|---|
| Work area at R8 + 76 | `04 53 54 37 39` | Four characters, ST79 |
| Argument at R11 + 64 | `04 53 54 37 00` | Count four, ST7 and a zero byte |

At virtual address `0x20E1FA` the instruction `D2 03 80 41 80 4C` moves four bytes, including the count. The final digit never reaches the destination. The missing byte precedes the local variable DOT at R8 + 72 and falls in padding in this build. The trace identifies the cause under this compiler. We do not know which compiler or options Edinburgh used for this listing.

### What Edinburgh compiled

There are two surviving listings. The [IMPIS member](archive/impis.txt#L1385) calls itself 8d with monitoring. The [separate Edinburgh SINTS listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/sints.txt) prints 8e in both startup banners. Its dump heading still says 8d. The directory name alone cannot date the source or identify a production machine. The listing contains System 4 instructions and the SVC 254 sequence.

The [local copy](archive/sints8e.txt) is 282,529 bytes. Its SHA-256 is `cbfffbcc940d3df5500787fca1ae9328f1500c0a2dfebe5ddccae4e39bd0e39d`. In 8e, both the specification at line 835 and the body at line 6970 give STREAM ten characters. SET FILE still prefixes ST to 79. IMPS 9/18 emits `D2 0A 80 41 80 50`, which copies eleven bytes including the length. The fourth character now reaches DEFINE. The emulator runs the entire 8e listing and makes no instruction correction in either version.

### The compiler evidence

The [departmental entry for IMP-INTERPRETER](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/deptfile.txt) explicitly records `Parm=opt,no trace` at line 189. This is direct evidence for the interpreter build options. The entry does not give the release suffix, compiler version or complete option word. The 8e build uses the corresponding IMPS 9/18 bits 23, 16 and 6 for IMPS, OPT and suppressed trace diagnostics. [IMP918S](docs/imp918s.txt#L303) shows how these affect the compiler. This setting applies to compilation of SINTS itself, independently of the interpreter's own tracing commands.

The [C utility in IMPIS](archive/impis.txt#L12432) would turn `C(SINTS:OPT,NO TRACE)` into `PARM(OPT,NO TRACE)` followed by `IMPS(SINTS,SINTY,SINTL)`. This is a reconstructed command. I found no job log or SINTL listing recording that invocation for 8e. A [March 1978 listing for version 8.5](IMP85.md#a-second-copy-with-a-dated-compiler-listing) records IMPS 9/16 and PARM(OPT). [Robertson's guide](archive/impis.txt#L14370) uses IMPS version 8 to describe the language accepted at the prompt. It leaves the compiler used to build the interpreter unidentified.

NEW CELL independently explains the need for OPT under IMPS 9/18. Both [8d](archive/impis.txt#L4190) and [8e](archive/sints8e.txt) declare an integer function, leave the result in register 1 and use a bare `%RETURN`. In [IMPS 9/18](docs/imp918s.txt#L4667) that normally raises fault 30. Both listings begin the program with `%TRUSTEDPROGRAM`. The [compiler's handling of this directive](docs/imp918s.txt#L2391) enables the exception only under `PARM OPT`, selected by [bit 16 of COMREG(27)](docs/imp918s.txt#L313).

Run `npm run build` and `node verify-sints.mjs` to compile each whole listing seven ways. The masks below are local experiments. Edinburgh's exact compiler release and option word remain unknown.

| COMREG(27), hex | 8d | 8e |
| --- | --- | --- |
| 81007C (8d build) | 68,312 bytes | 64,200 bytes |
| 810040 (8e build) | 68,312 bytes | 64,200 bytes |
| 810000 | 72,728 bytes | 68,344 bytes |
| 80007C | Fault 30 | Fault 30 |
| 80005C | Fault 30 | Fault 30 |
| 800000 | Fault 30 and three addressability faults | Fault 30 |
| 01007C (IMP with OPT) | Fault 16 on system names | Fault 16 on system names |

Clearing only [bit 23](docs/imp918s.txt#L320) switches the compiler from IMPS to IMP. The [parser tests that bit](docs/imp918s.txt#L9344). Both listings then report IIGEN, I8INIT and COMREG as unset. This independently supports the IMPS command in the utility.

All three successful builds of each listing emit the same move in SET FILE. Comparing 810040 with 81007C gives identical bytes in all five sections and identical parsed links for each listing. Six bytes differ in each raw linkage stream, all in padding beyond counted names. Removing OPT while keeping checks disabled still fails in NEW CELL. This explains why OPT matters for compiling SINTS with 9/18 and leaves the 8d stream problem intact.

### Running the two versions

The default terminal retains 8d for tracing. The 8e terminal has separate browser storage and its own `#IMPIOBJ`. It starts from the same six companion modules. I compiled the adjacent [INTSYSS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/intsyss.txt) and [INTEXTS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/intexts.txt) with the terminal options. All five object sections and the linkage records of each matched the corresponding IMPIS build before the depth adaptation.

### Where the library was kept

The [ECSLIB file catalogue](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ecslib.list) dates the 276 KB SINTS entry to 23 June 1976. The [user index](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt) gives 282,529 bytes for the separate listing. That fits 276 KiB with 95 bytes to spare. The 301,324-byte 8d member would not fit. The catalogue dates IMPIS, INTSYSS, INTEXTS, INTPERMS, NEWINTPS, PDIAGS and VAGRENS to 5 December 1974. These are archive dates. They do not establish when a release went into service.

[DEPTFILE, lines 184–191](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/deptfile.txt) names P. Robertson (ECSC17), IMPILIB, the objects SOAPY, IMPIOBJ and UTILITY, and the sources SINTS, SOAPS and UTILITS. It also mentions older versions in the archive. The entry does not identify a matching INTSYSS or say which library supplied LOAD and SIGNAL.

The surviving instructions give three search leads.

* The [SOAP guide](archive/impis.txt#L13722) names ECSC17.IMPILIB.
* The [bundled interpreter guide](archive/impis.txt#L14177) names CONLIB.IMPILIB. [INTSYSS](archive/impis.txt#L10038) also defaults to CONLIB.IMPIOBJ.
* The [separate interpreter guide](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-a/impidoc.txt) and [departmental contents list](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/contents.txt) name CSDEPT.IMPILIB.

The [library search](IMPI-SEARCH.md) covers 241 indexed ECSLIB files, the project correspondence, a dated 1977 SINTS listing and the procedure chain recovered from the 2900 boot tape. The [1977 listing and compilation experiment](IMP85.md) confirm the byte-count convention. The 2900 tape exports S#LOAD and S#SIGNAL with no matching S#IIGEN. I found no original 8e library to replace the reconstruction.

### The guest system routines

The eighth compilation unit, [impi8e.imp](src/impi8e.imp), is a reconstruction compiled alongside six unmodified modules and an adapted INTSYSS. The guest loader resolves its compiler records exactly as it does for other IMP modules. Previous builds supplied five host-generated symbol records and special Usercode entries for LOAD and SIGNAL. Those records and entries are gone.

* **IIGEN.** At lines 989–991, 8e calls IIGEN with a byte count. The [1974 routine](archive/impis.txt#L10603) takes pages and replaces the argument with a connection address. The loader binds only the 8e SINTS import to IGBYTE, which checks alignment, converts bytes to pages and calls the original routine. The Director once again uses the same page interface for both versions. IGBYTE is a local adaptation. There is no evidence that Edinburgh used that extra call.
* **SIGNAL.** The guest exports the [local INTSYSS routine](archive/impis.txt#L10069) as a system routine. Its body builds the original record and calls AGENCY(2,P). [PDIAGS](archive/impis.txt#L10702) independently uses the same record layout. The agency invokes Director service 218. Both archived interpreters use it to recover from [deliberate signals](#signal-delivery).
* **LOAD.** The declaration at line 1413 and the calls at lines 1421, 1914, 2377 and 6450 establish the interface. The guest searches the current library index and its descendants, then looks for the descriptor in the selected resident file. E returns a three-word procedure descriptor and D returns a data address. A missing name or the wrong kind gives a nonzero flag. The choice of error value is local. SINTS ignores L and U, so the reconstruction leaves them untouched. It cannot fetch an absent module from an external library. The [8d source](archive/impis.txt#L1674) uses X for a data reference through FDP 28, which is why the 8d convention cannot simply be assumed for 8e.
* **MDIAG.** The [fault path](#local-variables-in-8e) uses ERMESS and I8DIAG from IMPIS. The later master monitor is missing.

INTEXTS still requires storage for MONFRAME, MONINFO and BRKR9AD. The IMP module declares these cells without claiming to implement a monitor. The [tests](imp8-tests.mjs) trace the actual guest entries and AGENCY operations, exercise work files of 40, 56 and 184 pages, read INTSIZE through an extrinsic and call the archived HEX routine. They also check that failed lookups leave the session usable.

#### What the 4/75 manuals establish

The [May 1970 Primary Subsystem manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=6) assigns SIGNAL to the Activity Control Package and the loader and LPUT to the Program Access Control Package. [Section 9.1.2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=47) gives the same four SIGNAL arguments as SINTS 8e. [Section 9.3.1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=49) gives an older LOAD with an 80-character entry name and separate code, GLA, entry and flag outputs. It cannot settle the meaning of the later bounds arguments. There is good reason to search for both routines among the subsystem files. Their precise 8e implementations remain unknown.

#### Signal delivery

Start IMPI and try these commands in either terminal.

```text
%INTEGER N
N=20
$CANCEL
WRITE(42,1)
$RESTART
WRITE(6*7,1)
%ENDOFPROGRAM
```

The interpreter prints `** CANCEL **` and accepts the next statement. After the first 42, the interpreter prints its banner again, accepts a fresh statement and prints 42 again. [SINTS 8e](archive/sints8e.txt#L7130) requests weight 244 for cancellation and [weight 240](archive/sints8e.txt#L5741) for restart. The [archived handler](archive/sints8e.txt#L1252) decides where to continue. The terminal passes the commands through as input.

The [September 1971 System Reference Manual, Z3.4.1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=73) describes Director service 218. The [guest implementation](src/impi-runtime.ts) handles the seven entry points as follows.

| EP | Effect |
| --- | --- |
| 0 | Copy 48 bytes for R4–R15 to the next of eight levels. Remember the latest successful dump address. A ninth push returns flag 1. |
| 1 | Remove one level for a zero parameter or all levels otherwise. An empty stack returns flag 1. |
| 2 | Deliver the specified weight and extra information to the most recent handler. |
| 3 | Discard intervening levels and deliver to the outermost handler. |
| 4 | Repeat the previous signal at the current level. |
| 5 | Load the nominated R4–R15, clear R0–R3 and the floating registers, and resume at R15. Leave the stack and caller's dump alone. |
| 6 | Return the depth. |

On delivery the Director pops the selected level. It writes the [104-byte dump](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=75) to the address supplied on the latest successful push, even when entering an older handler. The words at offsets 0 and 4 contain the weight and the full saved program counter, including instruction length, condition code and program mask. The sixteen general registers start at 8 and the 32 bytes of floating registers at 72. The Director clears R0 and the floating registers, sets R1–R3 to the dump address, weight and extra information, restores R4–R15 and resumes at R15. A signal without a handler stops the process.

The [P3 supervisor](src/paged-imp.ts) copies the interrupted P1 counter to the mapped Director frame on SVC 254. The Director uses a local SVC 252 to return via the replacement counter and remove its mapping. This is a reconstruction of the transfer. The manual specifies the visible state without giving this internal mechanism. Our EP 4 carries forward the weight and extra word, takes a fresh snapshot at the repeat call and stops if no earlier signal exists. The manual leaves those details open.

The [tests](imp8-tests.mjs) execute System 4 handlers that save their incoming registers before changing them. They compare every word of a dump, distinguish the top and outer handlers, repeat after a terminal wait and exercise a direct environment switch. Separate interpreter tests check the actual weights delivered to 8d and 8e.

#### Processor exceptions and console interrupts

To see the original monitor in [8d](docs/terminal.html), enter these lines separately after starting IMPI.

```text
%INTEGER N
N=0
WRITE(42//N,1)
WRITE(6*7,1)
```

The variable forces the divide to take place at execution time. The monitor prints `DIVIDE ERROR`, identifies the basic level and displays `N = 0`. The last line prints 42 in the same session. Try `PRINT(42/N,1,1)` for a floating-point divide.

For a fault inside a procedure, enter this example instead.

```text
%ROUTINE F(%INTEGER X)
WRITE(42//X,1)
%END
F(0)
```

Both builds identify line 2 of F, show X = 0 and unwind to basic level. The interpreter remains available after the diagnostic.

The [1971 weight table](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=76) and [SINTS 8d](archive/impis.txt#L2365) agree on these signals handled here.

| Weight | Processor event | IMP fault in 8d |
|---|---|---|
| 84 | Privileged instruction | 35 |
| 88 | Illegal opcode, tested with the deliberate zero halfword | 36 unless SPECIAL INT is set |
| 92 | Address error | 34 |
| 104 | Divide error | 17 |
| 120 | Fixed-point overflow with the program mask enabled | 1 |

[Processor state logic](src/states.ts) saves the interrupted counter in P3 R2 and sets P3 R15 to the weight. The [reconstructed supervisor](src/paged-imp.ts) checks that the current process is in interactive mode outside Director, copies both values into its private Director page and maps the page. The guest enters the same unstack and dump sequence as service 218. There is no extra SVC at the faulting instruction. The [tests](imp8-tests.mjs) read the instruction length from the dumped counter and use it to locate the divide opcode. Ordinary page faults still retry the interrupted instruction. The overflow test explicitly enables the program mask before adding. At the ordinary interpreter prompt, assigning X'7FFFFFFF' to N and incrementing it wrapped to −2147483648 on both builds. The emulator leaves the program's mask alone. Unsupported emulator operations and internal file errors remain separate from processor faults.

The two archived versions differ here. [8d](archive/impis.txt#L8894) calls the original INTSYSS I8DIAG directly. [8e](archive/sints8e.txt#L7415) expects S#MDIAG. The surviving PDIAGS exports S#PDIAG. The two names alone give no reason to treat their entry points as interchangeable.

The [8e guest adapter](src/impi8e.imp) creates a monitor frame, sets up a contingency following [PDIAGS](archive/impis.txt#L10753) and translates the four weights and operator termination using the 8d table. The [original ERMESS](archive/impis.txt#L10577) removes that contingency, retrieves the saved counter through the frame and enters the original I8DIAG.

#### Local variables in 8e

[Two surviving callers](IMPI-SEARCH.md#the-missing-master-monitor) help establish the MDIAG interface. The following two changes are reconstructions. The archived files and the bodies of ERMESS, I8DIAG and its variable printer remain intact.

1. **Depth.** [I8INIT](archive/impis.txt#L10097) takes the address of IOUT and adds four to find MLEVEL. [8d](archive/impis.txt#L1993) places them together. [8e](archive/sints8e.txt#L954) follows IOUT with FIDDLE FACTOR. The old [variable printer](archive/impis.txt#L10428) decrements the depth before each scope and exits immediately when that makes it negative. After checking the archive hashes, [the build](imp8.mjs) gives I8INIT a private IMP word initialised to [8d's default](archive/impis.txt#L2147) of `X'FFFF'` and binds MLEVEL to it. This leaves stream selection alone. There is no new $MLEVEL command.
2. **Return.** Once the monitor finishes the basic level, [FAST BACK](archive/impis.txt#L10567) restores registers from the interpreted stack. Returning directly to the command loop skips the installation of the next signal handler. A second divide then reaches the outer handler with weight 104. [SINTS](archive/sints8e.txt#L1064) saves a context pointing to [RECOVER](archive/sints8e.txt#L1247) and [selects it through COMREG(36)](archive/sints8e.txt#L7424). The guest MDIAG copies saved registers 6–15 from that context into the return frame, following the range used by [EXECUTE CODE](archive/sints8e.txt#L6037). The two prompt words stay in place. The older [8d signal path](archive/impis.txt#L8918) also redirects the monitor return.

The [control build](imp8-tests.mjs) uses `loadImp8('8e', { archivedInit: true })` to reproduce the missing variables with the original INTSYSS. With depth restored, two successive calls of F show its argument and the enclosing variables. After $RESTART the old names disappear. The guest reads the dictionary and formats the values. The host supplies no variable list.

#### Explicit monitors and faults inside diagnostics

The [8e fault adapter](src/impi8e.imp) reads saved R13 at PC+56, where PC points to the saved counter. It checks the interpreted GLA and the X'60' tag at GLA+4. The low 24 bits point to [DIAGFM](archive/sints8e.txt#L688). The routine checks the dictionary and diagnostic pointer, compares the record's R9 with saved R9 at PC+40 and REG9, and uses the record's frame for recovery. The IMPIS variable printer still uses the dictionary and diagnostic pointers supplied to I8INIT. This implements the interpreter case only. The original language dispatcher and the 8e depth convention are unknown.

A bad tag removes the monitor contingency. A second processor exception enters the contingency after Director has removed it. Both paths print `DIAGS FAILURE` and restore the saved context through COMREG(36). A test-only compilation inserts a second divide into MDIAG and counts two weight 104 interrupts before the next successful command. This protects the adapter up to the point where ERMESS removes the contingency. It does not cover arbitrary faults inside the older variable printer.

For an explicit monitor, [SINTS](archive/sints8e.txt#L5281) generates calls to [INTPERMS P5–P7](archive/impis.txt#L9386). Those entries reach [I8DIAG](archive/impis.txt#L9438) directly. Try this at the prompt.

```text
%ROUTINE R(%INTEGER X)
%IF X>0 %THEN R(X-1) %ELSE %MONITOR
%END
R(2)
```

Both builds print X as 0, 1 and 2 in that order. A nested block prints its own N before the enclosing N. An unassigned integer prints `NOT ASSIGNED`. In the tests, `%MONITOR 1` selects `INTEGER OVERFLOW`. A block containing only an integer array and a record reports `NO LOCAL VARIABLES` even though both values remain readable after `%MONITORSTOP`. The emulator leaves the archived output alone.

#### Did 8e display arrays and records?

The surviving 8e compiler deliberately omits arrays and records from the local-variable list. This explains why the monitor can diagnose an out-of-bounds subscript yet print no array values. The missing master monitor prevents a categorical claim about every diagnostic facility installed at Edinburgh.

[SET DIAG](archive/sints8e.txt#L3012) writes a six-byte entry containing an address operand, dictionary offset and flags. The [ordinary declaration](archive/sints8e.txt#L1930) and [parameter](archive/sints8e.txt#L1970) paths skip this call when the flag is zero. SINTS sets it to zero in the following cases.

| Declaration | Evidence in 8e |
| --- | --- |
| Array | [Array allocation](archive/sints8e.txt#L2495) clears the flag before [installing the names](archive/sints8e.txt#L2523). The [constant-bound path](archive/sints8e.txt#L6425) does the same. |
| Record | [Record setup](archive/sints8e.txt#L2166) and [type 7 declarations](archive/sints8e.txt#L1995) clear it. [Format definitions](archive/sints8e.txt#L2109) set SPEC, excluding their fields from the list of locals. |
| Parameters by name | [ARRAYNAME](archive/sints8e.txt#L1809) and [RECORDNAME or RECORDARRAYNAME](archive/sints8e.txt#L2280) clear it. |

**Evidence before printing.** The [8e SINTS test](imp8-tests.mjs) reads the live DIAGFM pointer and the code in II#CODE. In a fresh session, the integer FIRST added six bytes to the basic-level table. Declaring AA(1:3) and record RR left every byte unchanged. Adding integer LAST grew the table by another six bytes. The interpreter could still read both AA(2) and RR_X. Their sum was 47.

A procedure taking V, ARR and REC as integer, array-name and record-name parameters had just one variable entry, V. A local array and record left the table unchanged. The test checks the table copied into the compiled procedure at [C END](archive/sints8e.txt#L2944). The [scope cleanup](archive/sints8e.txt#L2823) also removes local dictionary bindings at [line 2914](archive/sints8e.txt#L2914). The basic-level dictionary retains more information, so a separate inspector could in principle have accessed it. No surviving 8e listing examined here demonstrates such an inspector.

The [8d array path](archive/impis.txt#L3658) and [1977 listing](archive/sints85.txt#L1978) agree. The [IMP8 guide](archive/impis.txt#L14744) describes scalar access via MON while a compiled program is suspended. That is a different facility from printing interpreted locals. The [later 2900 NDIAG40S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/ndiag40s.txt) explicitly calls PRINT ARR when the requested element count is positive (lines 567–571 and 758 onwards). Its LNB and descriptor conventions differ from System 4. The emulator keeps the observed System 4 behaviour.

#### External variables

Start `IMPI(1)` on either packaged terminal and enter these lines.

```text
%EXTRINSICINTEGER INTSIZE
%INTEGER N
N=0
WRITE(INTSIZE,1)
WRITE(42//N,1)
```

WRITE prints 32. After the divide error the monitor shows both `N = 0` and `INTSIZE = 32`. Plain `IMPI` gives 16. Existing browser volumes with the old loader retain the low stack. Use a fresh browser profile to try the new image without replacing saved files.

The [original variable printer](archive/impis.txt#L10455) treats an indirect variable differently from a local. It checks the alignment and segment of the **pointer slot** before reading it. The slot must be in segment 16 or higher. After following the pointer the printer checks the target for zero and type alignment. The segment check applies only to the slot.

In a fresh 8e session with N declared before INTSIZE, [SINTS](archive/sints8e.txt#L1057) bases the interpreted global area on its local RTS array. It [allocates a slot](archive/sints8e.txt#L1909) at offset 2160 and writes FMLEN into the top byte. This byte varied with declaration order in the test decks. Only the low 24 bits address memory. The following are measured hexadecimal addresses in the reconstruction.

| 8e with IMPI(1) | Earlier layout | Current layout |
| --- | --- | --- |
| Initial R11 | 012000 | 100000 |
| Interpreted R13 | 01A948 | 108948 |
| INTSIZE slot | 01B1B8 | 1091B8 |
| Word in slot | 0405206C | 0405206C |
| INTSYSS target | 05206C | 05206C |
| Monitor output | INVALID ADDRESS | 32 |

[Page 3-9-0 of the May 1970 Primary Subsystem Reference Manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=32) describes three related lists. List 4 exports initialised data, list 5 binds a reference to a data address, and list 6 links pairs of words holding the stack limit. These functions correspond to the compiler's LPUT kinds 14, 15 and 16. The reconstruction consumes compiler records directly. The [communication region](#communication-region-and-common-data) holds the resulting lists. The historical on-disc layout remains unrecovered.

[IMP 9/18](docs/imp918s.txt#L452) emits LPUT kind 16 at offset 64. The [guest loader](src/impi-load.ts) builds the pairs for the [activity stack](#activity-stack-file). The first word now points to the preceding pair. Reverse load order and a zero terminator are local choices. The tests check each link and each upper limit.

[SINTS](archive/sints8e.txt#L1072) subtracts 4092 from the limit. Leaving the old limit in place makes [INTPERMS](archive/impis.txt#L9465) reject a nested call with EXCESS BLOCKS.

[The standard EMAS subsystem, p. 213](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=1) describes a temporary file for the user's stack. [The 1971 reference manual, B1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=16) places file connections on segment boundaries. Segment 16 is the first one accepted by the printer. Its selection here is a reconstruction. I found no evidence fixing Edinburgh's stack to that address.

For [8d](archive/impis.txt#L3070), [the guest agency](src/impi-runtime.ts) now handles FDP 28 with reference type X. It compares the complete counted name against resident kind 14 exports and returns one data address. A missing name or a routine in place of data returns a nonzero flag. The specific failure value is local. 8e retains its separate LOAD path with type D. Neither path retrieves absent library files. The [tests](imp8-tests.mjs) also exercise INIMPI as a byte and OBJECT as a string, including a fault inside a called routine.

#### Using the console interrupt

In IMPI enter the following three lines after declaring and initialising N.

```text
%CYCLE
N=N+1
%REPEAT
```

While the loop runs, press **Esc** or select **Esc · INT:**. At the `INT:` prompt type an identifier and press Enter. An empty line dismisses the prompt.

| Identifier | Action |
|---|---|
| Q | Deliver weight 128 to the current handler. The running program reports OPERATOR TERMINATION and enters the monitor. During compilation the interpreter can print INT:Q ignored and resume. |
| A | Deliver weight 128 to the outermost handler. SINTS can recover there and return to the prompt. |
| H | Ask the interpreter to leave running code quietly. |
| NO | Set a flag. The next listing poll consumes it and inhibits the listing. Use %LIST to enable listing again. |

[Section C1.3](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=25) describes the Escape dialogue. [Z4.2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=92) specifies A and Q. H comes from the later [interpreter guide](archive/impis.txt#L14229) and [handler](archive/sints8e.txt#L1295). The console supplies the identifier to the guest between scheduler slices. P3 checks for a pending special interrupt on resumption and defers delivery inside Director. The reconstruction discards unread terminal input on delivery. It has one console and no physical line controller. The panel's Stop job button remains a separate scheduler cancellation.

[Service 220](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=77) remembers up to eight distinct multi-character identifiers. TESTINT reports the console number once for a match, zero for no match and −1 for an empty identifier clearing the selected console. Console zero selects all consoles. The input side stores the pending identifiers in private slots. The guest performs matching, reporting and clearing.

One interface remains uncertain. [SINTS](archive/sints8e.txt#L5385) passes SIGAREA, the full dump, to SIGNAL entry 5 to resume compilation. The 1971 manual describes a 48-byte environment. Only calls from the reconstructed SIGNAL agency with its own dump address restore the full dump. Direct Director calls retain the documented 48-byte behaviour. The mapping of the console identifier into the extra word follows the shifts and stores in SINTS.

#### Which library is searched

The [1970 search order](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=36) puts explicit EPD associations first, followed by already loaded entries, USERLIB and SYSLIB. The later [standard subsystem paper, pp. 215–216](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=4) describes a dummy head with the user library structure ahead of MANAGR.BASELIB. Each one-page index associates entry names with files. Search the index itself first, then each appended subtree in order. Figure 5 gives the sequence 1, 11, 111, 12. The loader obtains descriptor details from the selected file.

The 8e experiment uses the later search order. On first LOAD, guest IMP builds four pages at 3407872 through 3420160. The head points to the user index and the base index, in that order. The user index points to the interpreter index. The page encoding, address range and grouping into IMPI and BASEFILE are local choices. The pages are private to one process. The tests insert conflicting HEX associations to distinguish a recursive search from a flat scan.

This implements the ordering behind APPENDLIB for resident entries. This 8e experiment uses its own resident tables. The [8d catalogue commands](#call-a-routine-in-another-catalogue-file) use a reconstructed directory format. The separate [bootstrap linker](src/impi-load.ts) still resolves its own imports. Its dynamic path replaces three words in the caller's global area on first use, as described on page 216, but all participating files must already be present.

To exercise both kinds of LOAD, start `IMPI(1)` in the [8e terminal](docs/terminal.html?imp=8e) and enter the following lines.

```text
%EXTRINSICINTEGER INTSIZE
WRITE(INTSIZE,1)
%EXTERNALROUTINESPEC HEX(%INTEGER N)
HEX(45)
%ENDOFPROGRAM
```

WRITE reads 32 from INTSYSS. The [HEX routine in INTEXTS](archive/impis.txt) prints `0000002D`. The work file occupies 56 pages because SINTS adds 24 to INTSIZE before converting to bytes.

### Reloading saved procedures

Two details matter on reloading.

* [DEFINE RT](archive/impis.txt#L3856) includes a zero terminator in the stored length. SEND TO emits that byte. The [1970 Primary Subsystem Reference Manual, §9.4.1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=52) distinguishes visible symbols from raw characters. Our file input treats zero as invisible for READSYMBOL and NEXTSYMBOL. READCH and the stored file retain it. The exact historical treatment of this marker remains uncertain.
* [SINTS](archive/impis.txt#L4223) polls `TESTINT(0,'NO')` while listing procedures. The guest reads and clears the pending identifier through [Director service 220](#using-the-console-interrupt).

The [tests](imp8-tests.mjs) compare all 64,200 loaded bytes of 8e SINTS against fresh compiler output before and after `$SENDTO`, verify the library after exit and run TWICE from a fresh terminal snapshot. They also check that 8d retains the four-byte move with an output reservation.

## Reading terminal files

In the [browser terminal](docs/terminal.html), enter `NEW PROG`. Paste these two lines into the editor and click **Save source**.

```text
WRITE(42,1)
%ENDOFFILE
```

Enter `IMPIP(PROG,1)`. After the interpreter prints 42, type `WRITE(23,1)` and then `%ENDOFPROGRAM`. The first two lines came from stream 78. [SINTS](archive/impis.txt#L4059) closed that stream at `%ENDOFFILE` and continued reading from the terminal. To finish without stopping for input, end the file with `%ENDOFPROGRAM` instead. Use an explicit terminator in either case.

[IMPIP](archive/impis.txt#L10658) accepts a file name and an optional size digit as in IMPI. The string resolution routines NRES1 and NREND come from the [MINPERM listing](docs/minperms.txt#L335). The build assembles them into spare space in the runtime and supplies the entry addresses for P28 and P29.

For a listing, enter `NEW NOTES` and save this text.

```text
ABC
* ERROR
* DETAIL
MORE
```

* [FAULTS](archive/impis.txt#L12390) reads the listing with `FAULTS(NOTES)`. It prints ABC once, then both lines beginning with an asterisk. At end of file it emits a bell.
* [PAGE](archive/impis.txt#L12463) reads the same file with `PAGE(NOTES)`. It writes all four lines to stream 2, defined as `.LP,500`. The terminal displays the captured printer text followed by `NOTES PAGINATED`. The [61-line test](imp8-tests.mjs) checks the initial form feed and the next one after line 60. With exactly 60 lines the original routine still starts a new page before it reads the end marker.

IMP 9/18 compiles the complete UTILITS member unchanged. The [stream routines](src/impi-runtime.ts) are reconstructed from these callers and the [compiler's I/O calls](docs/imp918s.txt#L6483). They recognise STnn and STREAMnn, save the input and output positions when switching streams and return character 25 at file end. The guest connects input through FDP 7 and disconnects it through FDP 2 on close.

### How catalogue input works

The terminal accepts one text file with a name of up to eight letters or digits. `FAULTS`, `PAGE` and `IMPIP` read it a page at a time.

1. The terminal asks Director for file information (172). The [Usercode Director](src/terminal-boot.ts) and [resident IMP Director](docs/fileswitch.txt) leave the matching directory address in a local scratch word at 1116. The IMP version withholds it if another connection has an incompatible mode. The ordinary service reply is unchanged.
2. The [terminal's Director interface](src/director.ts) checks the directory chain and five header bytes. It passes the backing addresses of up to seven extents to the launcher. The terminal's connection window remains available to load `#IMPIOBJ`.
3. The [activity Director](src/impi-runtime.ts) reserves one slot per extent. FDP 7 connects the input in mode 6. The guest permits information, input and disconnection requests for this entry. The [pager](src/timeshare.ts) resolves each incoming page against the selected catalogue extents. IMPIP reads the flushed login backing store. PAGE and FAULTS access the terminal's current frame, drum site or disc block.
4. The stream routine reads the terminal's four-byte count and skips the leading S. It supplies a final newline if needed, leaving the stored file untouched. Standalone tests can still supply text without a parent, using the four-word IMPIS header.

The scratch word, slot markers and mapping are local conventions. The host still checks the extent chain and supplies the page mapping. The selected input is read-only. This does not implement a general system of concurrent file claims.

The [fragmentation test](imp8-tests.mjs) disables the terminal text reader and puts a different file between two input extents. PAGE reads across the boundary with twelve frames and an eight-page drum. A [two-terminal test](multi-tests.mjs) saves a program at one terminal and runs it through IMPIP at the other.

Printer output stays in a memory buffer until the job finishes. There is no spooler or printer accounting. [Named output](#writing-a-catalogue-file-from-imp) uses a separate mode-3 connection.

## Scheduled execution

The terminal and IMPI share a [TimeShare](src/timeshare.ts) instance, its CPU and its pool of physical frames. The command-line launcher creates a time-sharing system with a single job. Both paths use the same interpreter code.

The host stages `#IMPIOBJ` and the two bootstrap runtime pages. [P2](src/runq.ts) reuses the occupied login slot for IMPI and IMPIP. The command subsystem remains in the lower part of the same virtual address space. On completion or cancellation P2 restores its relocation base and completion entry. The activity enters the restart sequence at 12,800. SINTS, INTPERMS and the generated program all use P1 virtual addresses. [The process study](IMPI-PROCESS.md) describes the evidence and the reconstructed memory layout.

The [reconstructed Usercode support](src/impi-runtime.ts) supplies RUN, selected COMREG cells, IOCP, prompt handling, deliberate signal delivery and the limited file operations that IIGEN needs. The integer conversion routine travels with the system file. SINTS issues its own SVC 254 for service 160, SFI 7. The mapped Director checks the two floating-point argument registers and returns the non-student profile through SVC 4.

When IOCP exhausts its input it executes SVC 253. The scheduler saves the register set and takes the process off the runnable queue. The terminal reads the prompt and listing through the stopped process's memory port, which can see data in physical frames, on the drum or on disc. On the next line it posts the input bytes and requeues the same process. A final wait at address 40 lets the terminal collect `#CLOSE` before SVC 2 releases the activity pages and returns to the command interpreter. JOBS shows the completed activity under the same number as the login.

## What is reconstructed

The activity flag, relocation bases, two Director sections, initial linking, console buffers and final output wait are local choices. The guest executes the service routines and scheduler. The four processor weights and console paths above are implemented. Other processor faults and time limits remain outside this reconstruction. Unsupported external calls stop the job.

The S#INT substitute is System 4 code modelled on the exact-integer check in [IMP918S](docs/imp918s.txt), lines 8512–8525. It accepts nonnegative integral operands only. The emulator implements the ED pattern used by SINTS for line numbers. Its short floating-point operations follow the [4-50/4-70 Usercode manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf#page=169), sections 6.8.5, 6.8.9, 6.8.11 and 6.8.14. Short addition retains one hexadecimal guard digit. Short loads and stores preserve the register's low word. The manual is evidence for the instruction family and does not establish every 4/75 detail.

The original compiler version used to build this interpreter is unknown. The editor and diagnostic objects are linked, but full editing, monitoring, general file handling, persistent library management and the mathematical library remain unverified or unsupported. The input buffer holds 65,536 ASCII bytes, including the newline. The usual interactive job limit applies to each request. An active IMPI session is lost on reload.

## Verification

Run `npm run build` after TypeScript changes and `node --test imp8-tests.mjs` for focused checks. The tests exercise the header and branches, direct P12 execution including a negative exponent, real and long-real expressions, integer arrays, retained procedures, deferred loops, rejection of an undeclared name and return through IMPI. A combined loop and array test checks that generated stores leave the low-memory runtime vectors intact.

The loader tests observe P1 entering the embedded loader and binding RUN. They compare the object records before and after linking, check an external data address and an INTPERMS descriptor, and corrupt a link kind and a PERM chain to test rejection. The disc tests exercise both channel paths, inspect the chain and check that the first byte beyond the requested file is inaccessible.

The [file agency tests](imp8-tests.mjs) compile a test copy of the IMPI entry routine with extra calls before RUN. They leave FDP, IIGEN and the archived source unchanged. They exercise a second file alongside II#CODE, verify data after reconnection, check truncation and failed allocation, and attempt a P1 store after removing write access.

The terminal tests compare every connected byte with the build output. They also change the mounted export name and file length separately to check that lookup and loading depend on the volume. A user routine called IMPI takes precedence until its object file is removed. The pressure test runs the example with 12 physical frames and 16 drum pages. It checks for evictions, writebacks, clock interrupts, input waits and eventual release of the frames. A cancellation test checks that the login can enter IMPI again.

In [the multi-user test](multi-tests.mjs), two interpreter jobs run overlapping loops. The test observes both jobs receiving slices while both are runnable. Summing the integers from 1 to 20,000 yields 200,010,000 in one session. The other doubles each term and obtains 400,020,000.

Run `npm run verify:system` to rebuild the guest command interpreter, assemble MINPERM, create a new volume and repeat the process from a saved image. The check compares both library segments, invokes IMPI and evaluates `WRITE(21*2,2)` with the host compiler and assembler entry points disabled.
