# Generating a replacement 781A system

[Open the two terminals](https://abedegno.github.io/icl-system-4/781a-ipl.html).
If the page recognises an earlier saved pack, follow **Start a separate
installation**. This preserves the old files in their original database.

For a build that includes the compiler, assembler and runtime, follow
the [seven-stage REBUILD procedure](BOOTSTRAP.md).

## Try a change of packs

1. Follow the [two-program example](COLD-BOOT.md) through `RUN(O)`.
   Leave both users signed on. The programs should print 42 and 55.
2. Expand **Operator typewriter**, choose **STATUS** to see the mounted
   unit and choose **BUILD** to enable generation for GUEST1.
3. In the GUEST1 terminal enter `SYSGEN` five times, waiting for
   `VERIFIED` after each command. The operator panel names the next
   stage. The last command should print `PACK READY`.
4. Enter `LOGOUT` on both consoles. A detached user must sign on again
   and log out. Choose **CHANGE** and wait for **Power off · discs
   exchanged**. Then choose **Cold boot**.
5. Check **STATUS**. The new unit should be B if the first was A.
   Sign on again and enter `RUN(O)` for both users. No compilation
   is needed to run the two saved objects.

**CANCEL** withdraws permission to continue the build. **BUILD** starts
over at stage one. **Power off** requests CLOSE and keeps the current pack.
The browser persists the two discs and file store in a single IndexedDB
transaction. An interrupted build leaves the active pack selected. The
stage counter is in core, so a cold boot requires starting the build again.

## What comes from source

[The installation job](cold/sysgen.imp) runs inside the reconstructed
command interpreter. It uses the paged IMP 9/18 compiler already on the
file store. The job reads the lengths and relocation records produced by
LPUT, places each section, binds I#PERM and the stack limit, then reads
each page back and compares all 1,024 words before advancing.

| Stage | Input | Destination |
| --- | --- | --- |
| Runtime | Boot records, device gates, category table, master templates and runtime pages | Initialise all 52 spare pages and the alternate BASEFILE runtime |
| Supervisor | Composed scheduler and privileged IMP source | RDU pages 1–6 and GLA page 7 |
| Director | File, connection and console service source | RDU code page 48 and GLA page 35 |
| DEMONS | Sign-on, index recovery, [batch spooling](BATCH.md) and tape recovery sources | RDU code pages 28–30 and GLA page 36, recovery code and GLA on pages 39–40, [backup executive](ONLINE-BACKUP.md) and VOLUMES code on pages 43–46 and GLA on 47 |
| BASEFILE | Interpreter, loader and generation job source | Alternate public code and private GLA template on the file store |

The [initial installation](cold/build.mjs) supplies a kit at logical page
91,000. Its four source areas begin at offsets 64, 96, 128 and 160.
The kit omits the four compiled objects. The five-stage BUILD still depends on the
installed compiler, preassembled Usercode, runtime pages, tables and
templates. Generating this pack does not reproduce the complete
Edinburgh build from source.

The [Supervisor](cold/generation.imp) accepts transfers from the GUEST1
interpreter through a local SVC. It restricts writes to the spare unit
and alternate subsystem area. The [emulator](../../docs/781a/cold.js)
transfers the page. It never invokes a compiler or linker during the job.
The [worker](../../docs/781a/cold-worker.js) exchanges device attachments
after P2 accepts CHANGE. The replacement selects its matching BASEFILE
through the master templates. The addresses and this pairing are local
conventions. The archive and [overnight commands](OVERNIGHT.md) bring BASEFILE code to five pages. PERM follows on page 5, starting at byte 20,480. Edinburgh could [replace a subsystem independently](../../SYSTEM-GENERATION.md).

## Testing the result

[The restart test](../../781a-sysgen-tests.mjs) checks every RDU byte.
Three bytes select the alternate installation, one in the bootstrap and
one per user master template. It compares the separately generated
BASEFILE pages too, then removes the original BASEFILE and blanks the
first RDU before starting a new CPU. It checks the two program results
and the disc pages actually read.

Run `npm run verify:781a`. For the browser trial serve `docs/` on
localhost port 8719, install Chrome and playwright-core, then run
`SYSGEN=1 node verify-781a-ipl.mjs`. The test blocks a second download
of the seed pack and checks a stale browser tab cannot overwrite the
newer installation.

For the longer round trip run `node verify-781a-generation.mjs`.
It clears the old pack at each exchange, boots A, B and A in succession
and compares the regenerated A with the seed. It also writes a 32-page
source file, restarts the machine, reads every character back and
checks that truncation releases its continuation cell.

## Historical evidence

[Whitfield and Wight, Report 1, equipment and Table 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt)
identify an operator typewriter, PART for parameter passing and operator
control, and FAST for disc, drum and loadup. [Rees, Report 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt)
describes the RDU, shared Director and separate file store.
[Report 4, figure 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=18)
supplies the scheduling categories. The choice of category 17 for a
generation job is local. Its larger drum allowance and releasing work
pages between stages let the compiler run within the printed limits.

The [mirrored system manuals](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/System_Manuals/)
cover EMAS 2900, DEIMOS and communications. I found no 781A operator
handbook, generation deck or production pack there. The [operator
commands](cold/operator.imp), polling at a P2 wait, pack layout and
shutdown sequence are reconstructions. This trial does not import the
1969 RELOADER design, EMAS 729 startup or the later 2900 console syntax.

The [operator message and recovery experiments](BOOTSTRAP.md#interrupting-the-compiler)
follow Reports 3 and 5. A message can interrupt a running GUEST1 job.
Pack changes still require both users to log out. Exchanging system
packs leaves the separate user file store in place.
