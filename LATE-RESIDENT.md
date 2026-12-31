# How the two terminals start on late EMAS-A

[Open the two-user trial](https://abedegno.github.io/icl-system-4/wide.html).
Enter `#LISTSFI` on both terminals. Both report LASTBASE. Send
`IMP(HELLO,ONE)` and `IMP(HELLO,TWO)` together, then run `R(ONE)` and
`R(TWO)`. Each should print 55. Keep discs from earlier editions separate.

## Watching two users share Director

Open **Trace shared Director instructions** on a fresh disc. Use
**Send both** once for each row. The two users create their own LOCAL
libraries and grant each other shared read access.

| GUEST1 | GUEST2 |
|---|---|
| `USERLIB(LOCAL)` | `USERLIB(LOCAL)` |
| `PERMITLIB(LOCAL,GUEST2,RS)` | `PERMITLIB(LOCAL,GUEST1,RS)` |

On one Chrome run the monitor showed the instructions at X'13000'
and the two working pages at X'1B000' and X'E000'. These physical
addresses vary with frame allocation. The two master pages occupied
fixed frames at X'34000' and X'35000'. This is a time-sharing machine. The
[observer](archive/newcli/library-worker.mjs) samples the two processes
on successive turns, requires both private pages to remain resident,
and rejects a match if another RDU page read took place between samples.
Reusing a frame after eviction cannot by itself produce a match.

## What the guest builds

The [engineering job](verify-resident-rdu.mjs) starts from the
[second-generation RDU](LATE-RDU.md). It borrows the IP0 source slot
on a disposable copy. The [deck builder](archive/toal78/disc-director.mjs)
extracts account and reader values from the previous four variants
and verifies that the remaining instruction sources agree. Guest IMP
9/18 compiles RDUJOB. The guest assembler ASSS builds the Supervisor
fault routine and one Director extension.

[The installer](archive/newcli/extend-rdu.imp) places the trap routine
at X'3300', extends the activity bounds, sets the initial interrupt
mask, routes the console and installs the shared page read and login
branches. It writes the shared extension at X'6C000' and the new
master-page routines at X'6D000' on the system disc. The two remaining
obsolete copies are cleared. The test checks all 2,518 bytes
of the assembled body, four short initialisation records, the gate
words and eleven Supervisor regions after IPL.

[The two-user test](verify-resident-pair.mjs) combines that system drive
with the existing file store. It preserves the account indexes in the
gap after the initial 16 KiB. It boots twice, reversing the login order.
Each user executes 404 instructions in segment 33 during #LISTSFI.
The index records two readers and returns to zero after logout.
PACK deliberately aligns BCIS on a segment boundary for this test.

## Loading and mapping the Director

The guest RELOADER starts a nine-command chain after the two initial
reads. The penultimate command reads 5,592 bytes
at X'32A28'. The first 1,496 bytes contain the gates, mapping routines
and pager hooks. The next page holds the master-page routines.
The last command reads 8 KiB of account indexes into X'4E000'. The shared
extension instructions stay on the replaceable disc unit (RDU). The emulator presents the
fields in order. The destination addresses and counts come from
the assembled BOOTS deck. Older seven-command images are rejected.

[MAPDIR](archive/newcli/mapdir.uc) continues SELECTDIR in processor
state 2. On first dispatch it fills the 255 segment entries and 23
pageable frame addresses. On each terminal dispatch it matches the
counted login name against the two index headers. The account and
reader number select a 40-byte template. P2 checks the gate words and
copies three short entry sequences to the live service page. The
initial manager has its own name offset and skips this step.

| Virtual page | Physical frame | Purpose |
|---|---|---|
| X'39' | X'31' | Shared directory |
| X'48' and X'49' | X'4E' and X'4F' | Account indexes |
| X'34' | Any ordinary frame from X'09' to X'1F' | Shared read-only Director instructions |
| X'20' | X'34' or X'35' | Private master page |
| X'21'–X'23' | None | Reserved for expansion of the master page |
| X'24' | Any other ordinary frame | Private Director working data |

## What belongs in segment 2

[Report 1, figure 3 and text](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt)
says the Supervisor needs the master page when it brings a process into
core. The rest can come in on demand. Director maintained the file
mappings. The master page also held space for saved registers and page
usage records. [Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt)
describes a history spanning four periods in the multiprogramming set.

[Rees, Report 2, figure 1 and text](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt)
places the IMP static area and stack from page 4 onwards. Pages 4–6
usually sufficed. Pages 1–3 allowed for expansion that proved unnecessary.
With sixteen 4 KiB pages per segment, the master page begins at X'20000'
and the working area at X'24000'. These are process-relative addresses.
The emulator adds X'10000' before hardware translation, so logical
segment 2 uses hardware table entry 3. This convention applies equally
to the shared instructions in logical segment 3.

### Inside the master page

The surviving descriptions establish the purposes of these tables.
The byte positions, field widths and mode numbers below are choices
for this reconstruction. All offsets are decimal from X'20000'.

| Bytes | Contents |
|---|---|
| 0–39 | Initial values for the private working page |
| 44–63 | Login number, faults, evictions, writes and prunes |
| 64–72 | Residency count, current bitmap offset and resume flag |
| 128–239 | User context |
| 256–367 | Director context |
| 512–1535 | Disc byte address for each of 256 segments, zero when disconnected |
| 1536–1791 | Access class per segment, 1 private writable and 2 read shared |
| 1792–2047 | First mapped page within each segment |
| 2048–4095 | Four 512-byte bitmaps, one bit per logical page |

The [guest Supervisor](archive/newcli/master.uc) sets up the master
block in segment 2 and the RDU instruction page at page 4 of segment 3.
DREAD uses the segment 3 entry. The [Director](archive/toal78/disc-director.mjs)
writes the two BASEFILE addresses into slots 32 and 33 and maintains
eight library windows in slots 222–229. The emulator's shared file
cache reads those slots. The old physical directory still serves
other connections. The first-page and access arrays describe the
supported windows. Access checks still depend on the service and
the emulator. Unused portions of segment 2 have no backing here.

### Leaving and returning to core

On first admission P2 constructs a clean page, writes it to the file
store and reads it back. Two scratch blocks at X'A000' and X'B000'
follow the file indexes. P2 supplies both addresses to the [channel](archive/toal78/disc.mjs).
Local SDV 297 reads a page and SDV 298 writes one. The transfers are
synchronous. A login starts afresh even when its reader has been used
before. The scratch blocks are meaningful only during that login.

At an SVC boundary P3 snapshots the outgoing register set. CPUGIVE
records the interrupted context on a scheduling stop. Report 1 lists
the program counter, general registers and floating-point registers.
Here each copy holds four control words including the PC, sixteen
general registers and four double-length floating-point registers.
The Director copy records the suspended or exiting service. Director
still enters through the local gate.

P2 writes the page when a terminal sleeps for input. On wake it reads
the page, checks the owner and fixed mappings, and reloads the user
registers. An activity completion may already have redirected the
queued PC to the mailbox routine. In that case the newer queued
context carries the result. Restoring the previous user registers
there lost the return from IMP 8d.

### Recording four periods

Report 4 ends a residency on sleep or exhaustion of a local allocation.
This trial can recognise terminal sleep. A clock interrupt alone leaves
the current bitmap in use. Each new admission clears the oldest slot.
Page zero uses the high bit of the first byte. P2 samples the ordinary
23 frames before eviction and at CPUGIVE. A separate emulated reference
latch leaves the original pruning counters undisturbed. The history
covers that pool, including the common Director code. Fixed frames and
the separate shared-file cache are outside the sample.

The [disc restoration test](verify-resident-master.mjs) clears each
master frame, overwrites the queued general and floating-point register
copies, then issues #LISTSFI five times per login. It checks the
restored registers before the first P1 instruction, ring wraparound,
preservation of the other login and rejection of failed transfers
and a mismatched owner.

The [account loader](archive/toal78/disc.mjs) moves the compatibility
export lists to logical segments 216–217 for this edition. It sets
the low-page EXPORTS operand when attaching a terminal. The saved
catalogue still occupies the same disc blocks.

## A fault on the first Director call

[Report 2, introduction](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=8)
describes Director using the ordinary virtual memory system. The
[reconstructed Supervisor](docs/supers.txt#L364-L550) therefore uses
the same 23 frames for Director and other private pages.

1. SWITCH3 enables the directory and indexes. The first fetch at
   X'34000' raises a page turn if the shared instructions are absent.
2. P2 uses the ordinary free-frame search and replacement policy.
   [DREAD](archive/newcli/page-dir.uc) requests the page from the RDU
   and checks the gate words. P2 gives the frame a common owner tag
   X'4100', outside the range of login records. Subsequent Director
   calls from either process can use the same frame.
3. Register 9 addresses the private page at X'24000'. On the initial
   fault P2 copies the selected template into its first 40 bytes.
   WRITER and KEY follow it. Dirty data goes to the login's backing
   store. The job number at statistics offset 64 distinguishes a
   private reload from initialisation.
4. SWITCH3 hides the master, data and code translations on return to BCIS. DEVICT clears
   the shared translation regardless of which login needs the frame.
   The next code fault reads from the RDU again. A dirty common frame
   would stop the machine.

The [two-user test](verify-resident-pair.mjs) runs both login orders,
checks the permission cells and compares the entire shared frame with
the disc image. It verifies that writes to the instruction page are
refused and that private pages survive eviction. A damaged gate stops
login. An injected channel failure leaves the page absent and releases
the frame.

## Where the reconstruction differs

The reports describe an earlier Edinburgh system. I have found no
late EMAS-A listing confirming that all the details survived unchanged.
Edinburgh shared about eleven pages of Director code associated with
DEMONS. This trial shares one reconstructed extension. It retains
the baseline service page and the local R9 convention, owner tag,
synchronous SDV 288 request and eviction policy.

The two master frames remain reserved while their owners sleep.
The reconstructed scheduler has no Edinburgh category transitions or
local store quotas. Report 4 describes three working-set calculations
for different levels of pressure on drum space. The [1974 scheduling experiment](archive/mps74/README.md) reads the
recorded history and runs those calculations in IMP. The terminal keeps
its existing frame replacement policy.
Live metering counters, ordinary private file backing and several
system mappings remain outside the master page.

The host still supplies the baseline service page and reader slot,
emulates the channel, handles shared BASEFILE and program cache
mappings, and saves the indexes on logout. It also retains a separate
access check on Director addresses. The late-A boot option leaves
EMAS 729 and the 1969 reconstruction on their existing paths.

## Evidence for the disc layout

[ERCC Report 1](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt)
lists three replaceable drives of 7.5 Mbytes each.
[Report 7](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.ocr.txt)
also gives that capacity. [Report 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=8)
distinguishes loading the Supervisor from paging in the system processes.
The fixed store's cylinder figures cannot establish the geometry of the
replaceable drive. The 409,600-byte trial drive models selected contents.
The track format, directory records and Director page map remain open.
A surviving IPL listing or system pack with its channel programs would
let us test these assumptions.

## Why MONITOR was silent

The reconstructed command interpreter checked only the first word of
the shared area. An integer array in our test put a 16-byte descriptor
before the first block marker. [INDIAGS FIND BLOCK](archive/impis.txt#L11003-L11025)
searches successive words and checks the line number. The [local guard](archive/newcli/find-block.imp)
now follows that search within the segment. The [four tests](verify-late-monitor.mjs)
find the marker at 0, 16, 0 and 16 bytes for scalar, array, record and
combined declarations respectively. All print SCALAR = 15. IMP 9/18
still omits the array and record names from this diagnostic table.

The [8d experiment](verify-resident-8d.mjs) replaces #IMPIOBJ only in a
private copy. After BCIS releases the terminal, Director connects the
file. The host starts the interpreter activity in the same login's
memory and checks the process record at each input stop. The original
8d interpreter evaluates A=A*8 for A=11 and prints 88. BCIS then
answers #LISTSFI again. Loading FRAMEO through the older catalogue
operation 16 failed. The [external caller control](verify-late-impi.mjs)
still uses an independent 8d terminal for MON_A=MON_A*8 and GREEN 88.
The public BREAKIN reader remains limited. Its distribution retains
the March 8.5 image.

## Repeating the trial

After the [wide and maintenance builds](LATE-WIDE.md#repeating-the-build)
run `npm run verify:late-rdu`, then `npm run build:late-wide-page`.
With cross.disc, public.disc and rdu2.disc already prepared,
`npm run verify:late-resident` repeats just the extension, login, master-page and
8d checks. The browser test takes the URL of wide.html as its argument
and requires Chrome and playwright-core.
