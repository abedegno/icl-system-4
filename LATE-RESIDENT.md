# How the two terminals start on late EMAS-A

[Open the two-user trial](https://abedegno.github.io/icl-system-4/wide.html).
Enter `#LISTSFI` on both terminals. Both report LASTBASE. Send
`IMP(HELLO,ONE)` and `IMP(HELLO,TWO)` together, then run `R(ONE)` and
`R(TWO)`. Each should print 55. Save discs from this edition separately.
Earlier wide discs lack the new Director pages.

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

The host still attaches the underlying service image, chooses one of
the four pages and copies the extension and its three entry sequences
at login. It also supplies the IPL interface, page mappings, channel
completion and terminal transport. The guest handles the catalogue
requests. The guest-built pages remove the need to assemble those
extensions at login. This experiment uses a separate late-A boot
option. EMAS 729 and the 1969 reconstruction retain their own paths.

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
