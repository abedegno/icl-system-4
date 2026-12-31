# How the two terminals start on late EMAS-A

[Open the two-user trial](https://abedegno.github.io/icl-system-4/wide.html).
Enter `#LISTSFI` on both terminals. Both report LASTBASE. Send
`IMP(HELLO,ONE)` and `IMP(HELLO,TWO)` together, then run `R(ONE)` and
`R(TWO)`. Each should print 55. Save discs from this edition separately.
This build needs the new IPL record lengths. Keep discs saved with earlier editions separate.

## What the guest builds

The [engineering job](verify-resident-rdu.mjs) starts from the
[second-generation RDU](LATE-RDU.md). It borrows four IP source slots
on a disposable copy. The host prepares Usercode from the same local
templates used in the earlier trial. Guest IMP 9/18 compiles RDUJOB.
The guest assembler ASSS builds the Supervisor fault routine and four
Director variants covering two accounts and two reader positions.

[The installation fragment](archive/newcli/extend-rdu.imp) places the
trap routine at X'3300', extends the activity bounds, sets the initial
interrupt mask, routes the console and installs the shared page read
and login branches. It stores the Director variants in the last four
4 KiB pages of the six system blocks. Each includes the index, library
and permission services. These positions and the duplication of code
are local choices. Tests compare each 2,563-byte body with the earlier
assembler output and check eleven Supervisor regions after IPL.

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
The last command reads 8 KiB of account indexes into X'4E000'. The four
extension bodies stay on the replaceable disc unit (RDU). The emulator presents the
fields in order. The destination addresses and counts come from
the assembled BOOTS deck. Older seven-command images are rejected.

[MAPDIR](archive/newcli/mapdir.uc) continues SELECTDIR in processor
state 2. On first dispatch it fills the 255 segment entries and 23
private frame addresses. On each terminal dispatch it matches the
counted login name against the two index headers. The account and
reader number select an RDU offset. P2 checks the gate words and
copies three short entry sequences to the live service page. The
initial manager has its own name offset and skips this step.

| Virtual page | Physical frame | Purpose |
|---|---|---|
| X'39' | X'31' | Shared directory |
| X'48' and X'49' | X'4E' and X'4F' | Account indexes |
| X'4A' | Any ordinary frame from X'09' to X'1F' | Current Director extension |

## A fault on the first Director call

[Report 2, introduction](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=8)
describes Director using the ordinary virtual memory system. The
[reconstructed Supervisor](docs/supers.txt#L364-L550) therefore uses
the same 23 frames for Director and other private pages.

1. SWITCH3 enables the directory and indexes. The first instruction
   fetch at X'4A000' finds an absent page and raises a page turn.
2. P2 searches the frame records for a free frame. Under pressure it
   chooses the oldest reference timestamp, invalidates the previous
   translation and writes back a changed page if necessary.
3. [DREAD](archive/newcli/page-dir.uc) requests a page from the RDU.
   The emulator transfers 4 KiB to the staging area. P2 checks the
   gate words, copies the page into the selected frame, builds the
   page table entry and retries the interrupted instruction.
4. The extension contains writable fields including WRITER and KEY.
   After a dirty write succeeds, DWRITE records the owning job number
   at offset 64 in its statistics area. Subsequent faults read that
   job's private backing page. The system disc remains unchanged.
5. SWITCH3 clears the valid bit when control returns to BCIS. P2
   clears an evicted entry completely. On resumption DREMAP restores
   the frame with the valid bit set only for an active Director.

The [two-user check](verify-resident-pair.mjs) observes three RDU reads,
one private write and 21 private reads per login during the HELLO trial
in either login order. It checks frame reuse by other virtual pages,
compares every private reload with the saved bytes and follows the
mapping during BCIS and Director execution. Corrupting a gate stops
the affected login. A simulated failed read leaves the frame free
and the page absent.

Edinburgh describes shared Director code associated with DEMONS.
Our four variants mix instructions and private state in one page.
They use private frames. The layout, synchronous SDV 288 request
using R4 and R5, job tag and replacement policy are local conventions.
The surviving description establishes the paging mechanism without
specifying these details.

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
