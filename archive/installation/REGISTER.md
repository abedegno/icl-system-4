# System 4/75 installation register

The ten proposed areas have been split into ten checks each. This register includes new work and checks of existing behaviour. **Run** means an observed emulator or browser result. **Probe** means a bounded experiment, often with a manufactured input or isolated routine. **Review** means a documentary finding. **Blocked** means the named evidence needed to reproduce the historical behaviour has not been located. None of these labels authenticates a reconstruction as a recovered 781A binary.

Of the 100 checks, 46 are runs, 30 are probes, 11 are reviews and 13 are blocked. The 109 automated test executions include 20 working-day cases repeated on the new installation. Browser and long-running integration runs are recorded separately.

The [test ledger](results/trials.txt) identifies the automated cases. The day cases ran on the installation. Native and rotating cases exercise the named predecessor where indicated. See the [build instructions and limitations](README.md).

## Director

| ID | State | Check and result |
| --- | --- | --- |
| D01 | Run | [Director](profile.mjs) copies all section addresses into the master mapping on connect. |
| D02 | Probe | [Reverse allocation](wide.mjs) reaches 1,024 distinct backing pages through virtual references. |
| D03 | Probe | [Allocator](../rotating/index-tests.mjs) rejects page 1,025 and retains the old extent. |
| D04 | Probe | The allocator rolls back an unsuccessful third reservation and returns cells on truncation. |
| D05 | Probe | [Permissions](services-tests.mjs) compare owner, grantee and stranger against every public and individual mask. |
| D06 | Probe | All sixteen current/requested mode pairs and the full eight-bit connection count are checked. |
| D07 | Run | [Live connections](guest-tests.mjs) exercise all four classes and reject an unauthorised update request. |
| D08 | Run | Two concurrent LISTs publish a count of two under one name and return it to zero. |
| D09 | Probe | [Physical reuse](results/wide.txt) records 979 shared attachments. Both readers return A984D400. |
| D10 | Blocked | Recover the original connect entry numbers, mapping offsets and shared-write synchronisation from a matching Director listing. Mode tests alone cannot establish them. |

## PART

| ID | State | Check and result |
| --- | --- | --- |
| P01 | Review | [Report 1](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=9) distinguishes MAIN-Q and private paged heads. |
| P02 | Probe | [Pool trial](../rotating/guest-tests.mjs) exhausts and recovers 192 unique records. |
| P03 | Probe | MAIN-Q services the first runnable chain while an earlier head is inhibited. |
| P04 | Run | [Paged mail](mail.imp) separates station notifications from MAIN-Q in P2. |
| P05 | Probe | [Inbox test](services-tests.mjs) inhibits, releases and drains two replies in FIFO order without cross-delivery. |
| P06 | Probe | The reply activity is the requester's SACT. The returned source identifies the servicing activity. |
| P07 | Review | [1977 IOS](../ecsc03-1977/ios.imp#L803) supplies an LD/SVC/STD sequence. Its date limits the inference about 781A. |
| P08 | Run | [BCI](echo.imp) and [P2](dispatch.imp) exchange five parameter words through the four long FP registers. |
| P09 | Run | Two P1 callers complete PARTTEST and leave the entire free list intact. |
| P10 | Blocked | Recover the service exchange table and original PON/POFF assignments. No revision-matched service map has surfaced. |

## FAST and channels

| ID | State | Check and result |
| --- | --- | --- |
| F01 | Probe | [FAST](../rotating/guest-tests.mjs) orders four sector queues by demand, prepage and write within each sector. |
| F02 | Probe | Two-pass selection yields an eight-entry first chain and reaches the second device. |
| F03 | Probe | [Native hardware cases](../native/hardware-tests.mjs) check arrival after commitment and processor/channel contention. |
| F04 | Run | [File output](channels.mjs) issues a keyed physical transfer from the staging frame while the guest continues. |
| F05 | Run | P2 accepts disc completion weight 12. The [workload](results/mix.txt) records its own counter. |
| F06 | Probe | [Final-word test](devices-tests.mjs) stops at 4,092 bytes and verifies that the previous page is still visible. |
| F07 | Probe | Injected parity failure prevents publication of the damaged output page. |
| F08 | Run | [Track files](../rotating/storage.mjs) survive a rebuild, close and second IPL through the output path. |
| F09 | Blocked | Match the original FAST channel programs for asynchronous reads. The controller order list and actual selector wiring are missing. Demand reads still use the gate. |
| F10 | Blocked | Reproduce retry and device withdrawal on the historical check conditions. A 4/75 installation error table or FAST listing is needed. |

## SPAM and paging

| ID | State | Check and result |
| --- | --- | --- |
| S01 | Run | The [build](../781a/cold/build.mjs) places the wider mapping structures in a 1 MiB processor and keeps the code and GLA separate. |
| S02 | Run | The page table covers machine segments 160 through 223. The last page of the final segment contributes to the observed checksum. |
| S03 | Run | [Wide traversal](wide.mjs) repeatedly drops file pages at the local limit and subsequently saves a new file. |
| S04 | Probe | [MPS controls](../../mps74-tests.mjs) check the union, strict and empty rules on four periods. |
| S05 | Probe | [AUTO](pressure.imp) is tested at all 2,049 occupancy values including both capacity boundaries. |
| S06 | Probe | The [guest migration routine](services-tests.mjs) leaves a pseudo site in place with no real site free. |
| S07 | Probe | Releasing real site 917 redirects site 2,048 only after the transfer request. The isolated test records its arguments. |
| S08 | Probe | [Operation 5](devices-tests.mjs) separately copies the payload from pseudo to real drum through the machine gate. |
| S09 | Run | The [mixed run](results/mix.txt) observes all three transfer classes and 470 guest chain decisions. |
| S10 | Blocked | Restore the original load thresholds and residence budget. Report 4 gives observations, without the matching SPAM branch logic and memory map. |

## CEDRIC and terminals

| ID | State | Check and result |
| --- | --- | --- |
| C01 | Probe | [Native scanner](../native/terminal-tests.mjs) retains partial input and typeahead at ring wrap. |
| C02 | Probe | EM and repeated ETX indications produce the expected input extent and counts. |
| C03 | Run | [Live injection](guest-tests.mjs) supplies the second station during unmasked P1 execution and checks both outputs. |
| C04 | Run | [Queueing](channels.mjs) holds a line until a processor boundary or the next normal wait. |
| C05 | Probe | A transfer starting at byte 125 crosses the end of each output ring without changing the returned text. |
| C06 | Run | The [interrupt test](devices-tests.mjs) distinguishes weight 20 console output from weight 12 disc completion. |
| C07 | Run | [Browser trial](browser.mjs) accepts a command at the second terminal while the first compiles. |
| C08 | Run | [Station controls](../../781a-station-tests.mjs) verify owner retention on movement in the earlier system and six images. |
| C09 | Run | [Overnight controls](../../781a-overnight-tests.mjs) distinguish disconnection from logout with both stations on one account. |
| C10 | Blocked | Recover exact line discipline, timing and controller orders from the missing CEDRIC listing and station wiring records. |

## DEMONS and jobs

These checks use the installation with the [reader](../../781a-day-reader-tests.mjs), [accounts](../../781a-day-accounts-tests.mjs) and [day](../../781a-day-tests.mjs) suites unless otherwise stated.

| ID | State | Check and result |
| --- | --- | --- |
| J01 | Run | Eleven descriptors survive master exhaustion and retirement of the last slot. |
| J02 | Run | Malformed reader controls preserve the directory and queues. |
| J03 | Run | Card input, punched paper-tape bytes and DETACH preserve equivalent source and limits. |
| J04 | Run | A retained object waits for logout and an occupied destination is protected. |
| J05 | Run | The Burns FILE example operates alongside two IMP compilations. |
| J06 | Run | A failed IMP step prevents conditional SIMRUN. |
| J07 | Run | Equal limits, LOW and the midnight transition preserve the tested job order. |
| J08 | Run | Project changes, reprint accounting and journal wrap are exercised past 56 records. |
| J09 | Run | [Combined trial](results/rebuild.txt) prints 89 while the foreground objects return 37 and 61. |
| J10 | Blocked | Recover the actual DEMONS scheduling and punch controller decks. Local queue fields and simulated media cannot identify the original orders. |

## Persistent storage

| ID | State | Check and result |
| --- | --- | --- |
| R01 | Run | [SYSGEN](../native/rebuild.mjs) verifies runtime, Supervisor, Director, DEMONS and BASEFILE stages. |
| R02 | Run | Compare rebuilt RDU pages 1–7, 35, 48 and 50 byte for byte, including the composite code and GLA page. |
| R03 | Run | [Fresh IPL](results/rebuild.txt) reopens the track files on a new processor and reruns both objects. |
| R04 | Probe | [Image checks](devices-tests.mjs) reject truncation, duplicate addresses and out-of-range extents. |
| R05 | Probe | Cold DEMONS rejects two sections pointing at the same allocation. The [rotating control](../rotating/storage-tests.mjs) rejects a cyclic permission list. |
| R06 | Probe | [Restart snapshots](../../781a-day-restart-tests.mjs) cover submission, descriptor, object, journal, issue and release writes. |
| R07 | Probe | Losing the submission write leaves no accepted job at restart. |
| R08 | Run | Failed mounts and interrupted chapters preserve the previous weekly copy. A skipped writer stays dirty. |
| R09 | Run | Both disc quadrants restore six directories. The track trial also restores two grantees from weekly media. |
| R10 | Blocked | Establish the exact physical track headers, torn-sector semantics and 781A archive format for large files. The two reported cylinder counts and local tape envelope cannot settle these. |

## Performance

| ID | State | Check and result |
| --- | --- | --- |
| M01 | Review | [Report 7](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.ocr.txt) table 6 totals 1,652 commands across four classes. |
| M02 | Probe | [Apportionment](mix.mjs) gives 10 edits, 5 compilations, 8 runs and 27 other commands for a sample of 50. |
| M03 | Run | A repeated compiler entry exposed an address exception at weight 92. Initialising the first stack page let the sequence finish. |
| M04 | Run | Check the 37 and 61 outputs across repeated compile and execution cycles. |
| M05 | Run | [Step accounting](results/mix.txt) reconciles the four groups with the processor step counter. |
| M06 | Probe | Split P1, P2, P3 and P4 instruction time and report waits and residual together. |
| M07 | Probe | Count 618 page faults and classify drum requests separately from disc and terminal completions. |
| M08 | Review | Compare the short sample with [previous resident and short trials](../rotating/README.md). The mix strongly affects the split. |
| M09 | Blocked | Reproduce the recorded session. The command order, think times, source decks and native FORTRAN object are missing. |
| M10 | Blocked | Calibrate absolute timings against Edinburgh. Matching instruction, controller and metering traces are unavailable. |

## Browser

| ID | State | Check and result |
| --- | --- | --- |
| B01 | Run | [Builder](site.mjs) verifies both generated browser assets against the local image and machine sources. |
| B02 | Run | The [worker](../../docs/781a/cold-worker.js) selects the installation only under its own day query. |
| B03 | Run | An isolated Chrome context contains only the installation's 1976 IndexedDB namespace. |
| B04 | Run | [Two logins](browser.mjs) accept independent guest names and source lines. |
| B05 | Run | Paired foreground compilation yields different executable results, 42 and 55. |
| B06 | Run | Both objects run again after logout, page reload and fresh sign-on. |
| B07 | Run | The [single-station path](../../docs/781a-console.js) leaves the other input enabled during an active compilation. |
| B08 | Run | PARTTEST returns on the second console and the compiler result remains on the first. |
| B09 | Run | [Stale-tab test](results/browser.txt) refuses an IndexedDB save after a competing mount changes the revision. |
| B10 | Run | The original day browser test still completes its six-account batch exercise separately. |

## Archival investigation

Sources and search scope are in the [4/50 notes](ARCHIVE.md) and [earlier report survey](../rotating/ARCHIVE.md).

| ID | State | Check and result |
| --- | --- | --- |
| A01 | Review | Separate the second report's collaborators from the third report's unnamed university recipients. |
| A02 | Review | Ian Bruce's oral history corroborates the Edinburgh Corporation installation and distinguishes the Friden support role. |
| A03 | Review | Check the University of Aberdeen catalogue results against the dates and machine. No verified software record emerged. |
| A04 | Review | Distinguish UCC and UWIST in the regional computing history to avoid attributing Cardiff material to a single site. |
| A05 | Review | Identify Bath's 4/50, ICNS and the local Tasking project as additional search terms. |
| A06 | Review | Check Bristol, Exeter and Bath with Multijob, IMP and Edinburgh FORTRAN. No identified release surfaced. |
| A07 | Review | Separate J-level SIM 2 manual evidence from a loadable EMAS object. |
| A08 | Blocked | Recover a named recipient's 4/50 compiler distribution. No accessible dispatch register, tape catalogue or matching media was found. |
| A09 | Blocked | Run native ALGOL or FORTRAN on the 4/75. No matching compiler object plus runtime was recovered. |
| A10 | Blocked | Verify source identity against original 781A Supervisor and Director decks. The earlier printed versions mentioned in correspondence are insufficient. |
