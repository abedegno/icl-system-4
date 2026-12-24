# Checking the System 4 reconstruction

I found the [English Electric System 4-50 and 4-70 Usercode Reference Manual, Volume 1, CH30371](https://www.computinghistory.org.uk/det/30371/English-Electric-Computers-System-Manuals-4-50-and-4-70/) and the [ICL Usercode System 4 Digest, CH7053](https://www.computinghistory.org.uk/det/7053/ICL-Usercode-System-4-Digest/) in the Centre for Computing History catalogue. The photographs show the covers. I have yet to find scans of the instruction pages.

The [Computer Conservation Society's account of MONITOR](https://www.computerconservationsociety.org/resurrection/res98.htm) explains the link between System 4, RCA Spectra 70 and IBM System/360. I checked the eight instructions in this reconstruction against the [RCA Spectra 70 processor reference manual, 70-35-601, revised March 1966](https://bitsavers.trailing-edge.com/pdf/rca/spectra70/model35_45_55/70-35-601_spectra70_35-55_Mar66.pdf). The page numbers below are printed pages. Add ten for PDF pages.

| Instruction | Hex | Page | Behaviour checked |
| --- | --- | --- | --- |
| LR | 18 | 111 | Copy a full register without changing the condition code |
| AR | 1A | 118 | Signed 32-bit addition and condition codes |
| SR | 1B | 121 | Signed subtraction, including zero, negative results and overflow |
| DR | 1D | 128 | Signed 64-bit dividend, remainder in the even register and quotient in the odd register |
| IC | 43 | 162 | Replace only the low byte of a register |
| STC | 42 | 163 | Store the low byte at the effective address |
| LA | 41 | 164 | Add base, index and displacement, retaining the low 24 bits |
| BCT | 46 | 180 | Decrement before testing, branch on non-zero and preserve the condition code |

Run `npm ci` and `npm test`. The [instruction tests](test.mjs) supply literal machine bytes independently of the listing generator. One test exposed an error in the emulator's memory bounds check. A count of 1 must fall through even when the branch destination lies outside the 4 KiB mapped for the demonstration. The emulator now checks instruction addresses on fetch. This change leaves the checksum loop's results unchanged.

The comparison covers the operations used here. The demonstration uses IBM-style assembly notation and simplified error handling. It does not simulate interrupt delivery, processor states, timing or an operating system. The exact Usercode spelling, operand conventions and any System 4 differences still need checking against the English Electric or ICL pages. Even a complete manual would leave the original Swansea program to be found.
