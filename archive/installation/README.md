# Two consoles on a reconstructed System 4/75

[Register of 100 investigations](REGISTER.md) · [Search for the 4/50 distributions](ARCHIVE.md) · [Test observations](results/)

The installation is a separate build of the reconstructed 781A working day. It runs the recovered IMP 9/18 compiler on the emulated 4/75. The Supervisor, Director, BCI and device interfaces are reconstructions. Their guest code is assembled from the [day decks](../781a/day/), [native](../native/), [rotating](../rotating/) and [installation](profile.mjs) changes in that order. The standard day image, the earlier reconstructions and their saved discs are separate.

## Try the two terminals

Open [the installation on GitHub Pages](https://abedegno.github.io/icl-system-4/781a-ipl.html?installation&day&six=1976). Sign on as GUEST1 and GUEST4 with DEMO. Use demonstration data only. The tariff selects a separate local IndexedDB pack. A second tab that has fallen behind must reload before saving.

Enter the following on the first terminal. The full stop ends EDIT.

```text
EDIT(S)
%BEGIN
WRITE(42,1)
%ENDOFPROGRAM
.
IMP(S,O)
RUN(O)
PERMIT(S,GUEST4)
```

During compilation try PARTTEST on the other terminal. After the grant, LIST(GUEST1.S) reads the first user's source. PAGECHECK(GUEST1.S) reads one word from every connected page. The optional UR and SW arguments request unshared read and shared update access. PAGECHECK itself only reads. The ordinary PERMIT grant gives read access. An update request from GUEST4 should fail.

PARTTEST, PAGECHECK and the operator's AUTO command are local probes. The 1976 charges, 1974 measurements and 1977 IOS evidence come from different dates.

## What the evidence supports

* [Report 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt) describes the four access bits, cumulative permissions and mapping on demand. The [test disc](wide.mjs) holds a synthetic file of 64 reversed sections. Both processes read all 1,024 pages, with 979 resident-frame attachments in the recorded run. The checksum covers first words only. The address window uses machine segments 160–223 after relocation. The physical pages at frames 251–253 hold local sharing records, section addresses and page tables. The 176 allocatable frames differ from the 201 in the published machine A sample. The BCI copying limit is 128 KiB and the tape path still rejects files over 32 pages.
* [Report 1, pp. 336–337](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=9) describes PART. [IOS](../ecsc03-1977/ios.imp#L803) supplies later evidence for LD, SVC 254 and STD. The test checks the returned activity and all five parameter words across a real P1–P2 dispatch. Service 3 is a local echo. The inbox numbers, register save addresses and choice of 254 for this build remain provisional.
* [Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt) describes paging and the pseudo drum. AUTO selects the stricter rule at 1,536 occupied sites and the empty rule at 2,048. These experimental boundaries exceed what eleven descriptors with 128 slots each can occupy. Boundary and migration tests therefore exercise isolated guest routines. The interactive run uses the union rule below saturation.
* [Channel experiments](channels.mjs) use the emulated store, completion flags and processor interrupt path. The Supervisor receives weights 12 and 20 for file writes and console output. A single staging buffer serialises output. The one-window-per-instruction setting, selectors and deferred page commit are local choices. Disc demand reads, RDU transfers and parts of the device interface still use synchronous host gates. A parity check stops the experiment before committing a bad page. The original retry policy remains unknown.
* The third consecutive compile in the workload originally stopped at weight 92 in the PERM trap code. Initialising the first 4 KiB of reused compiler stack before entry removed the failure. This is a local workaround. The historical initialisation policy and precise stale field remain unknown.

## Workload

[Report 7, tables 2 and 6](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.ocr.txt) give different kinds of observations. The 50-command sample apportions the four command counts by largest remainder. It performs 10 edits, 5 IMP compilations, 8 executions and 27 FLISTs. Paired actions count as two commands. The same short source is reused. There is no FORTRAN, user think time or recovered event ordering.

The [sample](results/mix.txt) used 1.30 simulated seconds in P1, 40.66 in P2 and P3 together, and 60.23 in waits and residual time. P1 accounts for about 1.27% of the modelled interval. Edinburgh reported 50.90% user time for its measured session. The local P1 counter includes Director activity. The difference is large and the categories and work differ. No constants were fitted to the published percentages.

## Reproduce from the repository root

```sh
node archive/781a/cold/build.mjs --day
node archive/781a/cold/build.mjs --native
node archive/781a/cold/build.mjs --rotating
node archive/781a/cold/build.mjs --installation
node archive/installation/site.mjs --check
node --test archive/installation/*tests.mjs archive/native/*tests.mjs archive/rotating/*tests.mjs
node --test 781a-day-tests.mjs 781a-day-reader-tests.mjs 781a-day-restart-tests.mjs 781a-day-accounts-tests.mjs 781a-recovery-tests.mjs 781a-overnight-tests.mjs mps74-tests.mjs 781a-station-tests.mjs 781a-volumes-tests.mjs
EMAS_INSTALLATION=1 node --test 781a-day-tests.mjs 781a-day-reader-tests.mjs 781a-day-restart-tests.mjs 781a-day-accounts-tests.mjs
node archive/installation/wide.mjs
node archive/installation/mix.mjs
node archive/native/rebuild.mjs --installation --tracks
python3 archive/continuity/browser.py installation day
```

Run the site script without --check to regenerate the browser assets. The track test creates a sparse pack under build/rotating. The browser test uses Chrome, playwright-core and a loopback server. Results here are local. No deployment is implied.
