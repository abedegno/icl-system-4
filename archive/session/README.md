# Where the 4/75 spends its time

[100 investigations](REGISTER.md) · [Historical evidence](ARCHIVE.md) · [Recorded observations](results/)

The [published installation](../installation/README.md) spent 1.27% of the short trial in P1. More than half of its modelled elapsed time went on finishing drum requests before the next operation. The experimental build shortened the interval by **12.42%**. P1 still accounts for only **1.45%**. Edinburgh reported 50.90% in user processes for a different session. The gap remains substantial.

This is a separate local experiment with the reconstructed 781A system. IMP 9/18 runs on the emulated System 4/75. The Supervisor, Director, command interpreter, scheduling decisions and device connections are reconstructions. The experiment leaves the published machine and the earlier EMAS versions alone.

## A controlled comparison

The [meter](measure.mjs) starts after AUTO and both logins. It charges executed instructions using the existing cost table. P1 includes the Director. The meter separately counts time waiting for a transfer and time inside a forced drain. Each row covers 10 edits, 5 compilations, 8 executions and 27 directory requests. Times are model seconds.

| Trial | P1 | P2 | P3 | Forced drains | Other waits | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Published installation](results/control.json) | 1.297 | 40.648 | 0.009 | 55.997 | 4.231 | 102.182 |
| [Grouped keys only](results/group.json) | 1.297 | 36.032 | 0.009 | 55.997 | 4.231 | 97.566 |
| [Drum clock includes P2 and P3](results/overlap.json) | 1.297 | 37.525 | 0.009 | 57.037 | 1.325 | 97.193 |
| [Session build](results/final.json) | 1.297 | 40.539 | 0.010 | 43.437 | 4.211 | 89.494 |
| [Session with tracks spread across three drums](results/stripe.json) | 1.297 | 42.268 | 0.010 | 50.793 | 4.741 | 99.109 |
| [Session with longer programs](results/loop.json) | 2.070 | 43.244 | 0.012 | 56.140 | 4.475 | 105.941 |

The two single-change tests start from the published image. The session uses grouped keys, bounded page scans, direct frame writes, overlapping file reads and guest dispatch of completion messages. The alternative clock and track distribution are independent tests. The changes interact, so the savings cannot simply be added.

* The meter checks the IMP compiler's address listing against the initial program bytes. It assigns P2 instructions by address range, including separate entries for the key routine, PERM and hardware gates. Entries count visits to a routine's first instruction. This is an exclusive cost profile. A historical service could include several such routines.
* The baseline spent 13.17 seconds in EXECUTE, 6.42 in key handling, 4.84 in FAST and 4.52 in COMMON. Changing the key routine alone reduced its cost to 1.80 seconds. P1 time and forced waits remained identical. The session build entered EXECUTE 3,023 times against 2,513 in the control. The additional dispatch work offset much of the saving in P2.
* The [guest sampler](sample.imp) records minimum, sum and maximum for descriptors in states 2 and above, sleeping descriptors, free frames, occupied sites and pseudo sites. It observes the device clock at dispatch boundaries. This clock includes P1 and device waits in the default model. It does not measure all the elapsed time in the table. Free physical frames also differ from Edinburgh's unallocated allowances, which could go negative. The 20 by 20 guest transition matrix is reported as nonzero changes since login.
* Grouped key mode is an emulator capability. The [key deck](keys.uc) reads and resets an entire frame in one pair of instructions. The historical instruction sequence remains unknown.

## Drum and disc work

The same 618 page faults occurred in the control and session samples. The control issued 4,682 drum requests and the session issued 4,030. The difference comprises 596 fewer demand reads and 56 fewer writes. The selector can write directly from a resident frame. The guest also avoids making a drum copy when disc checkpointing and discarding the page. In both runs there were 185 file-store reads and 451 writes, giving about 7.36 and 6.34 drum requests per file-store operation. The 20 to 1 ratio in [Report 4](ARCHIVE.md#3-fast) was a design aim. The local counts exclude private templates and RDU accesses.

The short trial's first-fit allocator used only drum one. In a separate sensitivity run whole tracks were assigned cyclically to three devices, retaining sector order and the same backing bytes. The drive counts became 1,116, 1,737 and 1,177. The run took 99.11 seconds. This result depends on the assumed phases and committed-chain policy. It cannot establish how the Edinburgh operators arranged their drums.

Of 2,187 input orders, 1,479 were marked for prepaging. The [marker probe](references.mjs) reads the key result after the second BAL to the key routine in EXECUTE. It saw a reference or change on 882 of those frames. Another 569 were reused without a recorded touch and 28 had lost their original attachment at the end. That leaves **40.4% without a recorded touch**. Report 4 gives about 20% unused. Physical key bits can combine accesses by several users and a shared attachment can occur without an input order. Neither percentage has been used to set a policy.

The [channel attachment](channel.mjs) advances the store while P2 continues, fences conflicting requests and checks status before continuing. A channel grant per instruction is a test setting. It does not model disc arm movement, rotational position or the original retry policy. File input still uses a host backing store. A short transfer or parity check stops the trial.

## Workloads and evidence

Report 7 table 6 allocates 61% of CPU time to execution. In the session sample RUN used 20.67% of P1. The [longer version](results/loop.json) performs 20,000 additions per execution and raises that share to about 34%. The sample still spends most of its time outside P1. A longer loop chosen to hit Edinburgh's percentage would not recover the missing workload.

### All 1,652 commands

The [full count trial](results/full.json) uses 329 edits, 153 IMP compilations, 280 runs and 890 FLISTs. It cycles through the four classes in pairs until each is exhausted. It checks each compilation response and both numerical results. The original program bodies, command ordering, compiler split, pauses and other commands are unknown. The trial began before the one-word site table correction and display hold, with whole input lines and no pseudo-drum use. Its log predates the extra command timers and transition export. The short comparisons use the corrected site table.

The emulator executed 813,048,401 instructions and recorded 17,985 faults. P1 occupied 41.73 of 2,930.58 model seconds, or **1.42%**. P2 occupied 1,333.11 seconds. Forced drains took 1,440.86 seconds and other waits took 114.55 seconds. All five categories, including 0.32 seconds in P3, account for the interval.

Even removing all recorded waits from this particular instruction stream leaves P1 at just **3.03% of busy time**. Changing the drum speed alone cannot explain the discrepancy at fixed instruction counts. EXECUTE accounted for 38.48% of P2 time over 96,005 entries. Reconstructing when Edinburgh rebuilt page tables and when it could resume the existing process would be particularly useful. The trial also has no historical input deck matching the CPU demand of Edinburgh's programs.

## What the other trials prove

* [Pressure](pressure.mjs) reserves 1,435 real sites in a fixture. Eleven descriptors with 128 slots cannot fill three drums on their own. Because the fixture bypasses RELEASE it also resets the search hint at 31888 when removing the reservation. The guest selects the rule, migrates pages and runs both objects. This test found that the last site in a one-based table occupied the first terminal word. Moving the table base to 45052 puts the last entry at 53244. Ordinary AUTO use remains below saturation.
* [PART](part.mjs) routes scanner, operator, echo and two completion services in P2. The numbers, interrupt bindings and master offsets are experimental. [Terminal tests](terminal-tests.mjs) exercise ETX, EM and typeahead during execution. The [display hold](terminal.mjs) postpones visible output while a partial block is pending. The transfer into the device can still finish. ESC and authentic hardware flow control remain unresolved.
* [Guest writers](shared.mjs) map the same synthetic file at application segments 128 and 160. An IMP loop keeps the first connection open long enough for overlap. Two connections and six frame attachments were observed. Both words on each of 33 pages survived a clean close. The [wide trial](wide.mjs) checked the first word on all 1,024 pages of a reverse-section file. These are single-file mappings. PAGECHECK, its optional segment argument and SVC 5 operation numbers are laboratory conventions.
* [Weekly recovery](transfer.mjs) checks a 33-page file and a second account's read grant. [The limit trial](tape-limit.mjs) recovered 255 pages and rejected 256. The local tape format only records a grant bitmap, with no general encoding of the four access bits per user. The ordinary command copy limit remains 128 KiB.
* [System generation](results/rebuild.txt) rebuilt five stages and started the replacement RDU on a track-backed machine. Two terminal compilations, a held reader job, printing, a backup and restoration were checked before reopening the pack on another processor. The [overnight trial](night.mjs) uses a separate media snapshot, six owners and the later 1976 tariff. The time of day is supplied by the test. Both trials start from prepared media.

## Reproduce from the repository root

Use the repository's existing Node environment and generated emulator modules. The session build writes to build/781a. The verification script also creates a new sparse track pack under build/rotating and keeps the tape copies there. It does not deploy a website.

```sh
sh archive/session/verify.sh
node archive/session/measure.mjs --traffic
node archive/session/measure.mjs --group
node archive/session/measure.mjs --overlap
node archive/session/measure.mjs --session --traffic --references
node archive/session/measure.mjs --session --traffic --stripe
node archive/session/measure.mjs --session --loop
node archive/session/measure.mjs --session --full
```

Each measurement prints JSON. The full run takes substantially longer. The [audit](audit.mjs) checks the recorded JSON without restarting a guest. For a quick build use `node archive/781a/cold/build.mjs --session`, then `node --test archive/session/*tests.mjs`.
