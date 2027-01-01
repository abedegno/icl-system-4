# File recovery and archive storage on EMAS 781A

[Open the separate 781A installation](https://abedegno.github.io/icl-system-4/781a-ipl.html?operator).
An existing installation keeps its own disc and interpreter. The new URL
selects a different browser database. Use demonstration files only.

## Two ways to get a file back

| What happened | Who acts | Source | Permissions |
| --- | --- | --- | --- |
| A quadrant was lost | Operator | Daily dumps in reverse order through the weekly checkpoint | Reinstated from backup |
| A file migrated off disc | User | Archive catalogue and one of the two matching archive reels | Previous grants expire |

[A. S. Wight, The EMAS Archiving Program, Report 5 §§2–5](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%205.ocr.txt)
describes both paths. Wight published [the journal article](https://academic.oup.com/comjnl/article-abstract/18/2/131/374020)
in 1975. The report describes the service in March 1974 and includes
plans for changes. Its date alone cannot identify a 781A build.
[Report 3, command list](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt)
also lists ARCHIVE, FINDFILE and RESTORE. These accounts establish the
division of work. The [reader](cold/volumes.imp), [executive](cold/executive.imp)
and [subsystem commands](cold/archive-commands.imp) are new IMP source.
We have no verified listing or production tape for this release.

## Try archive retrieval

1. Sign on as GUEST1 and GUEST2 with DEMO. Use the example on the page
   to create S on each account. Enter `ARCHIVE(S)` on both terminals.
   This sets A in the file index. The file stays on disc until the next run.
2. Open **Operator typewriter** and choose **MIGRATE one period**.
   This affects both accounts. **It can permanently delete inactive,
   unprotected files.** Run it before the next WEEKLY to keep migrated
   files out of the next backup cycle.
3. Check `FLIST` and `FINDFILE(S)`. The first searches disc. The
   second prints the owner, name, archive date and page count of the most
   recent copy. Answer Y or YES at `CONTINUE SEEK?` for an earlier copy,
   N or NO to finish. `SEARCH ENDS` means there are no further matches.
4. Send `RESTORE(S)` on both terminals. Each returns to the command
   prompt. At the operator panel select the requested MANAGR or ENGINR
   reel and choose **Mount without write ring**. Either A or B works.
   Repeat for the queued request. Check the messages on each terminal
   and use `LIST(S)`. V denotes a VOLUMES dispatch.
5. Keep the archive reels with the corresponding full system DUMP.
   After a [full recovery](RECOVERY.md), load the saved archive tapes
   onto the shelf using their downloaded names. DUMP preserves the
   catalogue and its sequence number. It cannot replace missing tape data.

### Two versions of the same file

On a fresh pack, archive S in the first period, then edit a new S and
archive that in the next period. The operator display starts on 1 March
1974 and advances by seven days per run. These are demonstration dates.
Try the following commands, answering the operator requests as they appear.

| Command | Effect |
| --- | --- |
| `FINDFILE` | List every copy belonging to this user, newest first. |
| `FINDFILE(,OUT)` | Write the same listing to OUT. Check it with `LIST(OUT)`. |
| `FINDFILE(,.LP)` | Send the list to the line printer in the operator panel. |
| `RESTORE(S)` | Request the copy from 8 March. |
| `RENAME(S,LATEST)` | After the completion message, move the current disc name out of the way. |
| `RESTORE(S,01/03/74)` | Retrieve the earlier version as S. Compare S with LATEST. |

The requesting user can issue commands during a mount wait. For example,
give GUEST2 a source file, submit `IMP(S,O)` there and answer the mount
request for GUEST1 while IMP runs. A wrong tape or a declined request
leaves the archive intact. If the requester has created S meanwhile,
the guest refuses to overwrite it. The trial allows one outstanding
request per owner. A cold boot loses outstanding requests.

### What the executive does

Wight's Figure 1 gives the ARCH byte. From the low bit upwards it
contains C, W, U1 through U4, A and a spare bit. A connection sets U1.
At each run the guest checks all four usage bits before shifting them.
For example a file used in period 1 survives the first four runs. If
unused in periods 2–5 it becomes eligible on run 5. A fresh access
delays that decision. W alone never refreshes the usage history.

An explicit request wins regardless of C. With no request, four idle
periods cause a protected file to migrate and an unprotected file to
be destroyed. Each executive locks its own index, skips writers and
records a fresh A and B tape. It rewinds and checks both, enters each
chapter in the catalogue and writes a record to a simulated printer
spool before freeing its disc extents. A failed readback stops removal
in that quadrant. The browser saves the whole operation in one database
transaction. Reload the last committed pack after a device error.

### Shared index and request path

The [subsystem](cold/archive-commands.imp) reads the owner's MANAGR index
through a read-only connection at virtual page 2470. The address is local.
The [Supervisor](cold/build.mjs) uses a common frame key per quadrant for
this mapping and VOLUMES page 68. A frame can be reused while resident.
Each process can also fault the page in separately. FINDFILE no longer
needs the Director to copy the index into its transfer area. Service 19
drops the old mapping before a new search. Each owner sees one quadrant.

The subsystem selects the serial and chapter before submitting the name
and address to the [P2 queue](cold/executive-svc.imp). VOLUMES, the sixth
scheduled process, rechecks the catalogue and releases the index lock
before requesting a mount. It verifies the tape label, chapter, owner,
name and page sequence. It allocates extents with the [same routines
as the Director](cold/directory.imp) and publishes a name only after
reading every page. P2 sends the result to the owner's attached station.

### Channel and printer

[The tape channel](../../docs/781a/channel.js) schedules tape operations
against the drum clock. SVC 19 blocks the issuing executive. P2 dispatches
other work. When a transfer completes during P1 execution the CPU accepts
a channel 2 interrupt, enters P3 and returns through the Supervisor.
[The P2 handler](cold/channel.imp) makes completed requests runnable.
When no process can run, the idle gate advances simulated time to the next
transfer. A pending manual mount leaves the machine available to terminals.

Four selectors share one data path. Rewind holds the selected drive.
The 120,000 byte/s transfer rate follows Wight. The one millisecond
overhead, rewind estimate, arbitration policy, channel gates, synthetic
labels and browser controls are local choices. Data moves as one record
at completion. This does not model tape acceleration or byte-level DMA.
Archive input is write-protected. The backup and migration jobs start
with writable blank media. The full system DUMP and IPL remain separate.

[Guest IMP](cold/executive.imp) writes an archive and destruction listing
before freeing the corresponding extents. The browser [renders the
stored lines](../../docs/781a/printer.js). The latest operator job and
FINDFILE print job for each quadrant survive reload. Earlier output is
replaced. This is a bounded spool without a general printer daemon.

## Recover weekly and daily tapes

Use [the backup example](ONLINE-BACKUP.md) and download the tapes. Open
**Recover weekly and daily tapes on a fresh installation**. Select one
weekly and every subsequent daily for either or both owners. Keep the
original filenames. For a pair of quadrants use the same ending sequence.
This creates a separate installation with empty directories. Keep its
new URL to return to it.

The operator adapter orders the external labels for mounting. MANAGR
and ENGINR read each tape in the guest, request the next reel until they
reach the weekly checkpoint, and retain the first version of each name.
A wrong owner, a gap, a repeated name on one reel or a short transfer
rejects recovery. The replacement pack is committed only after the
selected readers finish. DEMONS checks the new indexes on IPL. Start a
new weekly cycle afterwards. Revoked permissions and deleted files can
reappear because the tapes carry no deletion log.

## Limits of the reconstruction

* The archive catalogue occupies reserved page 3 per quadrant. Pages 4–7
  hold operator output and page 8 holds user printer output. These
  represent MANAGR records without a general MANAGR namespace. A full
  catalogue of 127 entries stops a run. Operator listings use a local
  format. See the [source comparison](ARCHIVE-EVIDENCE.md).
* Archive dates, console syntax and delayed notification follow evidence
  from different releases. The exact 781A revision remains uncertain.
  The trial uses one filename per ARCHIVE command and a generic failure
  message. Recovery uses the original name. Purge, permission
  overrides and alternative destination arguments are outside the trial.
* MANAGR and ENGINR use RDU pages 43–46. VOLUMES uses the same program
  and a private master instantiated from page 41. Each process gets its
  own data from page 47. No interchange with production reels is claimed.
* This installation has two single-owner quadrants, 32-page files and
  manual period advances. Recovery assumes an intact system and owner
  name table. Browser imports accept up to 64 MiB per selection. Use
  trusted emulator tapes. Record structure checks cannot detect every
  change to a saved payload.

## Repeat the trials

Run `npm run verify:781a` for [guest tests](../../781a-volumes-tests.mjs).
Run `node verify-781a-bootstrap.mjs` for two guest rebuilds. With Chrome,
playwright-core and docs served locally on port 8719, run
`node verify-781a-online.mjs`. It recovers the full installation, mounts
only the B archive copies and retrieves both sources. It then rebuilds
the two directories separately from four backup tapes and recompiles
the recovered sources. The older [offline decoder](backup.mjs) is an
independent test reference.
