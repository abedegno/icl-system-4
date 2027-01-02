# Six consoles on a 1 MiB System 4/75

[Open the console page](../../docs/cohort.html) through a local web server serving docs. Start six sessions and compile six programs. Reboot from disc, sign in again and enter RUN(O) in any window. Reboot preserves the disc in that tab. Reset and reload discard it. The demonstration overwrites S and O in each account.

The reconstructed 781A system now runs six accounts on one cold-boot machine with **201 allocatable frames**, up from 176 in the four-table experiment. This is a separate build. [Sources and uncertainties](ARCHIVE.md) distinguish contemporary evidence from the local addresses below. The [register](REGISTER.md) records the tests, reviews and open items.

## Where the 25 frames came from

Each of the six mailboxes used to occupy five fixed frames. Only its header now stays fixed. The remaining 24 pages use the guest's shared-page mechanism. Reducing four cached translation tables to three frees the final frame. Each frame contains 4,096 bytes.

| Physical frames | Use |
|---|---|
| 0–29 | Existing fixed system area including the six rings in frame 13 |
| 30–35 | One header per account |
| 36–38 | P2 translation tables |
| 39 | IPL scratch, then allocatable in place of 53 |
| 40–49 | Existing service storage |
| 50–52, 54–250 | Other 200 allocatable frames |
| 53 | Drum transfer scratch |
| 251–252 | Existing maps and counters, including the new sharing records |
| 253 | Master transfer buffer |
| 254–255 | PART area |

The [guest allocator](profile.mjs) adds 49 to slot numbers 1–201, substitutes 39 for 53, and reverses that substitution on release. The [boundary test](pool-tests.mjs) temporarily marks earlier slots unavailable before the first allocation. It checks both edges and the discontinuity. The 201 figure is capacity. The [six-compiler run](results/work.json) sampled 148 occupied frames during compilation.

The Director sees its header at page 2480. The next four pages correspond to DEMONS pages 141–144 for account one, 146–149 for account two and so on. Both views resolve to one backing identity per page. The existing guest fetch, reference counting and writeback paths carry the data. DEMONS owns this workspace through user withdrawal. Persistent files live separately on disc.

[Usercode at P2 offset 2560](pool.uc) retains a matching owner, prefers an invalid table and otherwise rotates through three roots. It clears stale fault state on displacement. LEAVE drops the owner. ENTER invalidates prior contents before prepaging. The six-line Supervisor uses all 27,648 available code and diagnostic bytes and 1,008 of 1,024 global bytes. The build checks both limits. The replacement RDU exercise uses the compatible two-console variant, with the same allocator and GLA relocated to 31744.

## Results

* [Six accounts](results/work.json) compiled distinct programs under identical private filenames. The peak reference count on the first compiler page was five. The observer checked 57,502 entries across 3,194 dispatches and 12,960 more across 694 dispatches on reboot. All six objects ran again.
* [Live backup](results/shift.txt) ran weekly tape during compilation and incremental tape during execution. After six DETACH commands and a restart, all six jobs completed. Listings yielded 71 through 76. [Replacement RDU](results/rebuild.txt) covers guest rebuilding, restoring weekly tape and checking individual permissions.
* [Separate admission trial](results/shared.jsonl) feeds 6, 25 and 55 stations through a [local P1 stub](start.uc), then branches to shared IMP 9/18. At 55 stations the guest admitted at most six at once, touched 20 compiler pages and retired every compiler. A second machine executed the objects and returned 1 through 55. This trial bypasses the Director and uses a synchronous fence for common transfers. It does not establish 55 full logins.
* The [mixed trial](mix.mjs) uses 10 edits, 5 compilations, 8 runs and 27 directory listings. Five source sizes and five short loop counts are paired locally. Station six lists its directory during the compiler burst. Per-burst P1 time includes that listing. Input arrives in synchronised groups without think time.

| Accounting in model seconds | P1 | P2 | P3 | Wait | Total | P1 share |
|---|---:|---:|---:|---:|---:|---:|
| [Serial accounting](results/mix.json) | 13.950 | 53.978 | 0.016 | 96.680 | 164.624 | 8.47% |
| [Drums advance during P2 and P3](results/advance.json) | 13.950 | 48.293 | 0.016 | 97.056 | 159.315 | 8.76% |

Overlap changes the instruction path and reduces peak outstanding drum work from 22 to 16. The wait component actually grows slightly. Even excluding wait from the second run leaves P1 at about 22.4% of busy time. This is a sensitivity test. Its six users and short programs cannot validate the April observation.

## Scaling limit

The fixed descriptor region starts at 65536. Eleven records of 2,176 bytes end at 89472 exclusive. A twelfth would end at 91648, inside the tape area starting at 90112. With five service records, 25 and 55 users would end at 130816 and 196096. Even packing the current 288-byte rings without gaps needs two and four pages respectively. The six account indexes, locks and master allocation conventions also depend on this particular installation. Extending those constants in place would overwrite storage. An authentic larger installation needs evidence of descriptor placement, variable locking and account layout. The [archive notes](ARCHIVE.md) identify the missing records.

## Reproduce

Run from the repository root with the usual built emulator modules.

- npm run build:cohort builds both local packs and regenerates the public assets.
- npm run verify:cohort rebuilds the packs, compares the checked-in assets and runs the focused tests and register check.
- npm run replay:cohort also runs the session and day suites, rebuild, overnight jobs, both mixed workloads and all admission sizes. It compares the results with the recorded files.
- node archive/cohort/browser.mjs runs the [browser checks](results/browser.txt) with playwright-core and Chrome installed.
