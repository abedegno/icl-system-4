# Reconstructing the afternoon of 22 April 1974

[Adams and Millard, EMAS Report 7, scans 22–25](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf#page=22) describe two things. First they observed a Monday afternoon between 3 and 5 pm. Then they built jobscripts with the same command totals, selected programs contributed by users and drove the concentrator with a PDP-11/45. The [surviving evidence](../figure7/ARCHIVE.md#workload) gives neither the original command sequence nor those complete jobscripts. Even the Edinburgh benchmark was a reconstruction.

The April observation gives 51 user CPU minutes in 120 minutes, or **42.5%**. Table 2's 50.90% user, 30.07% Supervisor and 19.01% idle refer to configuration A on **21–22 February**. [Report 4, printed p. 23](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=38) discusses heavy interactive use and, separately, six overnight streams. The scan gives approximately 90% busy and also quotes 58% virtual and 40% Supervisor. Those figures fail to add up if treated as simultaneous percentages of elapsed time. They are retained individually.

## What can be reconstructed at full scale?

[The schedule generator](april-plan.mjs) assigns 136 sessions to 28 terminals within the observed 25–30 range. It reproduces all five [digitised distributions](../figure7/figure.mjs) to the precision of the tick readings. It checks 1,652 commands and the four terminal traffic means, treating each printed mean as exact for this exercise. The [summary](results/april/plan.json) describes a possible allocation. These are targets, independent of emulator timings.

| Command | Count | Mean elapsed seconds | Mean P1 seconds inferred from Table 6 |
|---|---:|---:|---:|
| Edit | 329 | 210 | 0.744 |
| Compile | 153 | 67 | 4.800 |
| Execute | 280 | 158 | 6.666 |
| Other | 890 | 10 assumed | 0.241 |

The printed CPU shares are rounded. Using the text's 6.6 CPU seconds per execution gives 1,848 seconds, compared with 1,866.6 from 61% of 51 minutes. The plan uses the former. Total command occupancy averages 18.40 terminals. At 28 connected stations there are about 69,119 terminal-seconds left for typing outside commands, thinking, connection changes and other gaps. The report cannot determine their distribution.

One particularly useful constraint comes from the ten-character-per-second output limit. At 1,233 characters per execution, output alone would occupy 123.3 seconds if every run were identical. Approximately 96 runs ended within a minute. Even allowing those 96 a whole minute each, the other 184 would have to average at least 1,563 characters each. The generator assigns more output to longer commands and checks that output fits after allowing for execution CPU time. This is a conservative assumption about overlap. It does not simulate a terminal controller.

Within each bin the program spreads values around a common fractional position chosen to meet the printed mean. The open editing tail ends at an assumed 30 minutes. Source size averages 275 statements. Sorting execution CPU demand with elapsed time and pairing larger programs with slower compiles are assumptions. The unknown compile traffic is assigned 12 input characters and 100 output characters over one and three lines respectively. Other commands absorb the remaining traffic. The seeded shuffle balances busy time across terminals, divides each station into four or five sessions and spreads spare time evenly. The resulting records have no executable program dependencies.

## What actually ran on the 4/75?

[The guest trial](april.mjs) uses the published 55-station disc. Each machine logs in its stations and enters 15 sources through EDIT before timing starts. It then processes 33 edits, 15 IMP compilations, 28 executions and 89 enquiries. This is approximately one tenth of Table 6. The first 15 users compile and run their own objects. Other activity includes editing eleven lines of 140 characters in total, FLIST and SPACE. All program results are checked.

The 28-station trial allows 720 seconds. At 45 and 50 stations the same command count is offered over a proportionally shorter target interval. The trial waits for all replies even after that target. The initial requests are staggered over the first 24% of the interval. Subsequent inputs allow 2.5 characters per second plus the larger of actual output time at ten characters per second and a pause of 8 seconds inside edits or 15 between commands. These assumptions are local. The guest receives whole lines. The schedule generator's historical durations never advance the guest clock.

The [size probes](results/april/size.jsonl) expose an important limit. Compiling 750 and 1,750 statements consumed 6.41 and 14.83 virtual seconds respectively. Both returned OBJECT TOO LARGE in the [reconstructed object writer](../781a/loader.imp#L42). Its single-page format limits the combined sections and linkage. It is unsafe to infer an Edinburgh source-size ceiling. Roughly 17 out of 153 historical compiles exceeded 500 statements. The smaller executable sample uses 40, 85, 150 and 350 statements, averaging 156.7. It also lacks the FORTRAN share. Integer loop lengths draw on the [earlier probes](../figure7/results/demand.jsonl). These deliberately selected CPU demands cannot validate instruction timings independently.

## Measured results

| Stations | Elapsed seconds | Commands/min | Virtual % | Supervisor % | Busy % | Drum pages/s |
|---|---:|---:|---:|---:|---:|---:|
| [28](results/april/28.json) | 720.00 | 13.75 | 25.62 | 12.64 | 38.27 | 21.27 |
| [45](results/april/45.json) | 501.79 | 19.73 | 36.76 | 18.74 | 55.51 | 28.67 |
| [50](results/april/50.json) | 463.01 | 21.38 | 39.84 | 20.66 | 60.50 | 30.78 |

The 28-station rate is close to April's 13.77 commands/min by construction. The last reply came at 666.91 seconds. Counting only through that reply gives 27.66% virtual time. Over the full interval the shortfall was 16.88 percentage points. At the reported 42.5% the guest would need 306 virtual seconds over this window. It used 184.48, giving 1.118 seconds per command against 1.85. Virtual seconds per command stayed within rounding at all three loads. Issuing the work faster changes utilisation without fixing the amount of work per command.

| Mean per command | April observation | 28 stations |
|---|---:|---:|
| Input lines | 3.5 | 3.40 |
| Input characters | 43 | 34.04 |
| Output characters | 327 | 18.96 |
| Editing seconds | 210 | 178.54 |
| Compilation seconds | 67 | 21.08 |
| Execution seconds | 158 | 32.69 |

The emulator counts input strings without terminators and output including prompts. At 28 stations the reconstructed programs usually print just one integer. Comparing the 125.31 seconds missing from mean execution time with the 123.3 seconds of average historical output is suggestive. CPU, transmission and waits could overlap. Adding an artificial delay would leave the missing computation unexplained.

Both larger runs exceeded their nominal windows of 448 and 403.2 seconds. At 50 stations CPU use was 29.50 percentage points below Report 4's approximate 90%, and drum traffic reached 47% of its 65 pages/s. The drum counter sums transfer histories of command runs, excluding setup and any independent idle-clock service. The guest has no comparable timed diskfile channel for the six pages/s observation. Because the same 15 stations do the compilations and the remaining users issue different mixes, these trials cannot locate the historical saturation point. The [six-stream overnight controls](SCHEDULING.md#six-jobs-from-night-to-the-last-return-to-wait) remain separate.

## Reproduction

From the project root, run the following with the published 33a1030 disc. The plan can be inspected without running the guest. The checker reads the saved guest logs. Each reply record contains the zero-based station, command class in table order starting at zero, send time and observed completion time in seconds.

    node archive/boot55/april-plan.mjs --full
    node archive/boot55/april-size.mjs
    node archive/boot55/april.mjs 28
    node archive/boot55/april.mjs 45
    node archive/boot55/april.mjs 50
    node archive/boot55/april-check.mjs

[The full afternoon experiment](AFTERNOON.md) extends object storage, prints from the guest and measures the complete command count. The original jobscripts, application files, FORTRAN mix and think-time observations are still missing.
