# A daytime IMP job on EMAS 781A

Two people can compile different programs at their terminals while a third compilation runs from a deck of cards. All three enter the same page of IMP 9/18. Each has its own writable global linkage area (GLA), stack, source, object and listing. The background process has no console and no connection to either user's directory.

## Try it

Serve `docs/` and open [the batch installation](../../docs/781a-ipl.html?batch). This uses a separate browser database. Existing installations keep their old discs.

1. Sign on as GUEST1 and GUEST2 with DEMO. On both terminals enter `EDIT(S)`, then `%BEGIN`. Enter `WRITE(42,1)` on the left and `WRITE(55,1)` on the right. Finish both with `%ENDOFPROGRAM` and a dot on its own line.
2. Type `IMP(S,O)` in both input boxes. Leave the lines unsent. Under **DEMONS**, tick **Send both terminal lines too** and choose **Read cards**. The reader contains this example.

       //GUEST1A JOB 'EDINBURGH'
       // EXEC IMP
       //SYSIN DD *
       %BEGIN
       WRITE(73,1)
       %ENDOFPROGRAM
       //

3. Check that both terminals report SAVED. The receipt shows the number of batch compiler dispatches and, when observed, the shared IMP frame and three private GLA frames. D in the dispatch strip denotes DEMONS and B denotes the batch process.
4. Enter `RUN(O)` on both terminals for 42 and 55. Choose **Print listing** for the original compiler's listing, 73 and return code 0. The output survives a reload. **Punch SYSIN** saves the source and data as an ISO tape. Add the control records before submitting that tape as another job. **Release output** frees the oldest completed job by submission order.

For a program that reads data, try this complete deck. The A and B records follow the program. The first newline is itself a symbol, so the example reads three symbols and prints 65 and 66.

    //GUEST2 JOB 'INPUT'
    // EXEC IMP
    //SYSIN DD *
    %BEGIN
    %INTEGER I
    READSYMBOL(I)
    WRITE(I,1)
    READSYMBOL(I)
    READSYMBOL(I)
    WRITE(I,1)
    %ENDOFPROGRAM
    A
    B
    //

**Hold** suspends admission. **Start** releases it. To defer a job until **Night**, use `//GUEST1A JOB (PRTY=LOW),'EDINBURGH'`. Ordinary decks run first. **Cancel next waiting job** removes the first eligible class in submission order, falling back to LOW. Printing while offline leaves the job available for another attempt. These are local operator controls. There is no claim that the Edinburgh typewriter used these words.

## What the sources establish

* [The standard subsystem, Report 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt) describes a shared foreground and batch interpreter. DEMONS maintains the outstanding jobs. A special daytime process can run jobs that require no private files. Jobs creating or extending permanent files run in the owner's process when the user is off the terminal. The job name on a card supplies no authority to connect a directory.
* [The October 1972 manual, scans 32–35](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=32) gives the JOB name, delivery string, LOW priority, 40-second step default, EXEC and DD statements and final double slash. [Scans 38–41](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=38) specify default temporary OBJECT, SYSIN on stream 98, printer on 99, compilation failure code 8 and immediate eligibility of file-free submissions. The manual also describes a foreground BATCH command for some file jobs. This reconstruction implements the Job Reception path.
* [Scans 44–46](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=44) distinguish the job document from data documents, describe device queues and give the card, paper tape and printer transformations. The [1976 guide, scan 21](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=21) clarifies how successive double quotes erase preceding characters. In this trial the card reader removes erased characters. It omits the intermediate DEL positions described in 1972.
* [Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt) identifies DEMONS as an executive for unit record devices and describes six streams overnight. The [scheduler notes](../mps74/README.md) explain the penalty for batch work. The [1976 guide, scans 119–121](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=119) describes later DETACH command files, NOW scheduling, FINDJOB and DELETEJOB. The [overnight trial](OVERNIGHT.md) implements these commands using four additional slots on pages 317–332. The trial's existing bare DETACH still disconnects a terminal.

## How the reconstruction works

[DEMONS](cold/spool.imp) accepts a single upper-case control sequence with the spacing shown. A name has six to eight letters or digits and the quoted delivery text has one to nineteen characters. The only EXEC variant is `// EXEC IMP,PARM='NORUN'`. Use `//SYSIN DD *,QUOTES` to retain double quotes on data cards. End a program that reads data with an upper-case `%ENDOFPROGRAM` record. A logical deck fits in 4,096 bytes, each record in 127 characters and a card in 80 columns.

[Device code](../../docs/781a/unit-record.js) accepts ISO card images after character conversion or a byte image of an even-parity tape. The tape reader ignores correctly encoded NUL and DEL and substitutes SUB on bad parity. The punch produces CR LF and even parity. The browser supplies UTC timestamps. The model omits Hollerith sensing, binary mode, feed holes, mechanical timing and device interrupts. The local punch command copies SYSIN. It does not implement program output streams 95 and 97.

File-store page 300 in the reserved part of the first quadrant holds the serial counter, hold, shift, current descriptor and printer state. Four slots start on pages 301, 305, 309 and 313. Each occupies one descriptor page, one SYSIN page and two pages for stream 99. Descriptor words at offsets 0–20 hold state, serial, input length, output length, return code and compile-only flag. Name, delivery and receipt time begin at 32, 48 and 80. States 0 through 4 mean free, ordinary waiting, running, output ready and LOW waiting. On restart DEMONS marks an interrupted running job failed instead of executing it twice. The browser saves disc updates at a P2 wait.

[P2](cold/batch-svc.imp) admits descriptor seven through the existing category scheduler with the batch penalty. A special master on RDU page 31 enters the shared BASEFILE. The [mapping routine](cold/address.imp) selects the active installation and its compiler. Only DEMONS and the batch BCI map the five device buffers in physical frames 40–44. P2 removes those mappings during program and compiler execution. [The batch path](cold/batch.imp) keeps the object temporary. An IOCP line request suspends the program while the [BCI reads SYSIN](cold/batch-read.imp). End of data, unsupported services and processor failures return local code 12. The local 40-second CPU limit covers the whole invocation.

[Printer code](cold/printer.imp) wraps at 132 columns and emits a form feed after 60 lines. The page depth, banner typography, eight KiB limit and codes other than the documented compilation failure are local choices. The browser renders the guest's delivery heading and output and appends the return code. Overprinting, multiple steps, permanent DD files, full original PERM services and accounting for the special card process remain open. The [six-stream installation](SIX-STREAMS.md) accounts for jobs run in their owners’ processes.

## Archive checks

I found no verified 781A DEMONS source, job descriptor listing, operator dialogue or contemporary output for this particular job. The example above is new. The [earlier Hayes investigation](../../729-COMMS-HISTORY.md) records the 1973 and 1974 references and the journal search. A further title and author search did not locate the projected paper. The 183 distinct ARCH4/75 names in the [Edinburgh catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt) include no named DEMONS, BATCH, JOB or SPOOL source. This cannot exclude a member of a packed file. The [three surviving help files](ARCHIVE-EVIDENCE.md#catalogue-and-source-checks) yielded no matching EXEC IMP deck. The [March 1978 operations instructions, scan 7](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/Operations.pdf#page=7) give `S/BATCHSTREAMS 2` for SPOOLR on the 2900. I found no evidence that the 4/75 used this console syntax.

* [ERCM09.BATCHS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-a/gen/batchs) is dated 5 January 1982 in the source and calls the DEIMOS task loader.
* ERCM09.NODEMONS defines NODEMON and calls NODEGRAPHS. NODEMON3S describes a node statistics package. The apparent DEMONS suffix comes from NODE, MON and S.
* [ECSC02.JOBGENS](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc02/emas-a/jobgens) is dated February 1982. [CRJOBS](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc02/emas-a/save/crjobs) calls EMAS3 in 1989. Requests for JOB, JJOB and MAKEJOBS returned HTTP 403. Their contents remain unverified.

I also checked all 32 scanned pages of the [1978 Spooler notes](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/Spooler.pdf) and five pages of the [1979 Jobber note](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/Jobber.pdf) by OCR. Both identify the EMAS 2900. In particular, [Spooler scan 17](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/Spooler.pdf#page=17) gives a 256-byte INFOF record returned to a caller. Its size describes an enquiry result on the later machine. It cannot establish the internal 781A queue layout.

## Reproduction

Run `npm run verify:781a` for the [automated tests](../../781a-batch-tests.mjs). The concurrency check requires overlapping compiler dispatch ranges, three simultaneous references to the same key-3 entry frame, distinct GLA frames, correct results and release of batch workspace. `node verify-781a-bootstrap.mjs` repeats the job on each guest-built pack. With Chrome, playwright-core and the docs server on port 8719, `node verify-781a-batch.mjs` also checks reload, printing, punching and tape input.
