# Compiling after logout

On the [781A overnight installation](../../docs/781a-ipl.html?overnight), two users can leave different IMP jobs for the night shift, log out and return to find executable objects in their own directories. The queue, selection of work and execution of the command file run in guest IMP.

## Try it

Serve `docs/` and open `781a-ipl.html?overnight`. This installation has its own IndexedDB discs. Start on Day with the queue running. Sign on as GUEST1 with password DEMO. Enter one line at a time.

```
EDIT(S)
%BEGIN
WRITE(42,1)
%ENDOFPROGRAM
.
EDIT(J)
IMP(S,OBJ,.LP)
RUN(OBJ)
.
DETACH(J)
FINDJOB
DESTROY(J)
FLIST
LOGOUT
```

DEMONS gives the job a name such as GUEST101. Before logout you can check it with `FINDJOB(GUEST101)` or cancel it with `DELETEJOB(GUEST101)`. Use the actual name from your receipt. Destroying J leaves the queued copy intact. Keep S because the compiler opens it at execution time.

Repeat as GUEST2 with 55 in place of 42. Reload the page to boot the saved discs. Select **Night** and check that both jobs reach RC 0. Print and release each output in turn. Log back in and enter `RUN(OBJ)` on both terminals. The matching file names belong to different owners.

The optional clock checks London time every 15 seconds while the page is running and the machine is idle. It changes the shift through the same operator control. Closing the tab stops the emulator. Browser suspension can delay a shift. Queued jobs survive a reload, and the clock option must be selected again.

## What Edinburgh documented

[EMAS Report 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt) distinguishes work that can use a special daytime process from work that needs the owner's process to create or extend permanent files. This is why the [card trial](BATCH.md) keeps its object temporary. [Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt) describes six overnight streams. This installation has two owner processes. The [six-stream trial](SIX-STREAMS.md) dedicates six to overnight work and adds two dated accounting policies.

The [October 1972 manual, scan 40](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=40) already describes preparing a job file. The more detailed rules below follow the [December 1976 guide, printed pages 115–117](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=119). The guide warns that the schedule can change. I could not establish the precise shift policy in force for 781A.

| Request | Behaviour in this trial |
| --- | --- |
| `DETACH(J,NOW,3)` | Eligible after logout on either shift, with a three-minute CPU limit. Bare `DETACH` remains a local station disconnect and leaves the account occupied. |
| `DETACH(J)` | Standard priority. Eligible alongside NOW from 21:00 to 09:00. |
| `DETACH(J,LOW)` | Eligible at night once the ordinary owner jobs have finished. |
| `DETACH(J,,3,REPORT)` | Save a transcript in REPORT. This reconstruction also retains a printer copy. |
| `FINDJOB` | List the caller's waiting jobs, command files, priorities and limits. |
| `DELETEJOB(GUEST101)` | Remove one waiting job belonging to this user. The guide also allows lists. |

The guide specifies time limit and arrival order. Choosing the shortest limit first and breaking ties by submission order within each account is our interpretation. The default is two CPU minutes, with a range of 1–120. P2 checks the elapsed meter outside Director critical sections. The emulator also has a separate instruction guard which can stop lengthy runs earlier. Foreground load affects the scheduler, but the original admission formula, charging, separate CPULIMIT command, index space check, concatenated input and remote submission are missing.

## From the terminal to the Director

1. The [interpreter](cold/owner-commands.imp) reads one file through the Director. [P2](cold/overnight-p2.imp) suspends the caller on local SVC 23. [DEMONS](cold/owner-spool.imp) copies up to 4 KiB and returns a receipt. A terminal disconnect leaves the owner busy until logout.
2. On admission DEMONS activates the owner's descriptor through SVC 11. This is a fresh invocation of the account's process, with its own Director files and private workspace. It resumes neither the previous instruction pointer nor a terminal conversation. The two owners share the compiler instructions. Descriptor seven remains available for card work.
3. The [command reader](cold/owner-input.imp) takes records from the saved copy. IMP, RUN, LIST, FLIST, RENAME and DESTROY are available. A running program can consume subsequent records as data. A failed compilation ends the job before a subsequent RUN can pick up an older object.
4. The process retires through SVC 12. DEMONS retains up to 8 KiB of output until release. An interrupted running entry found on disc at startup becomes a failed output. Browser persistence takes place at a machine wait, so an interruption before that point can lose recent work.

The following layout belongs to this reconstruction. Four 16 KiB owner slots begin at file-store pages 317, 321, 325 and 329. The first page describes the job, the second holds input and the last two hold output. States 5, 6 and 7 mean NOW, standard and LOW. Running and output use 2 and 3 as in the card queue. Offsets 104, 108, 112, 124 and 128 hold owner, minutes, command file, device and optional transcript name. Physical frames 30–34 and 35–39 carry the requests. The interpreter maps its own buffer only. Compiled programs have neither mapping.

## Delivery

The [1972 manual](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=15) covers DELIVER on scan 15, LIST and SEND on scan 25, IMP on scan 26 and output media on scan 46. Try `DELIVER(ALISON_HOUSE)`, then `LIST(S,.LP)`, `LIST(S,.PP)` or `LIST(S,.CP)`. SEND asks the Director to remove the source after acceptance. LIST leaves it in place. Card output consists of padded 80-column character images. The [paper tape path](cold/punch.imp) emits CR LF, converts DEL to SUB and transfers blocks of up to 32 bytes to an even-parity punch.

The browser uses a local station. With the [SDVS prerequisites](../../SDVS.md#executing-dvdupy), run `npm run verify:781a-punch` for the [separate PDP-11 trial](pdp11.mjs). DEMONS sleeps on SVC 25 while GUEST2 compiles. The host collects replies at a machine wait. With the punch initially unattached the guest retries the rejected block once. The test compares every punched byte. Edinburgh's DVDUPY runs in SIMH. The station service, selector 305, acknowledgements and connection to 781A are experimental. This does not date that driver to 781A.

## Evidence and tests

The [Hayes paper search](../../729-COMMS-HISTORY.md) and [catalogue checks](BATCH.md#archive-checks) have yet to recover a 781A DEMONS listing or an operator transcript. The later 2900 Jobber and Spooler notes cannot establish this queue format.

Run `npm run verify:781a` for the [account and scheduling tests](../../781a-overnight-tests.mjs). The cutoff test advances the guest meter to one minute during compilation. With Chrome, playwright-core and docs served on port 8719, `node verify-781a-overnight.mjs` checks the 21:00 BST transition, two reloads and both permanent objects. `node verify-781a-bootstrap.mjs` repeats the overnight trial on each guest-built pack.
