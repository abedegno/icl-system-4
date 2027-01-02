# How many users fit on a 4/75?

The [operator panel](../../docs/scale.html) runs six, 25 or 55 stations on one emulated System 4/75. **55 sessions completed the login and compilation trial. Six computations were in the multiprogramming set at the busiest sampled dispatch.** Guest P2 chooses when to admit each computation.

This is a separate installation experiment. It starts with memory images and a small reconstructed Director. The [six-console machine](../cohort/README.md) remains the cold-boot reference with DEMONS, tape services, the command interpreter and guest system generation. Neither 1969 EMAP nor EMAS 729 was changed. The [register](REGISTER.md) and [sources](ARCHIVE.md) describe what can be attributed to Edinburgh.

## Try the experiment

Serve docs over HTTP and open scale.html. Select a count and log everyone in. Select any station to see its transcript. Compile and run overwrites S in each account with a different short program. It can take several minutes at 55 stations. The guest submits sources to IMP 9/18. The host reads the resulting objects and runs them on a second paged 4/75. The results should be 1 through the selected count. Reset discards the installation.

For a file-sharing test on USER01, enter EDIT, then the three lines below, then a full stop on its own.

    %BEGIN
    WRITE(37,1)
    %ENDOFPROGRAM

Enter GRANT. On USER02 enter READ, then TYPE. The first line of USER01’s source should appear. Enter CLOSE. On USER01 enter IMP(S) to compile that file. UPDATE requests exclusive access to USER01’s file. OWN reads the caller's S. Commands, account names and the DEMO password are trial conventions. Individual users can also log in manually as USER01 through USER55. Each station is assigned one identity.

## Supervisor and Director

[The generator](build.mjs) assembles a separate source deck using the earlier [admission experiment](../admission/README.md). It writes a readable expanded Supervisor to build/scale/p2.imp. The guest runs compiled IMP and Usercode. JavaScript supplies device transfers, input arrivals, media and instrumentation.

| Physical address or frame | Purpose |
|---|---|
| 60512 onwards | Pointers to allocated page lists |
| 61000 onwards | FAST order and chain vectors |
| 63000–64659 | Ownership, locks, ports and index queues |
| 65536–72575 | 55 fixed control records of 128 bytes |
| 73728–172287 | Pool of 55 page lists, each 112 records of 16 bytes |
| 188416–217087 | Translation roots and segment rows for admitted users |
| Frames 53 and 54 | Transfer scratch and master buffer |
| Frames 55–255 | 201 allocatable frames including locked I/O |

Previously each control record had its own fixed array of 128 page slots. [P2](ports.imp) now acquires a page list when a calculation starts and releases it when that calculation terminates. The separate list pool still has a fixed upper bound. A list can outlive a withdrawal from the MPS. A translation root cannot. The trial has no tape buffers in this region, so the addresses cannot be copied into the cold-boot machine.

Each group of fourteen stations shares a segment 1 page with two cyclic 128-byte buffers and 32 bytes of control per station. The first station locks a free frame, the last release returns it. P2 subtracts locked frames from the admission budget. The [Director](director.imp) gets a virtual address on the master page. It accesses the [one-page index](index.imp) for its assigned user and makes a one-page connection to S at segment 32. The [semaphore routine](locks.imp) queues contending Directors and wakes a successor on release. A rejected file update returns BUSY. Only the semaphore request queues.

The trial handles one source file per account. It does not provide a complete subsystem, account accreditation, general multi-segment file allocation, independent DEMONS authentication or transparent re-entry to the interpreter after compilation. The password check is a demonstration. Index and file bytes survive a new machine instance when the test passes in those media. Browser reset starts fresh.

## Measurement

Counters are cumulative through compiler retirement, including logins and editing, excluding the separate execution machine. Peak frames and MPS are samples. P1 includes Director time. The device clock includes overlapping activity. Adding CPU totals to that clock would double count time.

| Stations | Locked at login | Peak MPS | Peak frames | Dispatches | Page turns | P1 seconds | P2 and P3 seconds |
|---|---:|---:|---:|---:|---:|---:|---:|
| [6](results/6.json) | 1 | 6 | 134 | 540 | 426 | 0.459 | 5.478 |
| [25](results/25.json) | 2 | 6 | 132 | 2,250 | 1,775 | 1.912 | 28.432 |
| [55](results/55.json) | 4 | 6 | 120 | 4,950 | 3,905 | 4.207 | 74.490 |

The 55-station trial verified 69,740 resident page entries. The selector completed 9,602 real drum orders. P2 migrated 465 sites from the pseudo-drum. The pseudo-drum is a memory-backed device model without calibrated transfer delays. Physical drum phases, channel fences and instruction costs are experimental. The [checks](replay.mjs) cover the frame table, active-storage sites, shared reference counts, account source bytes and every result.

The [routine profile](profile.mjs) checks the listing against the actual guest code before attributing costs. Two comparisons stand out.

* For six users, [eight individual key operations per frame](results/blocks.json) cost 0.835 model seconds in KEYS. The 4 KiB group setting reduced that routine to 0.234 seconds. A [separate serial test](results/serial.json) shows why the scheduling and device clocks must be considered together.
* At 55 stations ADMIT consumed 13.688 seconds. [Skipping its partial-grant scan](admit.mjs) when partial grants were disabled reduced that to 8.387 seconds. [P2 and P3 together](results/short.json) fell from 74.490 to 68.225 seconds. P1 instructions, page turns and answers were unchanged. Drum orders changed, so the comparison is sensitive to the timing model. The panel retains the original reconstruction as the control.

These short compiler bursts cannot explain the full difference from the 1974 user CPU fraction. The original command files, arrival records and installation-specific code remain missing.

## The PDP-11/45 trial

[SIMH runs a small local program](script.s) on a 28K-word PDP-11/45. It compares each expected prompt with the actual guest reply, emits a line only on a match and counts its characters. [The harness](driver.mjs) transfers those bytes between emulators. It tests a deliberate mismatch first. The driver restarts for each group of lines. There is no claim of recovered DEIMOS or MCCCU firmware.

The [16-station control](results/driver.json) uses a 12-second think interval. The [32-station experiment](results/stagger.json) starts logons ten seconds apart and halves that assumed interval. All stations then wait for the slowest response at each burst. The [smaller configuration](results/small.json) limits the same emulator to frames 0–191 for system and guest allocations and two real drums. Its 137 pageable frames equal 192 less the 55 fixed frames in this layout. Both tests used a local 2.5 characters per second sensitivity assumption. They exercise the login and command exchange, without reproducing a 39-minute run or the original scripts.

## Reproduce

From the repository root, with the usual built modules present, run the following as needed.

- npm run build:scale regenerates the browser deck.
- npm run verify:scale checks the source deck, register, file and console tests, table arithmetic and six-user replay.
- npm run replay:scale also compares the 25- and 55-user results and timing variants.
- Set PDP11 to a SIMH pdp11 executable and run sh archive/scale/verify.sh --pdp for both driver sizes and the reduced machine.
- With Chrome and playwright-core available, node archive/scale/browser.mjs 55 25 tests all three sizes and [both viewport widths](results/browser.txt).
- python3 archive/scale/catalogue.py needs the previously downloaded local research corpus. It is outside the build.
