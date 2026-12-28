# Where did IMPI run?

**The evidence strongly favours an activity in the logged-in user's process.** The system manual gives the process rule, the subsystem designers describe how commands are entered, and the Edinburgh listing shows what IMPI did before and after the call to RUN. No surviving execution trace or complete contemporary RUN implementation has been identified here.

## Evidence and limits

* The [System Reference Manual, 1 September 1971, B2.1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=21) allows one process per username. Login starts the process. Director connects its base code and private global linkage area (GLA). The standard subsystem takes control. This describes the general rule in 1971.
* Millard, Rees and Whitfield, [The Standard EMAS Subsystem, pp. 213–214](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=1) ([publication record](https://eprints.ncl.ac.uk/157964), 1975), place Director in each user's virtual memory. The command processor treats a command name as a routine name. The loader finds the program file and the routine receives a string. Their [discussion of batch work, p. 218](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=6) distinguishes work in a user's own process from jobs in special batch processes. An interactive IMPI command fits the former model.
* [Robertson's guide](archive/impis.txt#L14173) tells the user to append CONLIB.IMPILIB and issue IMPI. The nearby [ECSC17.IMPILIB instruction](archive/impis.txt#L13717) belongs to SOAP. Neither reference gives a binary index layout.
* [INTSYSS](archive/impis.txt#L10038) supplies the owner and object name, declares RUN as a dynamic routine and holds the activity state. [IMPI](archive/impis.txt#L10635) guards against re-entry, sets INTSIZE and calls RUN with CONLIB.IMPIOBJ by default. After RUN returns it prints `#CLOSE`, uses COMREG(25) and deletes II#CODE. [IMPIP](archive/impis.txt#L10658) defines and selects stream 78, sets flags and calls IMPI. IMPIT and ITEST change the object selection. [I8INIT](archive/impis.txt#L10082) checks IMPIUSE, set by the calling routine. These dependencies are consistent with a shared activity environment. A returning call alone would not prove process identity.

The call to RUN and the code that follows it are visible. The intervening allocation of virtual addresses, exact Director code and lifetime of every GLA are uncertain. In particular IMPIUSE is set on entry and is not explicitly cleared on this return path. The emulator starts fresh interpreter globals for each invocation.

## File Directory Package

Run `node audit-impi.mjs` to check the [archive member hashes](impi-members.tsv) and list call sites. Line numbers refer to the combined [IMPIS listing](archive/impis.txt) except where a different source is linked. Counts include branches that the emulator may never execute.

| Member | Calls | Lines and purpose |
| --- | ---: | --- |
| NEWEDS | 8 | [818, 840, 853](archive/impis.txt#L818) disconnect. [876](archive/impis.txt#L876) reads shared. [903, 905, 907, 910](archive/impis.txt#L903) create, remove, retry creation and connect output. |
| SINTS 8d | 6 | FDP 28 E at [2473](archive/impis.txt#L2473), [2577](archive/impis.txt#L2577), [3538](archive/impis.txt#L3538) and [8905](archive/impis.txt#L8905) resolves a dynamic call, PERM, an external procedure and diagnostics. FDP 28 X at [3070](archive/impis.txt#L3070) and [7640](archive/impis.txt#L7640) resolves data. |
| INTSYSS | 7 | [10609, 10613, 10618, 10619, 10625, 10629](archive/impis.txt#L10603) implement IIGEN. [10655](archive/impis.txt#L10655) destroys II#CODE. |
| SOAPS | 9 | [11911](archive/impis.txt#L11911) connects. [12089, 12096, 12098, 12101, 12115](archive/impis.txt#L12089) create, read, query, resize and read. [12163, 12185, 12198](archive/impis.txt#L12163) disconnect work, output and input files. |
| VAGRENS | 1 | [12986](archive/impis.txt#L12986) connects an existing file and accepts flags 0 and 5. |

FDP entry numbers belong to the subsystem. Director service numbers form a separate interface. [SINTS](archive/impis.txt#L2509) passes a record to AGENCY 1. [INTSYSS](archive/impis.txt#L10060) and [VAGRENS](archive/impis.txt#L12968) copy 36 bytes including the address of the result flag. AGENCY 2 handles signals. IIGEN itself survives in [INTSYSS](archive/impis.txt#L10603). It queries the file, creates or resizes it as needed, connects or changes mode and returns its address through the argument that supplied the requested size. SINTS uses it for [II#CODE](archive/impis.txt#L2032) and [II#DATA](archive/impis.txt#L8369).

[8e](archive/sints8e.txt#L1412) and [8.5](archive/sints85.txt#L985) instead call a six-argument system LOAD through LOAD EXTERNAL. Each has two calls for E and two for D. The 8d data type is [X](archive/impis.txt#L1675). The [library search](IMPI-SEARCH.md) records the surviving versions and the missing system routines. The catalogue loader described below targets 8d.

## From a name to a call

The [May 1970 Primary Subsystem manual, §5.1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=36) places explicit activity definitions and already loaded entries ahead of library searches. The [later description, pp. 215–216](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=3) gives a one-page index, recursive lookup in append order, the user's tree before MANAGR.BASELIB and the three-word external descriptor. It describes read-only shareable code and private writable globals.

The [guest library commands](src/file-commands.ts) flatten the selected tree before entry. The [IMP loader](src/impi-load.ts) copies that index from a read-only view. When it needs a new file it uses SVC 254 with Director [169 and 170, §§Z3.2.10–11](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=67). The [activity Director](src/impi-runtime.ts) searches the catalogue, connects one or two extents in mode 6 at segment 81 and reports their size. The loader walks the linked lists while connected, stages the sections and relocations, then disconnects by name. List 2 binds statically. List 3 leads to [SINTS DYNAMIC LOAD](archive/impis.txt#L2462), which installs the three replacement words on first call.

The loader reads this project's PACKOBJ format. Its list 6 and 7 conventions, index byte offsets, staging buffer and fixed window are local. Code is copied into private memory after connection. Cross-user sharing of executable pages, full access checks, arbitrary EPD overrides and a recovered CONLIB library remain open. The index is a per-invocation snapshot. A file deleted since insertion can fail to load.

## One virtual address space

The [1971 manual, A1.2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=14) gives a 24-bit address space divided into 64 KiB segments. The [4/75 CPU manual, relocation base register](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=30) specifies that the processor adds the base before page translation. That lets two routines use the same instruction address in different parts of one process.

The [1971 manual’s description of connection](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=16) explains how a file occupies contiguous segments until disconnection. In the subsystem designers’ account, [FDP manages that map](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=2). Their [description of loaded programs](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=4) separates shareable read-only code from each user’s writable global linkage area. The loader supplies code, GLA and entry addresses for an external call. That explains how the same routine could run at different addresses for different users.

The emulator uses processor relocation because both reconstructed environments expect their Director entry at X'10000'. The following addresses are our choices. I have found no evidence that Edinburgh used this split or changed the relocation register on entry to IMPI.

| P1 use | Relocation base | Virtual range after relocation | Protected Director page |
| --- | --- | --- | --- |
| Login and command subsystem | 010000 | 010000–80FFFF | 020000 |
| IMPI or IMPIP | 810000 | 810000–FFFFFF | 820000 |

All addresses in the table are hexadecimal. The backing store starts at virtual 010000. Consequently the two service pages lie at offsets 010000 and 810000 in that store. Standalone programs retain the previous limit of segment 80 hex. P2 selects the limit when dispatching each job. The first segment remains outside the login allocation to avoid the processor's special treatment of low operand addresses.

1. [Login](src/director.ts) installs two service sections in the same address space. The reconstructed sections have different entry code and private data. P3 grants access to the selected page during a Director call.
2. On entry [P2](src/runq.ts) sets the saved P1 relocation base and interrupt mask. The process record, segment table, lower pages and backing store survive. The subsystem waits while the interpreter runs.
3. On exit or cancellation [P2](src/core.ts) releases the activity's upper pages and restores the lower base and the subsystem completion entry. It does not restore a saved console image. Ordinary replacement can evict pages throughout the session.

Residency here means the virtual addresses and their contents survive. Physical frames belong to the time-sharing machine. The emulator stages service pages in dedicated frames on dispatch and can reuse those frames for another login. A single original Director binary and the original RUN linkage remain missing.

## Where TypeScript remains

| Boundary | What happens |
| --- | --- |
| [P2](src/runq.ts) and [scheduler adapter](src/timeshare.ts) | IMPI and IMPIP reuse the login number and physical process record. P2 reinitialises that occupied slot, schedules it and returns through the terminal's completion entry. No second slot, parent association or object message is required. The host tracks the active streams and keeps completed activity statistics for JOBS. |
| [Startup](src/terminal.ts) and [bootstrap](src/imp8.ts) | TypeScript still parses options, initiates guest index preparation, obtains the packaged interpreter, initialises the upper workspace and resets the activity data in its service page. |
| [Storage](src/storage.ts) | Guest Usercode chooses the object extents. The host implements the page aliases, invalidation, drum and disc. Object connections read current lower pages, including dirty frames. On multi-user systems shared catalogue pages are synchronised before entry. No host routine reads an object name to fetch, unpack or relocate that object. |
| [Console and files](src/terminal.ts) | TypeScript delivers input, reads prompts and listings, handles browser persistence and retains trace backing. It still checks IMPIP input extents and initiates output reservations. The guest writes the output and closes the connection. |
| Other programs | Standalone sessions have no login. VAGRANCY, PAGE, FAULTS and ordinary compiled RUN retain their separate execution paths. The BASEFILE relay for compiled RUN is outside this change. The 1969 and EMAS 729 experiments are independent. |

[Tests](imp8-tests.mjs) cover backing-store identity, cached frames on entry, relocation under pressure, cancellation, separate catalogues, first-call binding, retained OWN state, stale entries and stream 9. [Guest rebuild verification](verify-system.mjs) exercises dynamic calls after booting a second generation.
