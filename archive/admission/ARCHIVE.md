# Evidence and limits

## The machine in February and March 1974

[Shelness, Stephens and Whitfield, EMAS Report 4, Figure 6](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=36) identifies machine A, 201 allocatable pages, three drums and a pseudo drum. It gives the interval from 23:28 on 27 February to 23:18 on 28 February, with queues sampled every ten seconds and 1,000 observations per point. Eight full groups cover 80,000 seconds of the labelled 85,800. The horizontal marks supply no exact clock times. I have left the remainder unassigned.

I read the last five clearly separated pairs of curves from PDF page 36. The scan SHA-256 is 308a5c641b2b377817a8fbcd16279547bd5c5210c98555b83144a7349c55b143. Render the long side at 1,300 pixels and crop from x=140, y=350. Zero lies near row 584 and 150 near row 26. The [calculation](figure6.mjs) gives these approximate values. Allow about one or two units per curve for line thickness, skew and reading. Parts of the earlier curves reach the chart boundary.

| Users | Free | Unallocated | Occupied | Granted | Granted but idle |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 29 | 97 | 77 | 104 | 124 | 20 |
| 16 | 144 | 137 | 57 | 64 | 7 |
| 44 | 51 | 23 | 150 | 178 | 28 |
| 19 | 114 | 100 | 87 | 101 | 14 |
| 11 | 128 | 110 | 73 | 91 | 18 |

The last three columns use 201 minus free, 201 minus unallocated, and their difference. They assume the curves use the same accounting for common pages. The guest experiments use private frames. Their [individual observations](results/figure6.jsonl) fall at the next simulated device boundary after each ten-second mark. The largest delay in these samples was 10 ms. The short 44-terminal run had 141 free and nine unallocated at its only sample. A burst of identical reads leaves much of each grant empty. Comparing one such sample with an average over nearly three hours cannot locate the historical saturation point.

[Figure 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=18) supplies the category table. [Figure 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=22) identifies 781A on 5 March. The observed transitions and the printed table disagree in places. We follow the [transcription and field comments](../mps74/README.md), including the strict test for sufficient unallocated space. The short-computation predicate, minimum number of free frames for a partial grant and operational cap on low-priority users remain unknown. Partial admission is off in the workload runs. The pressure tests select thresholds explicitly.

[Report 1](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt) gives earlier component sizes. Those figures do not determine the contents of 55 reserved pages in 1974. The [cold guest probe](ports.mjs) finds that DEMONS maps frames 30–39 and 54–73 together. Its login path reads the first page of each mailbox. EDIT, IMP and RUN for GUEST1 and GUEST4 read frames 30 and 59. These observations cover translated guest accesses only. [DEMONS](../781a/day/unit.imp) also copies variable-length messages into the payload areas. Reusing the other mapped frames on the strength of this short trace risks corruption. The physical partition in the admission trial is a new experiment. A contemporaneous resident map, construction listing or system pack would establish actual addresses.

## Which terminal emulator?

[Report 7, pages 22–25](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf#page=22) gives the 22 April 1974 observation, the PDP-11/45 benchmark and the names of the people responsible for external monitoring and the driver, Ken Dietz and Brian Gilmore. The [Figure 7 measurements](../figure7/ARCHIVE.md) are marginal distributions. Individual records, correlations and the submitted programs are absent.

I checked two further scans. Their PDF pages contain paired printed pages, sometimes repeated in reverse order.

* [Adams, Currie and Gilmore, CSR 12-77](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/CSRs/CSR-12-77-The_Structure_and_Uses_of_the_Edinburgh_Remote_Terminal_Emulator.pdf#page=9), scans 8–13, SHA-256 910d219e73c891d59a90029561e8666ec774f3b02348de9bf37505880946f9a2. An early 1973 workload used a PDP-11/45 and DEIMOS. The later emulator ran on a PDP-11/40 through a 9.6 kb/s synchronous line to a PDP-11/45 front end. Its script tasks each served 16 terminals. A script could cover successive users. A script task reads user input, waits for typing, and delays the next input after the target requests it. The terminal handler accounts for printing time. The log records both directions. Reply comparison in the current tests is an independent safeguard. The report says routine checking against script replies was then unused.
* [Adams and Wight, CSR 57-80](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/CSRs/CSR-57-80-EMAS_Performance_Measurement_Experiments_Using_a_Remote_Terminal_Emulator.pdf#page=6), scans 4–6, 10 and 13, SHA-256 0fc8f362b0c46ccf8877e77562ca33e059bed05e425d1265fdb741d0252b7392. The first experiment used 32 scripts derived from the 1974 measurements. The second used MAVIS for variable loads from 24 to 48. Reference 7 identifies G. J. Brebner’s internal 1977 report on MAVIS. The first experiment reports mean think time 12 seconds and user wait 16 seconds for input averaging ten characters. The 2.5 characters/s used in the separate [exchange test](erte.mjs) is inferred from the difference of these means. This does not establish a fixed typing rate for any user. The later experimental protocol included an eight-minute warm-up and 31-minute measurement. We do not apply these windows to April 1974.

The exchange test has a barrier across stations. It checks the readiness of every guest after each burst and allows the longest response to print. Times are observation bounds. The original line handler, concentrator frames, script file encoding and complete decks are still missing. The earlier [ERTE catalogue checks](../figure7/ARCHIVE.md) identify later analysis and video-cluster material. The later HDLC description alone cannot identify the earlier wire protocol.

## Timing and channels

The [4/75 summary, C13](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-75%20hardware%20summary%20%28checked%29.pdf#page=27) predates the measurements. The [instruction tariff](../../docs/meter.js) includes estimates. The extra 4,630 ns on a successful refill assumes that the normal hit already costs 120 ns. A failed lookup receives only the nominal 5,000 ns interrupt charge. Byte-level translations in the emulator cannot count hardware operands reliably. The extra cost advances the device clock at return from P1. It leaves P1 category ticks alone. No surviving timing experiment here separates CPU overlap, interleaved store and channel contention sufficiently to calibrate those ticks.

The [rotating memory evidence](../rotating/README.md) supports the priority order and a two-pass scheme. The selection of a first drum, initial sector angles, chain commitment, interlocks and the amount of overlap are reconstructions. The browser uses the simpler sector selector. The separate FAST run uses the guest routine, shares its local vector area with the normal line buffer and therefore accepts only single-symbol calls. It refuses migration and pseudo-drum traffic. Ordinary transfers use selective waits in the timed tests. Pseudo-drum, migration and end-of-cycle paths retain conservative completion rules. Disc input has no measured seek schedule here. An original FAST listing or command trace would be needed for stronger claims.

## Original software

The [scan](search.py) repeats the earlier corpus inventory with 81 tests across 248 distinct inputs. It looks for counted linkage names, code and data sizes in either order, consecutive offsets using a 16-byte prefix, the 64-byte CHOICE sequence and a possible packed category table. Numbers use big-endian 16, 24 or 32-bit fields when the values fit. Absence excludes only these representations. The [recorded hits](results/search.json) include file names, counts, offsets and short neighbouring byte sequences.

The counted PART at byte 2,351,632 of the later boot tape occurs between ISA and SLOT in a group of diagnostic variable records under REINITDFC, followed by STREAMLOG. It gives no evidence of the 4/75 PART supervisor routine. The FORTE hits belong to the later subsystem. The S#READ in GT_VIEW_ANALYSE at byte 892 is a reference. The remaining S#READ and S#FRACPT hits are on the later tape. No tested size pair, wheel or category prefix matched. No 2900 program was executed.

The unresolved leads are an Edinburgh or [4/50 distribution of FORTE](../rotating/ARCHIVE.md), a linked 4/75 PERM with numeric routines, a Supervisor listing or binary, and an installation map. [Earlier reader tests](../figure7/ARCHIVE.md) show why interpreter routines do not establish compiled-program linkage.
