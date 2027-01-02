# What changes when 32 terminals run the benchmark?

The [two-hour replay](results/acceptance/full.json) completed all 1,652 commands and 136 sessions. Its last character printed at 5,568.51 model seconds. That left more than 27 minutes with no further terminal output. The choice of measurement interval accounts for much of the difference between the first two rows below.

| Measurement | Command replies | Virtual CPU | Supervisor |
|---|---:|---:|---:|
| Full two hours, 137 frames and two drums | 1,652 | 11.23% | 14.12% |
| Same run, seconds 480.177 to 2340.005 | 881 | 24.63% | 30.87% |
| Half pauses, seconds 480 to 2340, 201 frames and three drums | 1,018 | 26.61% | 33.99% |
| Half pauses, seconds 480 to 2340, 169 frames and three drums | 995 | 26.11–26.12% | 33.57% |
| Edinburgh, August 1975, run C | unknown | 52.9% | 38.3% |

The [two shorter runs](results/acceptance/comparison.jsonl) differ only in the number of pageable frames. Removing 32 frames lowered virtual CPU use by about half a percentage point. The 169-frame run still falls 26.8 percentage points short of Edinburgh's user figure. There were 23 fewer replies, including four fewer compilations and three more RUN replies. Different command durations change which operations fit inside the window.

[Adams's Table 5.1](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=155) calls the first CPU column *user*. The emulator charges all P1 instructions, including Director and DEMONS, to virtual processors. The residual includes waiting. [Report 7's April 1974 observation](APRIL.md) and the busy-system figure in Report 4 describe other workloads.

The [earlier 28-station trial](results/workload/recursive.json) ran the same jobs. Rejoining the split scripts restores the command classes in exactly the same order at every station. The [full summary](results/acceptance/summary.jsonl) shows the same 402.549 virtual seconds on RUN. Across all commands, virtual time increased by only 0.0095 seconds while Supervisor time rose by 80.61 seconds. Station count, login spacing and available storage changed together. We cannot assign the extra Supervisor work to any one of them.

## What the driver actually does

[Adams, scans 117–122](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=117) describes 32 scripts validated on a three-quarter MiB 4/75 with two drums and one channel. The [driver](afternoon.mjs) reserves the equivalent of 64 extra pages on the 1 MiB installation by limiting its allocator to 137 pageable frames. It caps both drum limits at 1,024 pages. The physical address space stays at 1 MiB.

The [shorter protocol](results/acceptance/window.json) allows eight minutes to settle and measures the next 31. It halves our estimated five- and two-second pauses, retaining typing and printing delays. The first logins are due ten seconds apart. Later submissions depend on the previous reply. After second 2340 the driver drains outstanding exchanges and excludes replies outside the window. The [checker](acceptance-check.mjs) compares each terminal's command sequence with its own prefix in the full trial. It bounds the CPU counters with the observations on either side of each cutoff. In the full trial it uses the actual times of the two nearest scheduled observations. Of 720 scheduled observations, 211 were at least ten seconds late, including many during the quiet tail.

[Adams's configuration table](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=104) dates runs A–L to August 1975. Run C had seven eighths of a MiB, three drums plus pseudo-drum, one channel and working-set replacement. The [second short trial](results/acceptance/c.json) changes only the frame ceiling from 201 to 169. Edinburgh used EMAS 814 with Director 871, Volumes 834 and Demons 877. These experiments retain the 781A reconstruction, Report 4 categories and the same withdrawal pack. They omit the later Director's cylinder scattering and the separate extra-strobe experiment below.

The command totals come from Report 7. The [28 source profiles](WORKLOAD.md), their division between 32 stations, the distribution of pauses and the use of recursive IMP jobs are reconstructions. A PDP-11 prompt check handles distinct exchanges. The jobs still use the simple input editor, FLIST and SPACE. The following experiments run independently of those timings.

## Scripts and the terminal emulator

[Edinburgh's 1977 account](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/CSRs/CSR-12-77-The_Structure_and_Uses_of_the_Edinburgh_Remote_Terminal_Emulator.pdf#page=10) dates the first DEIMOS benchmark to 1973. Southampton used the next version from August 1976 and Kent subsequently used it too. Southampton connected two 16-line asynchronous multiplexers. The report does not say that either site received Edinburgh's earlier scripts.

The [disc search](rx-audit.mjs) checks the hashes and follows protected directory chains on [four RX02 images](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/). It searches file names and bodies and then the remaining bytes, with high bits stripped. [All 165 files](results/acceptance/rx.jsonl) missed the name probes, parameter layouts, login sequence and consecutive command/check/delay triples. Fragmented deleted files, compressed material or other formats could escape this test. There is no evidence that these discs belonged to the benchmark installation.

[SCPT2S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/erteicl_scpt2s.txt) identifies Z16301 as its predecessor. The March 1980 video-cluster source reads a startup delay in minutes **before** the three parameters described in the introduction. It reads six numeric fields after each six-character name. The original Z16301 remains missing.

* The [compiler probe](erte-probe.mjs) drops a damaged comment. The 1978 [IMP-11 compiler](../../IMP11.md) reports 110 faults in its 199-statement summary. The first rejection is the PERM routine specification. SK11V's record-name declaration puts the format after the variable, unlike SCPT2S. The [ERCM11 sources](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm11/emas-a/imp119s/) include an IMP77 first pass dated 1980 and a version function returning 8.2 release 4. The surviving IMP11Y object carries a May 1986 IBMImp80 compiler identification. Neither establishes the build used in March 1980.
* For one block the [READIT test](results/acceptance/reader.json) replaces the next-disc-block path and error report with stops. The PDP-11 deck spells NL as 10. The cross-compiler emitted 6,787 bytes of assembly text and four DEC data records in a 1,185-byte inspection tape. It has no trap handler. Separately, IMP 9/18 compiled the reader on the guest and the 4/75 returned the expected fields.
* The [REDK test](redk.mjs) extracts the in-core and buffer routines from the same source. It maps one status record to scalars and splits buffer records into parallel arrays. The harness supplies one script number at the point where TCPX would supply it. [Two commands](results/acceptance/redk.json) returned intact, with delays 125 and 0. The first crossed a 15-byte buffer boundary. Both left zero buffers allocated. The check lines are skipped by this source. Disc continuation, time service, TCPX and the full DEIMOS task remain outside the test.

## Which editor and which files?

[Report 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt) gives EDIT(old,new), repetition, file insertion and text movement. It does not identify the build. The [1973 guide](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/apps/ecce/hmd/ecce8.txt) covers PDP-8 paper tape. [EDIT15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/apps/ecce/hmd/e915.imp) is a transcription of a PDP-9/15 listing believed to date from 1975. The [ECCE manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/apps/ecce/hmd/ldsecce.txt) describes appending CSDEPT.EDLIB on EMAS. None establishes that the April editor used the same commands.

The [separate terminal replay](ecce-control.mjs) uses the late EMAS-A disc with [EDSRC21 dated 8 March 1977](../../docs/edsrc21.txt). It enters OLD, opens E(OLD/NEWER), inserts a comment and repeats a search and substitution twice with `(F/11/S/37/)2`. The guest lists both versions and compiles and runs NEWER. [Both writes print 37](results/acceptance/ecce.json). The later editor stays out of 781A.

The experimental `--files` build adds [COPYFILE and RENAME](copyfile.imp) to the guest command interpreter. [Report 2, operation 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt) requires ownership, a distinct name and no connections anywhere. The [Director](management.imp) checks these under the owner's index lock. Rename changes the descriptor name in place. COPYFILE reads via the normal permission path and creates a private destination with the same file type. Refusing to overwrite a destination is a conservative local choice. The mailbox numbers 33 and 34 are local. The reconstruction already uses 3 for terminal input.

The [two-user test](management-test.mjs) covers permission, revocation, owner and foreign connections, collisions, object copying, deletion and a cold boot. It then uses a preserved source twice, destroying temporary source and object files before reusing their names. Both cycles and a further boot restore the initial free-page count. The trial handles temporary files by explicit destruction as described by Adams. Automatic .LP output transfer is outside this test.

## Numerical work and FORTE

The [ERCC07 HOUSES source](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/houses.txt) survived in the 2900 tree. We have no date linking it to the acceptance deck. The [guest trial](house.mjs) compiles the 271-line source with IMP 9/18 and executes 4/75 code. The only computational interface changed is output. Instead of PRINT FL, two integer writes expose each long real's words. The host decodes their hexadecimal exponents. The original square root, tridiagonalisation, bisection, inverse iteration and back transformation run in the guest.

For the matrix constructed with N = 4, the two directions perpendicular to (1,2,3) in the first three coordinates have eigenvalue 1. The remaining two-dimensional block has trace −0.5 and determinant −0.1. Its roots are approximately 0.153112887 and −0.653112887. The [four observed eigenvalues](results/acceptance/house.json) agree to within 0.000000025. The guest used 4.001 virtual seconds to compile and 0.124 to run. This check covers eigenvalues only.

[Millard's compiler](../continuity/README.md) remains missing. In ERCS07, [FPD](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/genutils_fortcmdi.txt), [FORTALL](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/genutils_fortalli.txt) and [XSTRAN](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/strans_xstrani.txt) each declare FORTE as an external routine taking a 63-character string. They supply examples of calls. [FORTSYS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/fortsys.txt) identifies an EMAS 2900 environment, [FDIAG9](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/rel6_fdiag9.txt) specifies ICL 2900 floating-point values and [QPUT8](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/rel6_qput8.txt) names F77 modules. The ERCS07.FORTRAN1 and REL6_FORTRAN11 catalogue names alone cannot establish their contents. No FORTRAN translator was substituted.

## What the Supervisor trace measures

[Adams, Table 2.3](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=64) lists **32 events**, numbered 1–29 and 32–34. The [observer](trace-monitor.mjs) rejects 30 and 31. A record begins with four bytes for event, word length, affected process and CPU owner, then the clock word. Events below 32 can be masked. Queue observations and start and stop markers survive a zero mask.

The observer checks the P2 listing against the extra-strobe pack and attaches probes to compiled instructions and actual transfer completions. The [test](trace-test.mjs) round-trips the record stream and checks truncated records, queue entries, admissions, removals and arrivals. Event 3 retains the admission time. Once the guest has walked its slots the observer fills in the page count and the actual transfers, including the master. Event 4 waits for pending reads.

The [single-user trace](results/acceptance/trace.json) includes 24 user and two other admissions. Of 254 user faults, 94 read from disc and 156 from drum. Four reached the category core limit and forced withdrawal before a read. The separate two-user test observed 38 faults satisfied in core, two periodic strobes and simultaneous mappings of shared code. The programs returned 300000 and 300001.

This is host instrumentation of a reconstructed Supervisor. The tests exercise events 1–12, 19, 20, 24–26, 28 and 32–34. The other identifiers have names only. The reconstructed clock samples model time at 131,072 ticks per second at machine boundaries. Events between advances can share a timestamp. Queue lengths come from the five admission priorities, observed at the next available gate. The harness supplies the signed-on count. Process IDs are one-based, CPU ownership follows the last dispatch, the start date is zero and parameters use one word each. We lack the original probe code, payload packing, buffer management and an Edinburgh trace to test binary compatibility.

## Repeating the tests

Run from the repository root with the emulator built. The long trials need [SIMH PDP-11](../scale/gate.mjs). Set PDP11 to its executable if outside the default location. The archived JSON can be checked independently without rerunning the machines.

    node archive/boot55/afternoon-check.mjs archive/boot55/results/acceptance/full.json
    node archive/boot55/acceptance-check.mjs

Fetch the specimens into the ignored build directory.

    dir=build/boot55/acceptance
    mkdir -p "$dir" build/boot55/bench/erte
    root=https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os
    for i in a b c d
    do
      curl -L --fail "$root/deimos/disk-images/rx02$i.bin" -o "$dir/rx$i"
    done
    curl -L --fail "$root/emas/users/ercc07/emas-2900/houses.txt" -o "$dir/house"
    curl -L --fail "$root/emas/users/ercm09/emas-2900/erteicl_scpt2s.txt" -o build/boot55/bench/erte/erteicl_scpt2s.txt
    curl -L --fail https://gtoal.com/imp-experiments-sparc/imp-tests/ack.lis -o build/boot55/ack.lis

Each build writes to its own directory. The browser image is unchanged.

    node archive/boot55/build.mjs --files
    node archive/boot55/management-test.mjs
    node archive/boot55/house.mjs
    node archive/boot55/rx-audit.mjs
    node archive/boot55/erte-probe.mjs
    node archive/boot55/redk.mjs
    node archive/boot55/ecce-control.mjs
    node archive/boot55/build.mjs --extra
    node archive/boot55/trace-test.mjs
    node archive/boot55/build.mjs --withdrawal
    node archive/boot55/afternoon.mjs --acceptance > "$dir/full.json"
    node archive/boot55/afternoon.mjs --adams > "$dir/window.json"
    node archive/boot55/afternoon.mjs --run-c > "$dir/c.json"
    node archive/boot55/afternoon-check.mjs "$dir/full.json"
    node archive/boot55/acceptance-check.mjs "$dir"
