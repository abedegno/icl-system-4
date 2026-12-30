# Graham Toal and Fred Pauson’s student command interpreter

The [surviving IMP command loop](archive/toal78/bcis.imp) runs on the paged 4/75 emulator. The first printout dates from 15 September 1978. [Graham describes it](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8157035720) as a student replacement for the restricted subsystem. It provides direct evidence of the interfaces a student program used. It cannot establish the internal implementation of Edinburgh’s official command interpreter.

[Open the interpreter in your browser](https://abedegno.github.io/icl-system-4/toal78.html) and try the commands below.

The [persistent disc trial](DISC78.md) lets two users share an interpreter and select different replacements. Open [the disc terminal](https://abedegno.github.io/icl-system-4/toal-disc.html), log out with `QUIT` and download the pack. When you reopen it, the guest Director finds the selected BASEFILE in the account index.

## What belonged to the student interpreter

In [his 29 December 2026 account](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8191433265), Toal credits Fred Pauson with most of the low-level calling and trap machinery. Toal wrote most of the interface. The [photographic record](archive/toal78/README.md) gives the account and listing details.

* Ordinary commands and `#` built-ins followed the standard BCI. The students added `.` for macros and aliases and `$` for their own built-ins. In the [dispatch loop](archive/toal78/bcis.imp#L257-L308) an ordinary command can also reach DOTCO before LOADCO when QUICK is off. The loop substitutes strings in PARM. The syntax for defining the five possible pairs is lost with the missing routines.
* Toal remembers both bracketed and space-separated arguments. [OPT(22)](archive/toal78/bcis.imp#L158-L164) selects between them. He attributes the input/output convention `in1,in2/out1,out2` to individual applications parsing CLIPARAM. The interpreter should leave that decision to each command.
* Toal remembers recovering from one CPU limit and is unsure which. The [surviving handler](archive/toal78/bcis.imp#L202-L216) handles weight 132 as TIME EXCEEDED. A negative time result also produces a CPURATE diagnostic. Neither detail establishes which signals the Director allowed a user to trap.

For the front-end processor’s role in prompting, see [terminal timing](TTY77.md#echo-and-type-ahead).

## Try it locally

From the repository root, run `node toal78.mjs`. The build uses the emulator modules already in `docs`. After changing the TypeScript sources, run `npm run build` first. Wait for the guest compiler and the COMMAND prompt. Enter uppercase command names.

```text
COMMAND: IMP(HELLO,OBJ,LST)
Compiled OBJ
COMMAND: R(OBJ)
 55
COMMAND: ECHO(EDIN BURGH)
[EDINBURGH]
COMMAND: DIVIDE(12)
 21
COMMAND: DIVIDE
SIGNAL WEIGHT 104
COMMAND: ECHO(OK)
[OK]
COMMAND: QUIT
```

Use `LIST(HELLO)` to see [the sample](archive/toal78/hello.imp) and `LIST(LST)` for the IMP 9/18 listing. For another compilation, omit the listing or choose a new listing name. To enter your own source, try the following session.

```text
COMMAND: NEW(TEST)
Source: %BEGIN
Source: WRITE(6*7,1)
Source: NEWLINE
Source: %ENDOFPROGRAM
Source: .END
TEST saved
COMMAND: IMP(TEST,OBJ)
Compiled OBJ
COMMAND: R(OBJ)
 42
```

ECHO and DIVIDE are [new test routines](archive/toal78/probes.imp). DIVIDE divides 42 by the length of the parameter. With no parameter, a processor exception reaches the photographed ERR handler. The surviving code prints the weight and returns through RESTACK. Try entering `ECHO(ONE` and then `TWO)` at the continuation prompt.

For the browser trial, run `node toal78.mjs --browser` and open
`build/toal78/index.html` directly in a modern browser. The single HTML file
contains the emulator and a private volume. The browser executes the guest code locally. Restarting opens a fresh login. Run `npm run build:toal78` to refresh the standalone GitHub Pages copy in `docs/toal78.html`. The trial stays separate from EMAS 729, the 1969 reconstruction and the normal late EMAS-A volume.

## A private installation

[Millard, Rees and Whitfield, p. 218](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=6) describe selecting another basefile in a user's index and starting a new process. Replacing MANAGR.BASEFILE for everyone required a separate manager operation. The photographs do not say how Graham installed his copy, or whether he did. TOALBASE and GUEST1 are local names.

Run `node verify-toal78.mjs` for the full cycle. The standard interpreter first rejects a text file. It then executes the [SETBASE case](src/hash-command.ts) adapted from [NPROC19S, lines 882–899](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/nproc19s.txt). The old interpreter can still execute FILES after the change.

```text
#SETBASE(TOALBASE)
BASEFILE SET TO TOALBASE
#LISTSFI
USER NAME: GUEST1
BASE FILE: TOALBASE
...
LOGOFF
PROCESS STOPPED
```

The trial checks all seven changeable system file names using Director 160. Only slot 1 changes. The browser opens at the subsequent login. Try `#LISTSFI`, `#BASE` and `#LISTSFI` again. The selection changes back to MANAGR.BASEFILE. Graham’s loop can still compile and run a program until QUIT. The automated test starts a standard login with the reset names. The browser only starts a replacement login automatically when switching from TOALBASE to NEXTBASE. Restart in the browser always returns to the saved private trial.

The local test uses one time-sharing machine throughout. At logoff the emulator retains the account’s directory, export index and allocated disc segments. The next login reads TOALBASE from that directory. After #BASE and QUIT, the standard interpreter can run OBJ from the same catalogue. The host carries the system file names across logins, removes the catalogue’s eight-byte object wrapper and mounts the selected file read-shared. The browser starts with a saved catalogue containing the source and module files. The original directory, installation job and disc image remain missing. See [the manager trial](SYSTEM-GENERATION.md) for system-wide replacement.

A second login, GUEST2, runs MANAGR.BASEFILE while GUEST1 runs TOALBASE. Both compile a different program to OBJ. The test checks for two simultaneous readers of IMP 9/18 and compares the physical frame at the compiler entry in each process. Their programs print 55 and 17 respectively.

## Rebuilding the interpreter from its own prompt

The [1976 EMAS Users’ Guide, printed page 52](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=56) calls the command LINK. It describes both a dialogue and a control file. The next page explains why ordinary programs seldom needed it. The loader could follow external references automatically at run time.

The surviving [EMAS 2900 subsystem build script](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/link.txt) uses LINK to combine subsystem objects into SSZ0302. MODIFY then changes dynamic references, renames entries and satisfies data references. This is evidence for how a later Edinburgh subsystem was built. The file contains command input. I could not identify the original 4/75 LINK implementation or a build script for BCIS.

In the browser or the local terminal, start from a fresh private login and enter the following commands. PACKO is already present. If you omit the PACK compilation you can also omit the CPU limit command.

```text
.CPULIMIT(5,0)
IMP(BCIS,BCIO)
IMP(PACK,PACKO)
LINK(RELINK)
#SETBASE(NEXTBASE)
QUIT
#LISTSFI
IMP(HELLO,OBJ)
R(OBJ)
```

The second login should report NEXTBASE. HELLO prints 55. The host starts the new process after QUIT and uses the selection recorded by Director 161. The photographs contain a QUIT path. They do not establish Graham’s installation procedure. Restarting the page restores the original saved trial.

For the interactive route, enter LINK with no parameter in place of LINK(RELINK). Reply to each prompt as follows.

```text
COMMAND: LINK
LINK: MOD0
LINK: MOD1
LINK: MOD2
LINK: MOD3
LINK: MOD4
LINK: MOD5
LINK: MOD6
LINK: BCIO
LINK: .END
OBJECT: NEXTBASE
```

[RELINK](archive/toal78/relink.txt) holds the same replies. The Users’ Guide documents the prompts, terminator and control file. The [command adapters](archive/toal78/link.imp) reserve NEXTBASE and LASTBASE for the following local recipe. Other output names select the ordinary linker.

| Input | Role |
| --- | --- |
| MOD0 | Entry and catalogue requests |
| MOD1 | File commands and compiler interface |
| MOD2 | Compiler preparation |
| MOD3 and MOD4 | Program file writer and reader |
| MOD5 | Local BUILD stub |
| MOD6 | Runtime, loader, streams, signal handlers and command adapters |
| BCIO | Recompiled command loop with the missing bodies supplied separately |

### Rebuilding the support modules

To rebuild from the source files, start a fresh session and use the following sequence. Allow extra CPU time for the runtime. This procedure also rebuilds the ordinary linker. PACK builds the subsystem itself.

```text
.CPULIMIT(5,0)
IMP(SRC0,MOD0)
IMP(SRC1,MOD1)
IMP(SRC2,MOD2)
IMP(SRC3,MOD3)
IMP(SRC4,MOD4)
IMP(SRC5,MOD5)
IMP(SRC6,MOD6)
IMP(JOIN,JOINO)
IMP(PACK,PACKO)
IMP(BCIS,BCIO)
LINK(RELINK)
#SETBASE(NEXTBASE)
QUIT
```

The [two-generation test](verify-toal-rebuild.mjs) removes all private object and library files from the starting catalogue. After login it rebuilds the modules, selects the new file and repeats the build under NEXTBASE using LINK(AGAIN) and #SETBASE(LASTBASE). The two names avoid overwriting a connected file. Both logins compile and run HELLO.

Each installation needs a single six-list program file. PACK relocates the compact compiler records and leaves the call displacements in the file. The [guest entry code](archive/toal78/links.uc) fills the private call slots. A tag at byte 31 and a displacement at byte 32 of a reference are local extensions. The [login routine](archive/toal78/vectors.imp) finds its service vectors in list 1. There is no TOALBOOT or NEXTBOOT.

### Direct entry from Director

[The EMAS Director, printed page 13](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=16) describes the connections made at process startup. Director uses the subsystem identifiers in the user's file index. The code starts in segment 32 and is shared read-only. The data file is writable and private. Director transfers control to the code and indicates the data location. [Printed page 4](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=8) describes the small loader in Director's own segment 3. That describes a different entry sequence.

For the late trial, the [low-page gate](src/shared-program.ts) skips the #BCI mount and installation. It connects the selected BASEFILE and creates and connects SS#BGLA. The branch at decimal 190 goes straight to X'200010', the first instruction after the four-word header. Graham’s [BFILDATA calculation](archive/toal78/bcis.imp#L143) independently gives that address. The trial passes the address of SS#BGLA in R0 and the code origin in R10. The report does not specify those registers. The private data address is fixed at segment 131. The trial still uses a scratch file for SS#BGLA and leaves the second subsystem identifier empty.

During LINK, [PACK](archive/toal78/pack.imp) reads ENTRY from the guest catalogue. Its two parts are [entry.uc](archive/toal78/entry.uc) and [links.uc](archive/toal78/links.uc). The guest assembles both as one deck, then places the 624 bytes of Usercode before MOD0. The [builder](toal78.mjs) includes the ASSEMBLE routine from Edinburgh's [ASSS](docs/asss.txt#L60) in PACK source. The file connection replaces the outer driver. The routine uses smaller name and reference tables, omits terminal input and suppresses the final listing. It retains the mnemonic tables, expression evaluator, reference resolution and instruction emission. These changes are confined to the trial.

On first entry the code builds a dictionary in SS#BGLA at offset 57344, copies the GLAP and binds references. The two PERM descriptors reside in the file. The stack chain head and the registers saved during a first call occupy private storage. Byte 204 on the low page lets subsequent activations reuse the bindings. These placements and the entry sequence are reconstructions. The former 1,080-byte startup image is absent from both the saved volume and the login path.

Run `node verify-toal-entry.mjs` to assemble the deck independently, compare each byte with the installed file, then log in with an empty private directory. In a second test, a temporary ENTRY contains an extra eight bytes immediately before MAIN. The guest must assemble the changed source, shift the IMP code by eight bytes and run HELLO from the new installation. The trace starts during process creation, before the initial terminal wait. It checks the branch into BASEFILE, the absence of the old #BCI mount and execution path, and the first instruction's register state.

This tests a subsystem login on a running machine. The emulator still starts the process and mounts the selected catalogue extent. The existing machine provides Supervisor, Director, MINPERM and the shared IMP compiler. The machine setup still boots the ordinary manager to make the compiler available. Skipping #BCI applies to the private login. The ordinary terminal retains its own startup procedure. No Edinburgh binary of Graham's subsystem was available for comparison.

### Comparing compiler output

The full source rebuild produces 15 differences from the initial BASEFILE. An [independent compiler trace](verify-toal-padding.mjs) records each LPUT request for section 4. All 15 positions are gaps where the compiler reserves space without writing bytes. The test checks their values and compares the two successive private builds byte for byte.

| Module | Object offsets, decimal | What the trace shows |
| --- | --- | --- |
| MOD6 | 30012–30015, 30262–30263, 30401–30403 | All nine unwritten positions in the 688-byte shared table differ. The code occupies 29,704 bytes. |
| BCIS | 7193–7195, 7205–7207 | Six of the ten unwritten positions in the 776-byte table differ. They immediately follow the counted strings [MESSGTXT and SS#MESSL](archive/toal78/bcis.imp#L71). |

The [IMP compiler](docs/imp918s.txt#L2239) emits each nine-byte string and rounds the next address to a word boundary. In the full rebuild BCIS follows PACK. The six bytes spell AUR and SEC. The same positions in PACK’s shared table hold [the AUR mnemonic and the last three characters of CSEC](docs/asss.txt#L89). Compiling BCIS first in the short recipe leaves the original BASEFILE unchanged on relinking. The tests retain both compiler outputs without clearing the padding.

Run `node verify-toal-rebuild.mjs` after `npm run build:toal78`. The faster `node verify-toal-compound.mjs` checks the ordinary linker separately.

### LINK and MODIFY for ordinary programs

[LINK27S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/system/link27s.imp) reads to .END, asks for the output name and tests COMREG(27) for MAP. [MOD27](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/managr/mod27.imp) lists 19 operations and their prompts at lines 80–98. Both are for the 2900. Their list numbers and option masks cannot be assumed to apply to the 4/75.

The [May 1970 Primary Subsystem Reference Manual, Note 8](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=60) gives MAP as bit 15 and NOLIST as bit 1 in COM(27). The trial uses those values. LINK27S uses X'20000' for MAP.

The [guest linker](archive/toal78/join.imp) accepts up to 32 objects, one main program in first position if present, up to 112 exports and a single segment of output. It keeps code and GLA origins separate for each procedure. The ordinary object uses a local seventh list for IMP 9/18 relocation records. PARM(MAP) prints relative origins in hex. PARM clears the selection. Try the following with the supplied library object.

```text
IMP(HELLO,OBJ)
PARM(MAP)
LINK
OBJ
PROBEO
.END
PAIR
PARM
MODIFY(PAIR,NEWOBJ)
RENAME
ECHO,REPLY
.END
CLOSE
R(NEWOBJ)
```

MODIFY requires a fresh output name. RENAME and REDIRECT change procedure entries and references independently. RENAMEDATA and REDIRECTDATA do the same for data. MAKEDYNAMIC and MAKESTATIC move procedure references between lists 2 and 3. Enter one name or comma-separated pair per line. The [compound program test](verify-toal-compound.mjs) checks the lists themselves, calls a renamed procedure twice and reads an initialised integer from a separately compiled module. It also checks rejection of a misplaced main program.

## The four-word header

[ASSS, lines 27–35](docs/asss.txt#L27-L35) gives the offsets. [Figures 3 and 4, p. 215](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=3) describe the code, general linkage area pattern (GLAP) and linked lists. [MINPERMS](docs/minperms.txt#L521-L542) and [INTPERMS](docs/intperms.txt#L619-L643) supply actual six-pointer headers. The following decimal values describe this build only.

| Address | Value | Meaning |
| --- | ---: | --- |
| X'200000' | 62,432 | Length in bytes |
| X'200004' | 16 | Code begins at X'200010' |
| X'200008' | 55,520 | Start of GLAP |
| X'20000C' | 60,768 | Start of linkage data |

All offsets are relative to the start of the file and doubleword aligned. [The reconstructed entry code](archive/toal78/entry.uc) reads the file header and walks list 1 to construct descriptors for the guest linker. The list contains 51 entries including S#GO and BCIS. The guest copies the GLAP from the read-shared file, binds references in private storage and enters the replacement at X'200010' with R0 pointing to SS#BGLA. The test observes the first retired instruction and checks that the file remains unchanged.

The standard guest interpreter compiles [PACK](archive/toal78/pack.imp) and runs it as PACKO. It creates TOALBASE through Director services 162, 169 and 170. The private interpreter repeats the procedure under different output names to keep its current code connected.

### The six linkage lists

The [May 1970 Primary Subsystem Reference Manual, §3.1.3](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20Primary%20Subsystem%20Reference%20Manual%20%28needs%20fixing%29.pdf#page=27) predates BCIS. We use its rules where the surviving listings allow a comparison. Non-positive links terminate a chain.

| List | Behaviour in the [guest loader](archive/toal78/links.uc) |
| --- | --- |
| 1 | Relocate entry points into the process dictionary. |
| 2 | Bind static procedure references in the private GLA. |
| 3 | Enter the first-call routine. A missing resident name goes through the guest BIND gate to LOAD. The loader patches the private descriptor. |
| 4 and 5 | Match a data reference against an export in the same file and check its minimum length. Cross-file data exports remain open. |
| 6 | Link the native pair to the previous stack-limit item. PACK supplies the compact stack limit during construction. |

[The linkage tests](verify-toal-lists.mjs) assemble MINPERMS and INTPERMS and pass their actual references and stack items through the guest code with a supplied dictionary. They do not execute the complete PERMs. Separate synthetic cases exercise deferred references, data lengths and negative links. The six heads can include empty lists. TOALBASE itself needs only a subset.

Run `node verify-toal-link.mjs` against the rebuilt browser volume for a separate list 3 test. It enters a small IMP main program at the terminal, compiles it and uses the interactive LINK dialogue. The replacement main calls ECHO twice and waits at a TEST prompt. The test checks the two replies, the self-pointer in the fourth word, both the native and compact descriptors, and the unchanged read-shared file. This exercises first-call lookup through TOALLIB without adding a reference to the photographic listing.

## What runs

1. [The transcription notes](archive/toal78/README.md) identify all twelve photographs, the join between the two fragments and the alternative text. Compiling the reading edition with only an end marker gives ten fault 28 diagnostics for missing bodies. There are no other compiler faults. That checks the syntax, not every letter.
2. [The builder](toal78.mjs) appends [a separate support file](archive/toal78/support.imp) and asks the ordinary resident IMP 9/18 compiler to compile both programs. The completed interpreter gives 453 statements and 8,000 bytes of compiler output in this build. Those figures include the additions.
3. PACK takes TOALOBJ from the guest catalogue and gives its main entry the private link name BCIS. The replacement build uses BCIO instead. Both read the same seven support files.
4. The replacement BASEFILE retains the login and catalogue entry paths. LOGIN475 sets up the loader, PERM and signal environment and calls BCIS directly. The ordinary command parser is absent. The host supplies the initial empty activation and passes subsequent records to the waiting guest. The photographed code reads them through SIM2, checks names with EX and TRT, assembles parameters, dispatches commands and handles faults.
5. LOADCO finds ECHO and DIVIDE through TOALLIB and the [resident command adapters](archive/toal78/commands.imp) through the loader’s entry table. IMP calls the shared [IMP 9/18 compiler](src/shared-compiler.imp) in the login process. The loader leaves the first 8 KiB of SS#GLA free for compiler use. R uses the [1980 IO routine](archive/ecsc98-1980/io.imp#L812) to load a catalogue main program, save COMREG(36), call it and unload it. The trial returns a load error to BCIS because the local MESSAGE stub would terminate the login.

The photographs leave LOADCO and other bodies missing. Neither the command bindings nor the build and installation procedure can be attributed to Graham. The private login uses segment 32 for the connected file.

The adapters target small programs with simple terminal I/O. NEW accepts up to 4096 bytes and uses a local `.END` convention. LIST truncates long output. Use simple names of up to eight characters. R accepts a single object name. The example listing comes from the compiler. The short confirmation messages come from the adapters.

## Memory and interface audit

| Evidence | Consequence for the trial |
| --- | --- |
| [INFO at X'1220'](archive/toal78/bcis.imp#L125) | The [1980 IO member](archive/ecsc98-1980/io.imp#L74) also initializes PUBADDR to this address. Its [PUBF layout](archive/ecsc98-1980/io.imp#L102) agrees on the fields through the version string at offset 64. The [trial machine](archive/toal78/machine.mjs) moves the emulator's cached command page to segment 176, page 1. A counted LOCAL string at X'1260' identifies the synthetic record. CPU475 refreshes PGTURNS at offset 40 from the process meter. Other public fields remain unpopulated. |
| [BFILDATA and BFILPTR](archive/toal78/bcis.imp#L143) | BFILDATA matches the first code address. BFILPTR adds the fourth header word to X'200000', locating linkage data. The surviving loop computes both values without dereferencing them. The code at the start of BASEFILE reads the entry list separately. |
| [COMREG](archive/toal78/bcis.imp#L103) | For a four-byte word, −978, −893, −875, −840 and −752 are respectively 3912, 3572, 3500, 3360 and 3008 bytes below word zero. The code takes the username, a masked 24-bit BGLA address, two saved TRACE values and a limit from them. Their absolute base remains unknown. The [ordinary map](COMREG475.md) starts 3072 bytes into SS#BGLA. Applying those offsets directly would reach outside it. The trial places word zero at +4096 in segment 131. The five words now share one address calculation with positive COMREG accesses. Director 160 supplies the login name. |
| [SIGNAL](archive/toal78/bcis.imp#L174) | Both versions save R4–R15 in 48 bytes, store 8 in byte 44 and install handlers through entry 0. ERR saves R1, the low byte of R2 and R3. The test confirms divide weight 104 both in the output and the Director 218 dump. The program supplies USERDUMP to entry 5. That suggests a full-dump resume convention. The resident implementation normally expects a 48-byte register set. Time expiry reaches weight 132. Full-dump resumption and the exact semantics of entry 1 remain unverified. |
| [LOAD specification](archive/toal78/bcis.imp#L14) | The string, two integers and three integer names match [the guest loader](src/load475.imp#L193). The call itself is missing. The replacement uses the later [SERVB RR](archive/ecsc98-1980/servb.imp#L578) sequence with type E, R12–R14, BALR and UNLOAD on normal return. A trap bypasses that normal unload. The original policy on abandoned levels is unknown. |
| [CONNECT and TRACE](archive/toal78/bcis.imp#L103) | The calls pass 7, 0, 4, a file record and a flag. FINF closely matches the later IO member's CDF. Its meaning cannot be reduced to the emulator's Director 169 mode alone. The trial returns failure and follows the original error branches. The trace targets, message delivery and service 168 remain untested. |

### The negative offsets

The later [SSOWNF](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/ssownf.imp) places ABGLA, DELIVERYCHANGED, INHIBITMESSAGES, SSCURBGLA and SSMAXBGLA before SSCOMREG(0:60). That ordering offers an explanation for accessing private state with negative subscripts. SSOWNER follows the array, whereas Graham reads the user name below word zero. Copying this layout would therefore give the wrong address. [TOTAL0302LS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0302ls.imp) loads the option pair at COMREG(27) from C_INITPARMS at line 2311. Lines 5890 and 6004–6006 distinguish delivery changes from inhibiting messages. These later fields do not establish where the 1978 options or the two saved TRACE words were stored.

The [option experiment](verify-toal-options.mjs) supplies nonzero answers for 18 and 22 in the missing OPT body. The [photographed code](archive/toal78/bcis.imp#L158) uses 22 to switch from parentheses to a space and newline. The [dispatch sequence](archive/toal78/bcis.imp#L280) uses 18 to skip DOTCO for an unprefixed command. The experiment compiles and installs that variant. PROMPT TEST: fails to load, .PROMPT TEST: changes the prompt, IMP HELLO,OBJ compiles and R OBJ prints 55. The ordinary trial keeps both answers at zero.

### TRACE and messages

Toal recalls that an early version logged commands to the two students’ accounts on different hosts. They later removed the feature. [TRACE](archive/toal78/bcis.imp#L103-L140) runs at startup and has two destinations. The photographs obscure their names and this fragment does not establish per-command logging.

He also recalls placing one-line messages in unused space behind the read pointer of MANAGR’s circular SUGGEST file. New suggestions could overwrite them. BCIS checked at login and on return to the command prompt. Toal was unsure whether this version used that scheme. The transcription tentatively reads MESSGTXT and SS#MESSL and [calls DELIVER conditionally](archive/toal78/bcis.imp#L257). Its body is missing. There is no basis yet for treating either name as the SUGGEST file.

The [1971 reference manual, Z3.2.9–10](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=67) identifies 168 as setting file permissions. Its eight-character filename, six-character user and integer permission match P5F. Service 169 mode 7 permits shared reading and writing. BCIS requests mode 7 for MESSGTXT and SS#MESSL, and passes 15 to 168. The meaning of a blank username in this version and the message record layout remain uncertain.

There is a date mismatch in TRACE. The [1971 service 195](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=87) updates a delivery string. The September 1978 listing passes integers 8 and 1 and reads back strings from different fields. Implementing the older service literally would not satisfy those calls. There is partial corroboration in [TOTAL0302LS, UINFS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0302ls.imp#L12714). Its delivery enquiry uses Director DSFI item 1, the same number passed by DELIV. Its surname enquiry uses item 18. That leaves NAM’s 8 and the placement of the reply unresolved. The trial takes the photographed connection-failure path and leaves DELIVER dormant.

## Missing bodies and limits

The separate [resident command trial](BCIS-SEARCH.md) tests the 1976 QUICKSEARCH and FULLSEARCH rules against a guest-built BASEFILE. It also tests the case switches, parameter substitution, an experimental alias and masked interrupts. Run `npm run verify:bcis-resident` to build the offline terminal.

* LOADCO calls the guest loader with the first eight characters of the verb, following the [1976 Users’ Guide, chapter 18](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=113). HASHCO handles #BASE, #SETBASE and #LISTSFI. DOTCO and DOLLARCO support an experimental subset of the photographed names. Try .PROMPT(Next:), .SHIFT, .NOSHIFT and $MON. The switch assignments, toggle behaviour and defaults are provisional.
* PRINTSTRING writes characters. WRITE covers positive diagnostic weights and counts. OPT selects the parenthesized input path. GETTIM uses Director 215. The [1971 reference manual, Z3.3](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=71) specifies seconds from the current run time and a range of 1 to 7199. The [.CPULIMIT trial](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=127) accepts minutes and seconds. A loop with .CPULIMIT(,1) reaches Graham’s TIME EXCEEDED branch. The emulator posts expiry at scheduling boundaries. Service 214 uses estimated instruction times and private page transfers. Counts omit shared-file traffic and do not reproduce Edinburgh’s charging policy.
* EXIST skips creation in this fixture. DELIVER is unreachable with connections disabled. The [print-room command](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=128) gives no evidence for the internal message format used by BCIS. SVC maps the observed QUIT request for 219 to a return from the guest login entry. It does not implement Director 219.
* [The service adapters](archive/toal78/services.imp) implement only the observed console calls and the private map. Unsupported imports stop the trial if invoked. The boot entry and adapters are modern additions.

Run `node verify-toal78.mjs` to check the incomplete listing, cold login, syntax errors, parameter continuation and limits, in-process compilation, source entry, compiler errors, listings, object replacement, dynamic calls, divide recovery and exit. Run `npm run verify:load475` to check the ordinary loader separately.

## Testing the surviving macro loop

The [definition table](archive/toal78/bcis.imp#L66-L73) contains the four-character entries `DEF ` and `CLEA`. Only the [substitution loop](archive/toal78/bcis.imp#L259-L271) survives. It works on PARM after the command name has been read. This is evidence for parameter substitution. It cannot establish how an alias for a command name was installed or expanded.

Run `node verify-toal-macros.mjs` for a controlled experiment. The [test](verify-toal-macros.mjs) replaces the initial empty state in a disposable copy with five invented pairs, then has the guest compile, link, select and restart BCIS. The substitution instructions are unchanged.

| Input to ECHO | Observed effect |
| --- | --- |
| `@X@X` | Both matches become `@Y`, then the next pair turns both into `OK`. |
| `@Z` | The third pair produces `@X`. The first pair is never revisited. |
| Seven copies of `@L` | Expanding each to ten characters trips the 63-character guard. BCIS returns to command input. |

The loop searches again after each substitution within a pair. A definition that reproduces its own key can loop indefinitely. We do not know what validation the missing code performed. The normal disc starts with zero pairs. No speculative definition syntax is installed.

## SUGGESTION and the two message files

The [1976 guide, p. 126](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=130) documents the user command SUGGESTION. It asks for a surname and text ending in an asterisk. It gives no file layout. Toal [recalls](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8191433265) using spare space in a circular MANAGR file.

In [TOTAL0115S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp), line 52 names SUBSYS.SUGGESTION. Lines 7131–7201 connect it, check the available space and advance CURRENT TOP. This later 2900 routine returns flag 89 on insufficient space. It shows no wraparound in that operation. It cannot supply the missing 4/75 cyclic layout or explain [BCIS’s two connections](archive/toal78/bcis.imp#L128-L141). DELIVER remains unimplemented.

## Looking for Pauson’s copy

The [twelve photographs](https://gtoal.com/emas/) remain the direct evidence. [Toal identifies](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8191433265) ECMU10 as Fred Pauson’s AI2 account and credits him with most of the low-level calling and trap code. This supports joint authorship. It does not identify the author of every instruction. The two readings of the interrupt branch are preserved in the [transcription notes](archive/toal78/README.md).

I found no ECMU10, Pauson or BCIS match in the [EMAS archive catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt), [users index](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt), [DEIMOS index](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/index.txt) or [DVD comparison](https://gtoal.com/history.dcs.ed.ac.uk/archive/diffs.txt). ECMI01.ECMU05 and ECMI01.ECMU19 are different names.

**Update.** Graham has since pointed us to [four NEWCLI listings in ZESZ01’s GT directory](NEWCLI.md). The same directory contains SYSTEM4 and NOTIFY material. The search below concerns the two ECSLIB parent files, whose contents we still cannot compare directly.

The first search turned up one lead. The archive catalogue at lines 2884–2900 lists a 16-member partitioned file ECSLIB.TOALS dated 10 August 1981. Its members include NEWCLI, SYSTEM4 and NOTIFY. The [Edinburgh directory](https://history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/) and [Toal mirror](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/) expose TOALS_VIEW extracts. I could not retrieve the parent or those three members. Repeated catalogue paths have the same header fields and do not establish independent surviving copies. A copy of the partitioned file would allow comparison with BCIS. The names alone establish no connection with Pauson or the 1978 interpreter.

### A second partitioned file

The [archive catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt) records a second candidate. The two headers differ. The date here is the catalogue date, which does not date individual members.

| Name | Date | Catalogue lines | Allocated bytes (hex) | Members |
| --- | --- | --- | --- | --- |
| ECSLIB.TOALS | 10 August 1981 | 2884–2900 | 21000 | 16 |
| ECSLIB.GT | 14 September 1981 | 2963–2980 | 36000 | 17 |

GT lists every TOALS member in the same relative order, including SYSTEM4, NOTIFY and NEWCLI. It adds TELETEXT before VIEWDIR. All ten available pairs of VIEW extracts compare byte for byte, including the [GT preface](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/gt_view_preface.txt), [TOALS preface](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/toals_view_preface.txt), GETUSERS and USERS1 through USERS8. Those matches support a relationship between the collections. They tell us nothing about changes to the three missing members. Neither parent file nor the requested members were available under their expected names in the [public extraction directory](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecslib/emas-2900/). The two older extraction directories named in the catalogue returned 404 on the mirror.

I also searched the decompressed [2900 boot distribution](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/emas2900boot.tar.gz) and the bin, emas and txt representations of the four [DEIMOS RX02 discs](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/). The 2,654,208 bytes at offset 508928 of the decompressed distribution match [boottape.bin](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/boottape.bin) exactly. I searched each stream case-insensitively as ASCII and EBCDIC CP037 for ECSLIB.GT, ECSLIB.TOALS, TOALS, NEWCLI, SYSTEM4, NOTIFY, BCIS, ECMU10 and PAUSON. None matched. These are overlapping representations of five media items. The search cannot exclude compressed, fragmented or renamed material.
