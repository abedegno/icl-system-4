# Edinburgh’s PDP-16 design aid

The [Computer Science IV group guide][guide] tells a user to type
`APPENDLIB (CSDEPT.PDP16LIB)`. We can now do that on a separate late EMAS-A
trial disc. The reconstructed Director has two accounts. CSDEPT owns the
objects and index. GUEST2 runs the design tools through Graham Toal’s
command interpreter and its reconstructed command search.

A. Anderson, M. A. C. Currie, L. F. Marshall, P. S. Robertson and B. C. Wilkie
wrote the 1974 guide. The surviving set has a later catalogue date.
The original library binary and the local object names remain unknown.

## What survived

The [ARCH4/75 inventory](arch475.tsv) lists ten extracts under
`CSDEPT.PDP16PD` on 22 June 1977. The audit verifies each SHA-256 value.

| Member | Purpose and result |
| --- | --- |
| ARTHMANS, APPENDIX | Guide, example, listings and language definitions. |
| ARTHPS, SIMPS | Phrase structures for the design language and simulator commands. The trial uses tables already in the programs. |
| ARTHUR | Version 4.1 compiles the design into a guest file. |
| WOMBLE | Version 3.1 derives module and pin connections. |
| GRAPH16S | FLO 2.0 draws a flowchart from WOMBLE output. |
| PDPDUMPS | PDPDUMP prints the object contents, beginning with the ARTH signature. |
| REDUCES | REDUCE compiles and appears in the index. Its SET STREAMS dependency remains unresolved. |
| MYNEWSAM | SAM 4.1 runs with one experimental declaration change. |

The [24 April 1975 ARTHUR extract][old] starts with a list of eight names.
Splitting at the lines of fifteen at signs recovers eight nonempty sections.
NEWSIMS (SAM 3.8) matches the separate May extract byte for byte. GRAPH16S
has an extra initial newline and two additional lines parsing the input
and output names.

**WOMBLES is the fourth section.** Its 41,098 bytes contain WOMBLE 2.0
and one embedded NUL. The separate 6 May catalogue record allows 41,074
bytes after the header. We still lack an exact match for that record.
The older sources are comparison material only.

## Run in the browser

[Open the PDP-16 terminal](https://abedegno.github.io/icl-system-4/pdp16.html).
Choose FF1 and select **Run example**, or type the commands below. The
browser boots the installed disc as GUEST2. The guided sequence sends
one line at a time, checking the interpreter, SAM and GPI prompts before
continuing. All program output comes from the emulated 4/75.

After QUIT, select WIRE, CHART or DUMP from the terminal menu. This
viewer is a modern convenience. It reads the completed text files through
the Director before closing the session. **Save disc** downloads the
resulting pack. Reopen it with **Open disc** and try `LIST(WIRE)`.
**Restart** boots the clean pack for a new simulation.

The separate [LAYOUT trial](LAYOUT.md) prints the guide and runs REDUCE with a reconstructed SET STREAMS. The browser disc retains its earlier command set.

## Reproduce locally

From a checkout with the generated emulator files in docs, use Node and curl.

```sh
node archive/pdp16/audit.mjs --fetch
npm run build:pdp16
npm run verify:pdp16
```

The first command downloads missing extracts into the existing archive cache.
The build writes `build/toal78/pdp16/installed.disc`. The verification boots
a fresh copy and writes `result.disc`. The browser bundles only the initial installed pack, without results.
Run `node pdp16-browser.mjs` to package that disc, or use
`npm run build:pdp16-browser` for a complete rebuild from cached sources.
The optional `npm run verify:pdp16-browser` check uses playwright-core and
Chrome to run both branches and reopen the downloaded disc.

The separate IMP 9/18 emulator harness compiles the six program decks with
options 0x810000. The resident compiler faulted on ARTHUR during development.
The guest object writer packs the results. The formatter places PO0 through
PO5 in CSDEPT only. The guest builds the index with USERLIB(PDP16LIB),
INSERTFILE for each object, LIBANAL and PERMITLIB(PDP16LIB). After a cold
restart GUEST2 enters these commands.

```text
APPENDLIB (CSDEPT.PDP16LIB)
ARTHUR(APENDIX2/OBJECT,.TT)
WOMBLE(OBJECT/WIRE)
FLO(WIRE/CHART)
PDPDUMP(OBJECT/DUMP)
SAM(OBJECT)
%BREAK 11,2A
%GO
%SET FF1
%CONTINUE
3,
%ENDOFSIM
QUIT
```

The verifier runs SAM twice, omitting %SET FF1 on the first pass.
SAM reads hexadecimal breakpoint numbers, so 11 and 2A refer to source
lines 17 and 42. The comma terminates the number at the GPI prompt.
The simulator strips the line ending when filling its device buffer.

## Comparing the results

* ARTHUR reproduces all 45 numbered lines in [Appendix 2][appendix],
  the warning about inserting %NOP at line 36, the module totals and 24
  compiled statements. The comparison ignores horizontal spacing and
  substitutes the version label 4.1 for 4.0. The input was transcribed
  from this listing, so the source echo is not an independent test.
* WOMBLE 3.0 printed 33 numbered rows. Version 3.1 prints 37. Both
  include the marker **** at row 26. Row 19 loses 4CM2 and row 24
  loses 4CL2 and 5CL1. Four new *LO* connections to 4CE2, 4CD2,
  4CS1 and 5CE2 precede the final four rows. The [3.1 source][womble]
  adds low connections in its flag allocation loop. The verifier checks
  every row. The reason for the earlier pin omissions remains open.
* Both *HI* connections are visible in WIRE. FLO identifies 1BV1 as
  LSI and 1AV1 as RSI. In [SAM][sam], EVOKEOP(5) shifts left and
  includes SHIFTIN(0). With the high input, each step takes x to 2x+1.
  Starting at 3, the FF1 branch produces 7, 15, 31 and 63 (hex 3F).
  The other branch subtracts one before and after two shifts, giving
  2, 5, 11 and 10 (hex A). These are predictions checked against the
  simulator and wiring, without an independent Edinburgh execution log.

## Reconstruction boundaries

IMP 9/18 rejects the DATA BUS alias in NEWSIMS at line 500 and MYNEWSAM
at line 525 with fault 29. The build checks both failures, then changes
%CONSTSTRING to %OWNSTRING for that one declaration in memory in MYNEWSAM.
The cached sources remain intact. We have no evidence that Edinburgh made
this change. The other five program decks compile unchanged.

The [trial adapter](archive/pdp16/adapt.mjs) omits LINK and MODIFY from the
replacement BASEFILE to fit the segment. It adds command cleanup to the
reconstructed LOADCO tail, maps the high stream numbers onto a limited
set of slots and supplies [guest services](archive/pdp16/services.imp).
CONNECT stages a private input copy and OUTFILE supports one pending
64 KiB output. CLEARUSE writes it through the Director. TESTINT calls
Director 220. These restrictions preclude general use as a replacement
subsystem. The 1969 and EMAS 729 reconstructions are unchanged.

[guide]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/pdp16pd_arthmans.txt
[old]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/arthur.txt
[appendix]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/pdp16pd_appendix.txt
[womble]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/pdp16pd_womble.txt
[sam]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/pdp16pd_mynewsam.txt
