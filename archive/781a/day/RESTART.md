# Restarting a working day

## R01, R02 and R04 · Two durability boundaries

[Cold trial](../../../781a-day-restart-tests.mjs) snapshots the disc before and after actual guest page transfers. A processor pause retains volatile state. IPL discards it. A failed descriptor write throws and leaves no submitted job in the tested image. In the browser the [worker](../../../docs/781a/cold-worker.js) runs slices in memory, then commits the pack in one IndexedDB transaction. A guest checkpoint alone gives no assurance that the tab has committed. [Closing Chrome's tab](../../../verify-781a-crash.mjs) during Night restored the queued job. A second mount advanced the revision, the stale tab failed to save and the current tab completed and reloaded object 39.

[Raw cut results](results/cuts.json) list queue state, return code, RUN result, job charges and spool charges for serial 1 after a fresh IPL. The saved source should replace program 1 with program 2.

| Last surviving write | Queue after IPL | Object | Job / print entries |
|---|---|---|---|
| Before submission descriptor | empty | 1 | 0 / 0 |
| Queued, including before journal update | waiting | 1 | 0 / 0 |
| Dispatched | output RC 12 | 1 | 0 / 0 |
| Replacement page 721 | output RC 12 | 2 | 0 / 0 |
| Completion descriptor | output RC 0 | 2 | 0 / 0 |
| Job journal, before issue journal | output RC 0 | 2 | 1 / 0 |
| Issue journal | output RC 0 | 2 | 1 / 1 |
| Release | empty | 2 | 1 / 1 |

A second print can produce a second charge. An output descriptor cannot prove either payment or delivery. These are whole-page cuts, with no claim about torn sectors or the original journal layout.

## R03, R05 and R06 · Media

Wrong and declined mounts return failure. Removing a reel during a chapter leaves an unusable incremental. The separate verified weekly still returns WEEK while the other terminal runs. A simulated writer in the final owner's index was omitted, retained its dirty flag and appeared in the next incremental after release. The [shift](../../../verify-781a-shift.mjs) checks the name, mode, grant, cherish bit, page count and SHA-256 of each S and O page across three pairs. It does not assert byte identity of volatile connection records.

Run `node archive/781a/pdp11.mjs --day` with the [SDVS](../../../SDVS.md) local SIMH build and loopback access. DVDUPY punched two blocks with two guest retries during 24 tape requests while GUEST2 compiled and printed 55. The peer interrupts a frame part way through and requests retransmission. The punch bytes are compared after retry. This is an emulated line interruption with a surviving peer, without a PDP power cycle.

## R07 · Operator procedure for this reconstruction

1. Keep the most recent committed pack and its weekly and daily reels intact. Work on a copy. Close competing tabs. If a newer revision is reported, reopen the current pack before acting.
2. IPL the copy. Record the RDU identity, queued and output jobs, owner, project and serial. Compare against saved input and journal sequence numbers. Stop review of a disputed charge if the 56-record ring has overwritten its evidence.
3. Leave waiting jobs in place. For RC 12 or a missing charge inspect the owner's object on a disposable copy, compare the source and check any external effects. Obtain operator judgement before repeating work or printing again. Keep unacknowledged output.
4. Reject incomplete chapters. Restore the last verified weekly and applicable incremental to spare media, check catalogue access and compare objects. Arrange another backup for skipped writers. Preserve any newer live versions separately.
5. For the deterministic [replay](results/shift.txt) select the copy taken before Night, run Night once, compare all job identities and results, print once and release only after checking each listing. Run the restored objects again next morning. A real operator must settle conflicting copies and charges. The test deliberately retains both totals.

Copying media, revision rejection, comparison by hash and manual reconciliation are local safeguards. The surviving operating reports do not establish this sequence as Edinburgh's procedure.
