# The DEIMOS supervisor on RX02 A

[Edinburgh’s four RX02 images](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/) include an installed DUP-11 supervisor. [The offline check](supervisor.mjs) reconstructs the 29,184 bytes of disk A blocks 14 through 70 from nine of its files. It then starts the original disk with SIMH BOOT RY0, checks the DEIMOS VSN 9 banner, enters DIR and compares both directory listings with the 24 files in directory zero.

```sh
PDP11=/path/to/BIN/pdp11 node archive/sdvs/supervisor.mjs /path/to/disk-images
```

Use the original rx02a.bin through rx02d.bin. The script checks their hashes with deimos-perm.mjs. It restores physical sector order on a temporary copy using the SECMAP array in disk A’s RXO22S. Each of the 77 tracks takes sectors 1, 3, …, 25 followed by 2, 4, …, 26. SIMH mounts that copy read-only. No guest instructions or registers are deposited. A breakpoint confirms arrival at 000400 RESET. Both the 11/23+ and 11/45 returned to the original 001420 WAIT after the command. The plain 11/23 model trapped on the clock register write at 061220. The 11/23+ provides the line clock register used by this image. These are compatibility tests and do not identify the processor in the slow devices station.

## Recovering the build

Disk D’s SBLD3S matches [SBLDRX3S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/new/sbldrx3s.imp) after removing the end marker, normalising line endings and trimming trailing whitespace. The source heading says SBLD13S, dated 17 March 1980. The check reproduces its placement rules in JavaScript. It does not execute SBLD3Y. Disk A’s SUPENG (31 March 1981) and SUPUBC (7 January 1982) both specify DEIMOS 9.1F and agree on the module order and stack allowances. The installed build uses this layout, in octal.

| File | Code | GLA | First free |
|---|---:|---:|---:|
| DVDUPY | 000000 | — | 003500 |
| SUP32 | 003500 | 011000 | 015500 |
| PERM2Y | 015500 | — | 020700 |
| BVT1Y | 020700 | 024300 | 025700 |
| RXO22Y | 025700 | 027600 | 030400 |
| FSLSIY | 030400 | 034400 | 041200 |
| LOAD7Y | 041200 | 046200 | 047000 |
| CLI1Y | 047000 | 053200 | 054100 |
| MOTH6Y | 054100 | 055100 | 055500 |

A detail in the IMP loop matters. SBLD subtracts six header bytes from the DEC record length, then counts down to zero **inclusive**. This copies the checksum into memory. The next record often overwrites it, but the checksum after the RXO22Y data pushes the next aligned address from 030300 to 030400. Omitting it changes thousands of subsequent words. SBLD also saves words 0 through 20 inclusive from 000400 at 060120 before planting its nine-word startup sequence.

The interrupt choices resolve the last four differing words. Applying only SUPENG’s −11 and −12 assignments to 000320 and 000324 reproduces the installed core exactly. SUPENG also requests −31 and −32 at 000300 and 000304 for a DUP-11 at 760050, plus a ring at 000330 and 000334. SUPUBC specifies another ring location. Neither complete deck matches the installation. The installed image retains [DVDUPY’s direct vectors](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/new/dvdup.asm) at 000310/314 and 000360/364. The precise build deck and site remain open.

Disk B’s SUP009 source is dated 21 April 1980. The online [SUP009](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/new/sup009.imp) is dated 3 November 1980. It explains how DPTAB service 22 locates the word six bytes before the SVC handler. In DVDUPY, vector 000030 points to 001432, so 001424 supplies the table address 002326. This agreement does not establish which source revision produced SUP32. The disk boot proves that this supervisor schedules tasks and reads files. It does not establish an SDVS service, a Node 6 network boot or a running communications task under this supervisor.
