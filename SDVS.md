# From DCAP to a PDP-11 paper tape punch

The late EMAS-A 4/75 guest runs [DCAP](DCAP.md). Edinburgh’s DVDUPY binary handles the PDP-11 receive and transmit interrupts for the two-bit demultiplexer job. SIMH emulates the Unibus DUP-11 in synchronous bit mode. The surrounding station supervisor and punch service are reconstructions. A complete SDVS image remains unidentified.

## Running the trial locally

Use the DCAP build prerequisites, Python 3 on a POSIX host, [SIMH source](https://github.com/simh/simh/tree/990b3881) and Edinburgh’s [four RX02 images](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/). The disk audit uses a stock PDP-11 simulator. Build it with `make -j4 pdp11 TESTS=0 NONETWORK=1` in the SIMH tree. The default source directory is build/toal78/layout/simh-master.

```sh
npm run build:dcap
npm run build:sdvs
PDP11=/absolute/path/to/BIN/pdp11 npm run verify:sdvs-disks -- /path/to/disk-images
npm run build:dup -- /path/to/simh-source
npm run verify:dup
npm run verify:sdvs
```

The last two commands use build/toal78/dcap/pdp11-dup when available. An exported PDP11 overrides this choice. The DUP trial requires two local UDP sockets on 127.0.0.1. The earlier console comparison remains available via `npm run verify:sdvs -- --console` without the RX02 images.

The separate station.disc leaves the browser demonstration, EMAS 729 and the 1969 reconstruction alone. Each run prints a directory under build/toal78/dcap containing exchange.txt, frames.txt (DUP only), punched.bin and strip.txt.

1. GUEST2 runs DCAPA, queues TAPE with QUEUEPP and uses POSTPP to grant ECSC04 read-shared access to PPJOB through Director 168. The test saves the disc and reopens it after logout.
2. In a separate guest process ECSC04 runs PPLINK. Its [IMP code](archive/sdvs/service.imp) connects GUEST2.PPJOB through 169, sends up to 32 bytes, waits for a reply and disconnects through 170 on completion. GUEST2 lists DEMULT while the first reply is pending.
3. The [4/75 channel](archive/sdvs/channel.mjs) transfers the guest’s binary buffer. The [SIMH peer](archive/sdvs/sync_link.py) adds the frame checksum. DVDUPY receives the frame through the simulated DUP-11. The [test supervisor](archive/sdvs/dup.s) checks the punch before writing. The first attempt sees an unattached device and returns N. The guest repeats the identical block. After attachment the PDP-11 returns Y after each completed block. E ends the transaction on a device failure during output.
4. The [test](archive/sdvs/trial.mjs) checks 28 successful blocks and one retry per mode. Each 871-byte result matches the recorded DCAP tape byte for byte after the appropriate conversion. The PDP-11 supplies even parity for .PP and preserves all eight bits for .BPP. The test converts the actual punch file to hole rows, reads them back and checks 21 wires against the guest listing.

The host starts both logins and controls attachment and stepping. The recorded tape is only a comparison after SIMH exits. One pending job survives a cold start. The service has no persistent completion marker or safe restart after a partial punch. It demonstrates the separation of submitter and operator without claiming to run Edinburgh’s DEMONS.

## Where the 4/75 terminal stops

The only service command is PPLINK. [Guest IMP](archive/sdvs/service.imp) submits a mode, byte count and up to 32 data bytes. Its Director checks that the buffer lies in the command’s private stack segment. P1 uses nine registers to pass the buffer to P3. The P3 code checks the active Director and process record, copies the saved registers into a physical buffer with SSP and executes SDV. TDV reports busy until the device has returned a status word. LSP delivers it to the guest. The IMP loop decides whether to advance or retry.

This is a local channel design. Selector 304, calls 249 and 250, the mailbox and the polling convention are experimental. Only the late EMAS-A station trial installs the gate. The test checks 29 starts, at least one busy poll and 29 completions. Its binary device pipe carries requests directly to the SIMH peer. The hexadecimal exchange listing is a record of the test. Neither data nor replies pass through guest terminal input or output. The host still runs the device model, steps the machines and attaches paper after the deliberate fault.

The [earlier communications evidence](729-COMMS-HISTORY.md) places the MCCCU in a 1975 experiment. The [1978 diagram](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide_Update_1.pdf#page=4) establishes the PDP-11/45 controller. The [1980 build and startup decks](archive/sdvs/NODE6.md) explicitly assign a parallel link to the 2970. None supplies the missing 4/75 front-end channel program. The host-side wiring remains open.

## Booting Edinburgh’s supervisor

The [RX02 A reconstruction](archive/sdvs/SUPERVISOR.md) matches all 29,184 installed bytes. It includes DVDUPY, SUP32 and seven further components. These commands cover three separate experiments.

```sh
npm run verify:deimos-supervisor -- /path/to/disk-images
npm run verify:deimos-link -- /path/to/disk-images
npm run verify:node6 -- build/toal78/dcap/DVDUPY
```

* **Disk boot.** SIMH boots the original read-only RX02 A through RY0 on an 11/23+ and 11/45. Both read directory zero, accept DIR and return to the idle WAIT.
* **Network boot.** A host model packages the verified disk core into DEC absolute records and applies the DOWN4M framing rules. A [reconstructed PDP-11 bootstrap](archive/sdvs/down.s) polls the DUP-11 and checks the address, sequence and error flags. The host checks every word of RAM after 122 data frames. A final transfer frame starts Edinburgh’s RESET at octal 0400. The 11/45 then reads the attached floppy for its file system. Both directory listings must match the 24 archived names and the trace must reach WAIT at octal 01420. The test pauses between frames for simulator synchronisation.
* **Node protocol.** The [reference tests](archive/sdvs/node6.mjs) keep the PRT9 and PRT12 windows distinct. They exercise link establishment, loss, retransmission, flow control and sequence wrap. They run independently of the DCAP job protocol.

The network boot is a feasibility test. The recovered disk supervisor and original handler run in separate trials. The punch trial still uses a small test supervisor. We have yet to recover a complete Node 6 installation, its SDVS station image or a DEIMOS punch task for that configuration.

## Executing DVDUPY

The trial checks the extracted file’s SHA-256 before using SIMH LOAD. In [SIMH’s absolute loader](https://github.com/simh/simh/blob/990b3881/PDP11/pdp11_sys.c), end address 1 leaves the PC unchanged. We enter our supervisor at 005000. Addresses here are octal.

| Location | Role in this binary |
|---|---|
| 000360 and 000364 | Archived interrupt vectors to 003060 and 002504 |
| 001300 | RUN, called with current process 000046 cleared for the idle path |
| 001424 | Pointer to the receive table, consistent with [SUP009’s DPTAB service](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/new/sup009.imp) |
| 002326 and 002350 | First receive and transmit tables |
| 120000 and 120100 | Test buffers in kernel segment 6 |
| 160050 | SIMH device address in the mapped I/O page |

The archived handlers remap kernel segment 6, advance pointers and return interrupt numbers −31 and −32 (decimal) through location 000040. The test checks both numbers. The [assembly listing](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/new/dvdup.asm) describes a two-byte shift register. The receive code holds back the CRC bytes and stores the two leading data bytes in the buffer. The observed pointer includes those leading bytes. The test follows the binary for this detail.

The adapter sends one datagram per [SIMH DUP frame](https://github.com/simh/simh/blob/990b3881/PDP11/pdp11_dup.c), including SIMH’s high-byte-first CRC-CCITT initialised to FFFF hex. Duplicate TEOM writes used for idle flags produce empty frames in this version. The peer skips only the two-byte empty checksum. The reply carries facility 6 and a status byte. The mode, length, reply format and one-block window are local conventions. The control PTY carries simulator commands. No punch data or acknowledgements pass through PDP-11 console registers. The Node 6 circuit, physical bit timing and original host communications controller remain unresolved.

### Error handling

The stock 990b3881 simulator delivers correct frames but sets only receive bit 12 on a bad CRC. DVDUPY checks bit 15. A deliberately damaged frame therefore returned status 0. The [isolated build](archive/sdvs/build-dup.py) adds the RXERR summary on Unibus bit-mode RXDBUF reads, following the [DUP11 register notes](https://github.com/KS10FPGA/KS10FPGA/wiki/DUP11-Bit-Synchronous-Serial-Interface) and [DEC register diagram](https://bitsavers.trailing-edge.com/pdf/dec/comm/EK-CMINI-RM-CN1_Communications_Options_Minireference_Manual_Jun82.pdf#page=130). It leaves the SIMH checkout, stock executable and Edinburgh binary intact.

The device test checks both entry PCs in SIMH history, a 33-byte payload returning −2, a bad checksum returning −1 and rejection of a mismatched count by the supervisor. It then punches bytes 0 through 255 in order. The resulting file must contain precisely those 256 bytes.

## What survives of the station and Node 6

[EDINTCPS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/edintcps.txt) lists SDVS with 32K, DUP-11, Node 6 for loading and connection, and LP PR PP MP CS. The date of that configuration is uncertain. The [January 1978 diagram, figure 7](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide_Update_1.pdf#page=4) labels the network controller PDP-11/45. It does not identify the local processor model. Our 11/45 and PC11 punch are test equipment.

The [EMAS-A build deck](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-a/b_down.txt) names DOWN4M, I77PERM, a 2000 stack, one stream and output DOWN4Y. [DOWN4M](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_down4m.txt) dates from November 1979 with later revisions through 1982. It checks DEC absolute records and sends up to 240 data bytes following 00 00 FF, a sequence byte and a little-endian address. An empty payload signals transfer. The sender waits for transmission interrupts and includes a watchdog.

In the separate console comparison our [PDP-11 loader](archive/sdvs/loader.s) takes this framing with an extra leading payload length for console transport. SIMH assembles the test receiver and clears its memory before download. The trial checks each loaded word and transfers control to the receiver. HALT and STEP synchronise the test. This bypasses DUP-11 framing, interrupts and line timing. Neither the [generic task configuration](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_go.txt) nor [PARR6S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_parr6s.txt) establishes the exact SDVS bootstrap. PARR6S describes a 40-second output timeout and buffer-dependent read restart in 1983.

The [disk audit](archive/sdvs/disks.mjs) verifies the [four RX02 images](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/) and reads 165 entries. Disk A blocks 162–164 contain DVDUPY. The loader placed 25 checksummed data records (1,290 bytes) and verified their contents in SIMH. The disk audit stops at the address-1 end record. The DUP trial runs the handlers separately. [DVDUP assembly](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/new/dvdup.asm) documents a related interface. Revision identity remains open. Disk D’s DUP11E is source dated 10 April 1980, labelled FOR DU11. Disk B’s LP23 is a document destination.

## Flow control and neighbouring devices

[March 1983 RJES10S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/fep/rjes10s.imp) assigns facilities 6, 8 and 9 to punch, graph and matrix output. It distinguishes ISO and binary, consumes output permits and restores credit on enable or transmission events. Disconnect status 0 signifies success, 1 acknowledgement and higher values abnormal termination. Our one-block window and Y/N/E replies are a test protocol. The 2900 FEP code and [1982 X.25 proposal](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/rjeprops.txt) cannot establish the earlier 4/75 wire protocol.

The 1978 diagram groups graph and matrix plotting with slow devices. EDINTCPS lists GP at SCRI and omits it from SDVS. The [July 1979 ERCC Graphics Manual, p. 5-48](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/ERCC_Graphics_Manual.pdf#page=55) identifies the 4/75 graph plotter as a Calcomp 936 and distinguishes .GP and .SGP liquid-ink work. [User Note 17, December 1985](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/ERCC_User_Notes/ERCC_User_Note_017.pdf#page=4) documents .MP23 delivery at JCMB on later machines. The earlier matrix plotter model and the exact punch remain unidentified.
