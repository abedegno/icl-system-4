# The Edinburgh System 4 tape programs

[Run the tape experiments](https://abedegno.github.io/icl-system-4/tape.html). Both programs come from [Edinburgh’s ERCC07 collection](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/). The archive folder says `emas-2900`. The listings use System 4 instructions, scratchpad registers and processor states. Neither identifies a release of EMAS.

The [tests](tape-tests.mjs) check both source hashes, read the opcode table from [Edinburgh’s assembler](docs/asss.txt), and assemble the complete files without changing their text. No original executable has been located for a byte comparison. The tests exercise the emitted code against observable memory, channel and processor-state changes.

| Listing | Instructions in source | Bytes assembled | What ran |
| --- | ---: | ---: | --- |
| [MAGIPLS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/magipls.txt) | 99 | 1,064 | Both tape formats through entry to a small diagnostic in P2 |
| [DUMPSRCE](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/dumpsrce.txt) | 55 | 3,016 | The listing’s own IPL chain, reverse load, dump, rewind and unload |

These are standalone experiments. The [729 disc](EMAS729.md) retains its resident P4 dump path. The [1969 reconstruction](CONTROL4.md) remains separate.

## Where the missing Supervisor belongs

The first 24-byte record and the Supervisor pages for the MAGIPLS experiment are newly constructed. The original [MAGIPLS listing](docs/magipls.txt) supplies the code between them. It begins at hexadecimal 40000 with a 16-byte header. Its first instruction is at 40010. The loader sets up scratchpad registers and clears core on either side of itself. It starts transfers in P3 and waits in P2. Channel completion brings it back to P3.

The listing locates the magnetic tape Supervisor at page 2 of cylinder 4. Both paths below reach the same logical page.

| After skipping the tape mark | Older format | Later format |
| --- | --- | --- |
| First read requests 26 bytes | Chapter header begins 00 1A 00 00 | Consumes the first ordinary block |
| Further blocks skipped | 26 | 25 |
| Supervisor blocks | 4,120 bytes | 4,096 bytes |
| Transfer | Read 24 header bytes, then overwrite them with the 4,096-byte payload | Read the payload directly |
| Observed channel interrupts | 32 | 31 |

The short probe matters. The [4/75 specification, byte count](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=72) allows the count to expire before the block ends. A short input block can set Incorrect Length. Truncating the last test page by 96 bytes leaves a residual of 96, saves the channel status in CSWS and stops in the listing’s P3 IDLE path.

### Identifying a candidate

Look for a volume label, IPL record, loader and tape mark. Start counting at the mark, since a copied tape may omit its label. A run of 4 KiB records alone is weak evidence. Check the following relationships together.

1. Load the first candidate payload at hexadecimal 3000. Interpret the first three words as big-endian offsets. The first word shifted right by 12 gives the count of **additional** pages the loader reads.
2. Add 3000 hex to all three offsets. The results supply P2 R11, R12 and R13. R14 and the entry PC take the R12 value. Check that the PC points to plausible System 4 code in the loaded region.
3. Check for the loader’s two translation tables at 1600 hex and the P2 control words 00F00003 and 00000900. Those addresses describe memory after loading, so they are useful when examining a dump.

The test header contains 1800, 40 and 1010 hex. A second page follows. The diagnostic at 3040 stores decimal 75 at 4010 and idles at 3048. These values are deliberate test inputs. **The magnetic tape Supervisor remains unidentified.** The loader establishes how to enter it. Its purpose after entry and any relationship to restoring EMAS 729 are open questions.

## What DUMPSRCE saves

[Download the bootable three-record image](docs/dump-ipl.tap). The [listing](docs/dumpsrce.txt) supplies the IPL record, 44-byte continuation and 2,896-byte program. The image starts at the IPL position, after any physical label and tape mark. [SIMH standard tape framing](https://simh.trailing-edge.com/docs/simh_magtape.pdf) is a modern container. The [tape adapter](src/tape.ts) decodes it in the test and browser.

The channel skips the program, writes the first two core pages, backspaces twice and reads the program in reverse into page 1. That sequence preserves the page about to be overwritten. Page 0 already contains the IPL records and channel address word. The program repairs its saved P3 R7 after using BALR to obtain a base register. It reads the storage keys, skips forward over the three records and writes successive pages from address 8192. The final record holds 136 scratchpad words followed by 2,048 key bytes.

| Observed in the emulator | 768 KiB | 1 MiB |
| --- | ---: | ---: |
| 4,096-byte core records | 192 | 256 |
| Trailer bytes | 2,592 | 2,592 |
| Weight 92 interrupts | 513 | 1 |
| Test Device instructions | 386 | 514 |

The listing always attempts 2,048 ISK operations. With 768 KiB, 512 probes fall outside the installed store. The final address interrupt comes from the NC instruction probing the next page. The loop checks R15 for weight 92. These counts follow the emulator’s handling of out-of-range ISK. We have no hardware trace to establish those counts on an Edinburgh machine. Only 1,536 key positions correspond to installed blocks on the smaller configuration.

The regression checks every byte of all saved core pages against an independent pattern, the saved R7, one marked storage key, the trailer length and the final tape position. Completed browser dumps contain a synthetic memory pattern. A dump has no demonstrated path to restarting interrupted jobs.

## Implementation boundaries

* [ASSS](docs/asss.txt) defines the optional immediate in switch 6, CCW layout in switch 10 and CNOP in switch 14. The assembler now resolves absolute EQU values separately from addresses relative to START and handles the hex literal and alignment used here.
* The experiment uses one drive, selector 210 hex. It places the selector in bytes 2–3 after loading the entry PC, as required by the two LH instructions. The [load specification](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=92) permits channel writes into low store during IPL. The switch deposit is an assumption for this tape path. The explicit description on page 94 concerns processor-instigated loading.
* Control values follow the two listings. The emulator handles read, reverse read, write, skip, chained data, chained commands, sense and the observed positioning controls. It uses a zero two-byte sense response. The channel performs a block synchronously and signals completion after a short instruction delay unless TDV takes the status first. This timing is local. Missing marks, unsupported operations and bad framing can stop the adapter directly.
* The complete sources are [MAGIPLS](docs/magipls.txt) and [DUMPSRCE](docs/dumpsrce.txt). The earlier [entry excerpt](docs/magipl-entry.uc) is still useful as an isolated check. Run `npm run build && node --test tape-tests.mjs` for the full listings or `npm test` for the whole project.

## Archive search and later systems

I searched the [ERCC07 account](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/), its nested directory, and the [separate assorted collection](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/) including ibmsup and vdout. Excluding generated HTML views there were 1,465 files (52,084,841 bytes) and 1,274 distinct byte streams. Searching Latin-1 and EBCDIC cp037 interpretations for tape Supervisor names, MAGIPL, DUMPSRCE and numeric LSP, SSP, SDV and TDV statements found only the two listings. This can miss binaries, alternate spellings and files in other accounts.

The [2002 correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) mentions a reel labelled MAC001 with TIPL and CHOPSUPE dated 11 March 1980 (line 18147). The later discussion explicitly mentions a 2900 boot tape (line 21257). Neither passage establishes a 4/75 Supervisor payload. A reference dump mentioned around line 14062 remains a separate lead.

### Following the routines backwards

| Evidence | What survives across versions |
| --- | --- |
| [22F](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/sup22s.txt), [23F](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/sup23s.txt), [24N](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/sup24ns.txt), [25J](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sup25jsrce_sup25js.txt) | In the later 2900 Supervisor, PAGETURN packs the active-memory table index and page index into P1. Activity 4 handles a disc read reply. DIROUT(3) disconnects a segment and DIROUT(4) disconnects a block. |
| [26C](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sup26csrce_sup26cs.txt), [28D](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sup28dsrce_sup28ds.txt), [29G archive](https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz) | PAGETURN activity 4 now zeros a new disc page. The 26C and 28D files mark DIROUT(4) unused. Even within the 2900 series the same activity number changes meaning. |
| [Director source archive](https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz), director/b01conn.imp, SCONNECT at line 1354 | SCONNECT can extend an existing segment or allocate blocks to a new one. Compare it with the [4/75 description by Rees](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf). The surviving code does not establish the binary interface used by Director 714. |

The strongest evidence of shared code concerns VOLUMS. In [Bill Laing’s account of 2 March 2002](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt), lines 10324–10334, he describes maintaining crash analysis and rewriting the archive process that was also used on the 2900. The [later source](https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz) records a 14 March 1980 change in volumes/vols20r.imp, lines 233–235. At lines 3116 and 3133–34 the restore code recognises a 4/75 header and discards incompatible permissions. This gives a concrete way to recognise an archived file. A user archive, a crash dump and a Supervisor load tape have different layouts.
