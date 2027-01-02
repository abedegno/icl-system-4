# System 4/75 work register

Run means exercised in the emulator or test harness. Review means a source, layout or measurement was checked. Blocked identifies the missing evidence or conflicting allocation. The numbered checks break down the nine requested areas. Related checks share trials.

| ID | State | Evidence |
|---|---|---|
| P01 | Review | [Account for all 256 physical frames](README.md) |
| P02 | Review | [Reconcile the 25-frame gain](README.md) |
| P03 | Run | [Keep only six account headers fixed](profile.mjs) |
| P04 | Run | [Demand-load the remaining mailbox pages](shift.mjs) |
| P05 | Run | [Move IPL scratch clear of translation roots](../781a/cold/build.mjs) |
| P06 | Run | [Check root ownership before login](pool-tests.mjs) |
| P07 | Run | [Allocate slot one at frame 50](pool-tests.mjs) |
| P08 | Run | [Test both neighbours of the scratch gap](pool-tests.mjs) |
| P09 | Run | [Redirect the fourth slot to frame 39](pool-tests.mjs) |
| P10 | Run | [Force the final slot to frame 250](pool-tests.mjs) |
| P11 | Run | [Check frame membership at dispatch](../residency/check.mjs) |
| P12 | Run | [Move the master buffer to 253](profile.mjs) |
| P13 | Run | [Check PART service accounting across six rings](terminal-tests.mjs) |
| P14 | Run | [Check the storage key of executing shared code](shared.mjs) |
| P15 | Blocked | [Recover Edinburgh’s exact assignment of the 55 reserved frames](ARCHIVE.md) |
| S01 | Run | [Assemble the three-root selector into the RDU](pool-tests.mjs) |
| S02 | Run | [Preserve registers during root selection](pool-tests.mjs) |
| S03 | Run | [Retain fault state on an owner hit](pool-tests.mjs) |
| S04 | Run | [Reuse an invalid root before rotation](pool-tests.mjs) |
| S05 | Run | [Displace each valid root twice](pool-tests.mjs) |
| S06 | Run | [Clear pending fault and cursor on displacement](pool-tests.mjs) |
| S07 | Run | [Clear owner fields at withdrawal](work.mjs) |
| S08 | Run | [Invalidate stale tables before admission fetch](profile.mjs) |
| S09 | Run | [Guard code and global limits at build time](../781a/cold/build.mjs) |
| S10 | Run | [Relocate the GLA in guest generation](../781a/cold/build.mjs) |
| S11 | Run | [Rebuild the two-line Supervisor on the guest](results/rebuild.txt) |
| S12 | Run | [Start the replacement RDU by fresh IPL](results/rebuild.txt) |
| S13 | Run | [Check aligned console offsets in SVC 11](profile.mjs) |
| S14 | Run | [Reject an invalid operator service vector](../session/terminal-tests.mjs) |
| S15 | Review | [Distinguish MAIN-Q from MPS admission and root retention](ARCHIVE.md) |
| D01 | Run | [Map each user header onto page 2480](../residency/check.mjs) |
| D02 | Run | [Map six DEMONS headers at five-page intervals](../residency/check.mjs) |
| D03 | Run | [Check distinct DEMONS backing offsets across six jobs](results/shift.txt) |
| D04 | Run | [Keep identically named source and object files separate](work.mjs) |
| D05 | Run | [Verify read permission excludes update](../session/director-tests.mjs) |
| D06 | Run | [Test exclusive reads and reconnection](../session/director-tests.mjs) |
| D07 | Run | [Reject out-of-range connections without a live grant](../session/director-tests.mjs) |
| D08 | Run | [Restore individual read grants from weekly tape](results/rebuild.txt) |
| D09 | Run | [Regenerate Director and BASEFILE](results/rebuild.txt) |
| D10 | Blocked | [Resolve the exact 781A index against the earlier one-page diagram](ARCHIVE.md) |
| M01 | Run | [Log six users in together](six.mjs) |
| M02 | Run | [Reject an incorrect password on the last console](terminal-tests.mjs) |
| M03 | Run | [Attach another console without another master](terminal-tests.mjs) |
| M04 | Run | [Release both attached consoles on STOP](terminal-tests.mjs) |
| M05 | Run | [Wrap all six ring pointers](terminal-tests.mjs) |
| M06 | Run | [Reject a group if the last input overflows](terminal-tests.mjs) |
| M07 | Run | [Restart only the interrupted ring on ETX](terminal-tests.mjs) |
| M08 | Run | [Deliver station six input during station one compilation](terminal-tests.mjs) |
| M09 | Run | [Schedule backup processes alongside all users](shift.mjs) |
| M10 | Run | [Detach six independent jobs](shift.mjs) |
| M11 | Run | [Resume all six from saved media](results/shift.txt) |
| M12 | Run | [Check six printed values and release listings](shift.mjs) |
| M13 | Run | [Verify overnight results through paired logins](results/night.txt) |
| M14 | Blocked | [Provide 25 simultaneous Director accounts without descriptor overlap](README.md) |
| M15 | Blocked | [Reach 55 full logins with historically grounded segment 1 locking](README.md) |
| I01 | Run | [Submit different IMP texts from six real accounts](work.mjs) |
| I02 | Run | [Measure concurrent compiler references](results/work.json) |
| I03 | Run | [Execute six arithmetic programs and verify outputs](work.mjs) |
| I04 | Run | [Execute stored objects again after IPL](work.mjs) |
| I05 | Run | [Check identical compiler templates before sharing](shared.mjs) |
| I06 | Run | [Read a station record and EOT-delimited source in P1](start.uc) |
| I07 | Run | [Check private frame uniqueness during compilation](shared.mjs) |
| I08 | Run | [Compile 25 station submissions with guest admission](results/shared.jsonl) |
| I09 | Run | [Compile 55 submissions and run every object independently](results/shared.jsonl) |
| I10 | Run | [Verify reference and drum release at compiler retirement](shared.mjs) |
| B01 | Review | [Distinguish the February machine from the April workload](ARCHIVE.md) |
| B02 | Review | [Recalculate the observed user CPU fraction](ARCHIVE.md) |
| B03 | Review | [Check the limits of pairing Figure 7 distributions](../figure7/ARCHIVE.md) |
| B04 | Run | [Count exactly 50 commands independently of source lines](mix.mjs) |
| B05 | Run | [Edit five 140-character data files](mix.mjs) |
| B06 | Run | [Edit five sources spanning 50 to 925 statements](mix.mjs) |
| B07 | Run | [Compile five while another account lists its directory](mix.mjs) |
| B08 | Run | [Validate eight program answers](mix.mjs) |
| B09 | Run | [Exercise 27 listings across populated and empty accounts](mix.mjs) |
| B10 | Run | [Reconcile state times and wait with elapsed time](mix.mjs) |
| B11 | Run | [Reconcile P1 across command bursts](mix.mjs) |
| B12 | Run | [Record serial device accounting](results/mix.json) |
| B13 | Run | [Repeat with concurrent device progress](results/advance.json) |
| B14 | Review | [Bound the effect of removing all waits for the observed path](README.md) |
| B15 | Blocked | [Reproduce the April timing with original arrivals, decks and delays](ARCHIVE.md) |
| F01 | Run | [Count demand, prepage and write orders separately](mix.mjs) |
| F02 | Run | [Distinguish busy drains from empty ones](results/mix.json) |
| F03 | Run | [Measure peak outstanding orders under overlap](results/advance.json) |
| F04 | Run | [Fence an outstanding file read before reuse](../session/device-tests.mjs) |
| F05 | Run | [Reject short transfers and protection failures](../session/device-tests.mjs) |
| F06 | Run | [Commit only after the final successful word](../session/device-tests.mjs) |
| F07 | Run | [Exercise weekly and incremental channel interrupts and reject a repeated serial](shift.mjs) |
| F08 | Blocked | [Recover original FAST channel programs and calibrated timings](../admission/ARCHIVE.md) |
| A01 | Review | [Check Rees on authentication and additional consoles](ARCHIVE.md) |
| A02 | Review | [Check buffer dimensions and virtual access](ARCHIVE.md) |
| A03 | Review | [Inspect the ERCM09 ERTE catalogue](ARCHIVE.md) |
| A04 | Review | [Date ICL1S from its source header](ARCHIVE.md) |
| A05 | Review | [Identify INIT70’s target machine](ARCHIVE.md) |
| A06 | Review | [Trace the 4/75 and MAVIS references in ERTE issue 6](ARCHIVE.md) |
| A07 | Blocked | [Locate Adams’s 1978 4/75 experiment guide and the early driver](ARCHIVE.md) |
| W01 | Run | [Generate a separate browser machine and pack](site.mjs) |
| W02 | Run | [Check six prompts and six compiled replies](browser.mjs) |
| W03 | Run | [Reboot in the browser and run all objects again](results/browser.txt) |
| W04 | Run | [Send an independent line from the last window](browser.mjs) |
| W05 | Run | [Check narrow and desktop widths, reset and browser errors](browser.mjs) |
