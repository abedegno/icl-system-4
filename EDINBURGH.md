# Edinburgh LOGO and Hamish Dewar’s POP2

[Open the browser demonstration](docs/edinburgh.html) or use Node after building the project. Start with LOGO 2.7. The same example works on 7.2. Starting another program clears the session.

| Source and companion file | Date printed by the program | Statements compiled by IMP 9/18 | What ran |
| --- | --- | ---: | --- |
| [OLDLOGOS](docs/ecmi05/oldlogos.txt) and [OLDNAMES](docs/ecmi05/oldnames.txt) | 8 December 1975 | 4,096 | LOGO 2.7, including list operations and a user procedure |
| [AI2LOG72](docs/ecmi05/ai2log72.txt) and [LOGNAM72](docs/ecmi05/lognam72.txt) | 16 January 1979 | 7,625 | LOGO 7.2 with the same input and a GT42 drawing |
| [POP2V11S](docs/ecmi05/pop2v11s.txt) | 8 January 1978 | 2,210 | V1.1 with an experimental dictionary, including both factorial examples |

The dates identify the surviving revisions. None establishes the date of the first implementation. The following commands use the archived source bytes in [ECMI05](docs/ecmi05/). Each interpreter invocation compiles the selected interpreter on the emulated 4/75.

```sh
npm run build
node edinburgh.mjs logo < docs/ecmi05/ai2logo.in
node edinburgh.mjs logo72 < docs/ecmi05/ai2logo.in
node edinburgh.mjs pop2
node edinburgh.mjs pop2 --reconstructed < docs/ecmi05/factorial.in
node edinburgh.mjs probe
node --test edinburgh-tests.mjs
```

For interactive input omit the redirection. Use upper case for LOGO. In these versions of LOGO an apostrophe introduces a formal parameter and a colon retrieves its value.

```text
PRINT FIRST [EDINBURGH LOGO]
TO DOUBLE 'N
10 OUTPUT :N + :N
END
PRINT DOUBLE 21
```

The interpreter prints `EDINBURGH`, acknowledges `DOUBLE DEFINED` and prints `42`. It retains the definition for further calls in that session. The example deck also exercises infix addition and multiplication.

## The archival trail

Graham Toal’s [Edinburgh Computer History Project correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) identifies Peter Ross’s account as the source of the AI2LOGO recovery (lines 16518–16520). On 3 November 2002 he also reported finding Hamish’s POP2 in Ross’s files (21724–21733). Robin Popplestone [credits Hamish Dewar with the IMP implementation](https://poplogarchive.getpoplog.org/popplestone/umass-files/Popplestone-broad-spectrum.pdf#page=7).

All five files come from the [ECMI05 account directory](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/). [OLDLOGOS line 4530](docs/ecmi05/oldlogos.txt#L4530) names OLDNAMES. [AI2LOG72 line 8313](docs/ecmi05/ai2log72.txt#L8313) names LOGNAM72. Each interpreter builds its own tables from that file. In 7.2 the switch number occupies a halfword, allowing entries above 255. Both runners verify the [SHA-256 hashes](src/edinburgh.ts) before compilation.

The [separate POP2 language collection](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/pop2/POP2V11S) has the same 58,536 bytes. The [10 January 2003 directory listing](https://web.archive.org/web/20030110045908id_/http://www.gtoal.com/athome/edinburgh/pop2/) shows one file, POP2V11S, dated 8 November 2002. I retrieved the [12 March 2003 capture](https://web.archive.org/web/20030312231521id_/http://www.gtoal.com/athome/edinburgh/pop2/POP2V11S) and compared it byte for byte with the ECMI05 listing. They match. The [C translation](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/pop2/pop2.c) describes itself as incomplete and still refers to POPSET11.

The [AI2LOGO language collection](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/ai2logo/README) distinguishes the original listing from conversions for later IMP systems. I tried [ai2logo.i](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/ai2logo/ai2logo.i) as supplied. IMP 9/18 rejects the declaration of REROUTECONTINGENCY and then reports the unresolved call. This source uses DRESUME and advertises version 9.10. The [archived AI2LOGOY](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/ai2logo/emasfiles/ai2logoy) contains the 9.10 banner and LOGNAM910. Its name alone cannot establish a 4/75 executable. Neither 9.10 file is used here.

## The missing dictionary

The original [POP2 startup](docs/ecmi05/pop2v11s.txt#L2034) prints its banner, obtains a 262,144-byte work area, defines stream 15 as ECMI05.POPSET11 and calls [SETUP](docs/ecmi05/pop2v11s.txt#L2002) 214 times. SETUP packs names, reads hexadecimal fields and assigns values. Entries marked with an exclamation mark initialise successive variables beginning at [NIL](docs/ecmi05/pop2v11s.txt#L119). Ordering matters. Supplying a list of familiar POP2 words would leave their executable meanings uncertain.

I found no POPSET11 in the [public user index](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt), the ECMI05 and POP2 directories or the available Wayback index for Graham’s former POP2 directory. The [LOGOPOP wrapper](docs/ecmi05/pop2v11s.txt#L2129) also asks for LOGSET11. The missing LOGO extension mentioned in the correspondence is distinct from the base dictionary. Neither absence proves loss.

Normal startup stops at the first unsatisfied read. The CLI returns status 2. If a candidate is recovered, `node edinburgh.mjs pop2 path/to/POPSET11` supplies the bytes to stream 15. Further services may be required.

### Running with the reconstructed dictionary

Select **Start POP2 · reconstruction** in the [browser](docs/edinburgh.html), then **Run example**. The command line equivalent is `node edinburgh.mjs pop2 --reconstructed < docs/ecmi05/factorial.in`. Omit the redirection for an interactive session.

```text
function fact n;
  if n = 0 then 1
  else n * fact(n-1)
  close
end;
fact(fact(3)) =>
** 720
```

The [1968 collection, scan page 13](https://bitsavers.trailing-edge.com/pdf/univOfEdinburgh/POP-2_Papers_1968.pdf#page=13) prints a loop and a recursive definition side by side. [Scan page 29](https://bitsavers.trailing-edge.com/pdf/univOfEdinburgh/POP-2_Papers_1968.pdf#page=29) gives the nested call and answer. The [tests](edinburgh-tests.mjs) run each definition in a fresh session, using ASCII arrows and a terminating semicolon. This exercises the reader, compiler and execution routines in the unchanged 1978 listing. It also checks that a definition survives the next prompt.

The [generator](reconstruct-popset.mjs) produces the [experimental 214 records](docs/ecmi05/popset11-reconstructed.txt). Positions here start at zero. No original dictionary bytes were available for comparison.

| Positions | Evidence and choices |
| --- | --- |
| 0–5 | The initial value of UNDEF fixes position 1. SETUP mentions NIL as an example of self-reference. [Sections 2.5–2.6](https://bitsavers.trailing-edge.com/pdf/univOfEdinburgh/POP-2_Papers_1968.pdf#page=34) support self-referencing UNDEF and TERMIN. The private TERMINVAL mask and the placement of TRUE are hypotheses. |
| 6–47 | [Compiler dispatch](docs/ecmi05/pop2v11s.txt#L1707) subtracts WORDMIN and divides by 16. The C labels identify 41 syntax entries. Slot 19 is vacant in this reconstruction. The state masks use D handlers and the surviving state constants. Several masks are permissive, so invalid syntax may pass. |
| 48–183 | SETUP takes the opcode from the cell position. The generator uses 100 quoted X labels, with T for CHARIN and CHAROUT. Addition occupies hexadecimal 96 and multiplication 98. VARBIT and the low priority bits together control when the compiler emits an operation. Priorities follow [arithmetic](https://bitsavers.trailing-edge.com/pdf/univOfEdinburgh/POP-2_Papers_1968.pdf#page=42) and [lists](https://bitsavers.trailing-edge.com/pdf/univOfEdinburgh/POP-2_Papers_1968.pdf#page=57). The 1978 comment for hexadecimal 91 uses a backslash that ISO TO POP discards. Its spelling remains open. |
| 184–213 | PRIMLIM is provisionally placed after IDENTFN. [Class initialisation](docs/ecmi05/pop2v11s.txt#L2072) requires eight consecutive cells from INTGR and substitutes FUNCTION in the third position. The surrounding names, values and gaps are uncertain. |

The 40 marked addresses follow the declaration order. Two of these are private. Another 48 cells use `_CP` to allocate private, unassigned words without introducing names. These include internal instruction positions and eleven unfilled tail positions. Their original contents are unknown.

**How it reaches the prompt.** The file ends after record 214. The standalone stream service supplies one end marker (ISO 25). [ITEMISE](docs/ecmi05/pop2v11s.txt#L536) returns TERMINVAL and [READ PROGRAM ITEM](docs/ecmi05/pop2v11s.txt#L620) substitutes GOON. The interpreter returns through [RESET](docs/ecmi05/pop2v11s.txt#L2087), prints SETPOP and selects stream zero. The comment about compiling SYSLIB suggests further startup material may have followed the records. None is supplied here.

This runs in the standalone 4/75 laboratory. The host supplies TEST INT with no pending interrupt and computes FRACPT for real output using host arithmetic. The tests cover grouping, division, powers, lists and recovery from one syntax error. Full error handling and the original library contents remain unresolved. The [paged login](#pop-2-in-a-paged-login) uses separate guest service routines.

### Separate arithmetic diagnostic

The [diagnostic](docs/ecmi05/pop2-probe.imp) inserts test code into an in-memory copy of the interpreter and supplies three **experimental** records on stream 15.

```text
NIL!0R
+_96000001
*_98000001
```

The original SETUP reads all three. The first entry stores a pointer in NIL (`!`) and makes the cell refer to itself (`R`). The diagnostic checks that property. The two underscores introduce direct values selected from the [add](docs/ecmi05/pop2v11s.txt#L838) and [multiply](docs/ecmi05/pop2v11s.txt#L861) cases. The test uses [WORDLOOK](docs/ecmi05/pop2v11s.txt#L432) to look up each operator, SAVE to put tagged integers on the stack and [EXECUTE](docs/ecmi05/pop2v11s.txt#L647) to evaluate (6 × 7) + 3. It returns through RESUME and prints 45.

The declarations constrain the relative order of 40 variables from NIL to DEBSP. Other records can intervene. System function suffixes S and T incorporate the position of a word cell, so a plausible name alone cannot recover an entry. This experiment bypasses the POP2 language reader and compiler. It establishes neither the spelling nor the order of the original 214 records.

## Turtle graphics

In the standalone browser select **Run GT42 example**. The [input deck](docs/ecmi05/rosette.in) starts a fresh 7.2 session and draws 24 squares, turning 15 degrees after each square. To draw interactively, start 7.2, enter `GT42`, then try `FD 100`, `LT 90` and `FD 100` on separate lines.

[AI2LOG72](docs/ecmi05/ai2log72.txt#L6888) requests ECMI05.EXEC26, then [patches the display program](docs/ecmi05/ai2log72.txt#L2667). The [display model](src/gt42.ts) records the words written by SET and SETN. The interpreter calculates the movement and [encodes the turtle outline](docs/ecmi05/ai2log72.txt#L2719). The renderer reads the signed short vectors and intensity bit using the [DEC GT40/GT42 guide, figure 17](https://bitsavers.org/pdf/dec/graphics/VT11/EK-GT40-OP-002_GT40_GT42_Users_Guide_Feb75.pdf#page=42). The rosette starts at (512, 512) and ends at (508, 516) in this implementation. No correction closes the gap.

The March 1983 [AI2LOGLB archive file](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/ai2logo/emasfiles/ai2loglb) supplies an independent lead. Run `node inspect-ai2loglb.mjs path/to/ai2loglb` to check its hash and decode the 160 slots. The 20-byte entries start at 0x1024. For 46 names including CH3, VECORPOINT, LOAD42, GRADV and DLAST, the offset 0x43 from 0x1CA4 leads to the length-prefixed name **ECMI05.GT42SYS**. The index also associates EDINNER with ECMI05.EDINNERY. It contains neither the implementations nor the values of the graphics constants. This later library cannot establish the exact 1979 configuration.

Both GT42SYS and EXEC26 remain missing. The model acknowledges LOAD42, uses local tokens for the service names and assumes addresses for GRAPHP and DLAST. JavaScript supplies sine, cosine and square root, with conversion to and from hexadecimal floating point. Gradual vectors render immediately. Display text, device timing, the external processor and physical turtle are outside this model.

## POP-2 in a paged login

Log in at the [EMAS terminal](docs/terminal.html) with `GUEST1` and `DEMO`. Choose **Load POP-2 + reconstructed dictionary** once. The browser checks POP2V11S against the archive hash before saving it. Both files stay in the login catalogue. Compile the interpreter once with the normal guest command.

```text
IMP POP2V11S,POP2OBJ
2210 STATEMENTS COMPILED SUCCESSFULLY
POP2OBJ · 27680 object bytes
```

The byte count is the compiler report for this build. On subsequent logins start at `POP2`. When a user library is selected, include the object in its search path or use `USERLIB()` to return to ordinary catalogue lookup.

```text
POP2
function fact n;
  if n = 0 then 1 else n * fact(n-1) close
end;
fact(fact(3)) =>
rev([1 2 3]) =>
.END
FILES
```

Look for the 8 January 1978 banner, SETPOP, `** 720` and `** [3 2 1]`. The final directory contains POP2V11S, POP2OBJ and POPSET11. POPTEMP and the definition of FACT last only for the activity.

### What runs where

* The guest's IMP 9/18 compiler reads POP2V11S, and [PACKOBJ](src/program-file.ts) writes the program file. The [command interpreter](src/bci.ts) and [Director](src/terminal-boot.ts) search the normal exports for POP2. The file can have a different name. The older `.POP2` spelling forwards to the same lookup. Neither command silently recompiles the source.
* The [P1 loader](src/pop2-load.ts) uses the [same IMP program-file reader as IMPI](src/impi-load.ts). It connects the object read-only through Director 169 and disconnects with 170. It copies the sections, applies relocation records, links EVENT by its exported name, builds the external descriptors and transfers control to POP2 with an empty parameter. Unsupported library calls stop if reached. This is a single-module loader. Its addresses, service bindings and stack size are reconstruction choices.
* [Dewar’s startup](docs/ecmi05/pop2v11s.txt#L2038) requests a 262,144-byte work file and skips its first 16 bytes. [Reconstructed Usercode](src/pop2-guest.ts) checks those arguments, asks the reconstructed Director to create 64 pages and connects them for writing in four adjacent segments. The mapping, header fields and file lifetime are reconstruction choices.
* The guest checks the exact DEFINE string for stream 15. The login's POPSET11 stands in for the qualified ECMI05 file. Guest Usercode uses Director 169 to open the text file in the same read-only window that the loader just released. Guest code reads its catalogue length, skips the local text marker and supplies ISO 25 at the end. The interpreter reads all 214 entries and switches to stream zero itself.
* INT, INTPT and FRACPT run as guest instructions. The conversion uses the same AW alignment technique as [IMP 9/18](docs/imp918s.txt#L8514). These routines cover the tested numeric range. TEST INT reports no pending interrupt. Other streams, CPU time, transcendental functions and full monitor recovery remain unsupported. Some run-time errors can end the activity.

The [tests](edinburgh-tests.mjs) compile the unmodified source in a fresh login, delete the test copy of the source and rename the object to DEWAR. After restart they block the host source, object-library, interpreter-file and stream-input helpers while starting POP2. They also inspect the active file connections and run two logins on the same scheduler. One test gives REV a different spelling in a private copy of the dictionary. Each session uses its own spelling and keeps its own value for the same variable. The distributed file is unchanged.

### How POP-2 starts from the system volume

After the command search the reconstructed Director issues local request 249. [POSTJOB](src/terminal-boot.ts) checks the system directory entry for `#POPBOOT`, its backing address and its 16-byte header. It fills the same transfer table that IMP and RUN use. The [Supervisor’s CREATEP loop](src/runq.ts) reads that table and transfers the following five ranges into the login's activity space. Addresses and lengths are decimal.

| Source | Activity address | Bytes | Contents |
| --- | ---: | ---: | --- |
| File + 256 | 12,800 | 4,608 | P1 start instructions, IMP loader and globals |
| File + 4,864 | 393,216 | 3,328 | Runtime services and work area |
| Login + 1,301 | 913,408 | 9 | Counted file name selected by the guest |
| File + 8,192 | 0 | 4,096 | MINPERM low page |
| File + 12,288 | 1,750,000 | 4,096 | MINPERM high page |

The first range crosses a 4 KiB transfer boundary. The entry loads registers 10–13 and starts the loader, which opens the selected program file. The loader resolves the export `POP2` independently of the file name. The interpreter and dictionary remain user files.

The 16 KiB system file, its name, layout and request number are local reconstruction choices. The [offline builder](make-terminal-volume.mjs) supplies the first volume. For subsequent builds the guest compiles [POPLDS](docs/poplds.txt) with IMP 9/18 and assembles [POPRTS](docs/poprts.txt) and MINPERMS with Edinburgh’s ASSS. [SYSGEN](docs/sysgens.txt) links the result without reading the previous `#POPBOOT`. The high page comes from the command PERM environment built in the same run from [PERMRTS](docs/permrts.txt). See [system generation](EMAS.md#generating-a-system-volume) for the link restrictions. The original Edinburgh installation procedure and full system library remain unknown.

The host mounts the volume, clears the activity's working storage, resets Director state, starts the scheduled activity and emulates the transfer channel, paging and terminal. It no longer supplies a POP-2 image, entry registers or resolved file name separately. A missing or damaged header stops startup before the transfers. This check does not authenticate the payload. Earlier saved volumes without the file still boot their existing commands. The [standalone demonstration](docs/edinburgh.html) retains its independent startup path.

## Text LOGO in a paged login

In the [terminal](docs/terminal.html) log in with `GUEST1` and `DEMO`. Choose **Load LOGO sources** to save the four files in the catalogue. Enter `.OLDLOGO` or `.AI2LOGO`. Try the DOUBLE example above. Enter `.END` on its own line and issue `FILES` to inspect the catalogue. The four files persist in the saved login. Procedures defined during the session disappear on exit.

The dotted commands are local extensions. TypeScript retrieves the source and dictionary, runs the compiler on the emulated CPU, prepares the image and copies the dictionary into the activity. [Guest Usercode](src/logo-guest.ts) reads the dictionary fields, handles terminal I/O and passes recovery registration to the reconstructed Director through service 218. The activity shares the login's paged memory. This is a limited runtime for these two listings. It uses a fixed clock, a synthetic user and an empty master file. File creation, permissions, stream housekeeping and time-limit requests at startup are acknowledged without providing those facilities. Graphics are available only in the standalone session.

## Reconstruction boundary

The [standalone runner](src/edinburgh.ts) uses the existing [IMP compiler and MINPERM support](src/imp-self.ts). The chosen compiler option word is 0081007C hexadecimal. No evidence fixes the original build options. The command entry and stack layout are local. A stack starting at 65536 allows room for 7.2’s private data. POP2’s external EVENT reference resolves to the EVENT routine in the same listing.

In standalone mode TypeScript supplies the terminal, dictionary input, a simulated username, an empty directory, scratch storage and a fixed clock. It acknowledges startup requests for recovery and time limits. There is no persistent filing system in that mode.

The [Usercode manual](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf#page=165) describes LCDR and LPER in §§6.8.2–3. [Compare](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf#page=176) and [multiply and divide](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-50%204-70%20Usercode%20Ref%20Manual.pdf#page=180) explain the short floating-point operations. Short multiplication produces a long result. Short division retains the low half of the destination. [Tests](edinburgh-tests.mjs) exercise those distinctions. Full floating-point exception behaviour remains outside the demonstration.

## Other Edinburgh listings

To repeat the compiler checks, download the named text files from [ECSC04](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/). After building, pass the files to `node check-edinburgh-sources.mjs skimps.txt iskimps.txt dcapas.txt imcasss.txt load11s.txt asst11g.txt ilaps_ilap4.txt`. The script reports unresolved routine references from the objects and exits with a failure status if any compilation fails. These checks used unedited listings. The [SKIMP experiment](SKIMP.md) separately demonstrates execution of SKIMPS and SKIMPAIS. The other entries below are compilation checks.

| File | IMP 9/18 result |
| --- | --- |
| skimps.txt | 1,491 statements |
| iskimps.txt | 1,534 statements |
| dcapas.txt | 2,077 statements |
| imcasss.txt | 435 statements |
| load11s.txt | 24 statements |
| asst11g.txt | Syntax errors at DUMPBIN and INSTF |
| ilaps_ilap4.txt | Emulation stopped with an unsupported RR opcode during compilation |

SKIMPS defines input as SKIMPPS followed by SKIMPI and output as SKIMPO. The [SKIMP collection](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/skimp/) provides a separate source of grammar material for comparison. [DCAP](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/dcapdoc.txt) assigns circuit elements to chips. [ILAP 4.1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/ilaps_ilap4.txt) describes IMP77 routines for producing CIF 2.0 integrated circuit layouts. LOAD11S emits encoded bytes and a checksum. ASS11 in ASST11G is the PDP-11 assembler.

The [Edinburgh Prolog ZIP](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/prolog/edinburgh/emasprolog.zip) contains a manual for EMAS 2900 and a main module named newprolog/pl2900.imp. No 4/75 port has been established from this material. For ECCE, [DEVTR910 line 1728](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/devtr910.txt#L1728) explicitly identifies its EDINNER call as the editor entry. This explains the EDINNERY entry in AI2LOGLB. The implementation remains unverified.

## Prolog before the 2900

There were Edinburgh Prolog systems before the surviving EMAS implementation. Machine identification matters here.

* The [Computer History Museum’s Prolog archive](https://softwarepreservation.computerhistory.org/prolog/) includes Warren’s account of running Marseille Prolog on Edinburgh’s DEC-10. His EPILOG guide dates from 1974. His [13 September 1975 compiler listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/prolog/warren/Warren-Prolog_Compiler-1975_09_13.pdf#page=1) identifies DEC-10 machine code on its first page. This is surviving early compiler material for another architecture.
* The same [historical catalogue](https://softwarepreservation.computerhistory.org/prolog/) dates Luís Damas’s IMP implementation for EMAS to 1980. The [1981 material in the Bundy collection](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/prolog/SPG/emas_1981.pdf) includes EMAS 2972 job banners from ECMI02. A job banner identifies where the listing was produced. It cannot establish that a previous port existed.
* The [Edinburgh distribution](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/prolog/edinburgh/emasprolog.zip) contains 2900-specific code and documentation. The [ECMI05 XLISP example](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/xlisp_prologlsp.txt) is a separate Lisp lead.

I found no evidence in these materials for a System 4 Prolog executable or an IMP listing intended for the 4/75. Earlier Edinburgh use of Prolog is well documented. A separate 4/75 port remains an open question.

## AI2LOGO in the resident login

Open the [shared compiler terminal](docs/terminal.html?loader=475),
log in with `GUEST1` and `DEMO` and select **Load LOGO sources**.
Enter each line separately.

```
PARM(NOLIST)
IMP AI2LOG72,LOGOBJ
.AI2LOGO
PRINT FIRST [EDINBURGH LOGO]
TO DOUBLE 'N
10 OUTPUT :N + :N
END
PRINT DOUBLE 21
.END
```

IMP 9/18 compiles 7,625 statements. The five sections total 173,304
bytes before packing. The object occupies 48 pages in the catalogue.
LOGO prints EDINBURGH and later 42. On subsequent logins, enter
`.AI2LOGO` directly. The [cold boot test](verify-logo475.mjs) keeps
just LOGOBJ and LOGNAM72. Run it with `node verify-logo475.mjs` after
`npm run build`.

The three-segment object buffer is a local change to the shared compiler
profile. Its export table and allocation map sit beyond the buffer.
A three-segment Director connection covers the compiler report at the
end of segment 34, so IMP saves and restores the two counts across SAVE.
The guest produces the object and unpacks it on request. The
[terminal adapter](src/logo-guest.ts) still relocates it, installs the
text services and supplies the dictionary. The dot command is local.
The standard terminal retains its separate compilation path.

The [POP2 source](docs/ecmi05/pop2v11s.txt#L2060) chains the parameter
file after POPSET11. [LOGOPOP](docs/ecmi05/pop2v11s.txt#L2129) adds
ECMI05.LOGSET11 to that chain. Running the independent AI2LOG72
interpreter with LOGNAM72 tells us nothing about the contents of that
missing POP-2 extension.
