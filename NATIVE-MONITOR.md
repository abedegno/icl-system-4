# Native IMP tracebacks on the 4/75

Open the [two-terminal page](https://abedegno.github.io/icl-system-4/libraries.html)
on a fresh disc. Expand **Trace a missing IMP routine**. At either
terminal, enter the example line by line.

```
NEW(TRACE)
%BEGIN
%DYNAMICROUTINESPEC NOWHERE
%INTEGER TOTAL
%ROUTINE INNER(%INTEGER ARG)
%INTEGER ANSWER
ANSWER=ARG+7
NOWHERE
%END
TOTAL=35
INNER(TOTAL)
%ENDOFPROGRAM
.END
IMP(TRACE,TRACEO)
R(TRACEO)
```

The missing call ends the program. The interpreter accepts another command.
The guest prints the following trace, with blank lines between frames.

```
ILLEGAL CALL ON ROUTINE NOWHERE

MONITOR ENTERED FROM IMPS

ENTERED FROM LINE 7 OF RT/FN/MAP INNER STARTING AT LINE 4
ANSWER = 42
ARG = 35

ENTERED FROM LINE 10 OF BLOCK STARTING AT LINE 1
TOTAL = 35
```

## A processor divide error

Expand **Trace a divide error** on the same page. The example passes
zero to INNER and tries to divide 42 by the argument on line 6.
There is no monitor statement in this program.

```
MONITOR ENTERED FROM IMPS

DIVIDE ERROR
ENTERED FROM LINE 6 OF RT/FN/MAP INNER STARTING AT LINE 3
X = 42
D = 0

ENTERED FROM LINE 9 OF BLOCK STARTING AT LINE 1
N = 0
```

The [processor](src/states.ts) raises weight 104. The [P3 fault gate](src/shared-program.ts)
saves the interrupted counter and general registers. [Director](src/signal475.ts)
pops the current contingency and gives BCIS ERR the address of the
104-byte dump in R1. The [surviving BCIS listing](archive/toal78/bcis.imp#L188)
would print the weight and return to the command loop.

The [added guest code](archive/newcli/divide.imp) recognises weight 104
while INVOKE owns the missing-call gate. It re-establishes ERR through
SIGNAL, saves the dump address and interrupted R11, and restores INVOKE.
The monitor runs above that stack. PCOUNT points four bytes past the
weight, at the saved counter. R13 locates the GLA and its compiler-maintained
line number. The [8d mapping](archive/impis.txt#L2365) gives IMP fault 17.
The message says DIVIDE ERROR because the same weight covers an integer
quotient too large for the result register. Without tables the guest
falls back to the signal weight.

This path shares the archived traceback routines with %MONITORSTOP.
The processor exception does not execute the compiler's P31 and P6
sequence. The dispatch from ERR and the message service are reconstructed.
The trial establishes the counter and integer register layout for divide
faults. It does not establish the floating register contents of the
login Director dump. The native monitor services supply the initial
[INIMPI, INTGLA and REG9 values](archive/impis.txt#L10036) to keep the
interpreter path inactive across successive loads.

## Which instructions are Edinburgh's?

The [catalogue](arch475-content.tsv) identifies CSDEPT.PDIAGS dated
5 December 1974. Its SHA-256 matches [the 12,635-byte member](impi-members.tsv)
at offset 367771 in IMPIS. The [disc builder](archive/newcli/build-share.mjs)
extracts that member, checks its hash and gives it to the guest as PDIAGS.
The guest compiles PDIAGO with IMP 9/18 and enters it in TOOLS.
The object reader now accepts the compiler's S# system entry names.

* [PDIAG](archive/impis.txt#L10713) is Edinburgh's modification of
  MDIAG for cooperation with the interpreter. Compiled IMP and IMPS
  frames use its native path. It selects the language from the GLA,
  installs a contingency and invokes the language monitor through FINDEP.
* [INDIAGS](archive/impis.txt#L10920) finds the block, prints its variables
  and supplies the previous register frame. The compiler's [DTABLE](docs/imp918s.txt#L3966)
  emits the matching block numbers, base registers, names and offsets.
  The machine executes the archived variable printer. The browser
  receives ordinary terminal output.
* [IMP 9/18](docs/imp918s.txt#L4697) generates a call to PERM entry 31
  for a requested monitor. For MONITORSTOP the next call is entry 6,
  STOP. The [surviving MINPERM](docs/minperms.txt#L158-L174) leaves
  MONITOR and STOP1 at a common halt. The original complete System 4
  PERM and the production MDIAG are still missing.

## Connecting the monitor

The [1976 Users' Guide, printed page 91](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=95)
describes an unresolved EXTERNAL routine. Loading produces a warning.
Calling the routine produces an illegal-call message and MONITORSTOP.
The trial also invokes the monitor when a DYNAMIC first call fails.
The [later 2900 evidence](SUBSYSTEM-BINARIES.md#what-follows-a-failed-call)
does not establish the precise 4/75 message for that case.

The [guest invocation routine](archive/newcli/invoke.imp) saves the
command frame and retains the application stack address on a miss.
[CRCALL](docs/imp918s.txt#L7499) has saved the registers needed by the
caller before replacing R12–R14 with the external descriptor. The guest
uses space above that frame for LOAD and the monitor. Unloading earlier
would discard the diagnostic tables and the unresolved routine name.

On a failed call the adapter uses PDIAG's special FAULT=35, INF=0 path
to avoid a second error message. PDIAG restores the calling environment
through COMREG(36). On an explicit monitor the [local P31 entry](archive/newcli/monitor-gates.uc)
saves all general registers. PDIAG receives FAULT=0 and returns to the
adapter. The adapter restores the saved registers and resumes at the
instruction after P31. This lets the compiled program distinguish
%MONITOR from %MONITORSTOP.

These calling sequences are reconstructions. The saved register window
supports native IMP stack walking. It does not supply a full processor
dump with a verified fault PC and floating registers. The [service
module](archive/newcli/monitor.imp) supplies the subset of AGENCY, FINDEP
and ERMESS needed here. Interpreter frames, assembler dumps and real
number formatting remain unavailable in this trial. Arrays and records
lack scalar diagnostic entries in DTABLE. No substitute values are printed.

## Reproducing the checks

Run `npm run verify:native-monitor` against the disc embedded in the
page. The [test](verify-native-monitor.mjs) observes both procedure entry
addresses in the instruction trace and compares all 3,504 resident code
bytes with an independent compilation of the archived source. It checks
a nested call, an argument, integer, short integer, byte, string, an
unassigned local and an outer variable. It also checks repeat failures,
explicit stop and resume, and compilation in the same session afterwards.
For integer and floating divides and integer quotient overflow, the test
uses the instruction length in the saved counter to locate the executed
opcode and checks the dump weight. It also repeats a divide with NODIAG.

Ordinary compilations in this build use option word X'800028' before
listing options. That retains line numbers, tables and unassigned values.
`PARM(NODIAG)` selects the earlier compact compilation mode. `PARM`
restores the defaults for future compilations. Recompile the program after
changing the setting. The [guide, printed page 51](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=55)
documents the command lifetime. The bit selection is local.

The compiler also emits cycle checks in this mode. The trial adapts
[TVC1](docs/intperms.txt#L248-L258) to the native P17 slot and uses
the [existing one-dimensional bounds check](make-interactive.mjs#L38)
for P23. Neither supplies a general PERM fault handler. The extension
is confined to the two-account late EMAS-A disc.
