# Which network could have served the 4/75?

The [January 1978 EMAS update, figure 7](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide_Update_1.pdf#page=4) connects Edinburgh’s 4/75 installation to a PDP-11/45 network controller and a local slow devices processor. The undated [EDINTCPS inventory](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/edintcps.txt) assigns SDVS a DUP-11 and identifies Node 6 as both loader and connection. These records leave the identity of the 1978 controller, the channel between it and the 4/75, and the SDVS circuit number open.

## A matched pair of configuration files

[SUBPB1145](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_subpb1145.txt), dated 16 June 1980, gives the DEIMOS 9.9 resident build and vectors. [NODE_GO](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_go.txt), dated 8 August 1980, gives task parameters. The addresses and vectors below are octal. Line and interrupt numbers are decimal.

| Line | Task | Receive / transmit interrupts | Vectors | Device address | SUBPB1145 description |
|---|---|---|---|---|---|
| 1 | PRT9Y | −7 / −6 | 310 / 304 | 767700 | DQS11 1 |
| 5 | PRT9Y | −29 / −28 | 550 / 544 | 760200 | DQS11 5 |
| 17 | PARR1Y | −36 / −37 | 170 / 174 | 765240 | 2970 parallel link |

The 2970 label rules out using line 17 as evidence for a 4/75 device address. The ten PRT9Y entries use type 0, consistent with DQS11 at the node end. [PARR6S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_parr6s.txt) explicitly mentions Node 6 and dates from February 1983. Neither 1980 configuration names the node. The [Node 9 DUP11E](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_dup11e.txt) file reaches its end-of-file directive immediately after an empty routine. Its subsequent text is worth reading but would be skipped by the compiler.

SUBPB1145 specifies DVRUBY, SUP35, PERM2Y, BTT6Y, BDK5Y, FSYS1Y, LOAD7Y, CLI1Y and MOTH6Y. The [April 1980 NODE2S loader](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node2s.txt) explains how to consume the second file. It echoes the title, calls service 5 with PONOFF for each task and passes semicolon parameters to the returned task via PON. The eight-byte record contains task ID, sender, line, type, a word holding the address masked by 077777, then the low bytes of the receive and transmit interrupt numbers. Line 17 therefore maps to address 065240 in segment 3. END leads to EMT WAIT. This procedure assumes an operational file system and loader.

## Loading a station and opening a circuit

[DOWN4M](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_down4m.txt), lines 246–364, is a separate sender. The six bytes before the data are 00 00 FF, sequence, address low and address high. It starts at sequence zero and increments modulo 256. A transfer frame has no data. The sender waits for local transmit completion, with a five-tick watchdog at 50 clock units per tick. It checks the input record checksum **after** sending. For records over 240 bytes the source calls the checksum routine inside the splitting loop. Verify this path against a real long input before relying on it. No station bootstrap or executable SDVS image is identified by these files.

The [PRT9Y source candidate](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/prt9ns.txt) names itself NODE_PRT11NS, gives version 009L and flags uncertain history. It dates from January 1981. Its control path at lines 245–435 and [PRT12US](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_prt12us.txt) at lines 285–495 agree on these rules.

* Send an address and control byte. Mask the poll bit 10 hex on input. Establish the link with SARM 0F and UA 63, then advertise readiness with RR.
* Information frames put the three-bit send sequence in bits 1–3 and the next expected receive sequence in bits 5–7. Both wrap modulo eight.
* RR 01 resumes sending, RNR 05 pauses it and REJ 09 rolls transmission back to the cumulative acknowledgement. An unexpected send sequence requests rejection. Accepted input goes up to kernel service 29.
* The earlier source limits unacknowledged frames to six. PRT12US limits them to five and reads the address from 060016. Neither limit establishes the 1978 setting.

A link acknowledgement confirms receipt at the protocol layer. Punch completion requires a separate application exchange. [FEP notes from June 1980](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/fepb_notes.txt) describe a change in RJES8 from NSI-compatible records to BSP. The [April ring manual](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/fepb_docs.txt) describes a PDP-11/34 front end. Carrying these later application formats back to the 1978 installation would require additional evidence.

## Offline protocol checks

Run `node archive/sdvs/node6.mjs` at the project root. Adding `build/toal78/dcap/DVDUPY` as the argument checks 25 data frames totalling 1,290 bytes and the final six-byte frame `00 00 FF 19 01 00`. Address 1 is the end marker in this file. The test neither executes the image nor assumes SDVS used it.

The [executable reference](node6.mjs) tests the two window sizes, establishment, 80 frames through repeated sequence wraps, a lost frame, rejection and retransmission, an impossible acknowledgement, buffer pressure and recovery, poll masking and piggybacked acknowledgements. The station addresses are test values. The model assumes completed transmissions and supplies buffer and idle conditions explicitly. It omits interrupt races, retry clocks, link teardown and upper-layer job records. DOWN4M checks cover sequence wrap and the order of transmission and checksum failure on complete short records. These tests run separately from the live DUP-11 punch trial.

Run `node archive/sdvs/decks.mjs /path/to/decks` with node_go.txt and node_subpb1145.txt from the two links above. The check resolves all 15 configured lines against the interrupt table, checks device addresses where annotated and prints the six known bytes of each NODE2S parameter record. Line 17 produces `11 03 A0 6A DC DB` in hex. The loader and task IDs would come from the running system.
