# Edinburgh, 24 August 1972

[Load the reconstruction](https://abedegno.github.io/icl-system-4/729.html) and choose **Run example**. Watch service 97. It should run twice. The first request starts a process for the console. After `JOB` and `STOP`, DEMONS starts the same subsystem in the background. Its output goes to a file and then to the line printer.

The date and version come from an actual [metering printout, Table 6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=11). It gives service numbers and counts for a day at Edinburgh. It gives no Director revision, link addresses, instruction listings or boot records. **729 is the target of the reconstruction.** The guest code here is new IMP and Usercode. The [archive notes](PRESERVATION.md) explain why a listing labelled Director 714 or CEDRIC 703 would still be useful.

## Two experiments

* Select **LOAD**, press **Enter** and log in with `GUEST1` and `EMAS`. Type `LOGOUT`, press **Enter** and log in again. Look for `PROCESS RUNNING`. Repeat with `STOP` and the next login says `PROCESS STARTED`. Both logins request service 97. Only a new process receives report 1.
* Type `WRITE` and give it a line of text. Select **LOAD** again, log in and type `READ`. LOAD starts with a fresh processor and keeps the disc. Refreshing the browser restores the factory image. `SHARED` reads SYSTEM.NOTICE using an individual grant. `DENIED` asks for unshared write access to the same file.

The commands, credentials, fixed time of noon and sample files belong to the demonstration. Use only the public demonstration password.

## What the processor executes

1. [System generation](make-729.mjs) assembles the loader and gates and runs IMP 9/18 over four sources. The output is [one disc image](docs/emas729.rdu). The first 24 bytes start IPL. A 256-byte RELOADER issues SDV and reads two 64 KiB records into core starting at hexadecimal 4000. The paged area starts at file offset 21000 hex. The record sizes, positions, device selectors and linkage are local choices.
2. [P3](docs/729control.uc) loads processor state and the segment table pointer. [P2 MAIN](docs/729mains.txt) runs with physical addresses. [The P2 gates](docs/729main.uc) switch to paged P1, save and restore process registers, invalidate translation cells and drive I/O. P3 takes page turns and supervisor calls. A page turn returns to the interrupted instruction.
3. [The segment 3 entry](docs/729perm.uc) touches the private master page, calls [Director](docs/729directors.txt) and enters the subsystem mapped by Director. [DEMONS](docs/729demonss.txt) runs first. Its successful login requests a process from P2. P2 checks for a detached session and switches to [the user subsystem](docs/729users.txt).
4. [The TypeScript machine adapter](src/emas729.ts) supplies IPL records, page transfers, console lines and printer output. It steps one CPU until the input device has no line ready. It has no entry-point breakpoints or guest command dispatch. Input is synchronous. There is no simulation of a communications multiplexer interrupt or of another user running while this console waits.

The [1969 EMAP experiment](CONTROL4.md) has its own entry, guest sources, service conventions and recovery procedure. No CONTROL4, JOBS or PRIORITY code runs on this path. Both builds use the same machine and IMP relocation tools.

## Memory and services

Whitfield and Wight give [the configuration](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=4) and [module sizes in hexadecimal, Table 2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=8). The seven resident entries sum to 97,152 bytes of code and 39,928 bytes of static data. Their text allows roughly 96 KiB for code and 128 KiB for data and buffers. We reserve the first 224 KiB of 768 KiB and retain the size table at image offset 20400 hex. These are budgets. The much smaller reconstruction combines several functions in MAIN and has no TAPE implementation. No original physical link map has been established.

| Virtual segment | Use in the experiment |
| --- | --- |
| 1 | Common page with 128-byte input and output buffers |
| 2 | Private master page with disc mappings and a fault counter. Director globals, stack and save area occupy pages 4–6 |
| 3 | Shared Director code and runtime with a small entry gate |
| 4–31 | Shared file system range. Only the two indexes and two bitmap/name pages are populated |
| 32–33 | Subsystem code and private data selected by name in the index header |
| 34 | Temporary single-page file connection |

The segment roles follow [Rees, Figure 1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=11) and [his subsystem startup description](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=23). The archive copies of both reports carry April 1974 covers. Whitfield and Wight appeared in November 1973. Rees may describe changes since August 1972. Our master page offsets and frame assignments are experimental. Each supported backing page has a fixed frame once fetched. There is no drum migration, replacement algorithm or general scheduler.

[MAIN-Q and the parameter diagram](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=9) describe 192 common 32-byte blocks. The guest puts the first request for a resident service on MAIN-Q in arrival order. Further requests queue on that service. Paged heads use the same pool separately. The six halfwords are DSNO, DACT, SSNO, SACT, unused and LINK. P1 passes the block through four floating-point registers. Replies use SACT as DACT.

The panel reads guest counts for services 26, 33, 38, 50, 57, 59, 97 and 106. Their functions agree with Table 6. The activity numbers, paged recipients 130–132, SVC 254 and action payloads are local. The example counts measure our workload. Comparing them to the Edinburgh shift would say little about historical performance.

## Files, restart and login

[Rees, Figures 2–4](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=21) gives a 128-byte header, 128 descriptors of 24 bytes and 224 four-byte list cells per index. The guest handles direct extents and checks chains of sixteen-page sections. Permissions combine the owner or individual grant with the grant to everyone. The four bits represent shared read, shared read/write, unshared read and unshared read/write. Director writes the master page to connect a file. Disconnect removes the mapping and asks P2 to invalidate translations and write back writable pages.

At [restart](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=27) Director clears stale connections, compares owners with the name table, recounts pages and rebuilds a 40,960-bit quadrant map with 720 pages reserved. Bad extents or overlapping claims stop startup. One bounded allocation search creates GUEST1.SPOOL. Only sites 720–731 participate in that search. The header offsets, hash, collision handling and small pool of backed pages are local. The single container combines replaceable disc and file storage. It cannot model independent spindle or quadrant failures.

The [1971 login instructions](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=24), [reports 1 and 6](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=91) and [Rees’s account of DEMONS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=28) support the visible distinction between starting and joining. P2 delivers the reports through a local shared area. Accounting covers successful logins and file page totals. There is one console, one user slot and one pending job. The job writes a fixed line. No billing, card reader or general batch language is implemented.

## Reproduction

Run `npm ci`, then `npm test`. For just this path run `npm run build && node --test 729-tests.mjs`. [The tests](729-tests.mjs) change the name table, a permission cell and the subsystem name independently. They also remove a required page and corrupt file indexes before IPL.

SYSTEM.IMP918 contains the project's compiler sections and relocation records in a local container. SYSTEM.MINPERM holds the runtime seed. The executable pages are linked at generation time and use patched runtime gates. This console cannot yet load the compiler file and compile an arbitrary program. The compiler version used to build EMAS 729 remains unknown.
