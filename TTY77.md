# The ECSC03 terminal routines

On a fresh [Director disc](docs/toal-disc.html) log in as GUEST1. Type
`ECHO(` and press Enter. Graham’s interpreter asks for `Param:`. Type
`TEST)` and the command should print `[TEST]`. Try `.PROMPT(READY)`
to change the next command prompt.

This trial joins three surviving pieces of Edinburgh software. Graham
Toal’s [photographed BCIS](archive/toal78/README.md) calls RIM and SIM2.
[CS1PACKS](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/cs1packs.txt),
dated 25 May 1977, implements terminal operations in IMP.
[IOS](archive/ecsc03-1977/ios.imp#L803-L815) passes a record in four
floating-point registers through SVC 254. We have no evidence that
Edinburgh installed those three particular versions together. The
[adapters](archive/toal78/terminal77.mjs) are our reconstruction.

## Two applications

Run `BUFFER1` and answer the four prompts in order.

```
INPUT: ABC<E>
REPETITIONS: 1
READER SPEED: 1
PRINTER SPEED: 1
```

The reader sends ABC through a circular buffer. The printer should
eventually show all three characters. At the next INPUT prompt type
`X<E>`, then give `-1` for repetitions. The [program](archive/toal78/buffers.txt#L235)
reads another string before checking for a negative count. Use short
strings. The original display ends at column 62 and the input array
holds 72 characters. A zero repetition count can keep printing until
interrupted.

Run `MODEL` for the lift simulation in [QUEUES](archive/toal78/queues.txt#L612).
The first display shows one passenger at time 0.000. The next display
follows automatically at simulated time 1000.000. Press Escape and
enter `STOP` at `INT:` to request a return to
BCIS. Another display can appear before the program polls for the
interrupt. `TESTRAND(INT)` runs its integer distribution test.

On a fresh disc the simulations no longer read a line between displays or
when the output buffer fills. At the high-water mark the [guest adapter](archive/toal78/tty77.imp)
issues SVC 253 with local status 16. The console delivers the remaining
output and resumes the process without supplying input. Older saved
discs retain their own adapters. The guest still requests actual program
input as before. The browser and command-line disc terminal use
`Console78` to service these transfers. In the command-line trial use
Ctrl-C while running to request Q.

Escape followed by STOP puts an identifier in the guest queue. The [1977 OBEYINT](archive/ecsc03-1977/servs.imp#L990)
uses service 220 with A equal to −2 to collect pending identifiers.
The reconstructed Director accepts a stack destination as well as the
existing fixed reply area. The browser also supports [interrupts during execution](#editing-and-interrupt-keys). General OBEY actions remain incomplete.

## What runs

The [formatter](archive/toal78/commands77.mjs) checks the three archive
files by SHA-256 and uses the recovered IMP 9/18 compiler with IMPS and
OPT. These are build choices for the trial. The counts below refer to
this compilation.

| ECSC03 source | Date in file | Statements | Code bytes |
| --- | --- | ---: | ---: |
| [CS1PACKS](archive/ecsc03-1977/cs1packs.imp) | 25 May 1977 | 93 | 1,648 |
| [BUFFERS](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/buffers.txt) | 12 January 1978 | 245 | 4,608 |
| [QUEUES](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/queues.txt) | 1 June 1978 | 570 | 12,112 |

The formatter recompiles SRC6 and BCIS and runs PACKO to construct
TOALBASE. Rebuilding with LINK uses the same working sources.
The host prelinks the library and preserves a copy of the two
applications’ initial global data. The guest restores that data on each
invocation. Reusing the previous lift queue left stale record pointers
on the second run.

| Director service | Evidence in CS1PACKS | Behaviour here |
| --- | --- | --- |
| 203 | [PROMPT](archive/ecsc03-1977/cs1packs.imp#L18-L25) | B starts a counted string of at most 15 characters. |
| 206 | [GET TTY INPUT](archive/ecsc03-1977/cs1packs.imp#L83-L98) | B holds the buffer address on entry and the byte count on return. The local port supplies one record of up to 128 bytes including its terminator. |
| 208 | [PUT TTY OUTPUT](archive/ecsc03-1977/cs1packs.imp#L27-L43) | B points at the first byte and C gives its length. CS1PACKS sends the record at LF, ETX or 127 characters. |

The [1980 IO source](archive/ecsc98-1980/io.imp#L161-L202) corroborates
206 and 208. In the 1977 SVC routine R1 still points at the caller’s
record when control returns. The P2 handlers preserve it. An early
implementation accidentally overwrote the prompt with the reply record.

The photographed command loop, including parameter continuation, uses
the CS1PACKS input path. BCIS character output goes through PUT TTY
OUTPUT. A single `?` exercises both input and the interpreter’s own
diagnostic. The existing SVC 253 wait, line and display ports, and the
browser remain in use. Some resident commands such as ECHO write a
complete string to the existing output area. The guest does not model
physical terminal timing or the negative retry responses of a busy line.

The original IOS routines handle STREAMS, SELECT INPUT, SELECT OUTPUT and
CLOSE for the simulations. [Local support](archive/toal78/tty77.imp)
implements the terminal and null stream definitions, character access
and IOCP. File chains, redirection and spool devices remain incomplete.
The disc uses private copies of the MINPERM WRITE and repeated-character
routines with a local return to IOCP. QUEUES declares a LONGREAL
[RTOD argument](archive/toal78/queues.txt#L12). The January 1977
[conversion routine](archive/ecsc03-1977/convs.imp#L406) expects REAL.
The adapter narrows the argument so the routine reads the decimal place
count from the correct word. The logarithm uses the [later Edinburgh
maths source](LATE-EMAS.md#where-the-mathematics-comes-from).
Numerical identity with a 1978 installation remains unverified.

## Verification

Run `npm run build:toal-disc`, then `npm run verify:tty77`.
The [test](verify-tty77.mjs) boots the pack embedded in the browser
page, observes the service numbers in R11 at the P2 entry, checks the
printer output and lift displays, restarts MODEL and counts 1,000 draws.
Run `npm run verify:files77` and `npm run verify:toal-disc` for the
persistent files and interpreter replacement tests. The separate
student demonstration, EMAS 729 and the 1969 reconstruction retain
their previous terminal paths.

## Echo and type-ahead

[Graham Toal’s account of terminal use](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8190453546) describes immediate echo at the front-end processor. When the host requested input, the terminal suppressed the prompt if input was already waiting. He remembers the usual prompts as `Command: ` and `Data: `, with programs such as ECCE choosing their own (`>`). He tentatively expands RIM as *Request Input Mode* and suggests an IOCP call. The current adapter cannot confirm either attribution.

The [disc page](archive/toal78/disc.html) echoes input in the transcript while a [browser worker](archive/toal78/disc-worker.mjs) runs the 4/75. The page queues completed lines and releases one per guest read. It suppresses the prompt when a line is queued or typing has begun. The treatment of a partial line is a reconstruction. The surviving account does not settle that detail. Logout clears any remaining input before the next login.

Try the opening ECHO example twice.

1. Wait after `ECHO(`. The terminal displays `Param:` before you type `TEST)`.
2. Paste both lines together, including a final newline. You should see both lines echoed and `[TEST]` printed once, without the intervening prompt.

The guest selects the same prompt in both cases. Only its display changes. The browser also shows output during execution. Exact character timings remain unknown.

Run `node verify-typeahead.mjs` with Chrome and playwright-core installed, or pass the path to playwright-core’s index.mjs as the first argument. The test opens the saved page offline and also checks input queued during compilation and across logout.

## The terminal control processor

The [1976 User’s Guide, pp. 23–25](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=27) describes a full-duplex terminal attached to a terminal control processor (TCP). A network control processor (NCP) connected the TCPs to both EMAS hosts. [Figure 7 in the January 1978 update](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide_Update_1.pdf#page=4) identifies the NCP as a PDP-11/45. [The revised page 25](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide_Update_1.pdf#page=13) confirms prompt suppression and mentions that a busy system could lose queued input. The browser does not simulate lost input.

The [surviving ring FEP](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/fep/aareadme.txt) has a separate prompt path. Its [ITPS9X header](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/fep/itps9x.imp) identifies EMAS 2900 and 25 March 1982. The [Edinburgh TCP equipment table](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/edintcps.txt) is catalogued in 1983. Neither establishes the 1978 packet format. The browser implements the documented terminal behaviour. There is no PDP-11 or network link in this trial.

### Editing and interrupt keys

* Type `ECHO(DEIL`, press Backspace twice and finish with `LIVER)`. The transcript shows `ECHO(DEIL\LI\LIVER)`. The program receives `DELIVER`. Backspace and Delete at the line end perform the paper terminal’s DEL operation. Ctrl-X cancels the line.
* Press Ctrl-A, enter `L` at `SET:` and try `ECHO(Mixed)`. The TCP now preserves case. Repeat with `U` to restore upper-case conversion. BCIS has its own SHIFT setting downstream. The [TCP adapter](archive/toal78/tcp78.mjs) also accepts `N` and `W` for 72 and 132 columns, `P0` to `P9` for leading pads and `G` for unformatted output. The adapter uses NUL for padding. The browser omits these bytes on paper and does not delay a carriage. Graphic mode disables automatic wrapping and padding. The guest and browser still use a text interface, so this cannot drive an eight-bit graphics terminal.
* Tab advances to input positions 6, 9, 12, 15, 18, 40 and 45. Ctrl-Y sends EM (25) in place of LF. An empty EM at BCIS leads to another read. The displayed asterisk is a local echo. See [the control table](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=28).
* Start `MODEL`. While it runs, press Escape or use the interrupt button. Enter `Q` at `INT:`. The guest should print its termination message and return to command input. An empty reply cancels the interrupt. To try an interrupt during input, run `BUFFER1` and request `Q` at the first input prompt.

The [standard subsystem’s interrupt table](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=33) and the [student handler](archive/toal78/bcis.imp#L188-L241) differ. BCIS handles A and C by abandoning the current operation. C also discards queued input at the terminal. BCIS groups H and Q together and prints a termination message. The documented standard H resumes after certain diagnostics.

The console handles M and T outside the BCIS handler. These are reconstructed implementations of the documented effects.

* `M` requests a [disc checkpoint](DISC78.md#recovering-a-disc). The guest refreshes its index before waiting for a command. At that boundary the supervisor’s [BFLUSH and BFROM77](docs/supers.txt#L498-L527) write modified pages to backing storage. A request made during a program waits for the next command prompt.
* `T` reports estimated CPU milliseconds, page turns and the number of logged-in sessions on this machine. The interval begins when a line is submitted at the original command prompt. Further data reads retain that baseline. A replacement prompt can defeat this heuristic. The wording and timing are local.

For a longer reply the [guide, p. 93](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=97) specifies two to fifteen characters, ignored spaces, duplicate suppression and eight outstanding entries. Try `STOP` while MODEL runs. The [original QUEUES loop](archive/toal78/queues.txt#L495-L499) polls every tenth event via [OBEYINT](archive/ecsc03-1977/servs.imp#L990), which uses Director 220. That is a cooperative stop. Other identifiers depend on the client and its available libraries.

### Asynchronous delivery

The [console](archive/toal78/console78.mjs) yields between batches of supervisor slices. It reads the committed part of the trial’s terminal buffer through the current page mapping. It ignores redirected compiler listings and checks the delivered prefix against the final reply. [CS1PACKS](archive/ecsc03-1977/cs1packs.imp#L25-L42) buffers characters until newline, ETX or 127 bytes. A partial record can remain in that buffer across an interrupt. The browser does not clear guest memory to tidy the display.

For A, C, Q and H during execution the existing supervisor posts weight 128. The [disc Director](archive/toal78/disc-director.mjs) checks for a pending weight before dispatching the service number left by the last call. It lets A reach the current handler. The generic login path had routed A to the outermost frame, bypassing BCIS. Only the late disc Director is changed. Requests during Director execution wait for a return to user execution. For an input wait the [WAIT475 adapter](archive/toal78/terminal77.mjs) and the simulation library mark the line port with four FF bytes. They recognise a special wake-up record and call Director 218 with weight 128 and the key in bits 16–23. This convention is local to the trial. It avoids inventing an input line for the guest. An older unmarked wait is left alone.

Run `node verify-console78.mjs` to exercise all four signal letters, STOP, the subsequent compiler run and logout. Run `node verify-tcp78.mjs` for control settings. The Chrome test waits for the second MODEL display before interrupting it.

### Does IOCP implement RIM?

In [IMPI 8.5](archive/impi85/impis_intsys.txt#L255-L256), I8IOCP entry 36 implements PROMPT by calling RIM with console zero and a string of up to 15 characters. This confirms one direction of the call. The body of RIM is still missing.

The [archive catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt) marks ERCC07.JIOCP01S as ARCH4/75 on 5 October 1978, despite its [current directory](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/jiocp01s.txt). Its IOCP entries 8 and 9 select streams via SIM2 entry 15. Lines 1987 and 2042 use SIM2 entries 0 and 1 for input and output. This source supplies no RIM body. The [ECSC03 IOCP listing](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/subsysl_iocp.txt) in an emas-a directory identifies an Imp80 compilation in September 1984. Its PRMPT wrapper is later evidence. The local RIM to CS1PACKS adapter remains provisional.

### What compiled from JIOCP01S

The [catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt) at line 5244 gives ARCH4/75 and a date. That identifies the archive record. It cannot identify a target processor by itself. The [source](archive/toal78/jiocp01s.imp#L1873-L1883) contains descriptor operations, TOS and 2900 instructions including LSS, LUH and TTR. The first syntax failure with IMP 9/18 concerns the OWN RECORD NAME declaration of CURRSTRM. The entire file did not compile.

The [isolated experiment](verify-jiocp.mjs) takes the translation tables and the IOCP routine, omitting the other stream routines. It enables the source’s commented IMP loops at lines 1868–1872 and 1908–1911. The author explicitly describes letting entry 15 fall through to entry 7 for an all-IMP version at lines 1944–1945. The experiment follows that instruction. It gives IOCP local scope inside a test block and supplies a SIM2 fixture. SIGNAL and JTIDY would stop the test.

Run `node verify-jiocp.mjs`. With input A, space and LF the guest peeks A, reads A and then reads LF. Printing A and newline sends a three-byte record to SIM2, LF followed by A and LF. [CS1PACKS](archive/ecsc03-1977/cs1packs.imp#L25-L42) sends A and LF to 208. The extra control byte matters. This evidence does not support substituting the module for the disc IOCP. That isolated test uses the emulator’s MINPERM environment. The paged test below supplies the same source excerpt with a real file.

The [download](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/jiocp01s.txt) was 71,968 bytes with SHA-256 `d089f1c031a64eb65feac2376eaff0da6fd79d039bb1f041515f94dfe8cc609b`. The local copy strips trailing whitespace and preserves line numbers.

### PDP-11 evidence

[COMMS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/old/comms.imp) is a surviving DEIMOS teletype buffer dated 21 October 1977. It links service 21 and sends to handler 1 through PON and POFF. Its circular array has 512 bytes. It can append an at sign and a newline on overflow. There is no evidence here that this particular handler supplied Edinburgh’s EMAS TCP keyboard or NCP link, so those constants have not been imported.

I checked the [DEIMOS directory index](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/index.txt) and all four [RX02 images](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/) in their bin, emas and text forms. In [RX02D](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/rx02d.txt) the apparent INT prompt at line 1993 belongs to FILL INTS for interrupt vectors. Lines 8957–8962 identify GATE5 as a 2900 FEP program dated 12 September 1980. Its TCP attachment message cannot establish the earlier link protocol. The 1976 and 1977 source fragments nearby concern file system utilities. A complete pre-migration TCP or NCP program remains unidentified.

## SIM2 and the paged IOCP experiment

The [June 1979 ALIB14S listing](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/alib14s.txt) contains both routines. SIM2 starts at line 160 and IOCP at 392. The 2900 descriptors, translation instructions and ICL9CEFAC identify a different target. The earlier JIOCP01S calls agree on seven entry numbers. The two dated sources still leave the native System 4 implementation unidentified. In particular, the 4/75 archive label alone cannot establish that a file was executable there.

| EP | Evidence | [Local SIM475](archive/toal78/sim475.imp) |
| --- | --- | --- |
| 0 | Return the selected record length through the last argument | BCIS uses mode 1. JIOCP uses 0. A file ends with EM and LF, length 2. |
| 1 | The first byte controls carriage movement | Skip the control byte, preserve a final LF and supply one if absent. |
| 2, 3 | The last argument supplies the stream number | Read or write one record without replacing the current selection. |
| 15 | Select input or output, return packed margins | Use the existing trial stream numbers 0–15. ALIB14S also has special streams above 99. |
| 16 | The high and low bytes give left and right margins | Store both in the selected descriptor. The client handles input reconstruction. |
| 17 | Refuse to close a selected stream | Report weight 29 for a stream in use. Finish the local file on a successful output close. |

There is a boundary discrepancy. ALIB14S can copy 160 bytes and append LF. JIOCP01S supplies positions 1–160. The reconstruction limits the payload to 159 and consumes the remainder of a long file record. The trial terminal delivers at most 127 characters plus a terminator. Printer controls, arbitrary stream numbers and a general spool service remain outside this experiment.

Run `node verify-sim475.mjs`. The guest uses [ECCE](DISC78.md#editing-a-file) to enter the [same IOCP excerpt](archive/toal78/jiocp-test.mjs) used by the isolated test. It compiles JTEST with IMP, selects stream 2, reads X from a file containing XYZ and prints X followed by one LF. The record that JIOCP sends already contains that LF. The test repeats the run after a cold boot. Its local SIGNAL and JTIDY routines stop on unexpected paths. This exercises a subset of the routine. Ordinary programs still use IOC475.

The guest also compiles a separate program that calls SIM2 directly, explicitly selects and closes streams and checks EOF. It calls the original IOS INPUT MARGINS and SERVS OBEYINT through list 3. The latter test covers the empty interrupt queue. IOS OUTPUT MARGINS, PROMPT and TESTINT also have vectors. The ordinary terminal fetch uses CS1PACKS through the guest library. The local adapter still owns the descriptor table, stream mapping and the IOCP character interface. Terminal strings and numeric formatting can use other output paths, so mixed partial records remain a limitation.

## RX02 directory recovery

The key evidence was on [disc D](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/rx02d.txt) itself. DIR at lines 557–655 scans 51 ten-byte entries per directory. FSYS1S at lines 1622–1636 and 2661–2664 gives the directory base of 97 and descriptor base of 88. For block n the link is the second little-endian word at byte 88 × 512 + 4n. The [later source](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/new/fsys1s.imp) has different constants. The [RX022S sector map](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/old/rx022s.imp) describes physical transfers. The surviving images already have the logical order.

Run `node audit-rx02.mjs path/to/rx02?.bin` on the four 512,512-byte [logical images](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/). Set VERBOSE=1 for the names. The audit follows every directory chain, checks the protection word at every step and rejects duplicate claims and loops.

| Image | Files | Linked blocks | Unclaimed blocks in 161–1000 | Containing nonzero bytes |
| --- | ---: | ---: | ---: | ---: |
| A | 47 | 583 | 257 | 255 |
| B | 52 | 648 | 192 | 192 |
| C | 14 | 161 | 679 | 679 |
| D | 52 | 819 | 21 | 20 |

All 165 chains passed. The unclaimed region includes possible boundary or reserved blocks. Nonzero content alone cannot establish deletion. No unclaimed block retained a nonzero protection word. A case-insensitive ASCII search of the linked files, including slack, the reserved and directory area and contiguous unclaimed blocks found none of ECSLIB, TOALS, NEWCLI, SYSTEM4, NOTIFY, JIOCP, SIM2 or BCIS. This cannot exclude fragmented deleted text, packed symbols or renamed binaries.
