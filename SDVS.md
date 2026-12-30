# From DCAP to a PDP-11 paper tape punch

The late EMAS-A 4/75 guest and a PDP-11 in SIMH now exchange data in both directions. The 4/75 runs [DCAP](DCAP.md) and sends the two-bit demultiplexer job. PDP-11 instructions write each byte to the simulated punch and report status to the 4/75. The loader, service and transport are experimental. We have yet to identify a complete Edinburgh SDVS image.

## Running the trial locally

Use the DCAP build prerequisites, Python 3 on a POSIX host and [SIMH](https://github.com/simh/simh) with console SEND support. Tested with SIMH 4.0 at 990b3881, built with `make -j4 pdp11 TESTS=0 NONETWORK=1`. Set PDP11 to your executable or put it at `build/toal78/layout/simh-master/BIN/pdp11`.

```sh
export PDP11=/absolute/path/to/BIN/pdp11
npm run build:dcap
npm run build:sdvs
npm run verify:sdvs
# Optional, with the four original rx02a.bin through rx02d.bin files
npm run verify:sdvs-disks -- /path/to/disk-images
```

The separate station.disc leaves the browser demonstration, EMAS 729 and the 1969 reconstruction alone. Each run prints a directory under build/toal78/dcap containing exchange.txt, punched.bin and strip.txt.

1. GUEST2 runs DCAPA, queues TAPE with QUEUEPP and uses POSTPP to grant ECSC04 read-shared access to PPJOB through Director 168. The test saves the disc and reopens it after logout.
2. In a separate guest process ECSC04 runs PPLINK. Its [IMP code](archive/sdvs/service.imp) connects GUEST2.PPJOB through 169, sends up to 32 bytes, waits for a reply and disconnects through 170 on completion. GUEST2 lists DEMULT while the first reply is pending.
3. The [adapter](archive/sdvs/station.py) relays terminal hex through a private pseudo-terminal to SIMH. The [receiver](archive/sdvs/receiver.s) checks the punch before writing. The first attempt sees an unattached device and returns N. The guest repeats the identical block. After attachment the PDP-11 returns Y after each completed block. E ends the transaction on a device failure during output.
4. The [test](archive/sdvs/trial.mjs) checks 28 successful blocks and one retry per mode. Each 871-byte result matches the recorded DCAP tape byte for byte after the appropriate conversion. The PDP-11 supplies even parity for .PP and preserves all eight bits for .BPP. The test converts the actual punch file to hole rows, reads them back and checks 21 wires against the guest listing.

The host starts both logins and controls attachment and stepping. The recorded tape is only a comparison after SIMH exits. One pending job survives a cold start. The service has no persistent completion marker or safe restart after a partial punch. It demonstrates the separation of submitter and operator without claiming to run Edinburgh’s DEMONS.

## What survives of the station and Node 6

[EDINTCPS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/edintcps.txt) lists SDVS with 32K, DUP-11, Node 6 for loading and connection, and LP PR PP MP CS. The date of that configuration is uncertain. The [January 1978 diagram, figure 7](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide_Update_1.pdf#page=4) labels the network controller PDP-11/45. It does not identify the local processor model. Our 11/45 and PC11 punch are test equipment.

The [EMAS-A build deck](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-a/b_down.txt) names DOWN4M, I77PERM, a 2000 stack, one stream and output DOWN4Y. [DOWN4M](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_down4m.txt) dates from November 1979 with later revisions through 1982. It checks DEC absolute records and sends up to 240 data bytes following 00 00 FF, a sequence byte and a little-endian address. An empty payload signals transfer. The sender waits for transmission interrupts and includes a watchdog.

Our [PDP-11 loader](archive/sdvs/loader.s) takes this framing with an extra leading payload length for console transport. SIMH assembles the test receiver and clears its memory before download. The trial checks each loaded word and transfers control to the receiver. HALT and STEP synchronise the test. This bypasses DUP-11 framing, interrupts and line timing. Neither the [generic task configuration](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_go.txt) nor [PARR6S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/node_parr6s.txt) establishes the exact SDVS bootstrap. PARR6S describes a 40-second output timeout and buffer-dependent read restart in 1983.

The [disk audit](archive/sdvs/disks.mjs) verifies the [four RX02 images](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/) and reads 165 entries. Disk A blocks 162–164 contain DVDUPY. The loader placed 25 checksummed data records (1,290 bytes) and verified their contents in SIMH. The final transfer address is odd (1), so the test stops there. [DVDUP assembly](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/new/dvdup.asm) documents a related interface. Revision identity remains open. Disk D’s DUP11E is source dated 10 April 1980, labelled FOR DU11. Disk B’s LP23 is a document destination.

## Flow control and neighbouring devices

[March 1983 RJES10S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/fep/rjes10s.imp) assigns facilities 6, 8 and 9 to punch, graph and matrix output. It distinguishes ISO and binary, consumes output permits and restores credit on enable or transmission events. Disconnect status 0 signifies success, 1 acknowledgement and higher values abnormal termination. Our one-block window and Y/N/E replies are a test protocol. The 2900 FEP code and [1982 X.25 proposal](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/rjeprops.txt) cannot establish the earlier 4/75 wire protocol.

The 1978 diagram groups graph and matrix plotting with slow devices. EDINTCPS lists GP at SCRI and omits it from SDVS. The [July 1979 ERCC Graphics Manual, p. 5-48](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/ERCC_Graphics_Manual.pdf#page=55) identifies the 4/75 graph plotter as a Calcomp 936 and distinguishes .GP and .SGP liquid-ink work. [User Note 17, December 1985](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/ERCC_User_Notes/ERCC_User_Note_017.pdf#page=4) documents .MP23 delivery at JCMB on later machines. The earlier matrix plotter model and the exact punch remain unidentified.
