# Edinburgh, 24 August 1972

[Load the reconstruction](https://abedegno.github.io/icl-system-4/729.html) and choose **Run example**. Watch service 97. It should run twice. The first request starts a process for the console. After `JOB` and `STOP`, DEMONS starts the same subsystem in the background. Its output goes to a file and then to the line printer.

The date and version come from an actual [metering printout, Table 6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=11). It gives service numbers and counts for a day at Edinburgh. It gives no Director revision, link addresses, instruction listings or boot records. **729 is the target of the reconstruction.** The guest code here is new IMP and Usercode. The [archive notes](PRESERVATION.md) explain why a listing labelled Director 714 or CEDRIC 703 would still be useful.

## Console experiments

* Select **LOAD**, press **Enter** and log in with `GUEST1` and `EMAS`. Type `LOGOUT`, press **Enter** and log in again. Look for `PROCESS RUNNING`. Repeat with `STOP` and the next login says `PROCESS STARTED`. Both logins request service 97. Only a new process receives report 1.
* Type `WRITE` and give it a line of text. Select **LOAD** again, log in and type `READ`. LOAD starts with a fresh processor and keeps the disc. Refreshing the browser restores the factory image. `SHARED` reads SYSTEM.NOTICE using an individual grant. `DENIED` asks for unshared write access to the same file.

* **Run two users** starts GUEST1 on line 1 and GUEST2 on line 2. Each adds the integers from 1 to 60,000. Switch console to inspect the other transcript. The regression test observes P1 execution in the order 1, 2, 1, 2 before both return to the prompt. Each has a private NOTE and master segment. The command and Director code pages are shared.
* Select **Dump and reload** while waiting for a line. Log in again and read your note. The service counters start afresh.

WORK, the demonstration credentials, fixed time of noon and sample files are local choices. Use only the public demonstration password.

## What the processor executes

1. [System generation](make-729.mjs) assembles the loader and gates and runs IMP 9/18 over six sources. The output is [one disc image](docs/emas729.rdu). The first 24 bytes start IPL. A 256-byte RELOADER issues SDV and reads two 64 KiB records into core starting at hexadecimal 4000. The paged area starts at file offset 21000 hex. The record sizes, positions, device selectors and linkage are local choices.
2. [P3](docs/729control.uc) loads processor state and the segment table pointer. [P2 MAIN](docs/729mains.txt) runs with physical addresses. [The P2 gates](docs/729main.uc) switch to paged P1, save and restore process registers, invalidate translation cells and drive I/O. P3 takes page turns and supervisor calls. A page turn returns to the interrupted instruction.
3. [The segment 3 entry](docs/729perm.uc) touches the private master page, calls [Director](docs/729directors.txt) and enters the subsystem mapped by Director. [DEMONS](docs/729demonss.txt) runs first. Its successful login requests a process from P2. P2 checks for a detached session and switches to [the user subsystem](docs/729users.txt).
4. [The TypeScript machine adapter](src/emas729.ts) supplies IPL records, page transfers, console lines and printer output. It steps one CPU until the input device has no line ready. It has no entry-point breakpoints or guest command dispatch. The two line buffers are selected by a local port number. The input adapter supplies complete lines. Character timing and multiplexer interrupts remain unmodelled.

The [1969 EMAP experiment](CONTROL4.md) has its own entry, guest sources, service conventions and recovery procedure. No CONTROL4, JOBS or PRIORITY code runs on this path. Both builds use the same machine and IMP relocation tools.

## Memory and services

Whitfield and Wight give [the configuration](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=4) and [module sizes in hexadecimal, Table 2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=8). The seven resident entries sum to 97,152 bytes of code and 39,928 bytes of static data. Their text allows roughly 96 KiB for code and 128 KiB for data and buffers. We reserve the first 224 KiB of 768 KiB and retain the size table at image offset 20400 hex. These are budgets. The much smaller reconstruction combines several functions in MAIN and has only a dump writer for tape. No original physical link map has been established.

| Virtual segment | Use in the experiment |
| --- | --- |
| 1 | Common page with 128-byte input and output buffers |
| 2 | Private master page with disc mappings and a fault counter. Director globals, stack and save area occupy pages 4–6 |
| 3 | Shared Director code and runtime with a small entry gate |
| 4–31 | Shared file system range. Only the three indexes and two bitmap/name pages are populated |
| 32–33 | Subsystem code and private data selected by name in the index header |
| 34 | Temporary single-page file connection |

The segment roles follow [Rees, Figure 1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=11) and [his subsystem startup description](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=23). The archive copies of both reports carry April 1974 covers. Whitfield and Wight appeared in November 1973. Rees may describe changes since August 1972. Our master page offsets and frame assignments are experimental. Each supported system page has a fixed frame for use while resident. Compiler workspace has a separate bounded frame pool.

[MAIN-Q and the parameter diagram](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=9) describe 192 common 32-byte blocks. The guest puts the first request for a resident service on MAIN-Q in arrival order. Further requests queue on that service. Paged heads use the same pool separately. The six halfwords are DSNO, DACT, SSNO, SACT, unused and LINK. P1 passes the block through four floating-point registers. Replies use SACT as DACT.

The panel reads guest counts for services 26, 29, 33, 38, 50, 55, 57, 59, 63, 73, 77, 97 and 106. Some count internal calls directly. Their functions agree with Table 6. The activity numbers, paged recipients 130–132, SVC 254 and action payloads are local. The example counts measure our workload. Comparing them to the Edinburgh shift would say little about historical performance.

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

The channel transfers words while P2 executes. The guest polls completion, with a single outstanding page transfer. The original used interrupts, sector queues, disc arm ordering and a limbo queue. Their timing, shared page wait chains and dynamic frame allocation under full machine pressure remain open. The history shift and threshold for eviction are local. The compiler and permanently resident shared pages are outside this policy.

## Files, restart and login

[Rees, Figures 2–4](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=21) gives a 128-byte header, 128 descriptors of 24 bytes and 224 four-byte list cells per index. The guest handles direct extents and checks chains of sixteen-page sections. Permissions combine the owner or individual grant with the grant to everyone. The four bits represent shared read, shared read/write, unshared read and unshared read/write. Director writes the master page to connect a file. Disconnect removes the mapping and asks P2 to invalidate translations and write back writable pages.

At [restart](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=27) Director clears stale connections, compares owners with the name table, recounts pages and rebuilds a 40,960-bit quadrant map with 720 pages reserved. Bad extents or overlapping claims stop startup. One bounded allocation search creates GUEST1.SPOOL. Only sites 720–731 participate in that search. The header offsets, hash, collision handling and small pool of backed pages are local. The single container combines replaceable disc and file storage. It cannot model independent spindle or quadrant failures.

The [1971 login instructions](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=24), [reports 1 and 6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=91) and [Rees’s account of DEMONS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=28) support the visible distinction between starting and joining. P2 delivers the reports through a local shared area. Accounting covers successful logins and file page totals. Two console lines are paired with demonstration accounts. Each can request a pending job. The job writes a fixed line. No billing, card reader or general batch language is implemented.

## Reproduction

Run `npm ci`, then `npm test`. For just this path run `npm run build && node --test 729-tests.mjs`. [The tests](729-tests.mjs) change the name table, a permission cell and the subsystem name independently. They also remove a required page and corrupt file indexes before IPL.

## Compiling from a guest file

Enter `WRITE`, then the following single line in upper case.

```imp
%BEGIN;%INTEGER I;I=2+2;%ENDOFPROGRAM
```

Enter `IMP(NOTE,OBJECT)`. Director checks the system file permissions and the two compiler extents. The processor faults in the prelinked SYSTEM.IMP918 and SYSTEM.MINPERM pages from disc. The compiler reads a copy of NOTE and writes through LPUT. The guest saves the output in OBJECT and the listing in SS#LIST. A failed compile leaves the old object intact. The shorter `IMP` prompt is a local convenience.

[Millard, Rees and Whitfield, p. 217](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=5) describe the parameter order and default listing name in a later account. The command recogniser accepts the fixed example filenames only. Source is limited to one 80-byte line. Object output fits one page and listing text is capped at 4,092 bytes. The compiler version used for 729 is unknown. The prelink format, workspace, SVC 253, compiler return gate and small command interpreter are local. There is no general dynamic loader or RUN command on this path.

## Crash experiment

[Whitfield and Wight, p. 334](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=7) describe dumping to magnetic tape and reloading after a crash. The experiment raises a power interrupt at a console wait. [P4 Usercode](docs/729dump.uc) saves scratch registers, writes twelve 64 KiB records and signals tape end. A fresh machine starts IPL from the same disc and Director checks the indexes before login. The tape is diagnostic. The documents do not establish a means to resume an interrupted program from it. The trigger, dump layout and record sizes are experimental.
