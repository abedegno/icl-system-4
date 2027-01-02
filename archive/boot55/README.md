# Cold boot with 55 stations

Serve `docs` over HTTP and open [boot55.html](../../docs/boot55.html). Choose **Log in all** and **Compile and run**. Each account replaces S and O. After several minutes, station 1 should print 1, station 55 should print 55 and each should return to COMMAND. Choose **Reboot from disc**, sign in again and enter `RUN(O)`. The disc survives this reboot in the worker. Reset, reloading or closing the tab discards it.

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

## What boots

The [build](build.mjs) links a separate 52-page RDU and sparse file store. It takes the IPL record from the [six-console pack](../cohort/README.md), changes the saved P2 root and global area and moves the channel scratch space clear of the page records. The [browser machine](../../docs/781a/boot55.js) uses the same initial load, selector chain and page devices as Cold. Its runtime import graph needs no IMP compiler written in JavaScript, host object reader or second execution machine.

P2 starts a [small reconstructed DEMONS](demons.imp) in P1. It reads a trial account table, scans the four groups of station rings and asks P2 to admit a user. The [command interpreter](../781a/bci.imp) calls the [Director](../781a/director.imp) for lines and files. The guest [loader](../781a/loader.imp) enters IMP 9/18, saves the object, resolves its links for RUN and returns to the same command interpreter. P2 handles admission, page faults and register changes. The host delivers lines and collects output at device boundaries.

## Using the operator controls

* Enter `PERMIT(S,USER02)` as USER01. As USER02, enter `LIST(USER01.S)`. USER01 can withdraw access with `REVOKE(S,USER02)`.
* Use `EDIT(J)` to save two lines, `IMP(S,O)` and `RUN(O)`. End with a full stop. Enter `DETACH(J,NOW)` for an immediate job or `DETACH(J)` and select **Night**. Log in again and enter `LIST(JOBOUT)`. Use short programs that need no interactive input.
* As USER01 enter `SYSGEN` five times. Wait for VERIFIED after each of the first four commands and PACK READY after the fifth. **Boot replacement** mounts the guest-built RDU and BCI. Log in and run a saved object.
* **Dump to tape** creates an in-memory reel. **Restore tape on blank discs** replaces both discs from this reel and ends all sessions. Changes since the dump are lost. Reset or closing the page also loses the reel.

## Findings

The [full trial](results/full.txt) compiled 55 programs, returned to the prompt, ran each object, rebooted and checked every saved source and object. Five computations were admitted at the busiest sampled dispatch. Up to four processes mapped the same compiler frame. The [comparisons and historical limits](EVIDENCE.md) cover the asynchronous selector, memory pressure, command files, physical recovery and the separate 32-station timing experiment.

The Supervisor, Director and DEMONS are reconstructions. The original 781A system decks, exact page-table allocator and workload scripts remain missing. The six-console day system, EMAS 729 and the 1969 reconstruction retain their own builds.

## Reproduce from the repository root

    node archive/boot55/build.mjs
    cmp build/boot55/system.bin docs/781a/boot55.bin
    node archive/boot55/test.mjs --all
    node archive/boot55/files-test.mjs
    node archive/boot55/jobs-test.mjs
    node archive/boot55/gen-test.mjs
    node archive/boot55/recovery-test.mjs
    node archive/boot55/trace.mjs
    node archive/boot55/trace.mjs 5 docs/781a/boot55.bin --serial
    node archive/boot55/workload.mjs
    node archive/boot55/browser.mjs

The builder writes the expanded P2, Director and BCI to build/boot55. Omit `--all` for a five-user check across the four station groups. The full log columns after each input are cumulative instruction count, peak MPS, peak compiler references, current drum sites, pressure withdrawals and cumulative FAST chains. IPL restarts these counts. The browser test uses Chrome and playwright-core.
