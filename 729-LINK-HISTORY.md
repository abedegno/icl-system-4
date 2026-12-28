# Linking EMAS 729 on the 4/75

The strongest surviving evidence for a separate Supervisor link is a timing measurement. Whitfield and Wight give **under one second** for linking the Supervisor, **under ten minutes** for generating the entire system and **under two minutes** for changing one component. [Page 335 and Table 2][timings] distinguish the resident components SPAM, CEDRIC, PART, FAST, TAPE, SLOW and PERM from paged software including the Director. [Table 6][729] identifies a run of 729 on 24 August 1972. The timings describe the system generally. We lack a link map tying those modules and their individual revisions to that run.

## Where generation ends

[Rees's account of starting EMAS][rdu] describes loading the Supervisor into core from the replaceable disc and bringing in paged system software on demand. Later, the [loader in Director segment 3][director] binds the IMP support and main program for a process. These give us three separate tests for a reconstruction.

1. Can an existing system produce a replacement resident image from independently built components?
2. Can a cold machine load that image from the replacement disc and fetch the paged components?
3. Can the Director start a program with its own working storage?

Each test needs its own evidence. A successful program load tells us little about how the operators built the Supervisor. The accounts leave the generation commands, resident address assignments and exact disc layout open.

## Two checks on the object format

The [EMAS assembler, release 2 version 1](docs/asss.txt#L27-L55) requires the Usercode programmer to supply four words giving the file length and the file-relative starts of code, GLA and load data. The boundaries are doubleword aligned. The assembler takes differences to calculate lengths for LPUT. Its six-word summary and the six pointers **inside** load data have different meanings.

I assembled the two surviving PERM listings with the [project assembler](src/usercode.ts) and the opcode table in ASSS. These are decimal byte offsets read from the resulting images, before relocation. The second column includes the length. In the third column the six pointers follow a count of 6.

| Listing | Four header words | Six load pointers |
| --- | --- | --- |
| [MINPERMS](docs/minperms.txt#L521-L542) | 1824, 16, 1448, 1768 | 28, 288, 0, 0, 0, 24 |
| [INTPERMS](docs/intperms.txt#L619-L643) | 1696, 16, 1544, 1632 | 32, 24, 0, 0, 0, 16 |

INTPERMS illustrates why the origin matters. The first pointer locates the entry for `S#I8PERM` at 1632 + 32 = 1664. The second points into the GLA at 1544 + 24 = 1568. That word contains 56, so the next reference is at 1544 + 56 = 1600. These references name `S#I8IOCP` and `S#I8DIAG`. The next link is zero. The sixth pointer in each source names a stack-related slot in the GLA. The alignment directive before MAINEP accounts for the four-byte difference between 28 and 32. A loader that assumes the first entry follows the count and pointers immediately will misread INTPERMS.

[Millard, Rees and Whitfield, figures 3 and 4][objects] describe the private GLA initialised from a prototype, the invariant code and the lists for entries, static and dynamic references, and data definitions and references. A resolved static call needs the code base, GLA base and routine address. The [description of LINK][link] covers combining object files. The paper was received in January 1974. MINPERMS identifies itself as a SIM2 runtime and INTPERMS serves the interpreter. Neither identifies the PERM resident in 729.

The [IMP 9/18 compiler](docs/imp918s.txt#L449-L466) supplies a further check on the distinction between calls to LPUT and the file stored on disc. It requests code relocations at GLA offsets 0 and 28, a PERM reference at 92 and a top-of-store slot at 64. Its length summary gives code, GLAP, zero, diagnostic tables, constants and total. [RELOCATE and the reference routines](docs/imp918s.txt#L4045-L4091) explain the operation numbers. The [reconstructed loader](docs/729loaders.txt#L29-L43) reads a 48-byte header and 24-byte records. That representation belongs to this emulator. We have no contemporary specification for a 729 Supervisor linker accepting it.

## Leads checked against the target

* In [Peter Stephens's recollection of 20 February 2002][mail2], the troublesome assembler and linker at Kidsgrove concern the early J OS compiler bootstrap. He separately credits David Rees with the assembler used on the paged 4/75. This leaves the identity of the 729 system linker open.
* [ERCC07 LINKV7][v7] looks promising from the version numbers alone. Its ISUP, IFAST and ICOM module names point to a later family. In the same collection [IFAST7S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/ifast7s.txt) explicitly includes `ibmsup_comf370` and `ibmsup_page0f`, consistent with the [IBM 370 common area][icom]. [LINK29H][h] actually shows a map request, a link, SUPFIX and a permission change for the 2900 family. Neither provides a 4/75 command file.

## Where to look for the printed listings

On 27 January 2001 Graham Toal quoted David Rees in [DJR's listings][mail1], lines 969–994. Rees reported personal printed copies of **Director 714 dated 30 June 1972** and **CEDRIC 703 dated 2 June 1972**. He also mentioned the 26 February 1980 EMAS 2900 kernel listing and Computer Unit Report No. 2 on the Atlas survey program, dated November 1965. Those two titles are useful identifiers for a box catalogued under Rees's papers. Toal separately relayed Chris Whitfield's recollection of a reference dump. The dates alone do not place either listing in the August 729 build.

The [second mailing-list file][mail2], lines 14041–14066, repeats those 26 lines byte for byte. It gives no later custody information. A separate message on 19 February 2002 concerns Rees's PDP-8 music compiler tapes. The [National Museums of Scotland inventory][nms] does list music compiler tapes under T.2003.38.54 and T.2003.38.61.1–2. Those entries identify PDP-8 material only. I found no accession number for either EMAS listing.

The most useful request to a custodian would be for the title sheets, cross-reference pages and any appended link map or generation job listing. Those could establish the external names, module versions and assigned origins even if the complete printouts cannot be scanned.

[timings]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=8
[729]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=11
[rdu]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=8
[director]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=11
[objects]: https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=3
[link]: https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=7
[v7]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/linkv7.txt
[icom]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/icom6s.txt
[h]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/link29h.txt
[mail1]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2001-2002.txt
[mail2]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt
[nms]: https://history.dcs.ed.ac.uk/archive/pdp8/ProgrammesAndManualsList.html
