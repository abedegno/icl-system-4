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

The [added guest code](archive/newcli/exceptions.imp) recognises weight 104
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
The divide tests check the saved counter and integer registers. The
exponent test below checks one floating register word. The native monitor services supply the initial
[INIMPI, INTGLA and REG9 values](archive/impis.txt#L10036) to keep the
interpreter path inactive across successive loads.

## Other processor exceptions

The [signal table](archive/impis.txt#L2365) in SINTS 8d supplies the
mapping used by the guest. The [1971 reference manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=76)
gives the processor weights. The messages follow the SINTS comments.
The native production message catalogue has not been recovered.

| Weight | IMP fault | Instruction exercised | Guest message |
|---|---|---|---|
| 84 | 35 | Privileged SSK in P1 | UNEXPLAINED INTERRUPT |
| 88 | 36 | Zero halfword emitted by `*PUT_0` | ILLEGAL OPCODE |
| 92 | 34 | Load from an unconnected library window | ADDRESS ERROR |
| 100 | 2 | Multiply two large hexadecimal floats | REAL OVERFLOW |
| 104 | 17 | Integer or floating divide | DIVIDE ERROR |
| 120 | 1 | Signed addition after enabling overflow with SPM | INTEGER OVERFLOW |

Try **Trace an illegal opcode** on the two-terminal page. The
[interpreter](archive/impis.txt#L2459) uses that halfword deliberately.
The login mask enables it on the library disc. Unimplemented instructions
still report emulator errors. The interpreter's SPECIAL INT recovery
case is specific to interpreted execution. For a hardware fault the
guest passes the weight as INF. This local convention distinguishes
weight 84 from the missing-call case where PDIAG suppresses fault 35
with INF zero.

The [regression](verify-native-monitor.mjs) checks the saved counter,
opcode, weight, local integer, argument and enclosing block. Inline
instructions leave the line at the last numbered IMP statement. The
overflow example stops at the addition before assignment. The old
value 2147483647 remains in I. The tests then compile and run another
program in the same session. The trial covers these six processor
weights. Machine checks, channel interrupts and page turns have their
own handling. The [4/75 CPU specification §5.4.13](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=63)
terminates floating addition, subtraction, multiplication or division
when the characteristic exceeds 127. The [CPU tests](test.mjs) exercise
each operation with the interrupt enabled and masked. A masked request
remains pending. The guest test loads X'7FFFFFFF' as a short float
and squares it with MER. The test verifies the high word of FPR0 at
dump offset 72. P2 receives the floating registers in the same area
it uses for service requests. After Director preserves the dump, ERR
clears the 12-byte request header before calling SIGNAL. Without this,
the high byte of the floating operand can become part of a later
service number. SINTS supplies no corresponding fault numbers
here for data error, significance, exponent underflow or decimal
overflow, so this path does not assign any.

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
and ERMESS needed here. Interpreter frames and assembler dumps remain unavailable in this trial.
The [two-terminal build](LIBRARIES-A.md#command-files-and-resident-code) adds a reconstructed PRINTFL and an optional pause. Arrays and records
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

## Inspecting a suspended program

WATCH(ON) enables a local guest experiment for a requested monitor.
While PDIAG is calling ERMESS with fault zero, the [guest code](archive/newcli/monitor.imp)
uses the saved R13 and the block markers used by INDIAGS. It accepts
`WRITE(MON_X,3)`, `MON_X=42` and `$RESUME` at MON:. The name may be
any direct fullword integer in the current block whose address is inside
the suspended stack. The assignment parser accepts signed decimal
magnitudes up to 2147483647. The original diagnostic routine then prints
the edited value. A following STOP still stops. Hardware faults never
offer this prompt. WATCH(OFF) restores ordinary behaviour.

The [two-user test](verify-late-session.mjs) stops two copies with X at
17, changes them independently to 42 and −8, and gets 43 and −7 back.
It also observes six recursive frames. PDIAG walks to COMREG(36).
BRIEF changes how unassigned variables print. It follows the second
byte of COMREG(25) used by INDIAGS, adapting the address expression in
[the interpreter's BRIEF](archive/impis.txt#L10681). No depth switch
was inferred. [9/18 DTABLE](docs/imp918s.txt#L4003-L4015) excludes
arrays and admits only types 1, 2 and 5. A general record or array
inspector would need more information.

The archived [IMPMON](archive/impis.txt#L12768-L12795) compares a line
and optionally a block, then transfers control to IMPI as a coroutine.
WATCH borrows a small part of its command vocabulary. It has no line
traps, expression evaluator or interpreter coroutine. It leaves the
3,504 bytes of compiled PDIAGS unchanged.

The separate [BREAKIN experiment](LATE-WIDE.md#running-the-archived-monitor-transfer)
executes the archived line trap and coroutine transfer in the guest.
It still uses a reconstructed command reader.

### PERM evidence and floating output

Both [MINPERMS](docs/minperms.txt#L158-L174) and the
[ERCC07 MUPERMS copy](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/muperms.txt)
put MONITOR, MONST1 and STOP1 at the same IDL. [INTPERMS](docs/intperms.txt#L42-L44)
uses P5 and P7 and assigns P31 to RTNDSC. [9/18](docs/imp918s.txt#L4697-L4706)
emits P31 and P6 for native MONITORSTOP with diagnostics. The two
ECSLIB.IPERM entries in the [catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt)
are 1986 text files under emas-2900. None of these establishes the
production native handler. The [private gates](archive/newcli/monitor-gates.uc)
remain reconstructed.

[INDIAGS](archive/impis.txt#L11083-L11088) requests seven decimal places
for REAL and fourteen for LONGREAL. The new guest PRINTFL uses the
sign, seven fraction bytes and excess-64 hexadecimal exponent. It
converts with integer decimal digits and rounds once. The @ separator,
WRITE exponent width and zero exponent of −99 follow
[later TOTAL0115S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp).
They remain provisional for the 4/75. The test covers negative REAL,
zero on a genuine divide error and a positive LONGREAL.
