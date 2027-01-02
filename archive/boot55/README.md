# Cold boot with 55 stations

Serve `docs` over HTTP and open [boot55.html](../../docs/boot55.html). Choose **Log in all** and **Compile and run**. Each account replaces S and O. After several minutes, station 1 should print 1, station 55 should print 55 and each should return to COMMAND. Choose **Reboot from disc**, sign in again and enter `RUN(O)`. The worker saves the discs and tape collection together in IndexedDB when work settles. Wait for Ready or a completed operation before closing the page. Reloading starts a fresh IPL with the last saved media. Sign in again. A second tab with an older revision must reload before it can write.

**Power cut and restart** abandons work since the last completed save, including work at other stations. **New installation** clears the saved media after confirmation. Browser storage can also be cleared outside the emulator. These [recovery boundaries](EVIDENCE.md#where-recovery-stops) matter when testing a failure.

During a long command you can switch stations and continue working, mount a pair of tapes or start the night shift. The bulk login and compile buttons run scripted trials with manual input disabled.

For a single session, choose a station and enter its name (USER01 to USER55) and DEMO. Try these lines.

    EDIT(S)
    %BEGIN
    WRITE(37,1)
    %ENDOFPROGRAM
    .
    IMP(S,O)
    RUN(O)
    FLIST
    LOGOUT

[Reconstructing the April 1974 workload](APRIL.md) compares the published command mix with trials on 28, 45 and 50 stations. The [full afternoon experiment](AFTERNOON.md) uses separate experimental discs and the 11/45 script task. [Tracing category changes](CATEGORIES.md) follows DEMONS and an IMP program from login to logout. [Compiler and workload measurements](WORKLOAD.md) compare the five SKIMP modules with controlled programs, test EXTRA-STROBE and repeat the afternoon with recursive computation.

[The 32-terminal trials](ACCEPTANCE.md) compare the two-hour replay with Adams’s 31-minute measurement window and trace individual page faults.

## What boots

The [build](build.mjs) links a separate 52-page RDU and sparse file store. The [maintenance build](FIDELITY.md) supplies the translator, runtime and IPL. The target uses the station register settings from the [six-console pack](../cohort/README.md) with its own P2 root, global area and channel scratch space. The [browser machine](../../docs/781a/boot55.js) uses the same initial load, selector chain and page devices as Cold. Its runtime import graph needs no IMP compiler written in JavaScript, host object reader or second execution machine.

P2 starts a [small reconstructed DEMONS](demons.imp) in P1. It reads a trial account table, scans the four groups of station rings and asks P2 to admit a user. The [command interpreter](../781a/bci.imp) calls the [Director](../781a/director.imp) for lines and files. The guest [loader](../781a/loader.imp) enters IMP 9/18, saves the object, resolves its links for RUN and returns to the same command interpreter. P2 handles admission, page faults and register changes. The host delivers lines and collects output at device boundaries.

## Using the operator controls

* **Status**, **Close** and **Open** ask P2 about admissions or change them. Log out first to close. An active user or outstanding device request can prevent closure.
* Enter `PERMIT(S,USER02)` as USER01. As USER02, enter `LIST(USER01.S)`. For a longer read connection use `CONNECT(USER01.S)` and `DISCONNECT`. The owner cannot destroy or overwrite S while it is connected. USER01 can withdraw the grant with `REVOKE(S,USER02)`.
* Use `EDIT(J)` to save two lines, `IMP(S,O)` and `RUN(O)`. End with a full stop. Enter `DETACH(J,NOW)` for an immediate job or use `DETACH(J)` to hold a copy until logout. Check with `FINDJOB`. To cancel before logout, use the exact receipt, for example `DELETEJOB(USER0101)`. Otherwise enter `LOGOUT` and select **Night**. Log in again and enter `LIST(JOBOUT)` and `ACCOUNT`. Use short programs that need no interactive input.
* To rebuild the translator too, sign in as USER01 on a fresh boot before using IMP there. Enter `REBUILD` and wait for COMPILER READY. Enter `RUNTIME` and wait for TOOLS READY. This can take several minutes. The running installation supplies the seed compiler.
* As USER01 enter `SYSGEN` five times. Wait for VERIFIED after each of the first four commands and PACK READY after the fifth. **Boot replacement** mounts the guest-built RDU and BCI. Log in and run a saved object.
* Enter `CHERISH(S)` to protect S. Select **Weekly backup**. Change S, then select **Daily backup**. **Recover protected files** discards the current installation and replays the verified tape pairs onto a fresh one. Sign on again and check `LIST(S)`. An unprotected object O will be absent. `HAZARD(S)` removes protection for future passes.
* **Migrate one period can delete unprotected files after four idle periods.** Use a test installation. Enter `ARCHIVE(S)`, choose **Migrate one period**, then check `SPACE` and `FINDFILE(S)`. Enter `RESTORE(S)` and select **Mount A** or **Mount B** for the requested volume. Check `LIST(S)`. Another station can work while the request waits. Reissue any individual permissions after archive retrieval.
* **Dump to tape** saves a physical dump in the browser. **Restore tape on blank discs** replaces both discs from this reel and ends all sessions. Changes since the dump are lost.

The file layout changed with section allocation. Use the matching disc and worker. Older fixed-extent images have no conversion path here.

## Findings

The [fidelity register](FIDELITY.md) records the eight areas under investigation, the period evidence and the assumptions behind each experiment.

[Scheduling and performance](SCHEDULING.md) compares the revised P2 with the preceding installation. The [55-station trial](results/scheduling/full.txt) reached five simultaneous mappings of a compiler frame. The [seven-day trial](results/scheduling/week.txt) combined all stations with six night streams and a recovery from seven pairs of tapes.

On the preceding installation, the [full trial](results/full.txt) compiled 55 programs, returned to the prompt, ran each object, rebooted and checked every saved source and object. Five computations were admitted at the busiest sampled dispatch. During compilation up to four processes mapped the same compiler frame. The later RUN phase reached five references to a retained frame. The [day trial](EVIDENCE.md#one-simulated-day-on-the-revised-installation) continued across a weekly backup, seven overnight jobs and a daily backup on one boot. The separate [week trial](week.mjs) recovered two accounts from seven tape pairs after the machine was lost during compilation. The [comparisons and historical limits](EVIDENCE.md) cover the asynchronous selector, memory pressure, command files, physical recovery and the separate 32-station timing experiment.

The Supervisor, Director and DEMONS are reconstructions. The original 781A system decks, exact page-table allocator and workload scripts remain missing. The six-console day system, EMAS 729 and the 1969 reconstruction retain their own builds.

## Reproduce from the repository root

    node archive/boot55/build.mjs
    cmp build/boot55/system.bin docs/781a/boot55.bin
    node archive/boot55/test.mjs --all
    node archive/boot55/live-test.mjs
    node archive/boot55/online-test.mjs
    node archive/boot55/files-test.mjs
    node archive/boot55/jobs-test.mjs
    node archive/boot55/gen-test.mjs
    node archive/boot55/recovery-test.mjs
    node archive/boot55/clock-test.mjs
    node archive/boot55/writers-test.mjs
    node archive/boot55/archive-test.mjs
    node archive/boot55/cuts.mjs
    node archive/boot55/rebuild-test.mjs
    node archive/boot55/policy-test.mjs
    node archive/boot55/checkpoint-test.mjs
    node archive/boot55/markers.mjs
    node archive/boot55/measure.mjs --profile 0
    node archive/boot55/measure.mjs --profile 10000000
    node archive/boot55/measure.mjs --chain 0
    node archive/boot55/primes.mjs
    curl -L --fail https://gtoal.com/imp-experiments-sparc/imp-tests/ack.lis -o build/boot55/ack.lis
    node archive/boot55/ackermann.mjs
    node archive/boot55/installation-week.mjs
    for n in 25 32 45 50 55; do node archive/boot55/workload.mjs --stations=$n; done
    node archive/boot55/week.mjs
    node archive/boot55/trace.mjs
    node archive/boot55/trace.mjs 5 docs/781a/boot55.bin --serial
    node archive/boot55/workload.mjs --day
    node --test --test-name-pattern='4/75|storage key|parity|arbitration|selector|clock flag|interrupt priority' test.mjs
    node archive/boot55/browser.mjs
    node archive/boot55/browser.mjs --cuts

The builder writes the expanded P2, Director and BCI to build/boot55. Omit `--all` for a five-user check across the four station groups. The full log columns after each input are cumulative instruction count, peak MPS, peak compiler references, current drum sites, pressure withdrawals and cumulative FAST chains. IPL restarts these counts. The browser test uses Chrome and playwright-core.
