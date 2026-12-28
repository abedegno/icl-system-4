# Recovering the January 1980 EMAS 2900 base object

The [Edinburgh tape][boot] preserves enough of subsystem 1.11 to
identify 195 exported procedures and inspect 122 machine-code entry
sequences. The surviving [TOTAL0115S][src] is a later source file.
It agrees with the earlier object in detail, including the inline
instructions in four routines. It also has different commands.

**The object is incomplete.** I could place 32 of 58 partition pages
that intersect the object. Clipping the pages at the member start and
the end of its recorded history leaves 127,529 bytes in eight runs.
The 26 gaps account for 106,496 bytes. The history terminator gives
a working end for extraction. The first word of the member is
inconsistent with a file length, so the original length and any
trailing padding are uncertain.

## Reproduce

Save the unmodified [boottape.bin][bin] and [total0115s.imp][src] in
the working directory and choose a new output directory.

```sh
python3 verify-ercc06.py boottape.bin --extract total0115s.imp BASEOBJECT-1980
```

The [verifier](verify-ercc06.py) checks the [partition and link
history](ERCC06.md). The [extractor](recover_baseobject.py) checks
the source digest and compares its contents with the image. Both
inputs are available in the [two-file tape distribution][boot].
The output comprises

* Eight `BASEOBJECT-xxxxx.part` files. The suffix is the hexadecimal
  byte offset from the start of BASEOBJECT. Concatenation would
  destroy the offsets. No gaps have been filled.
* The 32 original 4 KiB evidence pages. The first and last include
  bytes outside the member.
* `manifest.json` with hashes, page placements, gaps and evidence.
  Page offsets are relative to the **partition**. Subtract 0x20 to
  obtain offsets within BASEOBJECT.
* `entries.tsv` with all 195 descriptors and the comparisons.
  `code_verified` means the entry prologue and diagnostic reference
  matched. It says nothing about the completeness of the body.
* `inline.tsv` with the 31 inline statements, addresses, original bytes
  and decoded mnemonics. Both tables use hexadecimal for addresses
  and decimal for line numbers.

## How the pages fit together

The [2002 recovery correspondence][readme] describes the second tape
file as a possible memory image. The physical pages in this capture
are interleaved. The offsets below refer to the partition unless
described as tape positions.

1. The object file map puts code at 0x40, the static table at
   0x2d3e8 and the global area at 0x32948. The three global pages
   supply all 195 procedure descriptors. The last page has only
   three exported entries. An additional check for five adjacent
   references into the global area rejects a second candidate.
2. At each candidate entry, the module adjustment in INCA brings the
   descriptor address back to global offset 0x38. ITOS is already
   there. LDB supplies the diagnostic displacement. STD, STLN and
   LSS provide further checks. The 122 matching prologues occupy
   17 pages. The diagnostic name and source line agree in all 122
   cases, allowing ZACCEPT and ZCPUTIME for their external names.
   [TOTAL0115S lines 10522–10551][src] describe the diagnostic format.
3. The code contains 349 candidate PC-relative LDRL references
   converging on 0x22f88 across 19 pages, including all 17 above.
   This places two further pages at 0x19000 and 0x22000. The latter
   contains the constant 0x18000001. These are inferred placements.
   Scanning halfwords can also encounter data.
4. Six PC-relative loads in the inline routines independently point
   to two literals on page 0x24000. The intervening page completes
   two counted strings across its boundaries. The distinctive spelling
   `WORD ALLIGN IT!` also occurs at source line 12971.
5. The static table contains the counted version at 0x2d42c and the
   opcode table at 0x32000. The version reads SS 1.11. The remaining
   linkage and history pages follow from [the original offsets](ERCC06.md).

One particularly useful test for another image is the missing page at
0x38000. Tape offset 0x180ff8 contains a length of eight followed by
the seven letters DCONNEC. The expected DCONNECT reference would
continue with T, consistent with TOTAL0115S line 196. **No 4096-byte
block in this image starts with T.** This rules out an intact,
page-aligned continuation under that reading. The other gaps include
pages for which the evidence is insufficient to select an origin.

## What the machine code tells us

| Entry | Partition PC | 1.11 diagnostic line | 1.15 file line | Evidence |
|---|---:|---:|---:|---|
| S#MOVE | 002e8 | 475 | 596 | Prologue and inline sequence |
| S#SIGNAL | 00452 | 540 | 671 | Prologue and switch layout |
| S#IOCP | 03ed2 | 1827 | 2110 | Prologue |
| S#BCI | 06678 | 2783 | 3161 | Prologue |
| S#LOAD | 188f6 | 7485 | 8432 | Prologue, nested LOADENTRY and literal |
| S#NDIAG | 1d040 | 9191 | 10366 | Descriptor and diagnostic name only |
| S#INDIAG | 1d558 | 9381 | 10552 | Descriptor and diagnostic name only |

**MOVE, FILL, ITOE and ETOI.** All 128 counted five-character mnemonic
slots agree byte for byte with the OPS array encoded from lines
12434–12449. Using this table to decode the earlier instructions gives
the same 31 mnemonics in order as the inline source. All four JATs
branch to their respective exits. Four LDTBs reference 0x18000000 at
0x2452c. Both LUHs reference 0x18000100 at 0x24598. These checks
cover selected operands. No compiler output was regenerated.

**SIGNAL.** Eleven words at 0x46c fit the source switch from −1 to 9.
The slots for −1, 0 and 9 agree, the slots for 7 and 8 share a negative
value, and 0 through 6 have distinct values. The layout supports the
earlier recovery interface. It does not establish identical handlers.

**LOAD.** Its prologue points to 0x2f8b0. The nested LOADENTRY at
0x18924 points to 0x2f890, whose enclosing displacement is 0x2488,
the displacement in LOAD's own prologue. The load at 0x1890c references
0x18000020, consistent with the counted string of maximum length 31.
The nested declaration is at line 8438 in version 1.15.

**Release differences.** Of 195 exports, 189 have plausible names in
the diagnostic table. For the 67 without verified prologues, these
associations rely on unique names, including Z-prefixed command names.
188 match a system or external declaration in TOTAL0115S. The six
remaining editor names are EDIT, LOOK, RECALL, ECCE, SHOW and RECAP.
The link history includes two separate editor objects.

QUIT has a diagnostic record between ZSTOP and SUGGESTION at line
6304 in 1.11. The 1.15 source goes directly from ZSTOP to SUGGESTION
and still handles QUIT in the hash-command switch. Conversely the
1.15 external declarations DONATEFUNDS and FUNDS have no matching
export or diagnostic name in the recovered lists. Export differences
alone cannot establish when a feature was introduced or withdrawn.

This is evidence for the 2900 subsystem. No recovered bytes have
been installed in the System 4 emulator or used to complete MDIAG.

[boot]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/
[readme]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/README
[bin]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/boottape.bin
[src]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp
