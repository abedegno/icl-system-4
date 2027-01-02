# Driving a two-hour workload through EMAS 781A

[The earlier measurements](APRIL.md) distinguished the April 1974 observation, the February accounting print and the busy-system figures in Report 4. Here the experimental installation starts with no user files. A setup phase types each source through the station editor and logs out. The timed phase starts at the first new login. Only the 4/75 executes IMP 9/18 and the programs it produces.

## Results

All four trials completed the 1,652 commands, 136 login sessions and 6,008 input lines within 7,200 model seconds each. The [checked summary](results/april/summary.jsonl) uses the entire two hours, including the quiet interval after the last logout. The times below include the final prompt.

| Trial | Last print, seconds | Virtual CPU | Supervisor | Drum requests/s | Mean RUN to last character |
|---|---:|---:|---:|---:|---:|
| [28 stations](results/april/observed.json) | 6,001.58 | 5.952% | 13.840% | 24.25 | 126.58 s |
| [28, no print delay](results/april/fast-print.json) | 2,985.20 | 5.950% | 15.327% | 22.91 | 5.13 s |
| [28, Report 7 core grants](results/april/grants.json) | 6,191.69 | 5.951% | 16.502% | 30.12 | 128.16 s |
| [32 scripts](results/april/scripts.json) | 5,200.89 | 5.951% | 14.286% | 23.98 | 127.06 s |

Printing explains much of the elapsed time. In the 28-station trial RUN took 2.376 seconds to produce its reply and 124.2 more seconds to print it, including the separator and prompt. The resulting 126.58 seconds still falls short of Edinburgh's 158. Removing the delay altered concurrency, so guest response times changed as well. Mean edit and compile times including output were 100.47 and 22.57 seconds, against 210 and 67.

Virtual processors consumed **428.53 seconds against 3,060**. Even assigning every virtual second to RUN would fall short of the 1,848 seconds implied by Edinburgh's rounded execution mean alone. The shortfall cannot be repaired by changing terminal speed. The earlier [ten-percent sample](APRIL.md) included deliberately long computation loops. The full experiment tests the printing and command mix with much lighter arithmetic. Comparing their percentages as a change in machine speed would be misleading.

The larger grants reduced demand requests from 22,731 to 20,786 but raised prepage requests from 97,058 to 141,942. The extra prepages account for the increase in overall traffic. The heavy interactive target in Report 4 was about 65 drum transfers/s at a different station load. Requests and completed transfers are distinct counters.

The strongest structural discrepancy is in the [category graph](../mps74/table.mjs). In the control, 5,598 of 6,547 transitions went from category 17 back to 17. Category 17 accounted for 87.84% of outgoing transitions against 5.1% in Table 4. All 136 initial transitions from 1 went to 14. Following every possible successor from 1 leaves categories 2, 3 and 4 unreachable. Their printed shares total 17.2%. Changing the core grants alone did not restore those categories. The [follow-up trials](CATEGORIES.md) start DEMONS in category 2 and trace the effects of page use and CPU time separately.

## Evidence and experiment

[Adams and Millard, Report 7, scans 22–25](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf#page=22) give 136 sessions, 1,652 commands and 25–30 concurrent users. [Adams's thesis, printed pp. 94–95](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=118) describes the acceptance test derived from those observations. A PDP-8 had been used to observe typing. The test used 32 two-hour scripts with several users in succession at each terminal. The scripts left the base files untouched. Input followed replies and the testers compared CPU and paging measurements with natural use.

The [reconstructed scripts](afternoon.mjs) have 28 source profiles. Each terminal reuses its account after logout. A separate 32-terminal experiment moves the last two sessions of each of four long-printing accounts to four more accounts with their own copies of the sources. Login and logout add 408 lines outside the command count. The scripts preserve S, replace O and rewrite D. Edinburgh's temporary-file deletion sequence is unknown.

| Activity | Reconstruction |
|---|---|
| 329 edits | Eleven lines totalling 140 characters each time, between EDIT(D) and a full stop |
| 153 compiles | IMP(S,O), 40–2,050 statements, weighted mean 258.01 counting directives and semicolon-separated statements |
| 280 executions | RUN(O) prints through the application PERM. Output varies from 120 to 3,712 characters before the final separator and prompt |
| 890 other commands | Alternate SPACE and FLIST within each terminal's command sequence |

The generated programs use integer additions followed by a printing loop. Ten executions per profile give 345,240 payload characters and 7,560 explicit newlines. Some programs print a final partial line. These totals target the reported averages of 1,233 characters and 27 lines. They do not reproduce personal programs, the missing FORTRAN share, runtime input, all terminal traffic or the distribution of execution CPU demand. The [full statistical plan](april-plan.mjs) is a separate constraint check. The measured trials never feed its execution times to the CPU.

## Two machines and a terminal clock

The [PDP-11 script task](../scale/script.s) runs in SIMH with a 28K-word 11/45. It compares a prompt with the expected prompt and emits a counted line. [The transport](../scale/gate.mjs) exchanges bytes with SIMH. The script task starts with zero retained state, so the driver caches responses only for identical expected prompt, received prompt and input bytes. Node schedules independent stations, holds the script positions and checks full program replies. The original DEIMOS tasks, jobscripts, concentrator framing and link timing have yet to be recovered.

The 4/75 delivers buffered output through its existing station rings. The experiment starts the printing clock at the complete reply. At ten characters per second each printed byte occupies 100 ms. Subsequent input waits five seconds between commands or two within an edit, plus 400 ms per typed character. Only the output ceiling is established directly by Report 7. The typing rate is an [inference from later observations](../admission/ARCHIVE.md). The pauses are assumptions. There is no type-ahead. The control removes only the output delay. A real terminal could begin printing before the complete reply, so this convention may overstate elapsed time.

## Objects and period programs

The experimental builder reuses the [earlier 4/75 loader change](../figure7/profile.mjs) with the 55-station Director. It retains the header and linkage, validates section extents, and permits an object of up to eight pages. The original one-page cap and the new eight-page cap both belong to the reconstruction. The private global area and output buffer retain their previous limits. The published disc stays separate.

[The size test](april-size.mjs) saves and runs all three objects and checks their integer results. The 750- and 1,750-statement sources had failed at save on the [one-page pack](results/april/size.jsonl). The [new measurements](results/april/large.jsonl) include a 2,500-statement compile using 21.27 virtual seconds.

The separate input build links the [experimental signed integer reader](../residency/integer.uc) into the application PERM. It uses the Director's existing line request. [The period trials](period.mjs) use Rees's [TEST and HANOI](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/Skimp_MkII.pdf#page=58) from the project's transcriptions. Both sources run unchanged. HANOI reads from its own terminal, with the entire move sequence checked for three, seven and nine discs. The [Stephens example](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%206.pdf#page=26) restores READ(GIVEN) to the corrected primes program. It produces 25 primes below 99 and 53 below 251. See the [test transcript](results/april/period.log). These examples illustrate surviving programming practice. Their presence in the April jobscripts is unknown.

### The column limit

The [archived compiler](../../docs/imp918s.txt#L8679) stores a newline at byte 73 on this input path. In [a station test](results/april/columns.jsonl) rows of 12, 13, 16 and 20 additions all returned 12. An overlong row can therefore change the compiled program without a diagnostic. The first trial also put the closing quote of a PRINTSTRING beyond column 72. In [the isolated test](results/april/literals.jsonl) a 57-character literal fitted, 58 produced a syntax error and 59–65 left a station stopped with status 88. The experiment establishes the column boundary. The subsequent handling of the unterminated string in this reconstruction remains unresolved. Final input rows are checked before delivery and include at most twelve additions each.

## Supervisor observations

[Report 7, scan 11](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf#page=11) contains two more measurements worth keeping distinct. Table 3 describes 1,000 samples on **12 March**, averaging 37.939 users. Table 4 gives category settings and transition percentages. The percentages sum to 100.2 after rounding. Neither table identifies an April transition matrix.

[The comparison](report7.mjs) retains Report 4's 20 rows as the control and changes only core grants in the alternative installation before IPL. For example, category 5 rises from 16 to 20 pages and category 20 from 52 to 62. Table 4 omits the successor categories, so the Report 4 choices remain in use. This is a sensitivity test. The experiment never changes instruction costs or adds a synthetic CPU charge.

The resident LEAVE routine accumulates the 20 by 20 matrix. The driver subtracts the setup counts and checks each nonzero cell against the permitted successor categories. Category percentages use outgoing transitions. The report's wording leaves the direction ambiguous. Samples are requested at ten-second intervals and recorded at the next observed machine return. The log retains nominal and observed timestamps, counts of occupied frames and sites, cumulative virtual and resident nanoseconds and lengths of the five admission queues. A delayed observation may cover several sampling times. In the 28-station control, 198 of 720 observations were at least ten seconds late. Queue means cannot be treated as exact ten-second samples. These are observations at the emulator boundary, with no claim to the original per-service MAIN Q timers.

## Repeating the experiment

Run from the project root with the emulator modules built. Set PDP11 to the SIMH executable if it is outside the [scale driver](../scale/gate.mjs)'s default build directory. Each benchmark creates an independent installation in memory.

    node archive/boot55/build.mjs --april
    node archive/boot55/april-size.mjs --april
    node archive/boot55/columns.mjs
    node archive/boot55/literal.mjs
    node archive/boot55/build.mjs --april-read
    node archive/boot55/period.mjs
    node archive/boot55/afternoon.mjs > build/boot55/april/observed.json
    node archive/boot55/afternoon.mjs --fast-print > build/boot55/april/fast-print.json
    node archive/boot55/afternoon.mjs --grants > build/boot55/april/grants.json
    node archive/boot55/afternoon.mjs --scripts > build/boot55/april/scripts.json
    node archive/boot55/afternoon-check.mjs build/boot55/april/{observed,fast-print,grants,scripts}.json

Reply rows give the zero-based station, command class in Table 6 order starting at zero, input start, complete guest reply and end of printing in model seconds. The first input is timestamped when the complete command line enters the ring. Editing includes subsequent data lines. The output delay includes the prompt. Setup and loading the machine are excluded.
