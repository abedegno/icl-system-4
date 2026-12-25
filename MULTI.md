# Two EMAS terminals on one System 4/75

[Open the two terminals](https://abedegno.github.io/icl-system-4/multi.html) and choose **Run example**. GUEST1 creates TEST and compiles it to OBJ. GUEST2 lists the shared files, reads TEST and runs OBJ. Its output ends in 80000. Choose **Run OBJ on both** to start two application processes on the same run queue.

To try other commands, use the demonstration names GUEST1 and GUEST2 with the public password DEMO. Enter one line at a time. Here is a shorter example for terminal 1.

```text
NEW SMALL
%begin
%printtext 'Running on the 4/75'
%endofprogram
.END
IMP SMALL,SMALLOBJ
```

On terminal 2, enter `LIST SMALL` and then `RUN SMALLOBJ`. Try `DESTROY SMALL` from terminal 2. The file belongs to GUEST1 and Director refuses the request. The packaged examples have owner zero and are shared for writing. Newly created files can be read by either guest and changed only by their owner.

## What MAIN does

The [general arrangement, pp. 21–22][layout] places MAIN in permanent, non-paged P2 store. It puts CONTROL in P3 and P4. In this experiment MAIN has no process record or time slice. [The loader](src/resident.ts) relocates the output of IMP 9/18 into four physical pages for code, globals, stack and PERM. The two terminals each have a paged copy of the file Director.

| Address in hexadecimal | Use |
| --- | --- |
| Physical 2A000–2DFFF | MAIN and its run-time environment, key 2 |
| Physical 2F000 | P3 extension to SWITCH3, key 3 |
| Physical 30000 | Terminal service parameters, restart records and counters, key 2 |
| Virtual 10000 | Current process’s Director gate during a service call |
| Virtual 35000–38FFF | File Director and its private environment in each terminal |
| Virtual 200000 | Connection window starting at segment 32 |

The addresses and key values are reconstruction choices. Ordinary P1 execution uses key 1. Common page tables, queues and the pageable frame pool retain key zero.

### Following FILES through the machine

1. The paged command interpreter requests service 173. Its Usercode gate loads the four floating-point registers and executes SVC 254, following the [1971 service interface][svc].
2. P3 checks the current process and enters P2 with a processor control instruction. P2 takes the process number from CURRENT and stores the register block.
3. [MAIN](docs/mains.txt) handles completion of the previous service before a new request. It runs PARAM3 and PARAM2, queues a 32-byte block for the selected Director, then restores the user header and supplies the caller number. This is a bounded version of [PRIORITY][priority] with two levels and one outstanding synchronous service per terminal.
4. P3 maps the Director gate. In paged P1, [the file Director](docs/fileswitch.txt) walks the 80 directory entries, copies each occupied 20-byte record and returns the count. The guest file command sorts and prints the listing.
5. The terminal sleeps at SVC 253. The next runnable process can use the CPU. The console helper asks P2 to flush the stopped terminal’s frames before another command changes the shared index.

The IMP Director implements read and set system names (160–161), create, destroy and rename (162–164), connect and disconnect (169–170), file information (172) and file names (173). It uses inline Usercode for 256-byte moves and clears. Usercode retains the register bridge, reply sequence and local compiler, object loader and command services 240–243.

## A power cut during RENAME

After running the example, leave `RENAME TEST,PROOF` in the recovery box and choose **Cut before save**. On restart GUEST2 should find PROOF in place of TEST. Reverse the command to `RENAME PROOF,TEST` and choose **Cut after save**. This time the restored disc already contains TEST.

Both paths execute the real file command. The first retains the last committed pages and the outstanding request. The second retains the new pages and the completed serial while discarding the reply. The browser reloads the whole page. At boot MAIN compares the two serials and requests replay only for outstanding work. The host resubmits the line through the interpreter when requested. This tests the distinction between a saved effect and a lost reply. It approximates [DISCSTART and RESTART1][restart] at command boundaries.

The [message experiment](RECOVERY.md) uses the same compiled MAIN source with a different entry path. There, P2 runs before the scheduler selects a job, yields while waiting for work and signals sleeping processes directly. That test retains its two small master records to isolate CONFIRM and repeated delivery. The multi-access volume contains the actual terminal system files, catalogue, directory, user file pages and console restart information. The standalone terminal retains its separate volume and system generation tools.

## What is still reconstructed

* The host runs the existing test IPL, installs the resident image and admits both terminals. The terminals load the system files through guest services. This is a new build from the specifications. The Edinburgh Supervisor and Director listings and the original boot medium remain missing.
* Each user has a private working environment and a shared file namespace. Byte 14 of a directory entry holds the owner. The model omits general permission lists, named sharing groups and separate historical user indexes. Connections copy segments to private windows. The host serialises mutating commands. Two RUN requests can execute concurrently with independent child records.
* The pager uses synchronous page transfers in this configuration. The shared disc is a sparse set of 4 KiB pages. The browser keeps it in session storage for this tab, subject to the browser quota. The keyboard, login dialogue, disc backing, checkpoint selection and short-outage session restoration are TypeScript. Use the standalone terminal for interpreter replacement.
* Restart restores signed-in command prompts, files and one pending rename. It discards unfinished edits, console history and running programs. The simulated cut selects an entire checkpoint. It does not model a torn physical write or restore arbitrary CPU instructions.

## Verification

Run `npm run build` and `node --test multi-tests.mjs recovery-tests.mjs`. The [terminal tests](multi-tests.mjs) follow the executed PCs, paging modes and keys, check service counts, run two children concurrently, exercise ownership and multi-segment files, and cold-boot both sides of a rename. The [message tests](recovery-tests.mjs) check the resident MAIN trace and two-process run queue. Run `node verify-recovery.mjs` to compare recovered message discs byte for byte.

[layout]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=21
[priority]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=88
[restart]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=196
[svc]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=61
