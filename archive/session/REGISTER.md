# System 4/75 session register

**79 machine checks, 11 evidence reviews and 10 historical blockers.**

The proposal specified ten areas and the number of tasks in each. This is my breakdown of those areas. **Run** records a machine observation or regression test, including checks of existing code. **Review** records a comparison with the evidence. **Blocked** identifies a historical result still beyond the available evidence. The [experiment](README.md) and [sources](ARCHIVE.md) explain the limits of the measurements. The script [audit.mjs](audit.mjs) counts the rows and checks the numerical results.

## Supervisor performance · 15

| ID | Outcome | Evidence |
| --- | --- | --- |
| P01 | Run | [Reproduce the published installation](results/control.json) with the same 50 commands and fixed clock. |
| P02 | Review | [Separate the two observation periods](ARCHIVE.md#1-cpu-accounting) and reconcile 30,001 seconds. |
| P03 | Run | [Meter P1 through P4](measure.mjs) using the processor cost table. |
| P04 | Run | [Separate P1 domains](results/control.json) using the running descriptor, including Director work. |
| P05 | Run | [Separate explicit waits from forced drains](measure.mjs) and check for unassigned elapsed time. |
| P06 | Run | [Recompile with the IMP map option](measure.mjs) and verify code bytes against IPL. |
| P07 | Run | [Rank P2 exclusive instruction costs](results/control.json) and identify the leading dispatch routine. |
| P08 | Run | [Measure storage-key work alone](results/group.json) against the same command sequence. |
| P09 | Run | [Let the drum clock advance during P2 and P3](results/overlap.json) without changing the default. |
| P10 | Run | [Measure CPU time per command group](results/final.json) apart from elapsed waits. |
| P11 | Run | [Sample five quantities in guest IMP](sample.imp) on the next dispatch after ten active seconds. |
| P12 | Run | [Extract session differences](measure.mjs) from the 20 by 20 transition matrix, excluding login. |
| P13 | Run | [Compare channel interrupts and dispatch counts](results/final.json) after direct transfers. |
| P14 | Run | [Check the time identities and unchanged fault count](audit.mjs) across the paired samples. |
| P15 | Blocked | Reproduce [Edinburgh's idle split and published CPU shares](ARCHIVE.md#1-cpu-accounting). No matching job trace, service times or idle loop survives in the material examined. |

## SPAM · 12

| ID | Outcome | Evidence |
| --- | --- | --- |
| S01 | Review | [Account for 256 frames](ARCHIVE.md#2-machine-a), including locked storage and the upper tables. |
| S02 | Run | [Group ISK and SSK](keys.uc) under the P2 reservation bit on both boot paths. |
| S03 | Run | [Check the key union and adjacent frames](device-tests.mjs) across eight blocks. |
| S04 | Run | [Bound nine slot traversals](profile.mjs) by the populated prefix and shrink it on release. |
| S05 | Run | [Exercise slot recycling](wide.mjs) over 1,024 pages through 128 slots per descriptor. |
| S06 | Run | [Separate drum site 2,048 from terminal zero](profile.mjs) after reproducing a negative pseudo count. |
| S07 | Run | [Check all three experimental pressure regions](../installation/services-tests.mjs) for 0 through 2,048 sites. |
| S08 | Run | [Reserve real sites in a controlled fixture](pressure.mjs) and induce strict mode during two compilations. |
| S09 | Run | [Observe migration in P2](results/pressure.txt) and run both objects after releasing the reservation. |
| S10 | Run | [Exercise the three set calculations](../../mps74-tests.mjs) against four completed periods in the isolated guest. |
| S11 | Blocked | Match the [201 allocatable frame layout](ARCHIVE.md#2-machine-a). The necessary resident map is missing and 25 frames are occupied by local structures. |
| S12 | Blocked | Recover the [historical rule switch thresholds](ARCHIVE.md#2-machine-a). Published occupancy observations do not define the selection branches. |

## FAST · 12

| ID | Outcome | Evidence |
| --- | --- | --- |
| F01 | Run | [Classify requests](results/control.json) by device, sector and demand, prepage or write. |
| F02 | Run | [Test demand precedence and two passes](../rotating/guest-tests.mjs) across devices. |
| F03 | Run | [Start file-store input into its reserved frame](channel.mjs) and advance grants during P2. |
| F04 | Run | [Fence a conflicting second order](device-tests.mjs) before replacing the input descriptor. |
| F05 | Run | [Reject short blocks and key mismatches](device-tests.mjs) before resuming a user. |
| F06 | Run | [Inject an input data check](device-tests.mjs) and check the affected byte. |
| F07 | Run | [Write checkpoints from resident frames](profile.mjs) and omit discarded drum copies. |
| F08 | Run | [Interrupt a write before its last word and inject parity](device-tests.mjs). Old data survives. |
| F09 | Run | [Persist delayed writes on copy-returning stores](device-tests.mjs) and reject reserved pages. |
| F10 | Run | [Compare three-drum track distribution](results/stripe.json) against first-fit allocation. |
| F11 | Review | [Distinguish payload time from pitch](ARCHIVE.md#3-fast) and compare queue traffic with Report 4. |
| F12 | Blocked | Recover the [actual selector programs, error retries and phase assignment](ARCHIVE.md#3-fast). Transfer rates alone cannot identify them. |

## PART · 10

| ID | Outcome | Evidence |
| --- | --- | --- |
| R01 | Run | [Build a five-entry service exchange](part.mjs) in guest store. |
| R02 | Run | [Dispatch scanner requests](terminal-tests.mjs) by service number on both consoles. |
| R03 | Run | [Route the operator order](terminal-tests.mjs) through the exchange. |
| R04 | Run | [Count two complete echo returns](terminal-tests.mjs) through separate paged reply queues. |
| R05 | Run | [Queue weight 12 completions](part.mjs) and compare the handler count with the disc counter. |
| R06 | Run | [Queue weight 20 completions](part.mjs) and compare the handler count with the console counter. |
| R07 | Run | [Test inhibition, side chains and FIFO replies](../installation/services-tests.mjs) independently of the exchange. |
| R08 | Run | [Check pool recycling](terminal-tests.mjs) after wrapped terminal output. |
| R09 | Run | [Reject an unbound operator handler](terminal-tests.mjs) with P2 stop 71. |
| R10 | Blocked | Restore the [original PON and POFF assignments](ARCHIVE.md#4-part). No service map for this build was located. |

## Director · 10

| ID | Outcome | Evidence |
| --- | --- | --- |
| D01 | Run | [Choose an application segment](files.mjs) in the local PAGECHECK command. |
| D02 | Run | [Translate the offset once](files.mjs) and index the correct master section after a fault. |
| D03 | Run | [Reject malformed and out-of-window requests](director-tests.mjs) without leaving a live connection. |
| D04 | Run | [Accept a 17-page mapping at 190](director-tests.mjs) and reject 191. |
| D05 | Run | [Reject ungranted UR and SW modes](director-tests.mjs) when the user has shared read only. |
| D06 | Run | [Exclude a second UR reader](director-tests.mjs) and reconnect both readers after release. |
| D07 | Run | [Connect 33 pages at two different addresses](results/transfer.txt) and count resident attachments. |
| D08 | Run | [Compile two update programs](shared.mjs) that use SVC 5 directly and observe concurrent connections. |
| D09 | Run | [Verify both writes on every page after shutdown](results/shared.txt), independent of the first-word checksum. |
| D10 | Blocked | Restore [original connection call numbers and shared-write implementation](ARCHIVE.md#3-fast). The consistency rule specifies limits, not an entry table. |

## CEDRIC · 10

| ID | Outcome | Evidence |
| --- | --- | --- |
| C01 | Run | [Supply name and password in one transfer](terminal-tests.mjs) with independent delimiters. |
| C02 | Run | [Exercise wrapped output](terminal-tests.mjs) from offset 125 on both stations. |
| C03 | Run | [Scan a wrapped input block](terminal-tests.mjs) followed by partial typeahead. |
| C04 | Run | [Delay display during partial input](terminal.mjs) and leave the other console available. |
| C05 | Run | [Release output and suppress the intermediate prompt](terminal-tests.mjs) when ETX and EM arrive together. |
| C06 | Run | [Reject paired overflow atomically](terminal-tests.mjs) and complete a full 128-byte ring. |
| C07 | Run | [Count ETX restarts](terminal-tests.mjs) independently of ordinary newlines. |
| C08 | Run | [Interrupt a running compiler from station two](terminal-tests.mjs) and run the resulting object. |
| C09 | Run | [Preserve a sentinel in the last pseudo site](terminal-tests.mjs) while the first station delivers a command. |
| C10 | Blocked | Reproduce the [MCCU halt, ESC and abandonment path](ARCHIVE.md#5-cedric). Missing orders and cleanup linkage preclude a faithful interrupt return. |

## DEMONS · 8

| ID | Outcome | Evidence |
| --- | --- | --- |
| J01 | Run | [Spool a held reader deck](../rotating/live.mjs) while two users own their terminals. |
| J02 | Run | [Start the reader with simultaneous IMP and weekly backup](results/rebuild.txt) and verify tape interrupts. |
| J03 | Run | [Print the job's result](../rotating/live.mjs) separately from terminal output. |
| J04 | Run | [Submit six detached compilation streams](night.mjs) in three pairs and stop each user. |
| J05 | Run | [Restore the queue into a fresh machine](results/night.txt) and check each completion code. |
| J06 | Run | [Run all six different stored programs](night.mjs) under their owners after the batch pass. |
| J07 | Run | [Check job records and charges at power cuts](../../781a-day-restart-tests.mjs) on the session image. |
| J08 | Blocked | Restore the [actual 781A DEMONS service bindings](ARCHIVE.md#4-part) and punch orders. Job results cannot establish controller wiring. |

## System generation · 8

| ID | Outcome | Evidence |
| --- | --- | --- |
| G01 | Run | [Make a separate boot image](../781a/cold/build.mjs) with guarded code and GLA sizes. |
| G02 | Run | [Embed the grouped key deck and reservation word](../781a/cold/build.mjs) in the recovery sources. |
| G03 | Run | [Relocate P2 globals in guest generation](profile.mjs) as well as the initial build. |
| G04 | Run | [Rebuild all five stages and compare replacement pages](../native/rebuild.mjs) before opening the track pack. |
| G05 | Run | [Boot the replacement](../rotating/demo.mjs), close it and reopen the persistent tracks with a fresh CPU. |
| G06 | Run | [Restore a 33-page file and cross-account read grant](transfer.mjs) using the matching machine class. |
| G07 | Run | [Exercise both sides of the chapter size limit](results/limit.txt) and read all 255 page heads after recovery. |
| G08 | Blocked | Reproduce the [historical archive record format](ARCHIVE.md#3-fast) above 255 pages. A new local field would be invented. |

## Historical workloads · 8

| ID | Outcome | Evidence |
| --- | --- | --- |
| W01 | Review | [Reconcile the four command counts](ARCHIVE.md#1-cpu-accounting) and the distinction between commands and input lines. |
| W02 | Run | [Run the scaled mix](results/control.json) on the published image before changing the guest. |
| W03 | Run | [Run the paired sample](results/final.json) and verify the two distinct numerical results. |
| W04 | Run | [Exercise the complete count vector](results/full.json) with IMP substituted for the combined compiler category. |
| W05 | Run | [Increase the arithmetic in every execution](results/loop.json) while keeping the short sample counts fixed. |
| W06 | Run | [Compare execution's share of P1](audit.mjs) with editing, compilation and directory requests. |
| W07 | Run | [Check the 1976 charging examples](../../781a-day-accounts-tests.mjs) separately from the 1974 time comparison. |
| W08 | Blocked | Replay [native FORTRAN jobs](ARCHIVE.md#7-command-mix) with Edinburgh's original sources and think times. The combined total omits these inputs. |

## Archival investigation · 7

| ID | Outcome | Evidence |
| --- | --- | --- |
| A01 | Review | [Identify the published CPU accounting units](ARCHIVE.md#1-cpu-accounting) and service boundaries. |
| A02 | Review | [Date the Machine A configuration](ARCHIVE.md#2-machine-a) independently of the command mix. |
| A03 | Review | [Check FAST sequencing against Adams](ARCHIVE.md#3-fast) and distinguish his later evidence. |
| A04 | Review | [Check PART against the dispatcher account and IOS](ARCHIVE.md#4-part) without merging releases. |
| A05 | Review | [Compare the three console priorities](ARCHIVE.md#5-cedric) with implemented behaviour. |
| A06 | Review | [Recheck the issue thread](ARCHIVE.md#6-grahams-material) for additional source pointers. |
| A07 | Review | [Follow native compiler distribution leads](ARCHIVE.md#7-command-mix) and distinguish manuals from executable objects. |
