# Rebuilding the compiler on a running 4/75

The question is whether a replacement installation can produce its own
successor once the first compiler and boot disc are gone. The trial uses
the [IMP 9/18 source](../../docs/imp918s.txt), the [ERCC assembler](../../docs/asss.txt)
and [MINPERMS](../../docs/minperms.txt) in a reconstructed 781A environment.
There is no evidence that this combination was installed at Edinburgh
in March 1974.

## At the terminals

Open [the cold boot trial](../../docs/781a-ipl.html) on a server serving
`docs/`. Use the [two-program example](COLD-BOOT.md) to leave GUEST1 and
GUEST2 with different objects named O. With both signed on, select
**REBUILD** on the operator typewriter. Enter `SYSGEN` at GUEST1 seven
times. Wait for each verification. The first command takes the longest.
Try sending a short message from the operator during that command.

| Command | What runs in the guest |
| --- | --- |
| 1 | The mounted compiler compiles its own source. The installation job links and verifies 27 instruction and constant pages and one private data template. |
| 2 | The guest copies the initial tables and templates to the spare RDU. It leaves the boot and runtime pages for the assembler. |
| 3 | The new compiler compiles ASSS. The guest assembles the disc IPL, MAGIPLS, MINPERM and the adapted runtime, including the Supervisor device gates. |
| 4–7 | The new compiler and runtime build the Supervisor, Director, DEMONS, backup executives, recovery program and BASEFILE. |

After `PACK READY`, log out both users. Select **CHANGE**, wait for
power off and select **Cold boot**. Sign on again and try `RUN(O)` on
both terminals. Then try `IMP(S,O)` and `RUN(O)` again. The first pair
checks saved objects. The second requires a working compiler.

## Following the build

The [kit builder](cold/build.mjs) puts the compiler source at logical
page 92,000. The guest maps 97 pages into the compiler's input area,
with a 24-byte file header. The compiler counts 9,024 statements in
the 9,420-line program. The [installation job](cold/sysgen.imp) checks
the count and completion status and reads each installed page back.
The comparison against the original compiler is a separate test.

The [linker in that job](cold/sysgen.imp) consumes LPUT records for the
stack limit, section relocations and static references to I#PERM,
S#COMREG, S#LPUT, S#IOCP and S#RECODE. The static call triple holds
the code base, GLA base and entry address. See the [comparison of
Edinburgh object conventions](../../729-LINK-HISTORY.md). The job
uses fixed origins and a small set of imports. The record encoding,
Supervisor link and installation procedure are local reconstructions.

[P2](cold/generation.imp) stages successive compilers at 93,000 and
93,032 in the system quadrant. The word at RDU byte 1,804 selects the
installed set at load time. A zero selects the initial installation.
During generation only GUEST1 gets the staged compiler. [Page selection](cold/address.imp)
keeps the mounted runtime available until [ASSS](cold/assembler.imp)
finishes. The data template and two runtime pages follow the 27 code
pages. Cancelling or restarting clears the temporary selections.

Peter Stephens identifies MINPERMS as the SIM2 PERM for release 8
with release 7 compatibility. Its use here is a reconstruction choice.
The [runtime deck](../../docs/permrts.txt) is project code and includes
emulator services.
The kit builder extends it with device and key handling code. The
installation job places the resulting routines and supplies service
addresses and instruction patches. In an isolated comparison with the
seed, the low compiler runtime page differed at bytes 1,438–1,439
(`FF FE` in place of `00 00`). The guest retains the assembler output.
The [MINPERMS literals](../../docs/minperms.txt#L111-L152) explain the
location. The pool at byte 1,432 starts with fullword 127 and halfword
264. The following fullword −2 starts at 1,440. [ASSS rounds the pool
offset up](../../docs/asss.txt#L1289-L1294) without clearing those two
intervening bytes, then [copies the entire pool](../../docs/asss.txt#L1337-L1346).
That accounts for the gap. The previous contents of the workspace
that supplied the two bytes are unknown.

The [recovery trial](RECOVERY.md) covers the initial channel programs,
guest-built load records, linkage map and tape installation. The master
templates, scheduler tables and ordinary application runtime still come
from the installation kit. The host emulates devices and exchanges the discs when P2 closes.
A successful round trip establishes that the reconstructed system can
regenerate those components listed above. It cannot establish the
contents of an original Edinburgh RDU.

## Interrupting the compiler

[Report 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt)
describes deferred notification through the basic command interpreter.
The browser queues one message of up to 63 printable characters for
GUEST1. At a return to a compiler or application, [P2](cold/message.imp)
saves the registers and execution domain in the master page and resumes
the interpreter. It prints the message and [returns through SVC 18](cold/resume.imp).
The Director and the handler itself run without this interruption.
The mailbox, dispatch point, offsets and SVC number are local choices.
The trial does not model the electrical typewriter interrupt.

## Independent file recovery

An RDU exchange leaves user files on a separate device. To mark a file
for backup use `CHERISH(S)`. To withdraw protection use `HAZARD(S)`.
[Wight, Report 5, sections 2, 3 and 5 and figures 1–2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%205.ocr.txt)
describes quadrant dumps and recovery. The [offline experiment](backup.mjs)
operates on a quiescent media image with its name table intact.
A weekly dump takes protected files and a daily dump takes protected
files marked written. Open writers are skipped. Successful readback
clears the written flag in the saved index. Remount that image before
continuing work.

The model uses 80-byte labels and headers, tape marks and 4,120-byte
blocks containing 24 identifier bytes and a page. Figure 1 supplies the C, W and U1 bits. Their
offset in the descriptor is local. Section 5 describes chapter headers.
The tape marks and label follow figure 2, which section 7 associates
with a planned change. This combination is provisional and cannot be
used to identify the exact recording format of a 1974 tape. Restore reads newest first back
to a weekly dump and reconstructs descriptors and continuation cells
in a copy. A file withdrawn since the last dump can reappear. DEMONS
rebuilds allocation bits on restart. This covers the two user quadrants,
one owner apiece. The [online trial](ONLINE-BACKUP.md) runs both backup executives
in the guest. They can also [recover the tapes in guest IMP](VOLUMES.md).

## Evidence and repeatability

The test compares the same 28 compiler pages at each generation. It
checks the regenerated RDU and the exported rescue reel independently.
The two user programs print 42 and 55 after IPL and after tape recovery.

* `npm run verify:781a` checks the packaged media, shorter generation
  path, permissions, file recovery and the other 781A trials.
* `node verify-781a-bootstrap.mjs` performs A → B → A. It compares all
  28 compiler pages with the seed each time, checks the RDU apart from
  the installation selectors, blanks the previous pack and deletes the
  previous compiler and its two runtime pages before the next IPL.
  The recovered B installation builds A. Each recovery starts with
  blank discs.
* With Chrome, playwright-core and a server on localhost port 8719,
  `SYSGEN=full node verify-781a-ipl.mjs` tests a browser exchange,
  reload without a seed download and protection against stale tabs.

[Report 1, table 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt)
identifies the resident components. Searches of the Edinburgh user
indexes, mirrored catalogues and project correspondence did not locate
a verified 781A listing of PART, FAST, SPAM or CEDRIC. The [project
correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2001-2002.txt)
refers to paper copies of CEDRIC 703 and Director 714. The names
ERCC07.DUMPSRCE and MAGIPLS survive in catalogues. None of these
references supplies a 781A generation listing or link map.
