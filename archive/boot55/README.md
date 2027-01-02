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

## Evidence and limits

The [source notes on Reports 1, 2 and 4](../scale/ARCHIVE.md) explain the segment assignments, index fields and frame budget. The Supervisor and Director are reconstructions. The station count is an experiment with 55 signed-in accounts. It does not establish the load or performance of Edinburgh's installation.

* Frames 0–15 contain the fixed startup area. Frames 16–42 hold process and page records, 44 is IPL scratch, 46–52 hold seven translation roots, 53 is disc transfer scratch and 54 is the master buffer. Four of the 201 allocatable frames hold station rings. The wider roots accommodate the segments touched by the interpreter, compiler and running program.
* The fixed station identities, DEMO password, prompts, service numbers, ring packing and disc addresses are local choices. The Director uses accounts 128–182, an index semaphore and one page per file. It writes the data before releasing the index. Cross-account permissions, multi-page files and crash recovery during a transfer remain outside this trial.
* Drum transfers run synchronously. On an input wait with more than 24 sites, P2 checkpoints and releases that working set. This local space policy and the seven-root cap should not be used as historical timing evidence. The six-console tape, operator, batch and regeneration services remain on their own pack.
* The panel samples P2 at dispatch. The 55-program trial peaked at four admitted computations including any active DEMONS. The maximum observed reference count for any of the 27 shared compiler pages was **one**. The run demonstrates queued compilation and independent results. Simultaneous use of the same compiler frame remains unverified.

## Reproduce from the repository root

    node archive/boot55/build.mjs
    cmp build/boot55/system.bin docs/781a/boot55.bin
    node archive/boot55/test.mjs
    node archive/boot55/test.mjs --all
    node archive/boot55/browser.mjs

The builder also writes the expanded P2, Director and BCI to build/boot55. The default trial covers five stations across all four groups. The full trial checks all source listings and results across a fresh CPU with the original disc, then logout and reuse. The browser test requires Chrome and playwright-core and exercises station 55.
