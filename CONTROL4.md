# When the 4/75 stops

[Open the operator trial](https://abedegno.github.io/icl-system-4/control.html). Press **Run job**, leave **CONTROL error** selected and press **Inject fault**. Look for DUMP followed by MESSAGE in the trace. The operator gets a reload request. After **Reload**, the machine reads 385 from the saved result page.

This is a reconstruction of decisions in the 1969 EMAP design. The [production account](PRESERVATION.md) describes changes including a tape dump and login through DEMONS. None of the new listings is an Edinburgh original.

## Three guest configurations

1. [CONTROL and RELOADER](src/control4.ts) run in Usercode. [MAIN](docs/prioritys.txt) runs in IMP on the same simulated CPU in physical P2. The loader reads the resident IMP image from a synthetic channel medium.
2. [Storage management](RESIDENCY.md) runs in a second P2 configuration. Two pages hold the result buffer and the compiled instructions for SQUARES. Guest requests bring the code from immediate storage through drum to core. The [trial driver](src/control-trial.ts) passes those bytes to JOBS with the rest of the compiled object.
3. [JOBS](JOBS.md) runs as a paged process on the time-sharing emulator. It accredits GUEST1, creates the process and requests admission. The P2 scheduler runs the program. The host passes its printed integer to MAIN in a message. The storage guest writes the delivered record back to immediate storage. Only the completion of that transfer triggers CONFIRM in MAIN.

On reload the host mounts the surviving bytes in a new storage instance. It reads the result through the guest storage path. The program has already terminated. A successful restart establishes persistence of that output. It cannot establish that an interrupted application could resume or that the three configurations could share a production system image. The [message experiment](RECOVERY.md) separately tests interrupted delivery and replay.

## CONTROL4

The [CONTROL4 sheets, pp. 39–49][c] distinguish entry by interrupt from a processor control instruction executed in CONTROL3. The test harness injects a fault and supplies time. Guest instructions choose the response. The terminal trace records entries by processor state and instruction address.

| Unit | Executed behaviour |
|---|---|
| SWITCH4 | Examine R15. Weight 0 selects power failure. Weight 4 uses the P4 interrupt status register to distinguish scratchpad and main store. The P3 error gate supplies weight 6 and executes PC. |
| PADFAIL | Pass a string to MESSAGE and halt. The July 1969 footnote about investigating software causes was conditional. |
| CORFAIL | Probe every byte with machine checks masked and inspect the P4 parity indication. Record affected modules in Deposit. Loss of the first module calls MESSAGE and halts. Otherwise enter PROTECT. |
| POWRFAIL | Store scratchpad with SSP, record the time and power flag, then halt. No console output is expected. The emulator cannot validate the one millisecond budget. |
| CONTROL ERROR | Record fault and time, call DUMP, request operator action and halt. |
| MESSAGE | Use the operator console identifier from Deposit. Issue SDV for the string supplied in core. |
| DUMP | Use a chained transfer to save 65,536 core bytes and 512 scratchpad bytes. Skip the dump if the destination is unset. A transfer error halts before MESSAGE. |

The non-first-module parity experiment deliberately leaves the bad byte in core. PROTECT selects engineering intervention. The dump then encounters that same parity fault and fails. The panel reports IOFAIL without inventing a successful operator message. A subsequent reload assumes repair of the demonstration area. A fault in the executing CONTROL instructions or Deposit itself can still prevent diagnosis.

Module size (16 KiB), console wording, ASCII encoding, selectors, device command layout, time representation and Deposit offsets are local. The displayed restart numbers use the numbered D3 cases. The sheets require an operator restart number but do not establish that equivalence. The channel adapter models an immediately completing output device. The configured dump selector stands for the reserved area.

## Which restart?

[RELOADER, pp. 29–30][b] remains in core with Deposit during a dynamic reload. The static path reads the loader at operator IPL. The dynamic path selects the medium recorded in Deposit. Both read the Supervisor and resident MAIN image via a guest channel chain. The alternate medium carries an identifying byte and can hold different code. No second historical Supervisor image was recovered.

[INITIAL][initial] publishes the main table addresses. [SETUP][setup] computes the priority-list length from the bounds. The loader clears the dump destination before issuing its read. Startup reinstalls it only after that read has succeeded. A failed second load therefore leaves the first dump intact.

[PROTECT, pp. 63–66][d] describes twenty entries under normal conditions. The trial uses case numbers as inputs. A helper classifies named unit failures. Detecting arbitrary software faults in all these routines is outside this experiment.

| D3 case | Decision |
|---|---|
| 1–6 | Select DISCSTART with the reason for operator restart. |
| 7–9 | Load Supervisor dynamically, then request DISCSTART. A failure *inside* DISC belongs here. |
| 10–11 | Request INITIALISE for the affected routine. |
| 12 | Call CONTROL ERROR for engineering attention. |
| 13–16 | Request DEVICEFAIL. A disc *device* failure reported by DISC belongs here. |
| 17–20 | Select CONSOLEFAIL, SLOWDEVICEFAIL, DIRECTOR FAIL or EXECUTIVE CONTROL. |

The recovery rules distinguish software and hardware failure during ACORN, retry DISCSTART on the same Supervisor then an alternate, escalate on a third failure, request engineers for unrecoverable device failures and select DISCSTART after failure during INITIALISE or RESTART2. The caller identifies the recovery phase, including any recent INITIALISE. Engineers or operators decide whether volumes are corrupt. The diagnostic stops at the named decision for units whose bodies are missing. The trial supplies a local DISCSTART destination within the recovery range and a small disc mount. It omits operator accreditation, full volume reconciliation and restoration of all process lists.

## MAIN queues

[E2, pp. 88–100][e] describes several priority lists, a service table and parameter chains. The [guest dispatcher](docs/prioritys.txt) uses three lists, a head and tail per service and 192 reusable 32-byte slots. Capacity comes from the later [Whitfield and Wight account][later]. The number of priority levels, link representation and default assignments are local.

* EMAP mode keeps the 1969 header. First arrival for a paged process kicks WAKE. Delivered blocks awaiting confirmation retain their slots. INHIBIT removes a service from priority and retains requests. UNINHIBIT restores a pending service at the tail.
* The optional MAIN-Q mode follows the later arrival-order and side-chain description. It uses DSNO, DACT, SSNO, SACT, an unused halfword and a link. Paged queues stay separate. The test reproduces the published 70, 31, 89, 43 sequence and a high-priority drum interrupt. It does not transpose the older confirmation header into that layout.
* A pending simulated channel 2 interrupt causes P2 to execute PC towards P1. The CPU enters P3 before P1 executes. The example gate maps that channel to service 6. An empty list returns to an idle P1 counter. The [driver](src/priority.ts) presents successive events. Unimplemented devices stop at the selected request.
* ALARMCLOCK uses explicit ten-second observations and recognises a gap **over** one minute. It requests loading, metering, timed wakeups and overload checking. An externally supplied overload indication can generate a JOBS request. Device thresholds, the real clock and the interface to an unattended operator remain open.

## Reproduce the checks

Run `npm test` and `node verify-recovery.mjs`. The [CONTROL tests](control-tests.mjs) inspect actual scratchpad words, console traffic, multiple bad core modules, the first dump after a second failure, alternate-medium bytes, recovery decisions, queue saturation, pending interrupts and the recovered job result. The [storage](residency-tests.mjs), [JOBS](jobs-tests.mjs) and [recovery](recovery-tests.mjs) tests isolate the three configurations.

[b]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=29
[c]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=39
[d]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=63
[setup]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=70
[initial]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=85
[e]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=88
[later]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=9
