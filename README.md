# ICL System 4

[Run IMP 9/18 in your browser](https://abedegno.github.io/icl-system-4/) · [Step through assembly](https://abedegno.github.io/icl-system-4/emulator.html) · [Run paged IMP](https://abedegno.github.io/icl-system-4/paged.html) · [Operator console](https://abedegno.github.io/icl-system-4/console.html) · [EMAS terminal](https://abedegno.github.io/icl-system-4/terminal.html) · [Verification notes](VERIFICATION.md)

Can a compiler from the 1970s still compile itself? Edinburgh’s IMP 9/18 does, on a System 4 emulator written in TypeScript.

Choose **Compile IMP with itself**. The emulator runs the compiler over 9,420 lines of its own source. After 47,970,365 instructions, the new compiler matches the one that built it. The browser compares all 112,048 bytes across five sections, checks the entry point and verifies 87 link and relocation records.

The editor then switches to the compiler you just built. Select **Sum of squares** and press **Compile & run**. You should see `Sum of squares = 385`. Change the upper bound from 10 to 3 and try again. Use **Compile** and **Step** to follow the generated instructions one at a time.

[Try two independent 4/75 terminals](https://abedegno.github.io/icl-system-4/781a-ipl.html?installation&day&six=1976) on the reconstructed 781A system. Sign on as GUEST1 and GUEST4 with DEMO. The [installation notes](archive/installation/README.md) explain the guest-built replacement disc, shared file pages and interrupt-driven output. The [evidence register](archive/installation/REGISTER.md) records the trials and gaps in the historical record.

[Measuring a reconstructed 4/75 session](archive/session/README.md) compares the published installation with a separate experimental build. The guest schedules two terminals, compiles overnight jobs and builds a replacement system pack. The [100-task register](archive/session/REGISTER.md) records the evidence and gaps.

[Retaining 4/75 page tables across dispatches](archive/residency/README.md) measures EXECUTE, checks the guest mappings and runs Rees’s HANOI alongside two terminal users. The table layout remains experimental.

[Reconstructing the Figure 7 workload](archive/figure7/README.md) compares Edinburgh’s 1974 observations with two-terminal IMP runs, including a 2,500-statement compiler test and a four-table Supervisor experiment.

[Cold-boot EMAS 781A with 55 stations](docs/boot55.html). Rebuild IMP 9/18 and the system disc, queue overnight jobs or retrieve an archived file while another station compiles. The browser saves discs and tapes between visits. [Build, tests and historical limits](archive/boot55/README.md). See [4/75 scheduling, workload measurements and seven-day recovery](archive/boot55/SCHEDULING.md) and [the 32-terminal benchmark and Supervisor trace](archive/boot55/ACCEPTANCE.md).

[Follow up to 55 stations on the 4/75 operator panel](https://abedegno.github.io/icl-system-4/scale.html). Watch the Supervisor lock console pages and admit users to the multiprogramming set. This [separate experiment](archive/scale/README.md) runs a small reconstructed Director and shared IMP 9/18 on preloaded media.

[Run six EMAS consoles on one System 4/75](https://abedegno.github.io/icl-system-4/cohort.html). Compile a different IMP program in each account, reboot from the same disc and run the saved objects. The [memory map and trials](archive/cohort/README.md) explain how the guest manages 201 pageable frames.

[Try MPS admission on a 1 MiB 4/75](https://abedegno.github.io/icl-system-4/admission.html) with up to 55 terminals or 25 IMP compilers. The [experiment](archive/admission/README.md) separates grants from physical occupancy.

[Guest paging and storage](archive/rotating/README.md) follows two terminal users, a batch job and a weekly backup through a reconstructed 4/75 Supervisor. The trial runs drum scheduling in IMP and tests the Director’s original file index layout against the published diagrams.

[System 4/75 trials](archive/native/README.md) run Edinburgh’s 1973 ALGOL-to-IMP converter, rebuild a replacement system disc and run two IMP jobs from separate terminals. The original native ALGOL 60 and FORTRAN IV compilers remain missing.

[Edinburgh’s 1978 ALGOL 60(J) compiler](archive/continuity/README.md) runs on the emulated 4/75 and emits ICL 2900 code. The [100-item audit](archive/continuity/BACKLOG.md) records the benchmark results and remaining gaps in the historical evidence.

The [historical fidelity trials](archive/fidelity/README.md) measure Supervisor overhead, recover an ALGOL-to-IMP converter and test a separate PDP-11 printer. See the [92 investigations](archive/fidelity/BACKLOG.md) for results and missing evidence.

[Run the 781A working day](https://abedegno.github.io/icl-system-4/781a-ipl.html?day&six=1976) with GUEST1 and GUEST4, password DEMO. The [replay](archive/781a/day/README.md) runs a reader job and six overnight compilations, then checks recovery from tape. Run `npm run replay:day` to reproduce it or `npm run backlog` to inspect the [evidence and outstanding work](BACKLOG.md).

See the [search for the original Supervisor and Director](PRESERVATION.md) and the [historical audit of all 173 EMAP units](EMAP-INDEX.md).

## Cross-compile IMP for the PDP-11

The [April 1978 IMP-11 experiment](https://abedegno.github.io/icl-system-4/imp11.html) runs Edinburgh’s compiler on the emulated 4/75. It produced a [165-byte absolute tape](examples/imp11/sum.bin) that ran on a simulated PDP-11/45 and summed 1 through 10. The [source deck](examples/imp11/sum.imp) includes a small test trap handler. The search for its original runtime turned up [two DEIMOS PERMs](DEIMOS-PERM.md) with a different calling convention. [Rebuild the tape](IMP11.md) with Node.js.

## Run SKIMP

[Open SKIMP Mk II](https://abedegno.github.io/icl-system-4/skimp-mk2.html) to compile and run Rees’s Towers of Hanoi. The five ECSC04 modules produce the assembly listing. A port of the 1979 SKIMPAI listing assembles and interprets it. Choose **Run TEST** to reproduce the trace and stack dump from Appendix 3. The [source notes](SKIMP.md#recovering-skimpai) document five differences between the scan and the online transcription.

[Open SKIMP](https://abedegno.github.io/icl-system-4/skimp.html) and choose **Compile and run**. Edinburgh’s compiler and assembler/interpreter run together on the emulated 4/75. Select **Load Hanoi** to try D. J. Rees’s recursion exercise. The two panes show the bytes SKIMPS wrote and the characters SKIMPAIS read. The [stream notes](SKIMP.md) explain why they differ and link to the 1974 manual.

At the [paged terminal](https://abedegno.github.io/icl-system-4/terminal.html), log in with `GUEST1` and `DEMO`. Select **Load SKIMP Mk II**, enter `.SKIMP HANOI` and then `.SKIMPAI 3 1 3 0`. The guest saves MK2OUT in the login catalogue so you can run it again after reloading. See the [terminal notes](SKIMP.md#paged-emas-terminal) for tracing, replacement and reconstruction limits.

For the earlier compiler, select **Load SKIMP sources** and enter `.SKIMPS`. The guest saves the assembly listing as SKIMPO. Run `.SKIMPAIS 10` to print 55, even after logging in again.

## Edinburgh LOGO and POP2

[Try LOGO in the browser](https://abedegno.github.io/icl-system-4/edinburgh.html). The emulator compiles the 1975 and 1979 Edinburgh interpreters from the archived IMP source. Type `PRINT FIRST [EDINBURGH LOGO]` or choose **Run GT42 example** to draw a rosette with LOGO 7.2. The display service is a reconstruction. Both releases also run in text mode in the paged terminal. After login choose **Load LOGO sources** and enter `.AI2LOGO` or `.OLDLOGO`. Return with `.END`.

At the [paged EMAS terminal](https://abedegno.github.io/icl-system-4/terminal.html), log in with `GUEST1` and `DEMO`. Choose **Load POP-2 + reconstructed dictionary**. Compile once with `IMP POP2V11S,POP2OBJ`, then enter `POP2`. On subsequent logins, enter `POP2`. The guest loads the runtime from `#POPBOOT` on the system volume and the saved object from your catalogue. Try `rev([1 2 3]) =>` and return to EMAS with `.END`. The [paged login notes](EDINBURGH.md#pop-2-in-a-paged-login) describe the guest file connections and time-sharing tests.

Hamish Dewar’s original 1978 POP2 V1.1 runs with an experimental reconstruction of the missing `ECMI05.POPSET11`. In the [browser](https://abedegno.github.io/icl-system-4/edinburgh.html), select **Start POP2 · reconstruction**, then **Run example**. The 1968 factorial example prints `** 720`. The [source notes](EDINBURGH.md#running-with-the-reconstructed-dictionary) explain how the dictionary was inferred and what remains unknown.

## Run the original IMP8 interpreter

Log in to the [EMAS terminal](https://abedegno.github.io/icl-system-4/terminal.html) as `GUEST1` with password `DEMO` and type `IMPI`. The guest loads and links the interpreter and its companion modules from the system volume. Director connects the temporary `II#CODE` file that holds the generated program. IMPI shares the emulated CPU with other jobs. After leaving the interpreter, type `JOBS` to see its instruction count and page faults. You can also run `npm run imp8` locally. When the interpreter supplies `%BEGIN`, enter `WRITE(6*7,2)`, then `NEWLINE` and `%ENDOFPROGRAM` on separate lines. The original Edinburgh interpreter compiles each statement into System 4 instructions as you type. [Try a loop and see which parts of Version 8d are reconstructed](IMP8.md).

To stop a compiled routine before a line executes, change its local variables and resume it, try [MON in 8d](IMP8.md#change-a-suspended-program-with-mon). You can also [compile and debug your own routine](IMP8.md#compile-and-debug-a-saved-routine) with `IMP(SRC,OBJ,MON)` and `IMPI(,OBJ)`.

The [two-file example](IMP8.md#call-a-routine-in-another-catalogue-file) uses the archived 8d dynamic loader to call a separately compiled routine. The guest saves two library indexes in the catalogue. After a reload, select `USERLIB(MYLIB)` and start `IMPI`. IMPI [shares the login’s virtual memory](IMPI-PROCESS.md#one-virtual-address-space) with the command interpreter and Director. The console stays in place while IMPI runs. On the first call, its Director maps the second object file for the guest loader. You can stop inside the callee, change an argument and resume. The index layout and activity entry are reconstructed.

To inspect variables without causing a fault, enter `%MONITOR` in IMPI. The [recursive example](IMP8.md#explicit-monitors-and-faults-inside-diagnostics) shows how it unwinds calls.

To try the [IMP monitor](IMP8.md#processor-exceptions-and-console-interrupts), enter `%INTEGER N`, `N=0` and `WRITE(42//N,1)` on separate lines in IMPI. 8d and 8e report `DIVIDE ERROR` and show `N = 0`. Declare `%EXTRINSICINTEGER INTSIZE` before the fault to see [external variables](IMP8.md#external-variables) alongside the locals. The [8e monitor entry and recovery](IMP8.md#local-variables-in-8e) are reconstructed. To interrupt a running loop, press **Esc**, then type **Q** and press Enter. The [console guide](IMP8.md#using-the-console-interrupt) covers H, A and NO.

In IMPI, try `$CANCEL` followed by `$RESTART`. 8d and 8e use [Director service 218](IMP8.md#signal-delivery) to enter the interpreter’s own recovery routine. Restart prints the banner again.

Use `IMPIP(PROG)` to read IMP statements from a saved text file. The original Edinburgh utilities `FAULTS(NOTES)` and `PAGE(NOTES)` extract diagnostics and paginate a listing. [Try both examples in the terminal](IMP8.md#reading-terminal-files).

To [write a persistent text file from IMP](IMP8.md#writing-a-catalogue-file-from-imp), enter `IMPI(/RESULT)`, type the [stream 9 example](examples/imp8-writer.in), then enter `LIST RESULT`. Use `IMPI(/RESULT,REPLACE)` to repeat it with the same file.

To [save procedures with `$SENDTO`](IMP8.md#saving-procedures-with-sendto), open the [8e terminal](https://abedegno.github.io/icl-system-4/terminal.html?imp=8e), start `IMPI(/DECLS)` and enter the [two-routine example](examples/imp8-sendto.in). After `#CLOSE`, use `IMPIP(DECLS)` to load them again. The surviving 8e listing allows room for the full stream name. Both versions run without instruction patches and keep their browser files separate.

For the [March 1978 build of IMPI 8.5](IMP85.md), open [the separate terminal](https://abedegno.github.io/icl-system-4/terminal.html?imp=8.5) and enter `IMPI`. Graham Toal located the seven source members. The recovered interpreter runs without borrowed 8e modules. The original diagnostic monitor is missing. Run `npm run verify:march` to rebuild and test it.

In [Two users, one compiler](https://abedegno.github.io/icl-system-4/shared475.html), choose **Share the compiler**. GUEST1 and GUEST2 compile different programs with the same read-shared IMP 9/18. Each login calls IMP and runs the resulting object in the same process. Compare the process IDs and physical frames in the [two-user trial](LOAD475.md#two-users-sharing-imp-918). Choose **Start terminals** to work at both consoles. **Compile both** creates an object named `OBJ` in each account. Enter `RUN OBJ` in each terminal. GUEST1 should print `55` and GUEST2 should print `ABCDEF`.

The two logins share executable pages for the command interpreter, IMP and ECCE. Each keeps its own `SS#BGLA`. Try `E(SUM)` and `E(LETTERS)`, then `%C` in each editor. A [1976 file listing and the 1970 COMREG specification](COMREG475.md) explain how we reconstructed the private data areas. Enter `IMPI` at either terminal, try `WRITE(6*7,1)` and return with `%ENDOFPROGRAM`. The other login can keep compiling while you work.

The [late EMAS-A terminal](https://abedegno.github.io/icl-system-4/terminal.html?loader=475) also runs [POP-2 with a reconstructed dictionary](LOAD475.md#impi-and-pop-2-in-one-login) and [SKIMP Mk II](LOAD475.md#archived-applications). Compiled IMP programs can [catch processor and stream errors](LOAD475.md#command-recovery) and [read from the terminal or a file](LOAD475.md#terminal-and-file-streams). These facilities belong to the late-1970s experiment. The 1969 and EMAS 729 reconstructions remain separate.

[Run Graham Toal and Fred Pauson’s student command interpreter](https://abedegno.github.io/icl-system-4/toal78.html) or [read the reconstruction notes](TOAL78.md). The 1978 command loop runs from a [private BASEFILE at X'200000'](TOAL78.md#a-private-installation). Try `IMP(HELLO,OBJ)` and `R(OBJ)` to compile and run the sample. To [rebuild the interpreter from its own prompt](TOAL78.md#rebuilding-the-interpreter-from-its-own-prompt), enter `IMP(BCIS,BCIO)`, `LINK(RELINK)`, `#SETBASE(NEXTBASE)` and `QUIT`. Director [enters NEXTBASE directly](TOAL78.md#direct-entry-from-director) at X'200010'. The guest builds the entry code with Edinburgh’s ASSS assembler. The guest can [recompile the support modules](TOAL78.md#rebuilding-the-support-modules) and install a single BASEFILE without a companion boot file. [LINK and MODIFY](TOAL78.md#link-and-modify-for-ordinary-programs) also work with separately compiled programs. The [two-login test](verify-toal78.mjs) runs the student and standard interpreters side by side using the same compiler code. The command adapters and replacements for missing routines are reconstructions.

[Try resident command search](https://abedegno.github.io/icl-system-4/bcis-resident.html) in the experimental student interpreter. Compile your own LIST command with `IMP(MYLIST,MINE)`. [Compare FULLSEARCH and QUICKSEARCH](BCIS-SEARCH.md#give-the-user-a-list-of-their-own) at the terminal and inside a compiled program. The same trial reproduces [the six-library search in the 1976 Users’ Guide](BCIS-SEARCH.md#library-commands-and-the-page-57-example).

The [October 1972 library trial](archive/subsystem72/README.md) runs separately. It implements LIBINFO and ENTRIES and replays the MYDESTROY and DISPATCH session on printed page 29 with the later IMP compiler.

[Open two EMAS-A terminals](https://abedegno.github.io/icl-system-4/libraries.html) and select **Run example**. See the [reconstruction and verification notes](LIBRARIES-A.md). GUEST1 grants access to a library, then compiles a command into it. The users execute the same physical page at X'DF0000' and X'DE0000' with private data. A March 1980 System 4 listing supplies the file name layout and the append-list boundary.

The [guest rebuild](LATE-SYSGEN.md) compiles its own command interpreter, linker and support modules, selects the new BASEFILE and boots the saved disc. The same page has a short OBEYFILE example for saving command output.

[Try the two-segment BASEFILE](https://abedegno.github.io/icl-system-4/wide.html) on a separate late EMAS-A machine. Both users execute BCIS in segment 33 and share the guest-built IMP 9/18 compiler. Open **Trace shared Director instructions** to see the physical code frame and each user’s private data frame. The [system disc notes](LATE-RESIDENT.md) explain which Supervisor and Director routines the guest assembles. Open **Inspect a suspended IMP program** to change a variable in the calling routine while the other terminal keeps running. The [build notes](LATE-WIDE.md) distinguish Edinburgh’s code from the local monitor reader and offline installer.

The [six-stream trial](archive/781a/SIX-STREAMS.md) runs six owners’ IMP jobs on one 4/75. Compare Edinburgh’s 1972 and 1976 tariffs in the guest accounting journal.

The [781A overnight trial](archive/781a/OVERNIGHT.md) lets two users submit IMP command files with DETACH, log out and run their saved objects at the next login.

The [781A batch trial](archive/781a/BATCH.md) runs a card or paper-tape job while two users compile their own programs. All three share the IMP 9/18 instructions. The reconstructed DEMONS executive keeps the job queue and printer output on disc.

The [781A cold boot trial](archive/781a/COLD-BOOT.md) loads a reconstructed Supervisor from a persistent system disc. The guest can [build a replacement RDU](archive/781a/GENERATION.md), boot from it and run both users’ saved programs. The [longer build](archive/781a/BOOTSTRAP.md) compiles IMP 9/18 with itself, then uses the new compiler to build the assembler and system programs. Save a boot reel and a dump tape to [restore both accounts on blank discs](archive/781a/RECOVERY.md). The reconstructed [MANAGR and ENGINR backup routines](archive/781a/ONLINE-BACKUP.md) write weekly and incremental tapes while both users work. The guest can [recover those backups and retrieve archived files through VOLUMES](archive/781a/VOLUMES.md). [Try the operator console](https://abedegno.github.io/icl-system-4/781a-ipl.html?operator) to mount an archive tape while the other terminal compiles IMP.

The [781A command sessions](archive/781a/COMMANDS.md) support EDIT, IMP, RUN, LIST and FLIST with a private file index for each console and read-shared compiler instructions.

[Open two EMAS 781A terminals](https://abedegno.github.io/icl-system-4/781a.html) to compile and run separate IMP programs under one reconstructed P2 scheduler.

[The EMAS 781A trial](archive/781a/README.md) runs two IMP 9/18 compilers and a batch computation together on a 1 MiB 4/75. Run `npm run demo:781a` to see P2’s category movements and the output from both compiled programs.

[Edinburgh’s 1974 scheduling experiment](archive/mps74/README.md) runs the 20 printed categories in IMP on a separate 1 MiB machine. It reads the two terminals’ master pages to compare three ways of deciding which pages to keep on drum.

Open **Trace a missing IMP routine** to see [Edinburgh’s December 1974 monitor](NATIVE-MONITOR.md) print local variables from a failed dynamic call. The guest compiles the original PDIAGS source. The interface to the loader is reconstructed. **Trace a divide error** takes the same monitor through a 4/75 processor exception and shows both levels of the call. **Trace an illegal opcode** reproduces the zero halfword used by SINTS.

Try `FLIST(,V)` on either terminal. The [paging trial](COMMAND-PRESSURE.md) follows the command through eviction and reuse. The [subsystem archive notes](SUBSYSTEM-BINARIES.md) describe the recovered 2900 OPTIONFILE and the limits of the 4/75 reconstruction.

[Graham’s later NEWCLI](NEWCLI.md) runs as a guest program on a separate experimental disc. The notes compare it with the photographs and include an [inventory of the ARCH4/75 files](arch475.tsv).

[Run LAYOUT in your browser](https://abedegno.github.io/icl-system-4/layout.html) to edit a file in ECCE or print the 84-page PDP-16 guide. [Printing Edinburgh’s manuals](LAYOUT.md) compares two runs of the 1974 guide and explains how REDUCE regenerated the ARTHUR and SAM parser tables.

[Run DCAP in the guest terminal](https://abedegno.github.io/icl-system-4/dcap-terminal.html) or [inspect the recorded run](https://abedegno.github.io/icl-system-4/dcap.html). [Rees’s DCAP circuit design program](DCAP.md) runs the two-bit demultiplexer from its manual on the late EMAS-A guest. Two reconstructed IMP commands queue and punch the tape on the guest disc. The WWM-600 simulation reads the resulting hole pattern and checks all 21 signal wires. The same trial assembles the Model 70 microprogram and prints the DCAP manual with LAY.

[Connect the 4/75 to a PDP-11 in SIMH](SDVS.md) for a local two-emulator trial. A separate EMAS-A login sends the queued DCAP job through a guest-controlled channel to Edinburgh’s original DVDUPY interrupt handlers. A second trial boots the [recovered DEIMOS supervisor](archive/sdvs/SUPERVISOR.md) from floppy or over a reconstructed synchronous link.

[Run Edinburgh’s PDP-16 design aid](https://abedegno.github.io/icl-system-4/pdp16.html) on a separate EMAS-A disc. Choose a formula and select **Run example** to compile the 1974 guide’s example, draw its flowchart and simulate the circuit. After logout select **CHART** to see the drawing. The [reconstruction notes](PDP16.md) explain the experimental change to SAM.

The [persistent disc trial](DISC78.md) lets two users share an interpreter and select different replacements. Open [the disc terminal](https://abedegno.github.io/icl-system-4/toal-disc.html), log out with `QUIT` and download the pack. When you reopen it, the guest Director finds the selected BASEFILE in the account index.

The disc also runs the [March 1977 ECCE editor](DISC78.md#editing-a-file). Try `E(HELLO/COPY)`, then `P` and `%C`. Use `LIST(COPY)` to see the saved file. [INT M](DISC78.md#recovering-a-disc) saves a recovery copy in the browser. Programs launched with `R` run through [the 1977 IOS and a port of JIOCP01S](TTY77.md#ordinary-imp-programs). Try [R(TESTY(DATA/RESULT))](TTY77.md#files-on-r) to read and write guest files. ECCE uses the same resident IOCP. The native System 4 IOCP listing remains unidentified.

On a fresh disc try `MODEL` for the 1978 lift simulation or `BUFFER1` to watch a reader feed a printer. While MODEL runs, press Escape and enter `Q` at `INT:` to interrupt it. The [terminal notes](TTY77.md#editing-and-interrupt-keys) cover the 1977 CS1PACKS source, the guest Director calls and the reconstructed parts. The [RBASE investigation](archive/erci20/) recovered the 29 IMP declarations printed in Austin Tate’s manual. The library is still missing.

Graham’s interpreter now runs six of [Michaelson’s 1977 file commands](IOS77.md) on the [trial disc](docs/toal-disc.html). Try `PERMIT(HELLO/GUEST2:8)` and `PERMISSION(HELLO)`, then log out and back in to check the saved grant.

The guest can also [compile AI2LOGO 7.2](EDINBURGH.md#ai2logo-in-the-resident-login) and run it again from a saved catalogue. The [activity control example](ACP475.md) shows how to suspend a compiled IMP program, resume it with its variables intact or quit back to command input.

Open the [paged loader experiment](https://abedegno.github.io/icl-system-4/terminal.html?loader=475) and choose **Run example session**. The guest compiles two IMP sources, indexes the routine in SS#LIB and runs the archived R and RR command bodies. The [loader report](LOAD475.md) describes the separate catalogue and the limits of the reconstruction. Run `npm run verify:load475` to check the single-login, shared and offline builds.

To [run HANOI in the resident login](SKIMP.md#hanoi-in-a-resident-emas-a-login), choose **Load SKIMP Mk II** and **Build and run HANOI** in a fresh loader catalogue. The guest compiles all five modules, writes the listing to OUT and runs the interpreter against that file. All 74 records match Rees’s example. Enter `LIST OUT` to inspect them or `RUN HDVO` to repeat the seven moves.

The search for the missing system library led to a [January 1980 EMAS 2900 base object](BASEOBJECT.md). We recovered 32 of 58 pages and compared the machine code with the surviving IMP source. The [fragments and extraction tools](https://abedegno.github.io/icl-system-4/BASEOBJECT-1980.zip) are for offline study.

The [1977 interpreter experiment](IMP85.md) runs a surviving 8.5 listing with two omitted sections supplied from 8e. Run `npm run verify:imp85` to see where the unmodified listing fails and test the reconstruction in a disposable terminal.

Run `node examples/imp8-trace.mjs` to see the [routine trace recorded by INTPERMS](IMP8.md#tracing-through-intperms-and-meter). After IMPI exits, the original [VAGRANCY analyser](IMP8.md#running-the-original-vagrancy-analyser) opens II#DATA and reports calls, exits, estimated CPU time and page turns. In the terminal, run the [trace example](examples/imp8-trace.in) inside IMPI and type `VAGRANCY` after `#CLOSE`. To [save the report](IMP8.md#saving-a-vagrancy-report), use `VAGRANCY(PROFILE)` and read it with `LIST PROFILE`.

## Search EMAS archives

[Inspect a tape, binary export or archive index](VOLUMES.md) with the read-only VOLUMS reader. [The 2002 recovery](EUCS.md) traces the transfer from tape to optical disc and explains how to read the surviving FTP catalogues.

## Run the Edinburgh tape programs

[Load a tape or dump core](https://abedegno.github.io/icl-system-4/tape.html). The emulator assembles the complete MAGIPLS and DUMPSRCE listings. Try both tape formats, or compare dumps at 768 KiB and 1 MiB. The missing tape Supervisor is represented by a two-page diagnostic. [Source evidence and record layout](TAPE.md).

## Boot the EMAS 729 reconstruction

[Run the 1972 console](https://abedegno.github.io/icl-system-4/729.html). Select **LOAD**, press **Enter** and log in with `GUEST1` and `EMAS`. Try `LOGOUT` and log back in to rejoin the process. Select **Run example** to watch DEMONS start a background job and spool its output.

Choose **Run IMP example** to edit, compile and run a program on the guest disc. To rebuild the compiler at the colon prompt, enter these commands one at a time.

```text
IMP(IMP918S,NEWIMP)
NEWIMP(TEST,REBUILT)
RUN(REBUILT)
```

The first command compiles all 9,420 lines of IMP 9/18. The next two load the result, compile TEST and run it. Look for `HELLO EDINBURGH`. [Try the library and diagnostic examples](EMAS729.md#rebuild-the-compiler-on-the-guest-disc).

With console 2 unused, type `GENERATE(NEWIMP)` after the compiler rebuild, or `GENERATE` to use the supplied compiler. Wait for `SYSTEM DISC READY`, select **Load generated disc** and log in again. The [guest build](EMAS729.md#building-and-booting-a-replacement-disc) compiles the Edinburgh assembler from source, rebuilds 16 IMP units and assembles seven Usercode decks. The starting disc still supplies low pages, runtime support and fixed tables. Edinburgh’s original generation deck is still missing.

Enter `HANOI` to compile the five SKIMP Mk II modules and run Rees’s three-disc example with an adapted later interpreter. It replaces ARCHOBJ. Expect seven moves and 395 instructions.

Try [sharing a file between two users](729-DIRECTOR.md). Select **Run two compilers** to watch both accounts compile and run separate programs. This replaces TEST and TESTOBJ in both accounts. The [tape experiment](729-TAPE.md) boots a replacement disc using Edinburgh’s MAGIPLS and a reconstructed tape Supervisor.

To run [the SKIMP example](EMAS729.md#archived-programs-on-729), enter `EDIT(SKIMPI)`, type the [example lines](docs/skimp/answer.in), finish with `.END` and type `SKIMP`. The compiler and assembler/interpreter both run in paged P1.

Try `FLIST` to see the files in your online index. Enter `IMP(CONSOLES,SYSOBJ)` to rebuild the console routines on the guest. Watch the PON and POFF counts change as the interpreter waits for each line. The [729 service audit](729-SERVICES.md) compares the experiment with the 1972 metering printout and the earlier user manual.

**Run two users** shows two consoles sharing the CPU. **Dump and reload** writes a simulated core tape and starts again from the same disc.

The [reconstruction notes](EMAS729.md) distinguish the August 1972 metering evidence from later descriptions and our own conventions. The earlier EMAP experiment runs separately.

## Fail and restart a System 4/75

[Run the operator trial](https://abedegno.github.io/icl-system-4/control.html). GUEST1 runs an IMP job through the reconstructed JOBS Executive. Its result reaches disc through core and drum. Inject a fault, inspect Deposit and reload. A failure in PRIORITY requests a dynamic reload. A CONTROL error produces a dump for the operator.

[What actually runs](CONTROL4.md) explains the guest code and the TypeScript handoffs between the three experimental configurations. [The archive evidence](PRESERVATION.md) documents changes between the 1969 design and the Edinburgh systems in service during the 1970s.

## Share one 4/75 between two terminals

[Open both terminals](https://abedegno.github.io/icl-system-4/multi.html) and choose **Run example**. GUEST1 compiles TEST. GUEST2 lists the source and runs the saved object. Run the program on both terminals at once or cut power during a rename and see which work the machine repeats.

[How it runs](MULTI.md) follows a file request from SVC 254 through SWITCH3 to the process’s own IMP Director. Resident P2 MAIN handles the separate console checkpoint.

## Cut the power during a message

[Run the recovery experiment](https://abedegno.github.io/icl-system-4/recovery.html). Two processes communicate through reconstructed Supervisor and Director routines compiled by IMP 9/18. Press **Deliver**, then **Cut power**. Restart from the simulated disc and watch Director resend both requests. Try again after **Save receiver** to see how the receiver avoids counting the same work twice.

The [recovery notes](RECOVERY.md) compare the new IMP code with the 1969 specification and explain which parts are experimental.

## Log in to EMAS

Open the [terminal](https://abedegno.github.io/icl-system-4/terminal.html) and select **Run example session** to watch a login, file creation, compilation and execution. To try it yourself, enter `GUEST1` at the name prompt and `DEMO` at the password prompt. These are public demonstration values.

Enter `NEW TEST` and paste the following source into the editor.

```imp
%begin
    %printtext 'Hello!'
%endofprogram
```

Select **Save source**, then enter each command on a separate line.

```text
FILES
LIST TEST
IMP TEST,TESTOBJ
RUN TESTOBJ
JOBS
LOGOFF
```

In the standard terminal, on a new volume, `FILES` lists `IMP918` as a 32-page object. That’s the compiler. Each `IMP` command reads it from the same file system as your source and loads it into a new process. The five sections total 112,048 bytes. With its header and linkage records, the file occupies 113,648 bytes across two segments. If `IMP918` is absent, the interpreter reads `#IMP918` from the read-only system volume.

The resident [IMP and RUN commands](src/file-commands.ts) manage the files and request separate jobs. The [IMP command](EMAS.md#compiling-a-saved-file) prepares the compiler input and waits while IMP 9/18 runs. P2 transfers the result back and resumes the same command. On success, the IMP routine [PACKOBJ](src/program-file.ts) writes a [binary program file](EMAS.md#binary-program-files) using the 1970 EMAS header and linkage lists with extensions for IMP 9/18. A second IMP routine, [UNPACK](EMAS.md#reading-a-program-file), checks the file and follows its linkage lists for both programs and libraries. `RUN` starts a fresh process whose [System 4 loader](src/linkage.ts) installs the saved code and data before entering the program. Log back in and try `RUN TESTOBJ` again. You can also compile the supplied example with `IMP CHECK,KEY` and enter `RUN KEY EXAMP002290QZ9` to print `GF`.

For the March 1977 ECCE editor, enter `E(HELLO/COPY)`, then `P` to print the current line and `%C` to save COPY. Choose an unused output name. [Editing at the guest terminal](ECSC03.md#edit-a-file-with-ecce-21) covers insertion, a second input file and the limits of the reconstruction.

The [late EMAS-A supplement](LATE-EMAS.md) also runs `CHECK(SMALL)` on uppercase IMP, `SOAP(SMALL/.TT)` to preview formatted source and `LAYOUT(TEXT/DOC)` to set a document. In ECCE, `%CHECK` checks the current buffer and closes the editor. **It can save even when the checker finds errors.** These commands belong to the reconstructed terminal and are separate from EMAS 729.

Try [CONFER and DESK-CALC](LATE-EMAS.md#confer-and-desk-calc) in the same terminal. Enter `DSKCLC`, then `WRITE(SQRT(2))` and `%FINISH`. The unmodified calculator calls six functions adapted from a later Edinburgh IMP library. The original System 4 maths library is still missing.

The [experimental AML build](LATE-EMAS.md#algebra-at-the-terminal) uses four Edinburgh listings from 1974. Enter `AML`, `A=3*X+2*X` and `%SIMPLIFY A` to get `5*X`. Leave with `%FINISH`. The [June 1978 editor](LATE-EMAS.md#june-1978-editor) runs as `E78` alongside the March 1977 `E`. Try `PEEP(SMALL)` followed by `P` to read the first line and `%C` to leave.

To save a compiler listing, enter `IMP SUM,SUMY,SUML` and then `LIST SUML`. Use a fresh listing name. For assembly output, put `%CONTROL X'10000000'` before `%BEGIN` in your source. The [listing and ECCE notes](ECSC03.md) include a complete example, the March 1977 editor and comparisons with surviving Edinburgh printouts.

Try `IMP(SUM,SUMOBJ)` followed by `RUN(SUMOBJ)` to print `Sum of squares = 385`. The [command interpreter](src/bci.ts) is a new IMP program based on the [1970 manual](EMAS.md#basic-command-interpreter). At [cold boot](EMAS.md#booting-the-terminal), System 4 Usercode reads MINPERM, the command caller and the interpreter from the system volume. The interpreter runs before the terminal first waits for input. The browser mounts the files and emulates the machine. The offline build assembles the fixed Usercode and uses IMP 9/18 to compile the interpreter.

`JOBS` shows the terminal as job 1 and lists the compiler and program separately. They share one emulated CPU and the same pool of page frames. [P2 Usercode](EMAS.md#creating-a-process) allocates each process record and transfers the saved program into the child before putting it on the run queue. When the child exits, [P2 releases its record and wakes the terminal](EMAS.md#process-termination-and-parent-notification) with the job number and outcome. The terminal gives up the processor while it waits for input. Its process record survives `LOGOFF` until the page is reloaded.

The [file commands](src/file-commands.ts) are external IMP routines linked to the interpreter. Try `RENAME(TEST,DEMO1)`, `LIST(DEMO1)` and `FILES`. They run in job 1. The terminal also uses IMP to save source when you finish an edit.

Type `HELP` for the other commands. Edits are local to the browser. The [implementation notes](EMAS.md#terminal-and-file-services) explain the reconstructed commands and the services documented in 1971.

### Call a subsystem command from IMP

[Try a compiled call to LIST](EMAS.md#calling-basefile-from-imp) with a short text file and [this program](examples/basefile-call.imp). The reconstructed LIST, RENAME and DESTROY entries follow the argument conventions in Edinburgh’s SOAPS listing. The [guest Supervisor passes requests and replies](EMAS.md#following-the-exchange) between RUN and the terminal process. Both use the same Director file services. The register transfer between processes is a reconstruction.

### Replace a command with your own IMP routine

The [MANAGR.BASELIB example](EMAS.md#managrbaselib-and-command-replacement) replaces LIST for one library selection. Try the replacement at the terminal and from a separately compiled program. Remove the library reference to restore the usual LIST command. The guest follows the library search order documented in 1975. Its base index is reconstructed from the commands available here.

### Rebuild the command interpreter

Log in as `GUEST1` with password `DEMO`. Expand **Rebuild the command interpreter** and choose **Load BCI sources**. Allow twelve free file slots for the six IMP sources and their object files. The import stops if any of those names are already in use.

To see which version is running, try `DIR` first. It lists the files. Enter `EDIT BCIS`, change `word="DIR"` to `word="CAT"` and save. Choose **Build and install BCI**. This runs the following commands and replaces any previous objects with these names.

```text
IMP BCIS,BCIO
IMP FCMDS,FCMDO
IMP PREPS,PREPO
IMP PACKS,PACKO
IMP UNPACKS,UNPACKO
IMP BUILDS,BUILDO
INSTALL BCIO
```

Try `CAT`, reload the page, log in and try it again. The installed interpreter includes its libraries, so you can edit and rebuild them too. **Restore packaged BCI** keeps your files. If you cannot reach the prompt, [boot with the packaged interpreter](https://abedegno.github.io/icl-system-4/terminal.html#rescue). Save a file to keep the packaged version and remove `#rescue` from the address before reloading.

[How the guest replaces its interpreter](EMAS.md#replacing-the-interpreter) describes the boot checks and the parts still handled by the browser.

### Rebuild and boot the system volume

On a fresh terminal, choose **Load BCI sources** under **Rebuild the command interpreter**. Skip the separate build and install. Expand **Rebuild the system volume** and choose **Load system sources**. Allow 62 free segments for the 28 sources and 21 outputs. The terminal checks the archived IMP918S and reuses an identical copy if you already loaded it. The build uses your working `IMP918` or, if absent, the current recovery compiler.

Choose **Build and boot volume**. The default 8d terminal runs these commands and replaces the named outputs. Compiling IMP918S and SINTS can take several minutes.

```text
IMP BCIS,BCIO
IMP FCMDS,FCMDO
IMP PREPS,PREPO
IMP PACKS,PACKO
IMP UNPACKS,UNPACKO
IMP BUILDS,BUILDO
IMP IMP918S,SYS918
IMP ASSS,ASSO
IMP SYSGENS,SYSGENO
IMP CALLS,CALLO
IMP POPLDS,POPLDO
IMP BASEFS,BASEFO
IMP I8LOADS,I8LOADO
IMP(SINTS,SINTR,LPUT)
IMP(INTSYSS,INTSYSR,LPUT)
IMP(INTEXTS,INTEXTR,LPUT)
IMP(NEWEDS,NEWEDR,LPUT)
IMP(PDIAGS,PDIAGR,LPUT)
IMP(VAGRENS,VAGRENR,LPUT)
IMP(UTILITS,UTILITR,LPUT)
IMP(I8EXTS,I8EXTR,LPUTMON)
ASSEMBLE DIRS
ASSEMBLE SUPERS
ASSEMBLE BOOTS
ASSEMBLE INTPERMS
ASSEMBLE PERMRTS
ASSEMBLE POPRTS
ASSEMBLE MINPERMS
INSTALL BCIO,STAGE
SYSGEN()
```

Edinburgh’s [ASSS](docs/asss.txt) assembles the original [MINPERM listing](docs/minperms.txt), the [shared runtime](docs/permrts.txt) and the [POP-2 services](docs/poprts.txt). IMP 9/18 compiles the [BASEFILE routines](docs/basefs.txt) and [POP-2 loader](docs/poplds.txt). SYSGEN installs the newly compiled `SYS918` as `#IMP918` and leaves the user compiler alone. It builds `#PERM`, [#POPBOOT](EDINBURGH.md#how-pop-2-starts-from-the-system-volume) and [#IMPIOBJ](IMP8.md#rebuilding-impi-in-the-guest) without copying the installed files. The 8e terminal loads four different source files and uses LPUTOPT for SINTS and LPUT for I8EXTS.

The guest linker stages a new `#BCI` without changing the running interpreter. The button boots a fresh machine from the generated system disc. Expand **System disc reads at boot** to inspect the channel transfers that load the Supervisor and Director. The guest then mounts the six system files, including the staged interpreter. The POP-2 interpreter and dictionary remain separate user files.

[How Edinburgh installed a new EMAS system](SYSTEM-GENERATION.md) explains why the distinction matters. Edinburgh could test a different basefile by starting a fresh process. This terminal combines the subsystem build and a system restart in one experiment. Its disc records and build commands are reconstructions.

The [basefile trial](https://abedegno.github.io/icl-system-4/basefiles.html) follows the separate installation procedure with MANAGR and GUEST1 on one machine. Watch each login enter compiled IMP at byte 16 and receive the process and console reports. Both accounts share code pages and keep separate writable files for their globals. The last step remounts the replacement on a fresh machine with four shared frames. See [entry and demand paging](SYSTEM-GENERATION.md#entry-and-demand-paging) for the evidence and the limits of the reconstruction.

Running `SYSGEN()` by hand only stages the volume. After the boot, reload the page and try `IMP SUM,OBJ` and `RUN OBJ`. If you changed the interpreter alias earlier, `CAT` should still work.

If your saved volume predates `INSTALL BCIO,STAGE`, use a fresh browser profile for these steps to preserve your existing work.

**Restore packaged system** returns to the supplied volume with your user files intact. The [recovery link](https://abedegno.github.io/icl-system-4/terminal.html#rescue) also bypasses a saved system volume.

The [system generation notes](EMAS.md#generating-a-system-volume) describe how the recovery compiler reproduces itself. The separate exercise below lets you replace the user compiler without rebuilding the system volume.

### Rebuild the compiler at the terminal

Log in, expand **Rebuild IMP from source** and select **Load IMP918S**. This checks and saves the 395,243-byte [archived source](docs/imp918s.txt). The source needs seven free segments and the new compiler needs two. On a fresh volume, enter

```text
FILES
IMP IMP918S,NEWIMP
```

Allow a few minutes. IMP reports 9,024 statements and 112,048 object bytes. The saved program file includes the linkage records and occupies 113,648 bytes. To try it, keep the original compiler under a different name and put the new one in its place.

```text
RENAME IMP918,OLDIMP
RENAME NEWIMP,IMP918
IMP SUM,SUMOBJ
RUN SUMOBJ
```

The last command prints `Sum of squares = 385`. Check `FILES` first on an existing volume. Use fresh output names to keep previous work. Skip the first rename if there is no `IMP918`.

Run `npm run verify:terminal-build` to repeat the experiment locally. It reloads the saved source before compiling, compares every byte of both program files, then reloads the volume again to test the new compiler. [Implementation and verification notes](EMAS.md#verifying-the-shared-machine).

## Make your own terminal command

Enter `NEW LIB` and save this source.

```imp
%externalroutine greet(%string(255) s)
  %printtext 'Hello '
  printstring(s)
%end
%endoffile
```

Compile it with `IMP(LIB,OBJ)`. Enter `GREET(Edinburgh)` and the terminal prints `Hello Edinburgh`. The command name comes from the routine declaration. Rename the object with `RENAME(OBJ,TOOLS)` and `GREET` still works.

Try `GREET(Again)` and enter `JOBS`. Both calls run in the terminal itself, job 1. The second call reuses the loaded code. You can run other commands between calls. Saving a file, renaming or deleting one, and logging off clear the command cache. The compiler and programs started with `RUN` still have their own job numbers.

To call the same routine from another program, enter `NEW MAIN` and save the following.

```imp
%begin
%dynamicroutinespec greet(%string(255) s)
greet("One")
greet("Two")
%endofprogram
```

Enter `IMP(MAIN,APP)` and `RUN(APP)`. The [System 4 loader](EMAS.md#external-routine-linkage) loads the routine on the first call. The second goes directly to the same entry. Change `%dynamicroutinespec` to `%externalroutinespec` to load it before the main program starts.

The terminal runs [BUILD](EMAS.md#building-the-loader-tables) in IMP to find the libraries a program needs and prepare the loader tables. If two libraries import each other, BUILD reads each file once. A static reference from either library makes the referenced module load at startup.

## Debug an IMP program

Select **Sum of squares** and click line 5 to set a breakpoint. Press **Continue** to stop before the addition. **Step statement** advances to the next mapped statement. **Step** advances one machine instruction. **Finish** runs past breakpoints.

Open **Compiler listing** for the original compiler output and **Generated code** for the emitted bytes. **Memory** shows 96 bytes at a hexadecimal address. In the checksum example, select LETTERS to inspect the alphabet. The debugger displays integer variables in the main block. The optimiser can keep a newer value in a register until the next store.

During self-compilation the monitor shows the input line, executing routine, program counter, stack use and code output. The compiler reads ahead, so the source line and executing routine describe different parts of the job.

## How it works

The [original IMP source](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/imp918s.txt) survives in the University of Edinburgh’s computing archive. I couldn't find a matching executable, so I built a translator for the dialect used by the compiler. That first build compiled the original source. Its output is the compiler the browser loads.

The [emulator](src/machine.ts) runs System 4 instructions. The [loader](src/imp-object.ts) relocates the code and connects it to selected runtime services. The project includes a [Usercode assembler](src/usercode.ts), code from Edinburgh’s MINPERM and reconstructed EMAS services. It doesn't boot EMAS or reproduce hardware timings. The matching builds establish reproducibility on this emulator. There is no historical binary for comparison.

This project grew out of [an investigation into GB driving licence check letters](https://github.com/abedegno/gb-licence-check). The [checksum example](examples/checksum.imp) is a modern implementation in IMP. The language of the original Swansea program remains unknown.

## Restarting a process from disc

[Open the operator panel](https://abedegno.github.io/icl-system-4/ipl.html) and leave **Restart process 1** selected. Press **Next switch** five times. The processor is now in P1, about to execute a small program restored from the disc. **Step** through its first three instructions. Register 1 holds 40 when the program calls the supervisor. One more **Next switch** returns to the program with 40 still in the register. **Finish** adds 2, stores 42 and returns to the supervisor.

Try **Clock and supervisor call** to see the processor choose between simultaneous interrupts. **Wrong volume** and **Invalid process record** show where recovery stops. The shorter **Load supervisor** experiment ends at INITIAL.

[Step through keys, parity and channels](https://abedegno.github.io/icl-system-4/ipl.html#store) with **Next switch** or **Step**. Watch a protected word survive a store instruction, then follow a parity error into P4. **Finish** shows why channel 3 can transfer first while channel 1 interrupts first. The [hardware notes](STORE.md) give the expected results and the manual pages behind them.

The [reconstruction](src/process.ts) follows [Edinburgh’s system specification](EMAS.md#restarting-one-process). The supervisor, process and disc records are new. The experiment covers one restart after a normal shutdown. The separate paged experiment adds a small part of Director. The terminal adds a subset of the command interpreter and file services.

## Running IMP with virtual memory

[Comparing the System 4/75 with the RCA Spectra 70/46](PROCESSOR.md) explains why one instruction can need eight page turns and how the emulator tests that case.

[Open Paged IMP](https://abedegno.github.io/icl-system-4/paged.html) and press **Next event** twice. The first instruction of the compiled program is missing from core. Follow the processor through P3 and P2 as it brings in the code page. When it retries the instruction, it needs a second page for the data. **Compile & run** starts a fresh job and runs it to completion.

Select **Check letters** to see the original investigation running through the reconstructed system. The example reads 14 characters and prints `GF` through 16 Director calls. The menu also includes two unmodified [Edinburgh archive programs](EMAS.md#paged-imp).

The original IMP 9/18 compiler runs separately. The resulting object runs as a single paged process with MINPERM, bounded character streams and a reconstructed supervisor. The [implementation notes](EMAS.md#paged-imp) describe the page tables, interrupt handling and remaining host assistance.

## Share the processor

Open the [operator console](https://abedegno.github.io/icl-system-4/console.html) and press **Next slice** twice. Both compilers are waiting for their first page. The run queue is empty, but Channel 2 has two reads pending. Press **Run queue**. The programs print `Sum of squares = 385` and `GF`.

The console counts how many program instructions ran while another job was waiting for a read. Change **Page transfers** to **Synchronous** and press **Restart demo** to compare the two runs.

To watch the compiler rebuild itself under time sharing, select **48 frames**, press **Restart demo**, then **Queue self-build** and **Run queue**. The two short jobs should finish while the compiler is still working. The final check covers all five object sections and 87 link records.

The queue above the jobs shows who runs next. [CPUGIVE](src/runq.ts) runs on the emulated processor. At clock expiry it saves the current job and moves it to the back of the queue. A job waiting for a page stays off the queue until the channel interrupt arrives. Add a third job and watch the grant shrink as the processor shares its time among more jobs.

Once a job has pages in core, press **Hold**. The job’s pages disappear from the frame display. [CORETAKE](src/core.ts) writes back the modified ones first. Resume the job and step again to watch it fetch the pages it needs. Hover over a frame to see its use over the last eight clock interrupts for that job.

The [time-sharing notes](EMAS.md#time-sharing) describe the reconstruction and the work the host still does. Run `npm run verify:async` to repeat the rebuild locally alongside a small Hello program. Use `npm run verify:paged` for synchronous transfers.

## Running the May 1970 compiler

IMP 9/18 can also compile [Edinburgh’s Release 5 source](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/imp/allimpc1.txt). Download that file unchanged and run the following after building locally.

```sh
node release5.mjs /path/to/allimpc1.txt
```

The script builds Release 5, runs it to compile a sum of squares, then runs the resulting program on a fresh machine. It checks for 385 in memory and on the output device. See [the limits of the reconstructed runtime](EMAS.md#release-5) and [the Release 5 listing comparisons](LATE-EMAS.md#release-5-listings).

## Run locally

Use Node.js 22.15 or later in the 22.x series and npm. The packaged compiler and source are included.

```sh
npm ci
npm test
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [localhost:8000](http://localhost:8000/). The self-compile uses Web Crypto, which requires localhost or HTTPS. The [build notes](VERIFICATION.md#reproducing-the-build) cover the initial bootstrap from the Edinburgh files.

Run `npm run verify:boot` to boot the terminal with the host assembler, compiler, linker and runtime setup functions disabled. The test runs a named command before and after reloading the volume, then compiles and runs SUM with both copies of IMP 9/18.

GitHub Pages serves `docs/` on `main`. Run `npm run build` after editing TypeScript and commit the generated files with their sources.
