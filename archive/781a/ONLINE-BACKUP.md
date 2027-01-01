# MANAGR and ENGINR on the 4/75

The [781A terminal](../../docs/781a-ipl.html) can back up protected files
while both users work. MANAGR and ENGINR execute the same [IMP program](cold/executive.imp)
in two virtual processors with private data and separate tape drives.
They implement the backup duties described by A. S. Wight. Their other
maintenance and engineering duties are outside this reconstruction.

## Try a weekly and a daily dump

1. Open **Operator typewriter**. If the saved installation predates
   the executives, follow **Start a separate installation**. The old
   account files stay in their existing browser database.
2. Sign on as GUEST1 and GUEST2 using DEMO. Use the two-terminal
   example to create source S on each account. Enter `CHERISH(S)` on
   both. Files start unprotected.
3. Enter `IMP(S,O)` on both, press **Send both lines** and select
   **WEEKLY** while they compile. For short runs, tick **Send both
   terminal lines with this backup** and select WEEKLY instead. That
   submits the two lines and the operator request in one dispatch cycle.
4. Each executive writes and reads back its own tape. Download the two
   links. The dispatch display uses M for MANAGR and E for ENGINR.
5. As GUEST1, replace S using `EDIT(S)`, `%BEGIN`, `WRITE(77,1)`,
   `%ENDOFPROGRAM` and a dot on a line by itself. Leave GUEST2 alone.
   Type `RUN(O)` on both, tick the checkbox and choose **DAILY**.
6. The old objects still print 42 and 55. MANAGR backs up the new S.
   ENGINR writes an empty daily dump with a label and two marks. The
   operator counts records, including identifiers and headers. Each
   download link counts files. The [browser test](../../verify-781a-online.mjs)
   downloads all four reels, recovers both sources on a separate
   installation and compiles them again. The results are 77 and 55.

DAILY is incremental from the last successful dump. The names describe
the operator's choice, not a timer. The browser keeps the latest weekly
pair and successive daily pairs locally, in the same transaction as the
updated discs. Save older cycles before starting another weekly. These
tapes contain user data. The separate [DUMP operation](RECOVERY.md)
captures the installation and pauses user work.

## Historical evidence

[Wight, The EMAS Archiving Program, Report 5 §§2, 3, 5](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%205.ocr.txt)
describes CHERISH, HAZARD, independent quadrants, skipping open writers,
weekly and daily selection, readback and recovery in reverse date order.
[The Edinburgh copy, implementation section](https://era.ed.ac.uk/server/api/core/bitstreams/fa60f1ab-40bf-4518-8eef-967e41bc41f3/content#page=25)
names both executives. The installation had four 9-track drives.
[Report 4, system structure](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt)
places engineering and manager work in foreground executive processes.
The published accounts describe the service across a period. They do
not settle the exact source revision or console syntax on 781A.

Searching the 183 distinct ARCH4/75 names in the [catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt)
did not identify a source listing for either backup executive. ERCC07.DUMPSRCE
captures core and machine state. It cannot establish the format of a
user file dump. The IMP source here is newly written.

## Implementation and limits

* [P2](cold/boot.imp) schedules two ordinary users, DEMONS and two
  executives. The operator can submit a request between dispatches while
  applications run. Each executive has its own registers, stack, index
  mapping and work buffer. The [guest generation job](cold/sysgen.imp)
  compiles the program during the DEMONS stage. RDU pages 41 and 42
  hold master templates, 43 holds code and 44 holds the data prototype.
  The first two quadrants have one owner each. Attaching MANAGR to the
  first and ENGINR to the second, category 1 on admission and the device
  selectors 212 and 213 hexadecimal are local choices.
* In this trial executive code runs in the privileged paged domain.
  The executives share the [Director's index semaphore](cold/locks.imp)
  and file window mechanism. Two waiters can queue behind one holder.
  The executive holds the lock while copying a selected file, releases
  it between files and skips a writer observed at acquisition. This
  can delay other operations on the same owner. An editor changes the
  disc file only on save. A session still typing text has no writer
  connected. A file changed after its chapter is copied is eligible
  again on the next daily.
* The guest builds the label, chapters, permissions and page identifiers.
  [SVC 19](cold/executive-svc.imp) passes requests to the emulated
  [drives](../../docs/781a/online.js). Tape4 transfers the bytes through
  core. The guest rewinds, checks each record and mark and compares a
  rolling word check. Transfer completion is synchronous per request.
  A failed check prevents further increments until a fresh weekly run.
  Requiring both tapes to pass together is a conservative local policy.
* Section 5 describes an 80-byte chapter header and page blocks with
  24 extra bytes. Figure 2 also describes a planned change. The field
  offsets, tape-mark placement, sequence numbers, readback check and
  SIMH container follow the [existing experiment](BOOTSTRAP.md#independent-file-recovery).
  Compatibility with actual Edinburgh reels remains unverified.
* For recovery pass decoded tapes to [restore](backup.mjs) newest first,
  through the weekly tape for that quadrant. The saved name table must
  survive. The recovery test rebuilds the file index and lets DEMONS
  recreate allocation information on restart. This step runs offline.
  A destroyed or HAZARDed file can reappear from an earlier tape.
  This facility is distinct from VOLUMES, archive eviction, FINDFILE
  and the user RESTORE command.

Run `npm run verify:781a` for scheduling, contention, tape corruption,
multi-extent files and recovery tests. Run `node verify-781a-bootstrap.mjs`
for the full two-generation rebuild. With Chrome, playwright-core and
a local server on port 8719 serving docs, run
`node verify-781a-online.mjs` for the browser trial.
