# Edinburgh, 24 August 1972

[Load the reconstruction](https://abedegno.github.io/icl-system-4/729.html) and choose **Run example**. Watch service 97. It should run twice. The first request starts a process for the console. After `JOB` and `STOP`, DEMONS starts the same subsystem in the background. Its output goes to a file and then to the line printer.

The date and version come from an actual [metering printout, Table 6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=11). It gives service numbers and counts for a day at Edinburgh. It gives no Director revision, link addresses, instruction listings or boot records. **729 is the target of the reconstruction.** The guest code here is new IMP and Usercode. The [archive notes](PRESERVATION.md) explain why a listing labelled Director 714 or CEDRIC 703 would still be useful.

## Console experiments

* Select **LOAD**, press **Enter** and log in with `GUEST1` and `EMAS`. Type `LOGOUT`, press **Enter** and log in again. Look for `PROCESS RUNNING`. Repeat with `STOP` and the next login says `PROCESS STARTED`. Both logins request service 97. Only a new process receives report 1.
* Type `WRITE` and give it a line of text. Select **LOAD** again, log in and type `READ`. LOAD starts with a fresh processor and keeps the disc. Refreshing the browser restores the factory image. `SHARED` reads SYSTEM.NOTICE using an individual grant. `DENIED` asks for unshared write access to the same file.

* **Run two users** starts GUEST1 on line 1 and GUEST2 on line 2. Each adds the integers from 1 to 60,000. Switch console to inspect the other transcript. The regression test observes P1 execution in the order 1, 2, 1, 2 before both return to the prompt. Each has a private NOTE and master segment. The command and Director code pages are shared.
* **Run two compilers** replaces TEST and TESTOBJ in both accounts. Both copies of IMP compile the same filename, then both programs run. Look for USER1 on the first console and USER2 on the second.
* Try the [MATRIX exercise](729-DIRECTOR.md) to connect the same file at different addresses in two processes.
* Select **Dump and reload** while waiting for a line. Log in again and read your note. The service counters start afresh.

WORK, the demonstration credentials, fixed time of noon and sample files are local choices. Use only the public demonstration password.

## What the processor executes

1. [The bootstrap builder](make-729.mjs) assembles the loader and gates and runs IMP 9/18 over sixteen sources. The output is [one disc image](docs/emas729.rdu). The first 24 bytes start IPL. A 256-byte RELOADER issues SDV and reads three 64 KiB records into core starting at hexadecimal 4000 and a 16 KiB linker record at 33000 hex. The paged area starts at file offset 21000 hex. The record sizes, positions, device selectors and linkage are local choices.
2. [P3](docs/729control.uc) loads processor state and the segment table pointer. [P2 MAIN](docs/729mains.txt) runs with physical addresses. [The P2 gates](docs/729main.uc) switch to paged P1, save and restore process registers, invalidate translation cells and drive I/O. P3 takes page turns, supervisor calls and channel 1 completions. A page turn returns to the interrupted instruction.
3. [The segment 3 entry](docs/729perm.uc) touches the private master page, calls [Director](docs/729directors.txt) and enters the subsystem mapped by Director. [DEMONS](docs/729demonss.txt) runs first. Its successful login requests a process from P2. P2 checks for a detached session and switches to [the user subsystem](docs/729users.txt).
4. [The TypeScript machine adapter](src/emas729.ts) supplies IPL records, page transfers, console lines and printer output. It steps one CPU until the input device has no line ready. It has no entry-point breakpoints or guest command dispatch. The two line buffers are selected by a local port number. The browser supplies line events. A separate device input accepts bytes already typed. P2 handles block boundaries and output carriage returns. Character timing and multiplexer interrupts remain unmodelled.

The [1969 EMAP experiment](CONTROL4.md) has its own entry, guest sources, service conventions and recovery procedure. No CONTROL4, JOBS or PRIORITY code runs on this path. Both builds use the same machine and IMP relocation tools.

## Memory and services

Whitfield and Wight give [the configuration](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=4) and [module sizes in hexadecimal, Table 2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=8). The seven resident entries sum to 97,152 bytes of code and 39,928 bytes of static data. Their text allows roughly 96 KiB for code and 128 KiB for data and buffers. We reserve the first 224 KiB of 768 KiB and retain the size table at image offset 20400 hex. These are budgets. The much smaller reconstruction combines several functions in MAIN and has only a dump writer for tape. No original physical link map has been established.

| Virtual segment | Use in the experiment |
| --- | --- |
| 1 | Common page with 128-byte input and output buffers and two separate editor pages |
| 2 | Private master page with disc mappings and a fault counter. Director globals, stack and save area occupy pages 4–6 |
| 3 | Shared Director code and runtime with a small entry gate |
| 4–31 | Shared file system range. Only the three indexes and two bitmap/name pages are populated |
| 32–33 | Subsystem code and private data selected by name in the index header |
| 34 | Temporary single-page file connection |
| 35–63 | [Director connections](729-DIRECTOR.md) for the two test accounts |

The segment roles follow [Rees, Figure 1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=11) and [his subsystem startup description](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=23). The archive copies of both reports carry April 1974 covers. Whitfield and Wight appeared in November 1973. Rees may describe changes since August 1972. Our master page offsets and frame assignments are experimental. P2 assigns frames on demand. Each account has its own bounded application frame pool.

[MAIN-Q and the parameter diagram](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=9) describe 192 common 32-byte blocks. The guest puts the first request for a resident service on MAIN-Q in arrival order. Further requests queue on that service. Paged heads use the same pool separately. The six halfwords are DSNO, DACT, SSNO, SACT, unused and LINK. P1 passes the block through four floating-point registers. Replies use SACT as DACT.

The panel reads guest counts for services 26, 29, 33, 38, 50, 55, 57, 59, 63, 73, 77, 97 and 106. Some count internal calls directly. Their functions agree with Table 6. The activity numbers, paged recipients 130–132, SVC 254 and action payloads are local. The example counts measure our workload. Comparing them to the Edinburgh shift would say little about historical performance.

## From the login report to a command

The [service audit](729-SERVICES.md) separates the functions in the August 1972 printout from the interface in the earlier manual. The console routines in this build are new IMP and Usercode. Their behaviour can be tested independently of the reconstructed command interpreter.

1. DEMONS authenticates the user. [MAIN](docs/729mains.txt) queues report 1 on process creation and report 6 on console login. A returning user gets only 6. A background job gets only 1 with reason 1.
2. [The user subsystem](docs/729users.txt) takes the reports with POFF. It passes the console number from report 6 to [COUPLE INPUT and COUPLE OUTPUT][couple]. Stream zero is the choice of this subsystem.
3. The [Usercode gate](docs/729perm.uc) puts GET INPUT in a 32-byte record with SACT 11 and calls [PON, service 216][pon]. A separate [POFF, service 217][poff] supplies a writable reply buffer. Ordinary calls use the four floating-point registers and SVC 254.
4. The [guest console routine](docs/729consoles.txt) queues both reports and completed requests in arrival order. For a pending read it retains the destination and tag while the caller continues. An empty POFF suspends the process. On input, P2 copies the completed block, puts the saved tag in DACT and completes the waiting POFF. A line alone cannot complete a POFF with no outstanding GET.
5. PUT OUTPUT supplies the line and LF. The guest adds CR before a bare LF and sends at most 128 bytes per transfer. LOGOUT decouples both streams and calls 211 before returning to DEMONS. STOP also ends the process through the local scheduler entry.

The [independent test client](729-tests.mjs) replaces the command program on a disposable disc, then boots normally. It submits a capacity query while a GET is pending, collects the later request's reply first, cancels the GET and verifies the aborted reply. Other checks cover SACT 127, all 32 positions and wraparound, overflow, incomplete input following a complete block, ETX, EM and the 128-byte limit. No test inserts an entry into the running queue.

The queue locations, selectors 302–303 and the dispatch split between P2 and the paged subsystem are local. Each account has one console. Calls accept bounded buffers in segment 1. A process with an invalid PON is stopped because 729 lacks the full INVALID SVC recovery mechanism. Line events and pretyped bytes are separate device inputs. The browser accepts 80-character commands, with no WAIT/CONTINUE flow control. A line sent to a sleeping process without a GET is discarded. Waiting in P2 for the output interrupt leaves no in-flight operation for KILL OUTPUT. The ordinary paged terminal and the basefile experiment retain their own startup paths.

[couple]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=82
[pon]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=89
[poff]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=90

## Admission and CPU dispatch

[Tables 4 and 5, p. 337](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=10) supply all 15 [categories](729-categories.mjs) and the four selection frequencies. A new user starts in category 1 with a 44-page allocation, a second of CPU time and a 125 ms working-set interval. DEMONS starts in category 2 with 13 pages. These are the authors’ published settings. The metering printout does not establish every constant used that August.

[The P2 scheduler](docs/729schedules.txt) uses four FIFO queues for admission to core. Its circular table contains 21, 8, 2 and 1 entries respectively. The exact ordering is our choice. It skips empty queues but holds a selected head until enough pages are free. One run queue rotates after at most 30,000 P1 instructions. Charging a microsecond per instruction is a timing approximation to the [30 ms limit on p. 343](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=16). End of slice alone does not cause eviction.

[Page 344](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=17) distinguishes NCY1 for exhaustion of core, NCY2 for exhaustion of CPU allocation, NCY3 for reduction in size and NCY4 for sleep. The local NCY3 test uses the next smaller allocation on CPU exhaustion. The scheduler records private working-set samples, dispatches and CPU ticks. The tiny command processes do not exercise every category. The compiler runs exclusively in its own workspace. There is no operator-controlled population limit or full accounting tariff.

## Page movement

[The account on pp. 340–341](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=13) gives the jobs of the five paging routines. [The new guest storage code](docs/729storages.txt) implements a bounded version.

| Routine | Guest action |
| --- | --- |
| ACTIVEGIVE | Stage the master page from disc to a drum |
| COREGIVE | Bring back private pages held on drum |
| PAGETURN | Resolve a missing translation and retry in P1 |
| CORETAKE | Sample and clear use/change bits and transfer cold or sleeping private pages to drum |
| ACTIVETAKE | Write back dirty file data and discard retired private mappings |

Two 2 MiB drums provide 1,024 physical pages. The paper reports 1,016 available. The local mapping stripes slots across both drums. Two sparse disc-file devices each expose two 40,960-page quadrants, matching Rees’s usable geometry for the nominal 350M devices. The small demonstration volume populates only the first quadrant. The replaceable disc and file pages are packaged together for download. Only that packaged area survives a fresh LOAD.

The reconstruction uses frames 57–95 for the subsystem. P2 maintains a map from backing slots to frames, a reverse map and a process mask for shared mappings. A new user inherits the Director translation even if another process brought the page into core. The tests check that two users share one Director frame and require a single disc read. Private pages can surrender their frames on transfer to drum. The small set of backed pages fits in the pool.

The [child pager](docs/729pagers.txt) uses 43 frames per user for 2,048 virtual pages each. The scheduler changes the active page tables and saves each replacement cursor alongside the interrupted registers. Frames 100–142 and drum slots 128–571 serve GUEST1. Frames 144–186 and slots 572–1015 serve GUEST2. It samples storage keys, gives referenced frames a second chance and records victims in a block table backed by drum slots 128–1015. A page turn restores the last copy and retries the interrupted instruction. The complete compiler rebuild exercises replacement. The frame split, replacement rule and table layouts are local choices.

The channel moves words while instructions execute. Line input, line output, drum, disc file and raw pack operations raise channel 1 on completion. The P2 mask enables that channel. [P3](docs/729control.uc) recognises weight 12, increments the count at 2592, sets byte 2596 and resumes P2. The gates wait on that byte and request status once. This local protocol serialises requests. Typeahead and the printer still use synchronous transfers. We lack the installed controller command formats, character interrupts, sector queues, arm ordering and limbo queue. See [the controller and DEMONS evidence](729-COMMS-HISTORY.md).

## Files, restart and login

[Rees, Figures 2–4](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=21) gives a 128-byte header, 128 descriptors of 24 bytes and 224 four-byte list cells per index. The guest handles direct extents and checks chains of sixteen-page sections. Permissions combine the owner or individual grant with the grant to everyone. The four bits represent shared read, shared read/write, unshared read and unshared read/write. Director writes the master page to connect a file. Disconnect removes the mapping and asks P2 to invalidate translations and write back writable pages.

At [restart](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=27) Director clears stale connections, compares owners with the name table, recounts pages and rebuilds a 40,960-bit quadrant map with 720 pages reserved. Bad extents or overlapping claims stop startup. One bounded allocation search creates GUEST1.SPOOL. Only sites 720–731 participate in that search. The header offsets, hash, collision handling and small pool of backed pages are local. The single container combines replaceable disc and file storage. It cannot model independent spindle or quadrant failures.

The [1971 login instructions](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=24), [reports 1 and 6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=91) and [Rees’s account of DEMONS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=28) support the visible distinction between starting and joining. P2 queues reports in a per-process ring. The interpreter retrieves them with POFF. Accounting covers successful logins and file page totals. Two console lines are paired with demonstration accounts. Each can request a pending job. The job writes a fixed line. No billing, card reader or general batch language is implemented.

### Inspecting the online index

At the prompt try `FLIST` and `FILEANAL(NEWIMP)`. The latter reports 32 pages as `X000020`. [Appendix 2 of the subsystem paper](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=7) identifies both commands. The historical FILEANAL also interpreted file contents. This version only displays a page count.

The [paged Director extension](docs/729indexs.txt) handles the file list. The [Director experiments](729-DIRECTOR.md) cover services 160–174, including owner-qualified connections. See the manual for [172](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=69) and [173](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=70). FLIST reads the counted name at the start of each 20-byte record. The final word is the file length in pages. The Director now owns the single-page editor lookup and allocation code previously in BCI. These calls use a local second Director entry, with a separate GLA and the same stack as the first entry. The two entries must never be nested.

## Reproduction

Run `npm ci`, then `npm test`. For just this path run `npm run build && node --test 729-tests.mjs 729-director-tests.mjs 729-comms-tests.mjs 729-tape-tests.mjs`. [The tests](729-tests.mjs) change the name table, a permission cell and the subsystem name independently. They also remove a required page and corrupt file indexes before IPL.

## Rebuild the compiler on the guest disc

Select **Run IMP example**. The browser types these lines into the first console after login.

```text
EDIT(TEST)
%BEGIN
PRINTSTRING("HELLO EDINBURGH")
NEWLINE
%ENDOFPROGRAM
.END
IMP(TEST,TESTOBJ)
RUN(TESTOBJ)
```

When you see `HELLO EDINBURGH`, enter the following commands one at a time. Allow a few minutes for the first command. The browser updates the instruction and transfer counts as the machine runs.

```text
IMP(IMP918S,NEWIMP)
NEWIMP(TEST,REBUILT)
RUN(REBUILT)
```

The first command starts the prelinked copy of IMP 9/18 and reads [the archived source](docs/imp918s.txt) from 97 disc pages. P1 produces five sections and 87 linkage records. [P2](docs/729results.txt) retrieves the result through the page tables, faulting pages back from drum when necessary. It writes a 114,184-byte object to your reserved 32-page file, starting with the last page and finishing with the header. This ordering offers no guarantee of recovery if a write is interrupted.

The second command invokes the [guest loader](docs/729loaders.txt) on that file. The third should print the same greeting. The [regression test](729-tests.mjs) checks the main-program flag, compares 112,048 bytes across all five sections with the bootstrap image and compares every decoded link. It then erases the bootstrap code and globals from a test disc, boots again and compiles and runs a fresh program. The low-page service gates, adapted MINPERM and system files remain in place. The result establishes reproducibility for this compiler and runtime. We have no evidence identifying the compiler revision installed on 24 August 1972.

### Rebuilding the 729 IMP units

Enter `IMP(CONSOLES,SYSOBJ)`, then `FILEANAL(SYSOBJ)`. Running `IMP(BCIS,SYSOBJ)` replaces that object. The input files are MAINS, SCHEDULS, STORAGES, PAGERS, RESULTS, CONSOLES, USERS, DEMONSS, DIRECTOS, BCIS, INDEXS, LOADERS, LINKS, FILES, CONNECTS and SHELLS. These names are local abbreviations. The sixteen sources are the reconstruction's own IMP units.

The volume builder puts the source at sites 964–1011 using the compiler's upper-case convention outside quoted strings. Director resolves the selected SYSTEM file and its grant. The guest pager reads its extent, and the existing IMP 9/18 writes to a private two-page SYSOBJ. The test compares every section and the raw link records with a separate compilation of each source. The tests use the same compiler revision in both paths. Agreement establishes reproducibility only.

### Building and booting a replacement disc

Start with console 2 unused. If it has a session, use `STOP` there first. `LOGOUT` leaves a detached process. Log in to console 1 as `GUEST1` with password `EMAS`. Use one of the following routes. Both overwrite ARCHOBJ, SYSOBJ and SS#LIST. The longer route also replaces NEWIMP.

| Compiler | Commands in order |
| --- | --- |
| Supplied IMP 9/18 | `GENERATE` |
| Guest-built IMP 9/18 | `IMP(IMP918S,NEWIMP)` then `GENERATE(NEWIMP)` |

Wait for `SYSTEM DISC READY`. Select **Load generated disc**, press Enter and log in. Try `READ` or compile a program. A normal LOAD before mounting loses the spare. Refreshing the browser restores the packaged volume. The spare is a snapshot of the packed part of the disc at the start of generation. Changes made later on the old disc stay there.

1. The [guest command](docs/729users.txt) asks Director for the compiler and checks the source grants. The [P2 linker](docs/729links.txt) invalidates the spare IPL header, carries over file pages and fixed tables, and clears the regions reserved for rebuilt code and globals. It retains the initial PERM bytes before each gate.
2. P1 first compiles ASSS from disc into ARCHOBJ and loads it. P2 writes the assembler to the spare. P1 then compiles the sixteen units in turn. After each job P2 reads the object, checks section bounds and link offsets, binds I#PERM, sets the stack limit and relocates types 18–21. It writes text and the separate global areas, including the Director and index globals for each process. The new linker goes on the spare like any other resident unit.
3. The [archived ASSS assembler](729-assembly.md) processes CONTROL, DUMP, MAIN, DISPATCH, PERM, LOADER and IPL in paged P1. P2 installs the gate bodies after their ORG gaps. The last write supplies the first 24 bytes of the [IPL record](docs/729ipl.uc).
4. Mounting creates a fresh CPU and empty drums. The new machine obtains the load records from the spare. There is no call to the bootstrap builder, host compiler or host linker during generation or IPL.

[Tests](729-tests.mjs) compare the executable regions to the bootstrap, then change both the login text in USERS and a spare word in the IPL deck. The next generation must display the changed greeting, contain the marked word and compile and run a fresh program. The NEWIMP test checks for compiler object reads without page loads of the supplied compiler text or globals. Missing permission for MAINS, an empty NEWIMP and an unknown relocation type must each leave the spare unbootable.

This is a rebuild of the reconstructed components. The initial pack still supplies the compiler low page, the assembler exit, adapted MINPERM, SKIMP service code, initial register and mapping tables, catalogue, file data and source decks. No recovered Edinburgh link map, generation script or boot disc establishes these addresses or commands. See [the linker and printout investigation](729-LINK-HISTORY.md). The 1969 system remains separate.

### Archived programs on 729

Enter `HANOI` to compile SKIMPAS through SKIMPES and AI918 into six eight-page parts of ARCHOBJ. The guest links them in P1 and runs the HANOI example with fixed input `3 1 3 0`. Expect seven moves and `STOPPED AT 50$, 395 INSTRUCTIONS EXECUTED`. The stream support is prebuilt. The interpreter derives from a later listing. This is a compatibility experiment on the reconstruction.

Type `EDIT(SKIMPI)`, then enter the following lines, including the editor terminator and command.

```text
%ROUTINE %SPEC WRITE(%INTEGER N,W)
%ROUTINE %SPEC NEWLINE
%BEGIN
%INTEGER X
X=6*7
WRITE(X,1)
NEWLINE
%ENDOFPROGRAM
.END
SKIMP
```

Look for `42` and `STOPPED AT   13`. This local batch command recompiles SKIMPS and SKIMPAIS on every run into two eight-page regions of ARCHOBJ. The guest loader links both, reads the archived grammar and the edited deck and uses the [reconstructed batch streams](src/skimp.ts). SKIMPO stays in virtual memory. There is no separate run-time data deck. The service code is carried over on the pack. These stream conventions draw on later documentation and do not date the programs to August 1972.

To compile an individual listing use `IMP(POP2V11S,ARCHOBJ)`. Each successful compilation replaces the previous object. ARCHOBJ has 48 pages to accommodate AI2LOG72. It is separate from the one-page RUN path.

| Input | Current extent of the 729 experiment |
| --- | --- |
| SKIMPS, SKIMPAIS | Compiled, linked and executed together |
| SKIMPAS through SKIMPES | Compiled and linked together by HANOI |
| AI918 | [Dialect conversion](src/skimp-mk2.ts) of the later SKIMPAI listing for 9/18 |
| AI2LOG72 | Object only. Graphics, external data and dictionary services remain open |
| POP2V11S | External routines only. The bootstrap and work-file services remain open |
| SINTS | 8e object only. Requires interpreter support, external data and dynamic services |

The [POP-2 routine](docs/ecmi05/pop2v11s.txt#L2-L16) identifies itself as 8 January 1978. Its 28,592-byte object defines POP2 as an external entry and has 36 linkage records. A command would need a calling frame, OUTFILE and the stream 15 dictionary [requested at startup](docs/ecmi05/pop2v11s.txt#L2034). The original POPSET11 is still missing.

[AI2LOG72](docs/ecmi05/ai2log72.txt#L1-L30) is LOGO **7.2**, dated January 1979. Its 175,824-byte object has 103 linkage records. Its code alone exceeds the 128 KiB RUN limit and its private data exceeds a single globals page. The [earlier LOGO and POP-2 experiments](EDINBURGH.md) describe the editions and reconstructed services. Neither listing establishes the application software installed on 729.

[SINTS](docs/sints-8e.txt#L701) produced 76,760 bytes and 124 linkage records. The ordinary loader now binds external data in small objects. SINTS still needs the interpreter library and its run-time services. The [8e library search](IMPI-SEARCH.md) explains why the provenance of IIGEN, LOAD and SIGNAL matters.

Run `node 729-archive-proof.mjs` to compare the five sections and linkage bytes of each paged result with a separate run of IMP 9/18. This tests transport and reproducibility, not correspondence with a recovered Edinburgh binary. Earlier demonstrations use another environment and are not invoked by the 729 commands.

### Files and diagnostics

The [command interpreter](docs/729bcis.txt) accepts uppercase commands. `EDIT` replaces a file when you enter `.END`. Use `.CANCEL` to abandon the change. `LIST(TEST)` displays the saved text. The editor accepts up to 80 characters per line and 2,300 source bytes including newlines. Ordinary objects occupy one page. The two users share a pool of 20 new file sites. The archived source and the two NEWIMP files have separate extents.

`LIST(SS#LIST)` displays up to 4,092 bytes of the last compiler listing. Try putting an undeclared name in the program. The compiler reports the fault and leaves any previous object intact. The original one-line demonstration still accepts `WRITE` followed by a line of IMP and then `IMP(NOTE,OBJECT)`.

For a runtime test, put `WRITE(20//X,2)` inside a routine taking an integer X and call it with zero. The [processor specification, interrupt table](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=52) assigns divide error weight 104. P3 passes the interrupt to P2. The console shows the next PC and R11 in hexadecimal. P2 also inspects R4–R9 for frame addresses and reports saved links at offset 60 that point into the two program ranges. These are candidate return addresses. Recursion, missing frames and the absence of a source line map limit the trace.

### Linking two programs

Compile these lines with `IMP(LIB,LIBOBJ)` after entering them using `EDIT(LIB)` and saving with `.END`.

```imp
%EXTERNALROUTINE TALK
PRINTSTRING("FROM LIB")
NEWLINE
%END
%ENDOFFILE
```

Use the following as TEST and compile it with `IMP(TEST,TESTOBJ)`.

```imp
%BEGIN
%DYNAMICROUTINESPEC TALK
TALK
TALK
%ENDOFPROGRAM
```

On a fresh account `RUN(TESTOBJ)` reports `UNRESOLVED TALK`. Type `INSERTFILE(LIBOBJ)` and repeat the run. You should see two lines saying `FROM LIB`. The [first call](docs/729loader.uc) loads the library and replaces three words in the caller’s general linkage area with the code, globals and entry addresses. The second call goes straight to TALK. The tests also check that an untaken dynamic call causes no library read and that an external reference binds at load time.

[Millard, Rees and Whitfield](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=2) distinguish the basic command interpreter, File Directory Package (FDP) and Environment Definition and Control Package (EDCP). Their [calling sequence](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=4), [compiler arguments](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=5) and [command list](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=7) guide these experiments. That account postdates 729.

The reconstruction recognises a fixed command set, remembers up to four inserted filenames per account in insertion order and uses IMP’s LPUT records directly. Types 11–13 cover routine entries and references, 14–15 bind external data with size checks, 16 supplies a local workspace binding and 18–21 relocate addresses. The guest resolves definitions before references across the inserted group. Each inserted object must fit one page. Linked library indexes, shared read-only application code and EDCP logical device selection remain open. The editor, filenames for rebuilding, object envelope, SVC 253 and return gates are local. The [two-user test](729-director-tests.mjs) queues simultaneous compilations and runs under identical filenames with distinct output. See also the [tape recovery test](729-TAPE.md).

## Crash experiment

[Whitfield and Wight, p. 334](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=7) describe dumping to magnetic tape and reloading after a crash. The experiment raises a power interrupt at a console wait. [P4 Usercode](docs/729dump.uc) writes 192 consecutive 4 KiB core records and a 2,080-byte trailer. That trailer holds 136 scratchpad words including translation cells, followed by 1,536 storage keys. P4 saves the first two pages before reusing low core as a buffer. Director checks the disc indexes on the subsequent fresh IPL. The dump does not resume an interrupted job.

The record structure follows [DUMPSRCE](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/dumpsrce.txt), adjusted from its 1 MiB ceiling to 768 KiB. Our resident P4 routine uses a local channel gate. It omits tape labels, the backwards IPL, P3 register repair and transport controls. The separate [tape experiments](TAPE.md) run the complete MAGIPLS and DUMPSRCE listings on fresh processors. Neither listing has been dated to release 729.
