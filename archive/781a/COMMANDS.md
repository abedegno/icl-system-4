# Two command sessions on the 4/75

Serve `docs/` over HTTP and open [781a-console.html](../../docs/781a-console.html).
The existing [IMP experiment](../../docs/781a.html) links here under
**Command sessions**. The two experiments use different startup paths.
The command sessions keep one virtual processor per console through
editing, compilation, program execution and subsequent commands.

## Try it

Enter the following lines on the two consoles. **Send both lines** queues
both requests before dispatch. **Enter next example** fills the inputs
without sending them. The example replaces files S and O.

| GUEST1 | GUEST2 |
| --- | --- |
| GUEST1 | GUEST2 |
| EDIT(S) | EDIT(S) |
| %BEGIN | %BEGIN |
| WRITE(42,1) | WRITE(55,1) |
| %ENDOFPROGRAM | %ENDOFPROGRAM |
| . | . |
| IMP(S,O) | IMP(S,O) |
| RUN(O) | RUN(O) |

The programs print 42 and 55. Reboot, enter the same names and try
`FLIST`, `LIST(S)` and `RUN(O)`. Both copies of O execute without
compilation. The compiler still forms part of the initial installation.
The [browser test](../../verify-781a-console.mjs) uses a fresh Chrome
profile. The [machine test](../../781a-tests.mjs) also checks independent
input from programs suspended in READSYMBOL.

## What survives a command

[Rees, EMAS Report 2, figure 1 and console section](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt)
describes a paged Director which waits at an exit SVC and continues
after it. [Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf)
distinguishes the Director and user processes in each virtual processor.
The [P2 code](domains.imp) saves their registers separately in the
master page. Director remains connected even when its frames leave core.
The [Director loop](director.imp) and the [basic command interpreter](bci.imp)
are new IMP programs. The 1969 and 729 experiments do not supply their code.

| Segment | Function in the trial |
| --- | --- |
| 1 | One locked page with separate 128-byte cyclic input and output buffers for each console |
| 2 | Private master page, Director GLA at page 4, stack at page 5 |
| 3 | Read-shared Director instructions and runtime |
| 4 | One private view of the owner's index |
| 16–23 | Private one-page file slots used by the Director |
| 32 onwards | User memory, including subsystem, IMP, application and linkage areas |

Register offsets, SVC operands, selectors, work addresses and the
allocation of file slots are local. The lower 32 segments are shaded
during user dispatch. The model gives each account its own index and
file slots. Edinburgh used shared tables and a system-wide disc allocator.
The trial copies file contents through a mailbox. It does not implement
general file connections, cross-account permissions or allocation lists.

The [installation](installation.mjs) supplies the initial images and
runtime templates. Thereafter the command interpreter invokes IMP and
the loaded program in its existing address space. P2 reuses a resident
compiler frame for both processes and frees it on the last release.
It assigns key 3 to shared instructions during execution under key 2.
Drum sites and backing copies are still private. The browser trace
reports measured physical frames only on observing both mappings,
distinct GLAs and two references. One Chrome run used entry frame 93
and GLA frames 83 and 88. Frame numbers vary with demand.

## File and loader evidence

[Millard, Rees and Whitfield, The Standard EMAS Subsystem](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf)
describes parenthesised command parameters, character files, program
files and the private GLA. The archive's April 1974 Report 3 follows the
March monitor sample. It cannot establish the exact revision in use
when the sample was taken. [Harry Whitfield's inventory](https://www.gtoal.com/history.dcs.ed.ac.uk/history/HarryWhitfield/index.html)
lists a May 1973 draft subsystem manual. A copy and the original 781A
interpreter have yet to be identified.

* The Director index uses a 128-byte header, 128 descriptors of 24 bytes
  and space for 224 four-byte list cells. The nine-byte name field holds
  a length and up to eight characters. The hash, linear probing, owner
  permission value, header offsets and page numbers are local choices.
* Character files have length, start, extent and type words. Object files
  have length, code, GLAP and linkage offsets. The [loader](loader.imp)
  packs LPUT extents and raw 24-byte compiler references into the linkage
  area. Edinburgh described linked lists. These files are experimental
  and have no demonstrated binary compatibility with an Edinburgh disc.
* RUN relocates a private GLAP copy and handles the PERM, COMREG and
  IOCP subset. The application listing is collected on return. Arbitrary
  external routines, dynamic library search and original diagnostics
  remain outside this trial.
* The [worker](console.mjs) stores both opaque extents in one IndexedDB
  transaction after each submitted turn. A revision check prevents a
  stale tab overwriting newer work. Only file areas survive a reload.
  Clearing site data removes them. There is no original IPL or full disc.

## Deliberate limits

The console starts preassigned to GUEST1 or GUEST2. The system name
selects the session and LOGOUT returns to that prompt. There is no
DEMONS password validation or authentication. Do not enter credentials.
Input is printable ASCII plus the terminating LF, up to 120 typed
characters. The browser echoes text. The [reader](read.uc) consumes
the returned block one symbol at a time. Multiplexer interrupts,
typeahead, EM and ETX remain unimplemented.

EDIT is a replacement line collector with a local dot terminator and
uppercases the input. It does not reproduce the context editor.
Allow 4,064 bytes per source or packed object. Long jobs can hit
the browser guard of 524,288 ticks or 1,500 dispatches per submission.
Reboot to recover a stopped session. The monitor reports simulated
activity rather than elapsed wall time.
