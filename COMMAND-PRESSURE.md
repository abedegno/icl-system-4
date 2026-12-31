# When does FLIST leave core?

Run `node verify-command-pressure.mjs` from the repository root. The
[test](verify-command-pressure.mjs) reads the disc embedded in
[the two-terminal trial](docs/libraries.html). Its changes stay in memory.
The disc, loader and guest command interpreter all belong to the late
EMAS-A reconstruction. No other subsystem image is involved.

## What Edinburgh documented

H. Whitfield and A. S. Wight describe the 4/75 paging system in
[EMAS—The Edinburgh Multi-Access System, 1973](https://doi.org/10.1093/comjnl/16.4.331).
Their [account of paging](https://scispace.com/pdf/emas-the-edinburgh-multi-access-system-2hnx7h7mnq.pdf#page=11)
distinguishes the common shared active memory table (SAM) from the page
in transit table (PIT). The SAM led processes to the same physical copy
of a shared page. The PIT recorded processes waiting for a transfer already
under way. A fault could be satisfied by updating a mapping if the page
was already in core. The system managed working sets across core, drum
and disc.

This describes an earlier service. It supports checking for page reuse
and distinguishing mapping faults from transfers. It does not establish
how long a disconnected FLIST page survived on the late service.

## Experiment

GUEST1 compiles the [test FLIST](archive/newcli/flist.imp) into FLO in
MATH and logs off. After a cold mount GUEST1 appends GUEST1.MATH. GUEST2 runs
INSERTFILE(GUEST1.FLO). Reading the exports during insertion brings
FLO into core before either FLIST call. GUEST1 runs it in segment 223
and GUEST2 in segment 222.
The driver observes the Director reader count, the physical frame in the
instruction mapping and transfers of the first page of FLO. No operation
in the driver forces an eviction.

| Guest operation | FLO frame address | Shared pool reads | FLO reads |
|---|---:|---:|---:|
| GUEST1 FLIST | 135168 | 0 | 0 |
| GUEST2 FLIST | 135168 | 0 | 0 |
| GUEST1 FLIST | 135168 | 0 | 0 |
| GUEST2 FLIST | 135168 | 0 | 0 |
| GUEST2 IMP(HELLO,LOADTEST) | Absent on return | 34 | 0 |
| GUEST1 FLIST | 131072 | 2 | 1 |
| GUEST2 FLIST | 131072 | 0 | 0 |

These are observations with the 65,144-byte BASEFILE. The compiler
caused 20 shared page evictions. The next FLIST needed two shared reads.
Counting transfers by backing buffer showed that only one fetched FLO.
The second user then executed the same physical page without another
FLO read. The Director reader count fell to zero after each command.
GUEST1 saw its original directory throughout. LOADTEST appeared in
GUEST2's listing.

The command releases its connection between calls. Only the physical page stays available for reuse. There is no assumed timeout or permanent pin.

The assertions allow frame addresses and compiler read counts to vary.
They require reuse across users, eviction during compilation, exactly
one retrieval of FLO on the subsequent call and reuse by the other user.

## Limits

The experimental [frame allocator](src/basefile-rdu.ts) tracks touches
and selects the least recently used slot when all 16 public program
frames are occupied. [The disc adapter](archive/toal78/disc.mjs) provides
one stable copy of each cold extent. The first page of this FLO contains
its executable code. Compiler and foreign library pages compete in the
same pool. BASEFILE uses a separate pool.

Transfers here are synchronous. This test cannot establish how the
Edinburgh Supervisor handled concurrent faults on an incoming page,
which working sets retained a page, or whether a later request would
hit the drum. The measured frame lifetimes apply to this emulator.
