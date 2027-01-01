# Cold booting EMAS 781A

The [cold boot trial](../../docs/781a-ipl.html) starts a 1 MiB 4/75 from reset.
Only the replaceable disc unit (RDU) and file store survive a power cycle.
The original [two terminals](README.md) and [command sessions](COMMANDS.md)
remain separate experiments. Each uses its own startup path.

## Reproduce the restart

Serve `docs/` over HTTP and open `781a-ipl.html`. Expand the initial load
summary to inspect the channel commands. On the first visit the browser
copies [system.bin](../../docs/781a/system.bin) into IndexedDB.

Use **Enter next example** and **Send both lines** nine times, or enter
each row below. The two accounts use the public demonstration password
`DEMO`. Never enter a real password.

| Left | Right |
| --- | --- |
| GUEST1 | GUEST2 |
| DEMO | DEMO |
| EDIT(S) | EDIT(S) |
| %BEGIN | %BEGIN |
| WRITE(42,1) | WRITE(55,1) |
| %ENDOFPROGRAM | %ENDOFPROGRAM |
| . | . |
| IMP(S,O) | IMP(S,O) |
| RUN(O) | RUN(O) |

Both users own files named S and O. The left program prints 42 and the
right prints 55. Send `LOGOUT` on both terminals, choose **Power off**,
then **Cold boot**. Look for **Mounted saved media**. Sign on again and
send `RUN(O)` without editing or compiling. The same results should appear.

The [worker](../../docs/781a/cold-worker.js) commits the two devices
together at a terminal wait. A revision check stops an older tab from
overwriting a newer commit. Reloading during a command loses work since
the last commit. Clearing site data removes all files. A previously
mounted pack stays in use across site updates. Use a fresh browser
profile to try a newly built pack while keeping an old one.

## What runs

1. [Initial load](../../src/ipl.ts) reads the 24-byte record on selector
   110 hexadecimal and follows its command to load 3,072 bytes at 1024.
   [P3 Usercode](cold/ipl.uc) runs at 1536. SDV starts a second chain
   from index, rereading the first two records into scratch storage
   before loading pages 1–15. P3 checks the channel status, loads
   scratchpad registers, sets keys and transfers control to P2.
2. [P2](cold/boot.imp) queues DEMONS first. [DEMONS](cold/demons.imp)
   checks the two active quadrants, reconstructs the bit tables, clears
   stale connections and asks for a system name. A successful password
   check causes [P2](cold/services.imp) to start the corresponding
   virtual processor. LOGOUT checkpoints and retires it.
3. The [Director](cold/director.imp) reads the subsystem identifiers and
   page addresses in the owner's index. The two users share read-only
   BASEFILE code in segment 32. Each has private SS#GLA in segment 33.
   Initial execution starts at user offset 16 with the GLA address in R0.
   The compiler has separate mappings for overlapping low addresses.
4. The [command interpreter](cold/window.imp) uses one mapped file page
   at user offset 7733248. The Director checks owner access and selects
   the backing page. A read connection uses storage key 3 and an update
   uses key 2. Disconnect checkpoints and releases the mapping before
   the descriptor is cleared. Try `PERMIT(S,R)`, attempt an edit and
   check `LIST(S)`. Use `PERMIT(S,RW)` to restore access.

The [offline builder](cold/build.mjs) composes the IMP sources with the
existing scheduler and command trial, assembles the loader and prepares
the initial images. The [running machine](../../docs/781a/cold.js) starts
with empty core and drums. It supplies device transfers, timing, terminal
buffers, tracing and private backing pages. P2 supplies [addresses](cold/address.imp)
and indicates which transfers must complete before it proceeds. After IPL
the Supervisor uses emulator device calls for page transfers. The browser
pauses at a P2 wait and resumes when a line arrives.

## Disc layout and evidence

[Rees, EMAS Report 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt)
describes loading the Supervisor from the RDU, paging system processes
and shared Director code from it, and holding user files separately.
The file management section gives the quadrant sizes, bit tables,
index dimensions and startup consistency checks. The console section
assigns name and password validation to DEMONS. The [1971 reference
manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=21)
provides earlier subsystem entry conventions. [Report 4, figure 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=22)
supplies the 781A designation. These sources do not establish a specific
March 1974 build of IMP 9/18.

| Local medium | Layout in this trial |
| --- | --- |
| RDU | 52 pages of 4,096 bytes. Pages 0–15 hold the load records and resident system, 32–36 master and data templates, 48–51 Director and DEMONS code and runtime. |
| File store | Sparse records after the RDU, each a big-endian four-byte logical page number and one page. Four quadrants of 40,960 pages. |
| First two quadrants | One owner each. The first 5,120 bytes hold allocation bits, followed by name data. The index occupies page 2. Allocation starts at page 720 and searches cyclically. |
| Index | 128-byte header, 128 descriptors of 24 bytes and 224 four-byte cells. Single-page files hold their page number directly in the descriptor. The cells are initialised but unused. |
| Third quadrant | Read-only subsystem and compiler templates starting at page 82,640. The fourth quadrant is unused. |

The [Edinburgh archive](https://history.dcs.ed.ac.uk/archive/os/emas/)
search included [ZZZ](https://history.dcs.ed.ac.uk/archive/os/emas/ZZZ)
and [ZZZ2](https://history.dcs.ed.ac.uk/archive/os/emas/ZZZ2). These
lists and editing commands yielded no 781A pack, MAGIPLS or DUMPSRCE.
Their coverage is incomplete. See also the [system generation investigation](../../SYSTEM-GENERATION.md).

The loader, record boundaries, selector, system addresses, descriptor fields,
hash, service numbers and assignment of the startup scan to DEMONS are
reconstruction choices. The image represents logical data fields. Physical
tracks, original bootstrap records and an operator shutdown sequence remain
unverified. The two consoles have fixed accounts. The trial omits additional
consoles on one process, cross-owner access, semaphore contention, multi-page
extents and the full DEMONS device service. The editor and PERMIT syntax are
local. Power off terminates the worker after both users log out.

## Verification

Run `npm run build:781a` to regenerate the media and `npm run verify:781a`
to compare the installed bytes with a fresh build and run the tests.
[Fault tests](../../781a-cold-tests.mjs) cover damaged channel commands,
incorrect completion status, bad index ownership, invalid subsystem
addresses, duplicate page claims and recovery after a stale connection.
With Chrome and playwright-core available, serve `docs/` on port 8719 and
run `node verify-781a-ipl.mjs`. The browser test blocks downloads of
`system.bin` after power off. It still needs the emulator scripts.
