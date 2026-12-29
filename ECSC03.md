# Edinburgh compiler listings and ECCE

[Graham Toal’s archive pointers](https://github.com/abedegno/icl-system-4/issues/1)
led to these experiments on the [paged terminal](docs/terminal.html).
The evidence dates from 1977–80. The August 1972 reconstruction has its
own command interpreter and remains separate.

## Print the generated System 4 code

Log in as GUEST1 with password DEMO. Enter `NEW HELLOS` and save these lines.

```imp
%CONTROL X'10000000'
%BEGIN
PRINTSTRING("HELLO")
NEWLINE
%ENDOFPROGRAM
```

Enter the following commands.

```
IMP HELLOS,HELLOY,HELLOL
LIST HELLOL
RUN HELLOY
```

The first two decoded instructions should read

```
0012    90AB9040        STM    10, 11,   64(  9)
0016    05A0            BALR   10,  0
```

HELLOY prints HELLO. The control word enables decoding from that point
in the source. Without it the listing still includes source lines,
diagnostics and the compilation summary. A rejected compilation can
produce a useful listing without creating an object.

The [BCI](src/bci.ts) accepts spaces or parentheses. Use a new name of
one to eight letters or digits. MON, LPUT, LPUTOPT and LPUTMON retain
their local meanings. The listing is limited to 65,531 bytes and must
fit alongside the object or error report in the bounded return buffer.
This is a local file convention. The terminal retains the compiler's
output without fabricating period job headers.

[IMP 9/18](docs/imp918s.txt#L2452-L2454) uses the high four bits of
the control word. [CODEOUT](docs/imp918s.txt#L771-L777) calls RECODE
with the start, end and relative code address. The surviving
[DECODE](docs/intexts.txt#L248-L377) takes a base address instead.
The [offline build](make-terminal-volume.mjs) renames the entry and
subtracts the relative address from the start to obtain the base.
It compiles this routine once and stages it after the POP-2 slot.
The guest [loader](src/compiler-port.ts) installs it alongside the
compiler globals. The emulated processor executes the opcode table,
operand formatting and UNPK, NC and TR instructions. The compiler exit
returns the listing to the [guest file commands](src/file-commands.ts).
No TypeScript disassembler generates these lines.

The body matches the [31 March 1977 printout][intext], lines 176–301,
after ignoring blank lines and surrounding whitespace. Graham’s
[other copy](https://gtoal.com/history.dcs.ed.ac.uk/archive/languages/recode_programs/icl475/decode.imp)
has a rewritten HEX routine. The 1977 one prints four hex digits per
halfword. Like the original, it can interpret embedded string bytes as
instructions. We have no evidence this was the exact RECODE object
linked at Edinburgh.

## Edit a file with ECCE 2.1

In the [guest terminal](https://abedegno.github.io/icl-system-4/terminal.html),
use `NEW OLD` to save one line containing `WORLD`. Choose an unused name for
OUT. Enter the following lines individually.

```text
E(OLD/OUT)
I/HELLO /
%C
LIST OUT
```

The initial prompt is `EDIT` followed by `>`. The insertion displays
`HELLO ^WORLD`. The caret marks the editing position. The saved line is
`HELLO WORLD` and OLD is unchanged.

* `E(OLD)` replaces the original on `%C`. An existing text destination in
  `E(OLD/OUT)` can also be replaced. Use `E(OLD/.N)` to practise without saving.
* `P` prints the current line. `G` asks for a new line at the `:` prompt.
  Try `E(.N/NOTE)`, then `G`, a line of text and `%C` to create NOTE.
* `E(OLD,OUT/THIRD)` opens two inputs. `%S` switches to the second input
  and changes the prompt to `>>`. Another `%S` switches back.
* The local `.ECCE OLD,OUT,DECK` spelling requires a new output name.
  DECK can contain the insertion and close commands above. If it ends
  before close, the editor asks for the next line at the terminal.

### What runs on the 4/75

The [8 March 1977 source][editor] belongs to a later version of EMAS.
It runs on the reconstructed terminal, separately from EMAS 729 and
the 1969 design. [The build](make-ecce.mjs) verifies the archived bytes
and uses IMP 9/18 to compile the entire [source](docs/edsrc21.txt).
It binds the resulting objects in the terminal image alongside the decoder.
This is a packaged supplement. SYSGEN does not rebuild it. An older
installed BCI needs updating to recognise E.

The [guest BCI](src/bci.ts) passes a counted argument to Edinburgh's
`E`. That routine parses the file specification and calls `EDINNER`.
The login keeps its stack and editing buffers across terminal waits.
[Usercode](examples/ecce-port.uc) implements the IOCP calls, including
the distinction between peeking with NEXT CH and consuming with READ CH.
SVC 253 releases the processor while the user types. The BCI temporarily
installs MINPERM string resolution and redirects PRINTTEXT, then restores
the original vectors. The browser supplies lines, displays replies and
persists the catalogue. Neither interactive nor deck editing calls the
host compiler, linker or source saver at run time.

### Reconstructed services and limits

The [IMP adapters](examples/ecce-services.imp) reproduce the subset of
the later subsystem needed here. Director 169 and 170 connect and
disconnect each text input. The adapters keep private copies because
the login has one connection window. The 16-byte SS#ETEMP header and
workspace live in private memory. NEWGEN and RENAME request a save
through the BCI and Director when E returns. This does not implement
Edinburgh's file generations, atomic replacement or locking.
Two logins should use separate output names.

Each input and deck is limited to 65,531 bytes. Use ASCII lines ending
in LF. EDINNER discards an unterminated final line. The line port accepts
767 characters and the display retains the first 8,000 bytes between
input requests. The catalogue adapter cannot publish an empty result.
The March editor has no partitioned file support or interrupt button.
[RECAP and operator interruption](LATE-EMAS.md#june-1978-editor) are
available with the separate June 1978 editor. [CHECK and %CHECK](LATE-EMAS.md) use the same
surviving CHECKINNER. The editor continues to its save path after a
diagnostic. Use `E(OLD/.N)` to discard the output.

## Test the surviving listings

Save the eight linked printouts below under their original filenames,
plus [PUBIMPIL][pub]. Run `node verify-ecsc03.mjs DIRECTORY`.
The [verifier](verify-ecsc03.mjs) checks file hashes, reads numbered
lines and C continuations, and reduces indentation where needed for
the compiler's 72-column input. It compares the source rows printed
by 9/18 with the earlier listings after trimming surrounding whitespace.
All matched. The figures below compare the compiler summaries.

| Listing | Date | IMPS | Original code bytes | 9/18 bytes | Difference |
| --- | --- | --- | ---: | ---: | ---: |
| [IOS][io] | 26 Jan 1977 | 9/12 | 23,960 | 24,008 | +48 |
| [SERVS][serv] | 26 Jan 1977 | 9/12 | 26,624 | 26,624 | 0 |
| [INTEXT][intext] | 31 Mar 1977 | 9/14 | 2,416 | 2,448 | +32 |
| [UTILITS][util] | 31 Mar 1977 | 9/14 | 840 | 840 | 0 |
| [SOAPS][soap] | 31 Mar 1977 | 9/14 | 9,800 | 9,872 | +72 |
| [LAYOUTS][layout] | 21 Jul 1977 | 9/15 | 10,032 | 10,032 | 0 |
| [INTSYS][intsys] | 20 Oct 1977 | 9/15 | 6,792 | 6,808 | +16 |
| [SINTS][sint] | 14 Mar 1978 | 9/16 | 68,280 | 68,760 | +480 |
| [INTSYSS in PUBIMPIL][pub] | 7 May 1980 | 9/19 | 3,312 | 3,328 | +16 |

The printouts specify OPT for IOS, SERVS, LAYOUTS, SINTS and the 1980
launcher. INTEXT, UTILITS and SOAPS specify NOTRACE,OPT. For the 1977
launcher the listing says defaults, interpreted here as the IMPS bit
alone. Diagnostic table and private data sizes agree throughout. IOS
alone differs in statement count (992 versus 993) and global area
(1,640 versus 1,648 bytes). These measurements do not identify the
instructions responsible. Equal sizes cannot establish binary identity.

These figures measure recompilation of listings after column removal.
The [recovered IMPIS sources](IMP85.md) now reproduce all six IMPIL
code sizes. In SINTS the 480 extra bytes came from printer indentation
inside multiline strings. The recovered May 1980 INTSYS also reproduces
the 3,312 bytes recorded in PUBIMPIL.

The [March SINTS comparison](IMP85.md) reproduces 6,287 statements,
1,784 + 288 global bytes and 11,216 diagnostic bytes. PUBIMPIL contains
the same SINTS printout, so this is one observed 9/16 compilation.
I found 9/18 in the [ERCC07 catalogue][ercc] but no 9/16 compiler source
or executable in the indexes checked.

## Subsystem evidence

The [January 1977 file command experiment](IOS77.md) recompiles complete IOS, SERVS and CONVS modules and runs the original entry points against test system routines. It also explains the permission checks in the separate [Director disc trial](DISC78.md).

* SERVS provides C, a wrapper which calls IMPS with source, object,
  listing and fault names. It derives HELLOO, HELLOL and HELLOE from
  HELLOS when those names are absent. This supports the position of
  the listing argument. It does not establish the exact IMP syntax
  for every Edinburgh installation.
* IOS lines 772–784 pass a 32-byte record through floating registers
  0, 2, 4 and 6 across SVC 254. Lines 785–824 implement the OFFER FILE
  and ACCEPT FILE commands through separate services. This later code
  cannot settle their dispatch numbers in August 1972.
* IOS lines 993–999 preload ECSC98.PUBSYSO on machine A and
  ECSC03.PUBSYSO otherwise. The [ECSC98 directory][directory] lists
  PUBSYSL. Its six listings [match the March 1980 SYSL2 archive](IMPI85-LIBRARY.md). The installed object remains missing.
* Both launcher listings implement IIGEN by calling OUTFILE at lines
  249–252. They use the same name for the default object, PUBIMPIO.
  The 1977 variant chooses ECSC98 or ECSC03. The 1980 variant selects
  ECSC98. Neither proves that the older [8e routine](docs/intsyss-8e.txt#L583)
  used that implementation.

The subsystem objects still import system routines including LOAD,
UNLOAD, SIGNAL and file services. They have not been installed over
the reconstructed runtime.

[io]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/savssl_io.txt
[serv]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/savssl_serv.txt
[intext]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_intext.txt
[util]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_utilit.txt
[soap]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_soap.txt
[layout]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_layout.txt
[intsys]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_intsys.txt
[sint]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/impil_sint.txt
[editor]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/edsrc21.txt
[pub]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/pubimpil.txt
[directory]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/
[ercc]: https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/
