# EMAP System Program Specification concordance

This index follows the named units in the [contents, PDF pp. 9–18](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=9). The 173 rows include processes, services and headings as well as routines. They cannot be used as a percentage of EMAS implemented.

The September 1969 volume includes earlier sheets. I searched OCR from all 450 pages and checked selected diagrams and conflicting headings against the scans. OCR can miss names. Page ranges are navigation aids. **Contents** means I found no separate description under that name. A link in the third column points to related reconstructed behaviour, including host models. A dash means I found no corresponding implementation of that unit.

Pages 1–24 cover control sheets, the index and introductory material. See also the [CONTROL3 diagram, p. 55](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=55), [Director overview, pp. 223–237](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=223), [Executive, pp. 329–344](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=329), [service numbers, pp. 441–443](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=441), [tables, pp. 444–446](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=444) and [older name index, pp. 447–449](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=447). The appendices listed on p. 18 and the sheets present at the end differ.

## Reload

| Unit | PDF pages | Project | Scope or gap |
|---|---|---|---|
| B RELOADER | [29–30](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=29) | [process](src/process.ts) | Synthetic record chain and operator load. Dynamic Deposit reload remains open. |

## CONTROL4

| Unit | PDF pages | Project | Scope or gap |
|---|---|---|---|
| C1 SWITCH4 | [39–40](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=39) | — | P4 machine checks and power interrupts |
| C2 PADFAIL | [41](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=41) | — | Scratchpad failure |
| C3 CORFAIL4 | [42–43](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=42) | — | Core failure |
| C4 POWRFAIL | [44](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=44) | — | Power recovery |
| C5 CONTROL-ERROR | [45–46](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=45) | — | Control failure |
| C6 MESSAGE | [47](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=47) | — | Engineering console |
| C7 DUMP | [48–49](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=48) | — | Reserved dump area |

## CONTROL3

| Unit | PDF pages | Project | Scope or gap |
|---|---|---|---|
| D1 SWITCH3 | [58–60](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=58) | [paged-imp](src/paged-imp.ts) | P3 interrupt selection and mode change. No full service queues. |
| D2 PAGEFLT | [61–62](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=61) | [paged-imp](src/paged-imp.ts) | Page fault to P2, with emulator backing devices. |
| D3 PROTECT | [63–66](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=63) | [process](src/process.ts) | Selected restart case. No general failure matrix. |
| D4 NEWSTART | [Contents 9](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=9) | [process](src/process.ts) | Reconstructed from RELOADER and INITIAL. No separate D4 sheet identified. |
| D5 PARAM3 | [67](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=67) | [recovery](RECOVERY.md) | Delegates to PARAM2 in the recovery experiment. |
| D6 P1ENTRY | [69](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=69) | [paged-imp](src/paged-imp.ts) | P1 return. The surviving sheet starts mid-procedure. |
| D7 SETUP | [70](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=70) | [process](src/process.ts) | Startup layout for the test configuration. |

## MAIN

| Unit | PDF pages | Project | Scope or gap |
|---|---|---|---|
| E1.1 INITIAL | [85–86](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=85) | [process](src/process.ts) | Deposit and initial pointers. |
| E2.1 PRIORITY | [88–89](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=88) | [process](src/process.ts) | Specific restart dispatch. [Resident MAIN](MULTI.md) gives completions priority over new terminal requests. |
| E2.2 PARAM2 | [90–91](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=90) | [recovery](RECOVERY.md) | Two linked service queues in the recovery experiment. |
| E2.3 CONFIRM | [92–93](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=92) | [recovery](RECOVERY.md) | Reuse delivered blocks after checkpoint in the recovery experiment. |
| E2.4 PARAMOFF | [94–95](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=94) | — | Parameter retirement |
| E2.5 ALARMCLOCK | [96–97](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=96) | — | Delayed service requests |
| E2.6 OVERLOAD | [98](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=98) | — | Load control |
| E2.7 INHIBIT | [99](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=99) | — | Inhibit dispatch |
| E2.8 UNINHIBIT | [100](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=100) | — | Resume dispatch |
| E3.1 LOADUP | [102–103](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=102) | — | Volume load process |
| E3.2 DRUM | [104–105](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=104) | [storage](src/storage.ts) | Simulated active storage. No original controller. |
| E3.3 DISC | [106–107](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=106) | [storage](src/storage.ts) | Disc timing and page transfers only. |
| E3.4 RDU | [108–110](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=108) | [ipl](src/ipl.ts) | Initial records only. |
| E3.5 MAGTAPE | [111–114](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=111) | — | Tape driver |
| E4.1 DRUMDISC | [116–117](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=116) | [storage](src/storage.ts) | Modelled page transfers. |
| E4.2 DRUMRDU | [118–119](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=118) | — | Bulk transfer |
| E4.3 DISCTAPE | [120–121](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=120) | — | Bulk transfer |
| E4.4 RDUTAPE | [122–123](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=122) | — | Bulk transfer |
| E4.5 TAPETAPE | [124–125](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=124) | — | Tape duplication |
| E4.6 CLEARSTORE | [126–127](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=126) | — | No independent service |
| E5.1 CONSOLE | [130–131](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=130) | [paged-imp](src/paged-imp.ts) | Character I/O via MINPERM and a local Director. |
| E5.2 SLOWDEVICE2 | [132–133](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=132) | — | Device interrupts |
| E5.3 OPCOMM | [134–135](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=134) | — | Operator message routing |
| E6.1 CREATOR2 | [144–145](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=144) | [runq](src/runq.ts) | Process record allocation and admission. |
| E6.2 DESTROYER2 | [146–147](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=146) | [runq](src/runq.ts) | Record release and parent notification. |
| E6.3 WAKE | [149–151](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=149) | [runq](src/runq.ts), [recovery](RECOVERY.md) | Guest signalling for two jobs in the recovery experiment. |
| E7.1 CPUGIVE | [153–154](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=153) | [runq](src/runq.ts) | Context switch, RunQ and instruction clock. |
| E8.1 COREGIVE | [156–157](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=156) | [core](src/core.ts) | Frame selection. |
| E8.2 TOCORE | [158–159](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=158) | [core](src/core.ts) | Page-in and retry. |
| E8.3 PAGETURN2 | [160–162](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=160) | [core](src/core.ts) | Page fault handling. |
| E8.4 CORETAKE | [163–164](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=163) | [core](src/core.ts) | Reclamation and release. |
| E8.5 FROMCORE | [165–166](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=165) | [core](src/core.ts) | Dirty page eviction. |
| E8.6 COREMEM | [167–168](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=167) | [core](src/core.ts) | Reference sampling with host touch bits. |
| E8.7 COREALLOT | [169](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=169) | — | Allocation policy. Heading only. |
| E9.1 ACTIVEGIVE | [172–173](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=172) | [storage](src/storage.ts) | Host drum capacity. |
| E9.2 TOACTIVE | [174–175](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=174) | [storage](src/storage.ts) | Host queue with channel completion. |
| E9.3 ACTIVETAKE | [176–178](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=176) | [storage](src/storage.ts) | Host eviction policy. |
| E9.4 FROMACTIVE | [179–182](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=179) | [storage](src/storage.ts) | Simulated transfers. |
| E9.5 ACTIVEMEM | [183–184](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=183) | — | Full active memory policy |
| E10.1 TIMEDATE2 | [186–187](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=186) | — | Time and date request |
| E10.2 CLOCK2 | [Contents 12](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=12) | — | Separate clock service |
| E10.3 LOCKCORE | [188–189](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=188) | — | Core pinning |
| E10.4 UNLOCKCORE | [190](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=190) | — | Release pinned pages |
| E10.5 LOCKACTIVE | [Contents 12](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=12) | — | Active pinning |
| E10.6 UNLOCKACTIVE | [Contents 12](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=12) | — | Active release |
| E11.1 ACORN | [192–194](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=192) | — | Recovery control |
| E11.2 DISCSTART | [195–197](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=195) | [process](src/process.ts), [recovery](RECOVERY.md) | Two master records on a synthetic volume in the recovery experiment. |
| E11.3 INITIALISE | [198–199](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=198) | — | Full device and storage initialisation |
| E11.4 DEVICEFAIL | [200–201](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=200) | — | Device recovery |
| E11.5 ACTIVEFAIL | [202–204](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=202) | — | Active storage recovery |
| E11.6 IMMEDIATEFAIL | [205–207](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=205) | — | Immediate storage recovery |
| E11.7 ARCHIVEFAIL | [209–210](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=209) | — | Archive failure |
| E11.8 CONSOLEFAIL | [211–212](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=211) | — | Console failure |
| E11.9 SLOWDEVICEFAIL | [213–214](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=213) | — | Slow device failure |
| E11.10 RESTART2 | [215–216](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=215) | — | Full restart |
| E11.11 DIRECTORFAIL | [217–218](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=217) | — | Director fault recovery |
| E11.12 EXECUTIVE-CONTROL | [219–220](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=219) | — | Executive table recovery |
| E12.1 METER | [222](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=222) | — | Historical metering |

## Director

| Unit | PDF pages | Project | Scope or gap |
|---|---|---|---|
| F1.1 SWITCH1 | [238–239](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=238) | [terminal-boot](src/terminal-boot.ts), [recovery](RECOVERY.md) | Unit history, one permission bit and reply handling in the recovery experiment. |
| F1.2 PARAM1 | [240](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=240) | [recovery](RECOVERY.md) | Two serials and outstanding request records in the recovery experiment. |
| F1.3 SETCON | [Contents 13](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=13) | — | Contingency state |
| F1.4 LOGIN | [Contents 13](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=13) | [terminal](src/terminal.ts) | Host demonstration login only. |
| F1.5 LOGOUT | [Contents 13](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=13) | [terminal](src/terminal.ts) | Host LOGOFF preserves the process. |
| F2.1 INDEXACCESS | [244–245](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=244) | [terminal-boot](src/terminal-boot.ts), [recovery](RECOVERY.md) | Single-owner lock and repetition check in the recovery experiment. |
| F2.2 INDEXCREATE | [246–247](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=246) | [recovery](RECOVERY.md) | Fixed index per user in the recovery experiment. |
| F2.3 INDEXDESTROY | [248–249](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=248) | [recovery](RECOVERY.md) | Release a fixed user slot in the recovery experiment. |
| F2.4 INDEXENLARGE | [Contents 13](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=13) | — | Page 250 instead describes INDEXTIDY. |
| F2.5 INDEXDECREASE | [254](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=254) | — | Index reduction |
| F2.6 INDEXTIDY | [250–253](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=250) | — | Body uses a different number from the contents. |
| F3.1 MASTERSEG | [259](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=259) | — | Complete master segment |
| F3.2 CONNECT | [260–261](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=260) | [terminal-boot](src/terminal-boot.ts) | [File Director](docs/fileswitch.txt) copies shared files into private windows at segment 32. |
| F3.3 DISCONNECT | [Contents 13](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=13) | [terminal-boot](src/terminal-boot.ts) | DSN 170 from 1971 reference p. 68. [File Director](docs/fileswitch.txt) commits changed segments. |
| F3.4 CLAIM | [262–264](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=262) | — | Persistent claim protocol |
| F3.5 RELEASE | [265–266](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=265) | — | Release counts |
| F3.6 ACTIVATE | [267–268](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=267) | [recovery](RECOVERY.md) | One restricted page in the recovery experiment. |
| F3.7 DEACTIVATE | [269](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=269) | [recovery](RECOVERY.md) | Return a restricted page in the recovery experiment. |
| F3.8 ACCESSCHANGE | [270–271](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=270) | — | Shared access changes |
| F4.1 TOLOCAL | [274–275](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=274) | — | Remote memory transport |
| F4.2 FROMLOCAL | [276–277](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=276) | — | Remote memory transport |
| F4.3 TOIMMEDIATE | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Remote memory transport |
| F4.4 FROMIMMEDIATE | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Remote memory transport |
| F5.1 VOLUMEACCESS | [279–288](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=279) | — | Logical volume map, claim and release |
| F5.2 SECTIONACCESS | [289–294](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=289) | — | Local and remote sections |
| F5.3 CLAIMEDSIZE | [295–296](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=295) | — | Claim resizing |
| F5.4 PHYSICALSIZE | [297](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=297) | — | Physical sizing |
| F5.5 PAGETURN1 | [298–299](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=298) | — | P1 storage protocol |
| F5.6 WORKSTORAGE | [300–305](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=300) | — | WORKGIVE, WORKTAKE and WORKALLOC |
| F5.7 RELEASETIDY | [306–312](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=306) | — | Release cleanup |
| F5.8 LOGOUTTIDY | [313](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=313) | — | Logout cleanup |
| F6.1 EDITPROBLEM | [317–318](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=317) | — | Problem descriptors |
| F6.2 EDITSECTION | [319–320](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=319) | [terminal-boot](src/terminal-boot.ts) | Limited file metadata operations. |
| F6.3 EDITPROTECTION | [321–322](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=321) | — | Friends and permissions |
| F7.1 TIMEDATE1 | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Time service |
| F7.2 RUNTIME | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Runtime service |
| F7.3 SETTIME | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Time service |
| F7.4 CLOCK1 | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Clock service |
| F7.5 SETSPACE | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Space control |
| F7.6 SETISG | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Space control |
| F7.7 SETEBCDIC | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Character set selection |
| F7.8 SLEEP | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Timed sleep |
| F7.9 PROBNUMBER | [Contents 14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=14) | — | Problem identity |
| F8.1 PERCY | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Console service |
| F9.1 JOBSTEP | [323–324](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=323) | — | Dedicated device job steps |
| F9.2 DEDICATED-CLAIM | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Device reservation |
| F9.3 DEDICATED-RELEASE | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Device release |
| F9.4 WAIT | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Dedicated I/O wait |
| F9.5 EXCP | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Channel program |
| F9.6 EXDP | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Device program |
| F9.7 DEMON-CLAIM | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Demon reservation |
| F9.8 DEMON-RELEASE | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Demon release |
| F10.1 DATADUMP | [325–327](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=325) | — | Process dump |
| F10.2 DATALOST1 | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Data loss handling |
| F11.1 CONERROR | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Console fault |
| F11.2 LIMITS | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | — | Limit enforcement |
| F11.3 RESTART1 | [Contents 15](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=15) | [recovery](RECOVERY.md) | Resend pending requests using E11.2 p. 196 in the recovery experiment. |

## Executive

| Unit | PDF pages | Project | Scope or gap |
|---|---|---|---|
| G1.1 CONCHECK | [347–348](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=347) | — | Console checks |
| G1.2 BATCHECK | [349–350](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=349) | — | Batch checks |
| G1.3 PROGTERM | [351–352](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=351) | — | Executive termination |
| G1.4 OVERLOAD | [353–354](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=353) | — | Executive load |
| G1.5 NAMECHK | [355](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=355) | — | Account check |
| G1.6 PROBCHK | [356](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=356) | — | Problem check |
| G1.7 CREATOR | [357–360](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=357) | — | Executive creation |
| G1.8 DESTROYER | [361](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=361) | — | Executive destruction |
| G1.9 STARTPROCESS | [362–363](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=362) | — | Executive startup |
| G2.1 VOLUMECALL | [373–376](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=373) | — | Volume request |
| G2.2 DEVICECALL | [377–381](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=377) | — | Device request |
| G2.3 VOLUMEHERE | [383–385](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=383) | — | Volume arrival |
| G2.4 LIBRARYCOMM | [386–387](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=386) | — | Library interface |
| G2.5 VOLUMEGONE | [Contents 16](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=16) | — | Volume departure |
| G2.6 NEWSCHEDULE | [388–389](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=388) | — | Body uses G2.5 |
| G3.1 SECTIONCALL | [403–405](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=403) | — | Section request |
| G3.2 ACCEPTVOLUME | [406–407](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=406) | — | Volume admission |
| G3.3 REMOVEVOLUME | [408–410](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=408) | — | Volume removal |
| G3.4 IMMEDIATEGIVE | [411–414](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=411) | — | Space allocation |
| G3.5 IMMEDIATETAKE | [415–417](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=415) | — | Space return |
| G3.6 FREESTORAGE | [418–419](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=418) | — | Free space |
| G3.7 IMMEDIATEFAIL | [420](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=420) | — | Failure |
| G4 IMMEDIATERECOVERY | [423](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=423) | — | Recovery introduction |
| G5.1 GIVESLOW | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Device grant |
| G5.2 TAKESLOW | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Device return |
| G6 INDEXRECOVER | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Index recovery |
| G7 MAINTAIN | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Maintenance |

## Management

| Unit | PDF pages | Project | Scope or gap |
|---|---|---|---|
| H1 SCHEDULE | [429–430](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=429) | — | System schedule |
| H2 USERS | [431–432](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=431) | — | User records |
| H3 ACCOUNTS | [433](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=433) | — | Charging |
| H4 VOLUMELIBRARY | [435–436](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=435) | — | Media library |
| H5 EXPERT | [437](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=437) | — | Operator assistance |
| H6 HOUSEKEEP | [439](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=439) | — | Housekeeping |
| H7 ARCHIVETIDY | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Archive cleanup |
| H8 LABELLER | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Volume labels |

## Demon processes

| Unit | PDF pages | Project | Scope or gap |
|---|---|---|---|
| J1 PAPERIN | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Paper tape |
| J2 CARDIN | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Cards |
| J3 PAPEROUT | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Paper tape |
| J4 CARDOUT | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Cards |
| J5 PRINT | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Printer |
| J6 TOARCHIVE | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Archive write |
| J7 FROMARCHIVE | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Archive read |
| J8 MESSAGE | [Contents 17](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=17) | — | Messaging |
