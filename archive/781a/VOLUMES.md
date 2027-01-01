# File recovery and archive storage on EMAS 781A

[Open the separate 781A installation](https://abedegno.github.io/icl-system-4/781a-ipl.html?volumes).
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
3. Check `FLIST` and `FINDFILE(S)`. The former lists the disc directory.
   The latter lists S and its archive run number in chronological order.
   `FINDFILE` alone lists the account's archive. These display conventions
   are local. The number identifies a reel pair within the quadrant.
4. Choose **Use archive copy B** if you want to try the duplicate.
   Send `RESTORE(S)` from both terminals at once. V marks the VOLUMES
   dispatches. Check each account with `LIST(S)`.
5. Keep the archive reels with the corresponding full system DUMP.
   After a [full recovery](RECOVERY.md), mount the saved archive tapes
   using their downloaded names. DUMP preserves the catalogue and its
   sequence number. It cannot replace missing tape data.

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

The guest Director gives the subsystem a copy of its own quadrant's
catalogue. RESTORE passes a name through the [P2 queue](cold/executive-svc.imp).
A sixth scheduled virtual processor, VOLUMES, selects the most recent
matching entry, requests its reel, reads forward to the chapter and
checks the label, owner, filename, block numbering and length. It claims
space using the same [allocator](cold/directory.imp) as the Director.
Only a completed transfer adds a name. An existing file blocks a restore.
The caller waits while other processes can run. The second request waits
behind the first. VOLUMES releases the owner mapping before switching
quadrants.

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

* The archive catalogue occupies reserved page 3 of each quadrant,
  the latest printer list page 4. They represent MANAGR records and
  printer output. There is no general MANAGR file namespace or printer
  daemon. A catalogue holds 127 entries. A full catalogue stops a run.
* Wight describes shared MANAGR files mapped into user memory. This
  subsystem takes a snapshot through the Director. It has no historical
  date selector, alternate destination, output redirection or purge
  command. Selection of the latest copy and the local operator spelling
  MIGRATE are reconstruction choices.
* MANAGR and ENGINR use the same executive program on RDU pages 43–46.
  VOLUMES uses a separate master instantiated from page 41. Each
  process gets private data from page 47. The request protocol, reel
  labels, sequence numbers and chapter offsets are local conventions.
  [The channel adapter](../../docs/781a/volumes.js) supplies mounted
  media and synchronous record operations. There is no deck timing,
  operator mount delay or claim of interchange with Edinburgh tapes.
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
