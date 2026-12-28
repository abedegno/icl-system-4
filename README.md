# ICL System 4

[Run IMP 9/18 in your browser](https://abedegno.github.io/icl-system-4/) · [Step through assembly](https://abedegno.github.io/icl-system-4/emulator.html) · [Run paged IMP](https://abedegno.github.io/icl-system-4/paged.html) · [Operator console](https://abedegno.github.io/icl-system-4/console.html) · [EMAS terminal](https://abedegno.github.io/icl-system-4/terminal.html) · [Verification notes](VERIFICATION.md)

Can a compiler from the 1970s still compile itself? Edinburgh’s IMP 9/18 does, on a System 4 emulator written in TypeScript.

Choose **Compile IMP with itself**. The emulator runs the compiler over 9,420 lines of its own source. After 47,970,365 instructions, the new compiler matches the one that built it. The browser compares all 112,048 bytes across five sections, checks the entry point and verifies 87 link and relocation records.

The editor then switches to the compiler you just built. Select **Sum of squares** and press **Compile & run**. You should see `Sum of squares = 385`. Change the upper bound from 10 to 3 and try again. Use **Compile** and **Step** to follow the generated instructions one at a time.

See the [search for the original Supervisor and Director](PRESERVATION.md) and the [historical audit of all 173 EMAP units](EMAP-INDEX.md).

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

On a new volume, `FILES` lists `IMP918` as a 32-page object. That’s the compiler. Each `IMP` command reads it from the same file system as your source and loads it into a new process. The five sections total 112,048 bytes. With its header and linkage records, the file occupies 113,648 bytes across two segments. If `IMP918` is absent, the interpreter reads `#IMP918` from the read-only system volume.

The resident [IMP and RUN commands](src/file-commands.ts) manage the files and request separate jobs. The [IMP command](EMAS.md#compiling-a-saved-file) prepares the compiler input and waits while IMP 9/18 runs. P2 transfers the result back and resumes the same command. On success, the IMP routine [PACKOBJ](src/program-file.ts) writes a [binary program file](EMAS.md#binary-program-files) using the 1970 EMAS header and linkage lists with extensions for IMP 9/18. A second IMP routine, [UNPACK](EMAS.md#reading-a-program-file), checks the file and follows its linkage lists for both programs and libraries. `RUN` starts a fresh process whose [System 4 loader](src/linkage.ts) installs the saved code and data before entering the program. Log back in and try `RUN TESTOBJ` again. You can also compile the supplied example with `IMP CHECK,KEY` and enter `RUN KEY EXAMP002290QZ9` to print `GF`.

Try `IMP(SUM,SUMOBJ)` followed by `RUN(SUMOBJ)` to print `Sum of squares = 385`. The [command interpreter](src/bci.ts) is a new IMP program based on the [1970 manual](EMAS.md#basic-command-interpreter). At [cold boot](EMAS.md#booting-the-terminal), System 4 Usercode reads MINPERM, the command caller and the interpreter from the system volume. The interpreter runs before the terminal first waits for input. The browser mounts the files and emulates the machine. The offline build assembles the fixed Usercode and uses IMP 9/18 to compile the interpreter.

`JOBS` shows the terminal as job 1 and lists the compiler and program separately. They share one emulated CPU and the same pool of page frames. [P2 Usercode](EMAS.md#creating-a-process) allocates each process record and transfers the saved program into the child before putting it on the run queue. When the child exits, [P2 releases its record and wakes the terminal](EMAS.md#process-termination-and-parent-notification) with the job number and outcome. The terminal gives up the processor while it waits for input. Its process record survives `LOGOFF` until the page is reloaded.

The [file commands](src/file-commands.ts) are external IMP routines linked to the interpreter. Try `RENAME(TEST,DEMO1)`, `LIST(DEMO1)` and `FILES`. They run in job 1. The terminal also uses IMP to save source when you finish an edit.

Type `HELP` for the other commands. Edits are local to the browser. The [implementation notes](EMAS.md#terminal-and-file-services) explain the reconstructed commands and the services documented in 1971.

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

After installing BCI, expand **Rebuild the system volume** and choose **Load system sources**. Keep a working two-segment `IMP918` in your directory. The four sources and three objects need seven more free segments.

Choose **Build and boot volume**. The terminal runs the following commands, replacing the three named objects.

```text
IMP ASSS,ASSO
IMP SYSGENS,SYSGENO
IMP CALLS,CALLO
ASSEMBLE MINPERMS
SYSGEN()
```

Edinburgh’s [ASSS](docs/asss.txt) assembles the original [MINPERM listing](docs/minperms.txt). The terminal accepts the specific output layout of MINPERM. SYSGEN uses that staged image to prepare a new system directory and four files. The button then boots a fresh terminal from the result. Running `SYSGEN()` by hand only stages the volume. After the boot, reload the page and try `IMP SUM,OBJ` and `RUN OBJ`. If you changed the interpreter alias earlier, `CAT` should still work.

If a saved interpreter predates `ASSEMBLE`, use a fresh browser profile for these steps to preserve your existing work.

**Restore packaged system** returns to the supplied volume with your user files intact. The [recovery link](https://abedegno.github.io/icl-system-4/terminal.html#rescue) also bypasses a saved system volume.

The [system generation notes](EMAS.md#generating-a-system-volume) describe the parts inherited from the running system. To include your own build of IMP 9/18 as the recovery compiler, follow the next section first.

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

The script builds Release 5, runs it to compile a sum of squares, then runs the resulting program on a fresh machine. It checks for 385 in memory and on the output device. See [the limits of the reconstructed runtime](EMAS.md#release-5).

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
