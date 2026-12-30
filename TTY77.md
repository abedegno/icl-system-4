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
The first display shows one passenger at time 0.000. Press Enter for
the next display at time 1000.000. Type `STOP` to request a return to
BCIS. Another display can appear before the program polls for the
interrupt. `TESTRAND(INT)` runs its integer distribution test.

The pause between lift displays and when the output buffer fills is a
local console convention. Typing STOP there puts an identifier in the
guest queue. The [1977 OBEYINT](archive/ecsc03-1977/servs.imp#L990)
uses service 220 with A equal to −2 to collect pending identifiers.
The reconstructed Director accepts a stack destination as well as the
existing fixed reply area. General OBEY actions and an asynchronous
operator keyboard are outside this trial.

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

The guest selects the same prompt in both cases. Only its display changes. The browser receives guest output at input requests and logout. It does not reproduce individual FEP character timings.

Run `node verify-typeahead.mjs` with Chrome and playwright-core installed, or pass the path to playwright-core’s index.mjs as the first argument. The test opens the saved page offline and also checks input queued during compilation and across logout.
