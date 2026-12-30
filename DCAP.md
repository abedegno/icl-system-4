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

### Run a queued job

After **Run DEMULT**, choose **Queue .PP** or **Queue .BPP**. Save the
disc at this point if you want to stop between jobs. To resume, open it
and enter `QUIT`. **Process queued job** produces the punch rows. Select
**Start WWM-600** and **Read next record**. The first wire should begin
at E. With the circuit edit above it should begin at D.

The direct diagram before submission is a preview. During queuing the
diagram disappears. After processing, the reader gets its instructions
from the simulated strip. The original file serves as a check. If the
two differ, the page withholds the diagram. **Punched bytes** downloads
the eight tracks. **Hole pattern** downloads a modern text representation,
one row per line with `o` for a hole and `.` for unpunched paper. Column
four carries the feed hole. The newline between rows is outside the tape.

| Stage | What runs |
| --- | --- |
| Circuit assignment | Original DCAPA and board routines on the emulated 4/75 |
| Submission | After DCAP logs off, the browser starts another session and types `QUEUEPP(TAPE,.PP)` or `QUEUEPP(TAPE,.BPP)`, then `QUIT` |
| Queue | New IMP code connects TAPE through the reconstructed Director and snapshots it into PPJOB on the guest disc |
| Service | Another login runs `DEMONPP` and `QUIT`. IMP reads PPJOB and writes PPROWS in the selected mode |
| Punch and transport | Browser code converts PPROWS to nine physical hole positions per row. It assumes error-free transfer across the missing controller link |
| Reader | Browser code checks feed holes, verifies and removes .PP parity or retains all .BPP bits, then interprets the resulting DCAP records |

[The two IMP commands](archive/dcap/punch.imp) reconstruct a small part of
the documented DEMONS role. The names, files and queue format are local
choices. Both commands run as GUEST2 in the trial library. There is one
job per fresh disc and no background system process, user arbitration,
historical job envelope or emulated PDP-11 transport. The first payload
byte of PPJOB is a private mode tag (1 or 2). It never goes to the punch.
The catalogue retains the source file and snapshot. Edinburgh’s
[SEND command](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=52)
gave up the original file. We have no evidence that its destructive
behaviour was part of the DCAP operator’s procedure.

Run `npm run verify:dcap-punch` after installation. The [trial](archive/dcap/punch-test.mjs)
boots again between submission and service, checks both sets of 871
bytes against the reference, and tests detection of lost feed and parity
holes. The browser test also saves and reopens a pending job and runs
the edited design through the binary path.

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

## The ERCC wire-wrapping machine

[DCAPDOC][manual], under *The Wire-wrap Facility*, names the ERCC
**WWM-600**. A [photograph and product report in Electronics,
28 August 1972](https://www.worldradiohistory.com/Archive-Electronics/70s/72/Electronics-1972-08-26.pdf#page=110)
identify Standard Logic Inc. of Santa Ana, California. The board stayed
fixed. Belt-driven motors moved a pointer, the machine indicated a wire
length and an operator used a hand-held wrapping gun. This describes the
model. The photograph does not establish the precise Edinburgh installation.

After **Run DEMULT**, choose **Start WWM-600** and **Read next record**.
The pointer starts at zero. The first move is to E at (0, 200).
Select a two-inch wire and confirm the first wrap. The next movement
adds (220, −150), placing the pointer at A1 pin 1 at (220, 50).
Confirming the second wrap completes the wire. Rewind starts the exercise
again with an empty board. The cross, confirmation buttons, readout and
rewind behaviour are simulation aids. No automatic wrapping is assumed.

The [reader](archive/dcap/decode.mjs) needs only the bytes DCAP writes.
The browser separately uses the listing to check the board, name the
contacts and annotate the wrap layers. The T separator appears after
both positions regardless of wrap layer. The reader interprets only
the sequences emitted by [DCAPAS][dcap].

| Tape record | Interpretation in this reconstruction |
| --- | --- |
| S, M69, T | Start at X Y ZERO |
| N followed by a wire number, M selector and X/Y changes | Indicate the first post and wire length |
| M68 with X/Y changes | Indicate the other end of that wire |
| N0000M69 with X/Y changes | Return to zero after 25 complete wires |
| R | End, with no extra move inferred |

The IMP routine WRITE2 encodes selectors 0 through 38 as octal 00
through 46. M59 signals an exception for longer wires. It supplies no
exact length. The view flags SONALERT and refers the operator to the
listing. The 25-wire return and M59 tests use [synthetic records](archive/dcap/wwm-test.mjs).
The 21-wire example has only the initial zero and no alerts.

An independent contemporary simulator provides a useful cross-check.
[JPL Technical Memorandum 33-738, section V, pp. 12–13](https://ntrs.nasa.gov/api/citations/19750025324/downloads/19750025324.pdf#page=16)
covers Standard Logic models 300 and 600. It identifies M69, M59 and R
and describes an IMLAC display. It refers to absolute positions and a
25-cycle interval. Edinburgh explicitly subtracts the previous position
and increments XYCHECK after the second post. Treating the second move
as absolute would place the pointer below the board. Edinburgh’s writer
therefore governs this implementation.

JPL cites an undated Standard Logic *WWM Manual*. I have not located a
copy. The physical tape encoding and parity, controls, motor timing,
pointer trajectory and gun operation remain unverified. This simulation
starts from the guest file before any physical tape punch.

### Cabinet and reader evidence

The [1972 photograph](https://www.worldradiohistory.com/Archive-Electronics/70s/72/Electronics-1972-08-26.pdf#page=110)
on printed page 108 shows the pointer table between a rack and a
two-reel cabinet. The text identifies a reader built by Standard Logic
and mentions jog controls. An [OK Machine & Tool advert in Informatica
1/1979](https://ideltaclub.com/wp-content/uploads/2024/02/Informatica_10-6-PB.pdf#page=100)
shows a second WWM-600 with the rack above the cabinet. The photographs
agree on a dark upper window and two reels below a central assembly.
Neither resolves the legends or establishes the layout at Edinburgh.
The advert assigns an 18-character display to the WWM-380. There is
no basis here for fitting it to the 600. The browser leaves the window
blank and places its own readout alongside the schematic.

The [byte reader](archive/dcap/decode.mjs) consumes the original guest
bytes in order. **Start WWM-600** reads through the first eight bytes
(`S`, CR, `M69`, CR, `T`, CR). Choose **Read one byte** to see the
`N` at byte 9. **Finish reading block** continues through byte 31 and
moves the pointer to E. The next stop is byte 49. An operator can
confirm either wrap and step into the next block one byte at a time.
The last carriage return is byte 871.

The program treats the CR following T as the point to commit a movement.
DCAP's record structure suggests this boundary. The electrical timing
remains unknown. The bit readout shows the file byte. The comparison below shows possible hole patterns. The actual punch
selection, feed direction, reel speed and switch functions remain unknown.
JPL describes ASCII and EIA input for its simulator. The [Harry Diamond
Laboratories instructions](https://archive.org/details/DTIC_ADA075161)
in Appendix E describe a Remex reader. Neither identifies Edinburgh’s
punch or justifies adding those controls. A promising lead for the
manufacturer’s manual is [JPL Archives](https://www.jpl.nasa.gov/who-we-are/slice-of-history/)
using reference 4 of Technical Memorandum 33-738.

### From the 4/75 to the paper tape punch

The January 1978 *EMAS User’s Guide* update gives us the route and the
punch modes. [Figure 7, printed p. 8](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide_Update_1.pdf#page=4)
shows paper tape I/O on the **Local Slow Devices Processor**, connected
to the PDP-11/45 Network Control Processor serving the two 4/75s.
[Chapter 4](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide_Update_1.pdf#page=9)
assigns file I/O to DEMONS. The diagram names the network processor.
It gives no manufacturer or model for the punch, and does not show
which device handled any particular DCAP job.

[The device table and punch notes, printed pp. 19–20](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide_Update_1.pdf#page=11)
distinguish two routes.

| Device | Accepted files | Behaviour |
| --- | --- | --- |
| .PP | Character or data | Add even parity on track 8. Values above 127 become SUB before parity. |
| .BPP | Data, F80 listed | Preserve all eight bits. |

[DCAPAS][dcap] writes bytes by direct array assignment and sets the file
end. It never selects either punch. The DEMULT payload has 871 bytes,
including 88 carriage returns and no line feeds or high bits. No framing
into 80-byte records is evident. The table places F80 against .BPP,
yet the following page also requires 80-byte records in its example
using DEFINE with .PP. DCAP creates its tape file directly
through OUTFILE, outside that DEFINE example. File length alone cannot
distinguish the two modes. I have found no submission command or original
punched specimen that fixes the choice.

In the terminal, run DEMULT, start the WWM-600 and open **Compare EMAS
punch modes**. The slider inspects the whole guest payload without
advancing the reader. Both views are conditional reconstructions. Neither
adds a leader, label, record padding or trailer to the guest file.

| First eight rows | S | CR | M | 6 | 9 | CR | T | CR |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Guest / .BPP (hex) | 53 | 0D | 4D | 36 | 39 | 0D | 54 | 0D |
| .PP (hex) | 53 | 8D | 4D | 36 | 39 | 8D | D4 | 8D |

On .PP, exactly 300 of the 871 rows gain a track 8 hole. On both strips
the separate feed hole occurs once per row and is excluded from parity.
For example CR punches tracks 1, 3 and 4. The normal punch adds track 8
to make four code holes. Both versions also have the smaller feed hole.

The view uses [ECMA-10, second edition, §3.3](https://www.ecma-international.org/wp-content/uploads/ECMA-10_2nd_edition_july_1970.pdf)
and [ISO 1154:1975, §3](https://cdn.standards.iteh.ai/samples/5722/b82cf4ee8c074600a75e1e3c2075c842/ISO-1154-1975.pdf#page=3)
as period interchange conventions. From the reference edge the tracks
are 1, 2, 3, feed, 4, 5, 6, 7, 8. Track 1 carries the least significant
bit. The model uses 25.4 mm tape, 2.54 mm pitch, 1.83 mm code holes and
1.17 mm feed holes centred 9.96 mm from the reference edge. The display
orientation is a viewing choice. No Edinburgh tape has been measured.

**Later evidence.** All 128 seven-bit values agree with the parity
table in the [2900 subsystem’s CONVERTPAPERTAPE](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp).
That routine masks the high bit and adjusts some line endings. Neither
detail changes this example. The [2900 spooler](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/spooler/sp.imp)
has PP HEADER and PP TRAILER routines. They generate alternating FF/00
rows, runout and a human-readable punched job label before the data,
then 200 zero rows after it. These are leads for tracing the 4/75
service. We have no evidence for imposing that envelope on the WWM-600.

### What survives of the slow-device station

[ERCM09’s Edinburgh TCP inventory](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/edintcps.txt)
lists **SDVS** with 32K store, a DUP-11 synchronous interface, loading
and connection at Node 6, and devices LP, PR, PP, MP and CS. The
interactive line count is blank. This is a candidate for a dedicated
slow-device station. SCRI also has a punch and reader, together with
a graph plotter and eight lines. The [configuration list](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/config.txt)
includes SCRI on node 6 but gives no corresponding SDVS entry. Neither
inventory fixes the system in January 1978. A DUP-11 is the link
interface. It cannot identify the processor model or the punch.

The [RCO-RJE change proposal](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/ercm09/emas-2900/rjeprops.txt)
says the ISO path supplied parity and inserted CR before LF. It
proposes splitting punch facilities 6 and 23. The [March 1983 RJE
server](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/fep/rjes10s.imp)
maps PP to facility 6 and counts its output. Neither supplies a 1978
station driver. DCAP writes CR without LF, so the extra rule would
never fire in DEMULT. The [spooler inventory](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/spooler/readme.txt)
identifies [CONF60](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/spooler/conf60.txt)
as Kent’s configuration. We cannot attribute its PPA0 stream on TCPA to
Edinburgh. I found no matching 4/75 DEMONS source, SDVS load image or
Edinburgh equipment record naming the punch in these collections.

### Manufacturer and simulator leads

[Electronics Today International, February 1983](https://www.worldradiohistory.com/UK/Electronics-Today-UK/80s/Electronics-Today-1983-02.pdf#page=13)
reports the British name change from OK Machine & Tool to OK Industries
(UK). [Jonard’s catalogue](https://jonard.com/sites/default/files/2019-11/JonardCat_120%20%28for%20email%29.pdf#page=72)
records the February 2003 acquisition of OK Industries and describes its
wire-wrapping line. These are leads for service literature. The advert
alone does not establish a transfer of Standard Logic’s engineering
records to OK or Jonard.

[JPL memorandum 33-739, pp. 1–2](https://ntrs.nasa.gov/api/citations/19750024391/downloads/19750024391.pdf#page=7)
identifies the shop machine as a Standard 300. Its companion IMLAC tape
editing system used a Digitronics reader and a Facit 4070 punch for EIA
tapes. These details belong to JPL. They do not identify Edinburgh’s
hardware or the WWM-600’s built-in reader. The [Imlac software collection](https://github.com/larsbrinkhoff/imlac-software)
had 278 tree entries in the inventory checked. No WWM or JPL directory
or file name emerged, and the Purdue block punch files do not establish
a JPL connection. I have not located an executable or listing of WWM.
The original simulator report remains the primary comparison.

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
