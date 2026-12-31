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
and the two working pages at X'1B000' and X'E000'. Physical addresses
vary with frame allocation. This is a time-sharing machine. The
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
branches. It writes one 4 KiB page at X'6C000' on the system disc
and clears the three former copies. The test checks all 2,518 bytes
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
reads. The penultimate command reads just the 1,496-byte common tail
at X'32A28'. It contains the gates, mapping routines and pager hooks.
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
| X'4A' | Any other ordinary frame | Private working data |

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
3. Register 9 addresses the private page at X'4A000'. On the initial
   fault P2 copies the selected template into its first 40 bytes.
   WRITER and KEY follow it. Dirty data goes to the login's backing
   store. The job number at statistics offset 64 distinguishes a
   private reload from initialisation.
4. SWITCH3 hides both translations on return to BCIS. DEVICT clears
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

[Report 2, figure 1 and accompanying text](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt)
places the common code in segment 3 and the Director's IMP static and
stack areas from page 4 of master segment 2. It describes roughly
eleven pages of code associated with DEMONS. The trial shares one
reconstructed extension. Its addresses above are process-relative,
before the emulator's relocation bias. The local catalogue occupies
logical segment 2. A trial using X'14000' for data after allowing
for relocation collided with the startup copy loop. The working
version keeps private data in the former extension page. The R9
convention, owner tag, templates, synchronous SDV 288 request and
eviction policy are local choices.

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
`npm run verify:late-resident` repeats just the extension, login and
8d checks. The browser test takes the URL of wide.html as its argument
and requires Chrome and playwright-core.
