# Wiring the two-bit demultiplexer on EMAS-A

The guest ran DCAP version A, dated 14 May 1979, on the circuit in
[David’s Circuit Assignment Program][manual]. It reported **0 warnings**.
The printed schedule and the 871-byte paper tape describe the same
21 signal wires across 12 nets and 33 contacts. The listing separately
identifies ground on pin 7 and VCC on pin 14 of each occupied package.

The [catalogue](arch475.tsv) dates DCAPDOC to 6 June 1977 and DCAPAS to
9 June 1979. The manual ends just as it introduces the example output.
No reference tape or complete contemporary listing was available for comparison.
This is a new run of the surviving program on a reconstructed late EMAS-A
subsystem. It is separate from EMAS 729 and the 1969 work.

[Inspect the tape](https://abedegno.github.io/icl-system-4/dcap.html) ·
[Download the results](https://abedegno.github.io/icl-system-4/dcap/ECSC04-results.zip)

## [Run DCAP in the browser](https://abedegno.github.io/icl-system-4/dcap-terminal.html)

Choose **Run DEMULT** or enter the three commands below. The browser boots
a copy of the installed disc with no output files. After %STOP ends the
session, the [worker](archive/dcap/worker.mjs) reads LISTING and TAPE
through the guest Director. **Save disc** keeps the files. Reopen that
disc and enter `QUIT` to view them again.

The [diagram](archive/dcap/decode.mjs) is a modern view of the wire-wrap
machine instructions. It accumulates the tape movements in steps of
1/200 inch and checks both endpoints and the length code against each
numbered listing entry. The listing supplies net numbers and wrap layers.
**Next wire** follows tape order. Straight lines show the two posts,
without attempting to reconstruct the path of the physical wire.
The decoder covers the manual’s board geometry. A disagreement leaves
the raw outputs available for inspection.

Try **Edit circuit**, change `A(5)<-A0` to `A(4)<-A0` and choose
**Run edited circuit**. On a fresh disc the terminal enters the source
through `NEW(CIRCUIT)` and runs `DCAPA(CIRCUIT,LISTING,DATA,TAPE)`.
The first wire starts at contact D instead of E, moving 50 steps down.

After installing the guest below, use `npm run build:dcap-browser` to
package the terminal. With Chrome and playwright-core available,
`npm run verify:dcap-browser` checks the manual example against the
recorded tape, the changed circuit and a saved disc. After running all
trials, regenerate the separate recorded page and downloads with
`python3 archive/dcap/package.py --pages`.

## Running the guest

From the repository root, with the checked-in emulator and Node 22, run

```sh
node archive/dcap/compile.mjs --fetch
node archive/dcap/rebuild.mjs
node archive/dcap/install.mjs
npm run verify:dcap
npm run terminal:dcap
```

For a repeat build with the sources already cached, use `npm run build:dcap`.
Each session starts with a fresh copy of the installed disc. The terminal
logs in as GUEST2, appends ECSC04.DESIGN and requests five minutes of guest
CPU time. At the command prompt enter

```text
DCAPA(DEMULT,LISTING,DATA,TAPE)
```

DCAP finishes with %STOP, which also ends this trial login. The guest
commits its files before the test reads them. A [cold login](archive/dcap/cold.mjs)
compares all three files after restarting from demo.disc.

The results are in `build/toal78/dcap/`.

| File | Contents |
| --- | --- |
| DEMULT and BOARD | The circuit and geometry routines extracted from the manual |
| LISTING | Guest printer output including the power, wire-length and wrap-count lists |
| DATA and TAPE | Full guest extents with their headers |
| demult2.tap | The bytes between the data offset and file end, preserving carriage returns |
| wires.csv | Listing directions and tape endpoints, in machine order |
| wiring.html | Modern interactive inspection view of the signal posts |

## Checking the tape

The first instruction pair moves to edge contact E, then to pin 1
on the HEXINV at row A, column 1. The two-inch wire is a bottom wrap.
The actual record separator is carriage return.

```text
S
M69
T
N0001M02X+0000Y+0200
T
M68X+0220Y-0150
T
```

The [decoder](archive/dcap/check.mjs) accumulates signed changes in
units of 1/200 inch. For the lengths in this example, the two digits
after M in a numbered record encode the length in half-inches minus
two, in octal. The check compares each length with the listing and
the distance calculation in [DCAPAS][dcap]. It also reconstructs
each connected group and compares it with the manual’s pin assignments.
The tape and printed schedule use different wire orders.
For instance, DCAP issues bottom wraps 8 and 10 before top wrap 9.

The board is viewed from the posts, with its origin at bottom left.
The inspection view uses straight lines between endpoints. It does
not model the shape of the installed wire. No physical machine was tested.

## What ran where

The host verifies archive hashes, extracts both examples without source
edits, drives IMP 9/18 with OPT and prepares a trial disc. The guest
packs objects, links the replacement BASEFILE and constructs a library
using USERLIB, INSERTFILE and PERMITLIB. The library name DESIGN is local.
The command interpreter loads DCAPA. Its dynamic calls resolve POSITION
and DISTANCE from a separately compiled object. The original code
calculates the routes and emits the tape.

* The [trial subsystem](archive/dcap/rebuild.mjs) moves loaded commands
  onto the existing private SS#STK at an 8 KiB offset. The earlier small
  invocation frame ran into a protected Director page when DCAP allocated
  three arrays of 2,048 integers. Page protection stays enabled.
* The guest accommodates three simultaneous OUTFILE allocations in private
  segments and copies them through the Director on normal termination.
  The 16-byte header, staging arrangement, numeric print routine and
  interpretation of the DEFINE size suffix are local. The size suffix
  does not enlarge the one-segment catalogue files.
* The guest loader maps I#SQRT to ISQRT in the [portable mathematics
  extraction](LATE-EMAS.md#where-the-mathematics-comes-from). The original
  4/75 library remains missing. The CPU now executes AER and SER using
  the same short arithmetic as AE and SE. Both mnemonics occur in
  [ASSS](docs/asss.txt#L79).

## The other ECSC04 applications

Use `npm run verify:ecsc04` after building the disc. The two commands
also work from separate fresh terminal sessions.

```text
ASSEMBLE(IMCS,RAM,MICLIST)
LAY(DOCTEST/DOC,SRCOUT)
```

[IMCASSS][imcas] assembled [IMCS][imcs], headed Model 70, 2 November
1971, with zero faults. The source credits JJ modifications. The guest
splits the long printer output at a newline across MICLIST and MICLIST2.
The [check](archive/dcap/micro.mjs) compares all 1,338 listed control
words and 256 dispatch entries with RAM. The exported model70.bin
contains the entire 2,048-word control area including gaps and the
256-word dispatch area, big-endian. IMCASSS never updates the logical
end pointer, so extraction uses its array declarations. This verifies
assembly and storage only. We have neither executed the microcode nor
matched it to a physical control store.

[LAYCOM][laycom] defines three streams and calls RUN on MYLAYY, the
object from [LAY][lay]. It formatted DCAPDOC into 33 content pages
and produced the accompanying source listing. The catalogue dates
both formatter files to 15 December 1976. This trial makes no claim
about which formatter originally printed the manual.

## ALGOL and IMP

```sh
node archive/dcap/algol.mjs --fetch
node archive/dcap/tables.mjs
node archive/dcap/review.mjs --fetch
```

For cached sources use `npm run verify:algol` and `npm run verify:imptests`.
The ALGOL trial has its own disc and maps streams 49–51 onto three
available slots and 99 onto the console. [PSPROG2S][ps] reported no
errors for any of the six [ERCC07 grammars][ercc]. Every generated table
agrees with its copy in the report. The trial DATE field is blank.

| Grammar | SYMBOL entries | SS | First difference from JALG01S |
| --- | ---: | ---: | ---: |
| S4ALGPS | 982 | 2146 | 1310 |
| ALGOLPS5 | 967 | 2174 | 1327 |
| ALGOLPS6 | 967 | 2174 | 1327 |
| ALGOLPS7 | 979 | 2185 | 1313 |
| ALGOLPS8 | 980 | 2186 | 1313 |
| ALGOLPS9 | 1005 | 2211 | 1313 |
| JALG01S embedded table | 971 | 2178 | — |

[JALG01S][jalg] names JALGPS01 and PSPROG2S and dates its table
30 December 1977. Its later changes explicitly discuss the 2960.
[MAKEAL60][make] edits NRALG08S and selects VMEB. All 33 ALGOLBM
members contain an ALGOL job step. A 4/75 code generator and runtime
have yet to be identified, so those benchmarks remain unexecuted.

Of the 14 [ERCS07 IMPTESTS][tests] files, ten compiled unchanged.
RECMAP1 and RECMAP2 first report fault 84, CNSTIARR reports 22 and
ALGIMP3 reports 29 when a constant string is passed by name. This
last result is relevant to SAM’s DATA BUS declaration. The expected
outcomes of the original tests are unknown. In the larger guest terminal,
CYCLE, LENCHAR and PARMTEST ran. RTSPECP1 passed a separately compiled
routine from RTSPECP3 through a routine parameter and printed 19.

## What the architecture chapters establish

The [ECSC04 collection][account] includes ZERO through FOUR, APP,
FIGS and BIB. [Chapter 2][two], lines 727–745, describes a Director
process per user process and the aim of hiding the file dictionary.
It cites WH74 and RE75. [BIB][bib] lists WH73 and [Rees’s 1975 paper][rees].
The year discrepancy is unresolved. The chapter discusses alternative
protection schemes, and the scheduling appendix belongs to that design.
It would be unsafe to import the appendix as Edinburgh’s scheduler.

The [subsystem evidence](IMPI-PROCESS.md#evidence-and-limits) places
Director in the user’s virtual memory. The two accounts describe
different aspects of isolation. Neither establishes a separate address
space or a new process per command. The present emulator protects
Director pages and mediates file access, but the precise scheduling
boundary remains uncertain. No change was made to EMAS 729.

[manual]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/dcapdoc.txt
[dcap]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/dcapas.txt
[imcas]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/imcasss.txt
[imcs]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/imcs.txt
[lay]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/lay.txt
[laycom]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/laycom.txt
[ps]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/impalgs_psprog2s.txt
[ercc]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/
[jalg]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/jalg01s.txt
[make]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/impalgs_makeal60.txt
[tests]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercs07/emas-2900/
[account]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/
[two]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/two.txt
[bib]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/bib.txt
[rees]: https://doi.org/10.1093/comjnl/18.2.122
