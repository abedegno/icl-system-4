# A second segment for the late EMAS-A subsystem

The working two-terminal disc is the seed for this experiment. The
[one-segment build](LATE-SYSGEN.md) remains the browser default.
The extended pack needs the late-A DiscMachine with both `libraries`
and `wide` enabled. It is incompatible with the ordinary one-segment
window. These experiments do not change EMAS 729 or the 1969 system.

## What Edinburgh specified

The [1971 entry convention](SYSTEM-GENERATION.md#from-login-to-the-first-command)
and [Rees's Director report](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=16)
give us shared reading of the base code, a private writable GLA and
connections starting at segment 32. [Graham's listing](archive/toal78/bcis.imp#L143-L145)
uses the address X'200010' and finds the linkage from word 3 of the
header. That calculation still works when the table lies beyond byte
65,535. It leaves the actual Edinburgh extent and table location open.

The [experimental build](verify-late-wide.mjs) asks service 162 for 32
pages, connects the file for writing and puts the six-list header at
offset 65,536. The entry code and GLA pattern occupy the first segment.
The procedure directory begins in the second. PACK still constrains code
to one segment. This exercises a crossing in a real lookup without
assuming Edinburgh put executable instructions in the next segment.

| Item | Experimental location |
|---|---|
| Code entry | X'200010' |
| GLA pattern | File byte 59,184 |
| Linkage | X'210000' |
| Base file end | File byte 67,168 |
| Working connections | Segments 128 and 129 |
| Library index and private base GLA | Segments 130 and 131 |

[Director](archive/toal78/disc-director.mjs) records the continuation
page in two spare descriptor bytes at +16. The two working slots can
be far apart. [Disc backing](archive/toal78/disc.mjs) keeps the eight
prefix bytes separate and uses the next slot's first eight bytes to
finish the first physical segment. The [index checks](archive/toal78/index78.mjs)
reject overlap, misalignment and disagreement with the reserved slot.
[Page faults](src/shared-program.ts) use the additional channel address
supplied by P2. These particular fields, addresses and limits are local.

The [sharing trial](verify-late-overlap.mjs) uses guest calls 168 and 161
to grant GUEST2 shared reading and select GUEST1.NEXTBASE. Both logins
hold the connection. Each compiles and runs HELLO. GUEST2 runs the
program again after GUEST1 logs off. The reader count goes from two
to one to zero. The trial makes the second selection on the seed machine
and restarts the pair on the extended machine. Mixed window conventions
in the same running machine remain unsupported.

## Rebuilding from the guest terminal

Run `node verify-late-wide.mjs`, then `node verify-late-overlap.mjs`,
`node verify-late-obey.mjs` and `node verify-late-tools.mjs wide`.
Generated discs live under `build/late-sysgen/`. The first run takes
several minutes. It compiles the ten modules, links NEXTBASE, changes
the saved selection and cold-boots it. NEXTBASE repeats the ten
compilations, links LASTBASE and selects it. A third machine runs
the saved program under LASTBASE.

The two 67,168-byte files compared equal when the same compilation order
was used. Changing the order in one generation produced 29 differing
bytes, including fragments of old text. See the earlier [LPUT coverage
test](verify-toal-padding.mjs) for a related effect. The wide test compares
every byte and does not erase differences. Equality in a fixed build
order cannot establish a historical binary match.

The guest's [synchronous OBEYFILE trial](archive/newcli/obey-call.imp)
saves the caller's stream selections, pushes a command file and runs
ordinary command entries through LOAD and UNLOAD. Nested calls stop at
the caller's input depth. The [test](verify-late-obey.mjs) checks that
the nested output precedes RETURN, a missing input returns to the
program, and BACK reaches the terminal after a redirected job. This
subset accepts names up to eight characters and lines up to 63 characters.
It omits BCIS macros, special prefixes and non-local error unwinding.
The terminal's quick path uses the normal BCIS loop for those commands.

## Running the archived monitor transfer

`node verify-late-coroutine.mjs` extracts ITRAP, UNTRAP and IMPMON
from [IMPIS 8d](archive/impis.txt#L12749-L12795). The guest compiles
them with the [BREAKIN harness](archive/newcli/coroutine.imp).
IMP 9/18 instruments an independently compiled OUTER through
PARM(MON). The trap at line 6 misses. Line 5 enters the archived
routine, which compares the requested line and block, saves R8 and
loads the coroutine registers from BRKR9AD. The harness uses the
[8d resume sequence](archive/impis.txt#L8569-L8576).

Two users stop in shared code. Their private integers both start at 11.
One resumes with 88 and the other with −3. No program crosses to a second
emulator. The command reader and direct integer lookup come from our
WATCH implementation. The complete 8d interpreter, including the
expression compiler and stack navigation, remains a [separate trial](verify-late-impi.mjs).
No 8.5 body was inferred from the earlier source.

## Library evidence

The [collision test](verify-library-hash.mjs) now compiles the seven
lines of [OLDHASH](archive/newcli/oldhash.imp) from
[TOTAL0302LS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0302ls.imp#L15198-L15204)
independently of the loader. Fifteen names agree with the test oracle,
including three that collide in cell 237. The earlier 2900 TOTAL0115S
calls this function HASH. The later short-name insertion loop uses
.EMPTY to mark a hole and probes past it to detect duplicates.
Neither establishes the 4/75 function, marker or table size.

## Rebuilding PERM

`npm run verify:late-runtime` uses disposable source slots. The
[assembler job](verify-late-perm.mjs) takes the version of ASSS in
PACK and raises its name and reference limits to 511 and 2,048.
It uses static output space so the tables fit below the protected
Director page. PRINT OFF suppresses the listing. The guest assembles
[MINPERMS](docs/minperms.txt) and [PERMRTS](docs/permrts.txt).
The former is surviving System 4 source. The latter adapts it to the
emulated terminal. No production PERM was identified by the
[archive search](LATE-SYSGEN.md#looking-for-a-surviving-perm-binary).

MINCODE contains 2,936 bytes. PEND is at 1,824. ASSS reports three
relocations at X'90D', X'911' and X'915', in work definitions beyond
PEND. The two alignment bytes at 1,438 and 1,439 fall between
`=H'264'` and `=F'-2'`. [ASSS](docs/asss.txt#L1289-L1296) advances
LSPACE to the next fullword and leaves the intervening bytes untouched.
The test compares every other byte against an independent assembly.
PERMRTS ends assembly at 8,164 after ORG directives, with 8,208 in
its header. The job uses the same ranges as the existing SYSGENS.

The [runtime job](verify-late-runtime.mjs) compiles BASEFS and uses
[SYSGENS](docs/sysgens.txt#L286-L333) to construct the four runtime
images. In the first comparison ten bytes differed from the installed
file. Four came from literal alignment. Six followed counted names in
BUILDBASE records. The test permits only the alignment gaps and bytes
after those names. It installs the guest bytes unchanged, including
the padding. The host copies the file into the fixed boot area, starts
a fresh machine and verifies a compile and run.

The assembler, compiler and runtime trials use separate copies of the
late disc so the guest can reuse existing catalogue slots for incoming
source. [Staging](archive/newcli/stage.mjs) changes source files only.
The slot names on those disposable copies are local conveniences.

## Compiling the compiler on the extended machine

Run `npm run verify:late-rebuild` for the entire build and repeat test.
After the extended and runtime builds, the individual commands are `node verify-late-self.mjs`
and `node verify-late-install.mjs`. To repeat the compilation under
the replacement compiler run `node verify-late-self.mjs --again`
followed by `node verify-late-install.mjs --again`.

The ordinary IMP command reserves segments 39 through 43 for source.
At 395,243 bytes [IMP918S](docs/imp918s.txt) would run into its own
read-shared compiler at segment 44. The [test](verify-late-self.mjs)
stages the original text in seven existing source slots. A guest
[driver](archive/newcli/recompile.imp) joins them at segment 209,
prepares input at segment 200 and uses the resident compiler calling
sequence. The driver includes local copies of the preparation, packing
and relocation routines from the guest source decks. It uses services
162, 169 and 170 to save SYS918 across two catalogue slots. The ordinary
IMP command retains its original size check.

The resulting object has 113,648 bytes, including 102,080 bytes of code
and 7,184 bytes of shared tables. It differs from the seed at nine
positions. They all fall inside five halfword switch entries.

| Declaration | Undefined cases | File offsets, decimal |
|---|---|---|
| [SW(1:30)](docs/imp918s.txt#L1280) | 30 | 104454–104455 |
| [SW(0:9)](docs/imp918s.txt#L5422) | 4, 5, 6 | 104792–104797 |
| [S(12:16)](docs/imp918s.txt#L7047) | 13 | 105210–105211 |

[Line 2141](docs/imp918s.txt#L2141) passes COMPILER as the fourth
argument of LPUT when reserving a switch table. In this build its
value is 1. [Line 1702](docs/imp918s.txt#L1702) patches entries as
the compiler encounters labels. An [independent trace](verify-late-gaps.mjs)
records the last write to every shared-table byte. Exactly ten bytes
retain the original write from address 1. All nine differences are
within those ten. The trace separately finds 77 bytes never written
by LPUT. None of the nine falls in that group. The test rejects a change
elsewhere and installs the complete guest file without normalising it.

The compiler installed from the first guest build then compiled the same
source again on the combined disc. The second 113,648-byte object was
byte-identical to the first. The repeat test allows no exclusions.

The [installation test](verify-late-install.mjs) transfers the two
guest-built files to the fixed system area of the LASTBASE tools disc.
It verifies both mounted compiler segments against SYS918 and runs
HELLO, a fresh diagnostic program and ECHO. The result is
`build/late-sysgen/rebuilt.disc`. This is a cold start from a derived
pack. The host stages sources, joins the separate builds and places the
two system files. The seed Supervisor, Director, startup code, manager
and interpreter image remain. This is not a recovered Edinburgh IPL
or a complete rebuild from an empty disc.
