# EMAS 729 service audit

The strongest dated evidence is the [24 August 1972 metering printout, Tables 6 and 7][meter]. It identifies a running version and records activity during one shift. A service that received no requests need not appear. Some rows lack a function name and several digits are faint. A number in the Supervisor table and a service callable by a user belong to different interfaces.

The second inventory below covers the user calls in Z3 of the [1 September 1971 System Reference Manual][manual]. These are candidates for 729. The manual predates the metering run, and a request can pass through several Supervisor routines. Neither inventory supplies a denominator for estimating a percentage of historical accuracy.

## Resident Supervisor

This is a reading of the labelled functions on printed page 338 and the groupings on page 339. Blank or doubtful rows are left unresolved. The 729 browser displays selected counters, including internal calls. A counter does not certify the original entry convention, timing or implementation.

| Printed service or group | Evidence in this build | Outstanding |
| --- | --- | --- |
| 3 operator, 4 slow device, 6 drum, 7 replaceable disc, 8 disc file and 9 multiplexer interrupts | Guest P3 handles channel 1 completions for input lines, drums, disc pages and the two generation packs. P2 waits for its completion byte. | Original completion paths for all six |
| 26 slow device, 126–127 at the foot of the table | 26 prints a spooled line | Other slow devices and alternate entries |
| 27–28 device load-up and reply | IPL uses a local record chain | Device request queue, load-up protocol and replies |
| 29 drum | [Storage](docs/729storages.txt) and [child pager](docs/729pagers.txt) move pages to and from two drums | Drum scheduling and timing |
| 32–41 disc transfers, including 33 and 38 | Demand reads, file writes and page replacement | Independent queues and mechanical ordering. Adjacent unlabelled rows do not identify distinct calls. |
| Message to operator console and alternate process startup | Local display and service 97 only | Exact alternate entry points |
| 50 CPU dispatcher and scheduler requests | [P2 schedule](docs/729schedules.txt) implements category admission and a clock quantum | Full set of scheduler entry points and original accounting |
| 54 semaphore P/V, 60–61 and 85–86 grouped with file support in Table 7 | Index routines run synchronously | Common file index locks and contention |
| 55 COREGIVE, 58 alternate, 63 CORETAKE, 64 alternate | Private working sets can be brought in and taken away | Alternate numbers and shared page waits |
| 57 program error or supervisor call | P3 saves the call and P2 handles requests and selected application faults | General signal and recovery stack |
| 59 PAGETURN | Translation fault and retry, including paged compiler work areas | Fault coalescing and contention |
| 67 buffer allocation | Fixed storage | Dynamic buffer management |
| 72 magnetic tape control, other tape entries grouped in Table 7 | Separate dump and tape experiments | Operational tape manager |
| 73 ACTIVEGIVE, 77 ACTIVETAKE, 79 FROMACTIVE and reply numbers | Private master pages and backing transfers | Independent FROMACTIVE and alternate reply paths |
| Time of day | Demonstration time is fixed | Clock service |
| 97 process startup | New, detached and background sessions | Arbitrary users and multiple consoles per process |
| 100–115 communications including 106 and console buffer allocation | DEMONS uses 106. The new P2 console routine handles user requests directly. | Original CEDRIC dispatch, character recognition, line interrupts and dynamic buffers |
| 128 monitor output | Local failure stop | Historical monitoring and operator diagnostics |

Unlabelled low rows, the additional scheduler and reply rows, and faint numbers near the end of the printout need a clearer listing or a dispatch table. The range summaries above do not imply that every intervening number was allocated. The [1969 EMAP assessment](EMAP-INDEX.md) measures a different design.

## User services

See [Director examples and restrictions](729-DIRECTOR.md) and the [dated evidence](729-ARCHIVE-NOTES.md). The P1 gate requires the local subsystem register convention.

The [console implementation](docs/729consoles.txt) handles SVC 254 records in P2. The [index extension](docs/729indexs.txt) is entered through a local P1 gate. A similar operation in a different terminal experiment does not count here.

| SRM number | Operation | 729 status |
| --- | --- | --- |
| 160–161 | System names | Process-local slots 0–7 with read-only owner. No persistent subsystem replacement. |
| 162–166 | Create, destroy, rename, grow, transfer | Contiguous pool of 128 pages. Direct transfer follows the earlier SRM. |
| 167–168 | Get and set grants | Owner, one other account and general grants |
| 169–171 | Connect, disconnect, change mode | Private and shared modes, segments 35–63, one physical window |
| 172 | File information | Qualified names for the two accounts and SYSTEM. Local segment and global connection state. |
| 173 | File names | Up to 100 entries of 20 bytes in the account's editor page |
| 174 | Virtual memory map | 96 records covering 32–127. Shows startup and explicit file connections only. |
| 194 | Date and time | Missing |
| 195–197 | Delivery, document output and job enquiry | Spool example only |
| 198–199 | Change passwords and count processes | Missing |
| 201 | Input available | Counts complete blocks in the device input sampled by the guest |
| 202 | Output capacity | 128 after P2 has waited for the channel. |
| 203 | Set prompt | Counted string limited to 15 characters, empty suppresses prompt |
| 204–205 | Couple input and output | Stream numbers 0–15, independent directions, one attached console per user |
| 206 | Get input | Immediate buffered input or a waiting request, LF, EM, ETX and 128-byte block |
| 207 | Unassigned | Rejected |
| 208 | Put output | Guest adds CR before bare LF. Channel interrupt after each transfer of at most 128 bytes. |
| 209–210 | Decouple input and output | Releases stream. Output is already drained. |
| 211 | Logout | Checks ownership and both couplings. Local session switch follows in the interpreter. |
| 212 | Kill input | Pending read gets an aborted reply, otherwise flag 3 on a coupled stream |
| 213 | Kill output | No outstanding transmit operation can be observed, so a coupled stream returns flag 3 |
| 214–215 | Meter and time limit | Internal counters and instruction budgets only |
| 216–217 | PON and POFF | Common 32-entry queue, restricted address window and event sources, see [tests](729-tests.mjs) |
| 218–220 | Signal, stop process, test interrupt | Local termination and fault handling only |

Z3 jumps from 174 to 194 and leaves 200 outside the documented console list. No purpose is inferred for these gaps.

## Evidence still needed

The [manual acknowledgements][hayes] credit S. T. Hayes of ERCC with DEMONS. Whitfield and Wight's [reference list][refs] names his projected paper *The EMAS Demons*. That citation establishes a title and author. It does not establish publication. The [reports directory][reports] lists reports 1–7 under other titles. I have not located a copy of the paper.

I searched the available ERCC07 sources and later subsystem tree for console call names paired with 204–206, 208 or 216–217. I found no authenticated 4/75 implementation. Two plausible-looking communications sources illustrate the identification problem. [ICOM6S][icom] includes IBM 370 definitions and uses six parameter words. [COMMS38S][comms] gives P-series and S-series controller build instructions. Neither establishes the 729 interface. The [2001 correspondence and printout dates](PRESERVATION.md) remain the best leads for Director 714 and CEDRIC 703.

[meter]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=11
[refs]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=18
[manual]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=61
[hayes]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=3
[reports]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/
[icom]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/icom6s.txt
[comms]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sup25jsrce_comms38s.txt
