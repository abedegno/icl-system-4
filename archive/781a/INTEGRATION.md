# Combining the 781A installations

[Backlog M01 and M02](../../BACKLOG.md) · Control revision `088494a`

The two bootable packs agree on the size of core and disagree about the occupants. These are observations about our reconstruction. They give no evidence that Edinburgh assigned these particular addresses or process numbers.

| Resource | Ordinary pack | Six-stream pack |
|---|---|---|
| Owners | 1 and 2 | 1 through 6 |
| DEMONS | 3 | 7 |
| Other roles | 4–6 for backup and VOLUMES, 7 for reader work | Omitted |
| Owner request frames | 30–39 | 30–39 and 54–73 |
| Scheduler scratch frame | 54 | 74 |
| Pageable frames | 55–255 | 75–255 |
| File store | One owner per writable quadrant | Three private allocation areas per writable quadrant |
| Generation and tape control | Active | Omitted by the profile builder |

Compare [the cold builder](cold/build.mjs), [night composition](six/profile.mjs), [night mappings](six/map.imp), [file addresses](six/address.imp) and [the host machine](../../docs/781a/cold.js). The host also assumes seven tick counters, seven private workspace identities and a particular DEMONS descriptor. Restoring the missing roles requires checking both sides of the interface.

## Two reproducible collisions

The [layout tests](../../781a-layout-tests.mjs) read the composed Supervisor source stored in both generation kits. They check selected ranges as half-open byte intervals. They do not certify every byte of the memory map.

* The [scheduler](../mps74/scheduler.imp) starts its descriptors at 65,536 with a stride of 2,176. Seven end at 80,768. An eighth ends at 82,944 and overlaps the first 1,024 bytes of the [generation control page](cold/generation.imp) at 81,920.
* The [owner master slot](cold/services.imp) uses two words beginning at 55,400 + 16 × owner. Owner 4 would write bytes 55,464–55,471. The [tape completion path](cold/channel.imp) uses the same two words for executive IDs 5 and 6.

A third constraint follows from the table. Mapping the additional four request buffers over the ordinary frame pool would overwrite the scratch frame and 19 pageable frames. The six-stream pack reserves this space before allocation.

## Next experiment

Trace a sign-on, station disconnect, reattachment, logout and queued job under each pack. Record the station, owner, descriptor, master slot, private page namespace, file index and completion destination at each step. Include a tape completion in the ordinary run. Use these observations to decide which identities may safely be reused before choosing a larger descriptor layout. Edinburgh's report of six streams does not establish a requirement for a permanently resident process for every possible role.

## Station reassignment

[The station test](../../781a-station-tests.mjs) signs GUEST2 or GUEST6 onto the left console. DEMONS passes the owner to P2 through master offset 740 and the console address through 512. SVC 11 sets the station binding at offset 272. The owner selects a descriptor and the descriptor retains the allocated master across SVC 17. Both stations are free to change users. GUEST1 takes the left and the original user reconnects on the right. The test checks that the counter follows that owner and the directory remains private during a tape interrupt on the ordinary system. SVC 12 frees the binding. A queued rename then runs under the original account, survives retirement and is read at the next logon.

The worker used to display an unrelated process's counters on a disconnected console. It now reports no descriptor until a modern station is bound. The six-owner interpreter lost RENAME when the archive commands were removed. Separating that command restored the test on both installations. These are local interface corrections.

## Eleven descriptors on one machine

Local choice, 1 January 2027, based on 088494a. The [day decks](day/profile.mjs)
are a third installation, built into build/781a/day.bin. The expanded IMP
files preserve the control packs' reconstruction conventions. They are
not recovered listings. Explicit INCLUDE records name complete components.
The builder checks names, order, multiplicity and nonempty bodies. On
conversion to these decks the entire image still hashed to
af486d0d14226e793468e472f9b43fe785c384dca387af229e45f6da270d237e.
Later experiments change the day image.

* [P2](day/p2.imp) uses 11 × 2176 bytes from 65536 to 89471. Owners 1–6 have
  distinct ports, DEMONS is 7, MANAGR and ENGINR 8–9, VOLUMES 10 and
  the disposable reader 11. Drive data starts at 90112. Frame 29 now
  holds generation, message and channel controls. RDU pages 25–30 reserve space for
  DEMONS (five pages used). Frame 74 is scratch. 181 frames remain pageable.
* [Index locks](day/locks.imp) queue descriptor addresses separately for
  each owner. The [trial](../../781a-day-tests.mjs) includes a deliberately
  stale waiting descriptor placed ahead of a live claimant. This tests
  retirement at dequeue. It does not establish a historical kill service.
  Exhaustion fills all 63 master references, then frees the last one.
  Two reader invocations check fresh output, key 3 and workspace disposal.
* Six permanent objects and a reader result came from seven compiler
  contexts on a single mounted RDU. No permanent user window is assigned
  to the reader. Three host-selected pairs of reels cover the six
  directories across two quadrants. This is a local mounting convention.
  P2 schedules both writers and VOLUMES. The host still supplies device
  events, mounts and physical copies. See [load measurements](../../verify-781a-load.mjs)
  for the frame high water mark sampled at dispatch.
* Both control builds pass their byte checks. The ordinary SHA-256 remains
  3a379f6126815b8122ed82ef2eae83565016dcbc078120ebe4085119d0b321bd.
  The six-owner correction described above changes 08dca20283fe746882563ec489edeb01912ebfe308b7193a95696c52e55badc6
  to 3fa3676c0764aa9d9213a79589ab7ab42346d17322921670a64a05bc83c5436f.
* Run node verify-781a-bootstrap.mjs --day for the guest build, destructive
  removal of old compiler pages on the disposable pack and tape recovery.
  [Failure test](../../781a-day-build-tests.mjs) changes one staged PERM
  symbol. CHANGE refuses the incomplete disc, CANCEL leaves A selected
  and a new IPL compiles for GUEST6.
