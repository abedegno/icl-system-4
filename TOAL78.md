# Graham Toal’s student command interpreter

The [surviving IMP command loop](archive/toal78/bcis.imp) runs on the paged 4/75 emulator. The first printout dates from 15 September 1978. [Graham describes it](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8157035720) as a student replacement for the restricted subsystem. It provides direct evidence of the interfaces a student program used. It cannot establish the internal implementation of Edinburgh’s official command interpreter.

[Open the interpreter in your browser](https://abedegno.github.io/icl-system-4/toal78.html) and try the commands below.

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

The trial checks all seven changeable system file names using Director 160. Only slot 1 changes. The browser opens at the subsequent login. Try `#LISTSFI`, `#BASE` and `#LISTSFI` again. The selection changes back to MANAGR.BASEFILE. Graham’s loop can still compile and run a program until QUIT. The test starts a standard login with the reset names. Restart in the browser always returns to the saved private trial.

The build transfers the saved system file names and selected object between emulator instances. The ordinary catalogue has an eight-byte local wrapper to carry its object marker outside the program header. The trial strips that wrapper and mounts the selected file read-shared. The private file and bootstrap travel separately. This reproduces the selection and fresh-login sequence with host assistance. The original Directory, installation job and private disc image have not been recovered. See [the manager trial](SYSTEM-GENERATION.md) for system-wide replacement.

## The four-word header

[ASSS, lines 27–35](docs/asss.txt#L27-L35) gives the offsets. [Figures 3 and 4, p. 215](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=3) describe the code, general linkage area pattern (GLAP) and linked lists. [MINPERMS](docs/minperms.txt#L521-L542) and [INTPERMS](docs/intperms.txt#L619-L643) supply actual six-pointer headers. The following decimal values describe this build only.

| Address | Value | Meaning |
| --- | ---: | --- |
| X'200000' | 52,544 | Length in bytes |
| X'200004' | 16 | Code begins at X'200010' |
| X'200008' | 47,912 | Start of GLAP |
| X'20000C' | 51,008 | Start of linkage data |

All offsets are relative to the start of the file and doubleword aligned. [The reconstructed entry code](archive/toal78/entry.uc) reads the file header and walks list 1 to construct descriptors for the guest linker. The list contains 47 entries including S#GO and BCIS. The guest copies the GLAP from the read-shared file, binds references in private storage and enters the replacement at X'200010' with R0 pointing to SS#BGLA. The test observes the first retired instruction and checks that the file remains unchanged.

[The packer](archive/toal78/basefile.mjs) builds the entry and stack-limit chains. The six list heads follow the PERM examples. Imports still use the emulator’s relocation records in a separate prefix. The symbol names, placement of SS#BGLA at segment 131 and the ordinary file window at segment 33 are reconstruction choices. An original linker could require other conventions. [The 1971 startup contract](SYSTEM-GENERATION.md#the-basefile-and-its-trial-installation) predates the photographs by seven years.

## What runs

1. [The transcription notes](archive/toal78/README.md) identify all twelve photographs, the join between the two fragments and the alternative text. Compiling the reading edition with only an end marker gives ten fault 28 diagnostics for missing bodies. There are no other compiler faults. That checks the syntax, not every letter.
2. [The builder](toal78.mjs) appends [a separate support file](archive/toal78/support.imp) and asks the ordinary resident IMP 9/18 compiler to compile both programs. The completed interpreter gives 424 statements and 7,448 bytes of compiler output in this build. Those figures include the additions.
3. The build takes TOALOBJ from the guest catalogue, gives its main entry the private link name BCIS and resolves its system imports against the resident services. The builder checks the complete code section against the read-shared text. The new machine starts with HELLO, PROBEO and TOALLIB in the user catalogue. TOALOBJ stays on the build machine.
4. The replacement BASEFILE retains the login and catalogue entry paths. LOGIN475 sets up the loader, PERM and signal environment and calls BCIS directly. The ordinary command parser is absent. The host supplies the initial empty activation and passes subsequent records to the waiting guest. The photographed code reads them through SIM2, checks names with EX and TRT, assembles parameters, dispatches commands and handles faults.
5. LOADCO finds ECHO and DIVIDE through TOALLIB and the [resident command adapters](archive/toal78/commands.imp) through the loader’s entry table. IMP calls the shared [IMP 9/18 compiler](src/shared-compiler.imp) in the login process. The loader leaves the first 8 KiB of SS#GLA free for compiler use. R uses the [1980 IO routine](archive/ecsc98-1980/io.imp#L812) to load a catalogue main program, save COMREG(36), call it and unload it. The trial returns a load error to BCIS because the local MESSAGE stub would terminate the login.

This establishes a working replacement in the emulator’s BASEFILE format. The photographs leave LOADCO and other bodies missing. Neither the command bindings nor the build and installation procedure can be attributed to Graham. The build still uses a host-side linker and the emulator’s login and terminal services. The private login uses segment 32 for the connected file.

The adapters target small programs with simple terminal I/O. NEW accepts up to 4096 bytes and uses a local `.END` convention. LIST truncates long output. Use simple names of up to eight characters. R accepts a single object name. The example listing comes from the compiler. The short confirmation messages come from the adapters.

## Memory and interface audit

| Evidence | Consequence for the trial |
| --- | --- |
| [INFO at X'1220'](archive/toal78/bcis.imp#L125) | The [1980 IO member](archive/ecsc98-1980/io.imp#L74) also initializes PUBADDR to this address. Its [PUBF layout](archive/ecsc98-1980/io.imp#L102) agrees on the fields through the version string at offset 64. The [trial machine](archive/toal78/machine.mjs) moves the emulator's cached command page to segment 176, page 1. A counted LOCAL string at X'1260' identifies the synthetic record. The remaining public fields are zero. |
| [BFILDATA and BFILPTR](archive/toal78/bcis.imp#L143) | BFILDATA matches the first code address. BFILPTR adds the fourth header word to X'200000', locating linkage data. The surviving loop computes both values without dereferencing them. The new guest bootstrap reads the entry list separately. |
| [COMREG](archive/toal78/bcis.imp#L103) | For a four-byte word, −978, −893, −875, −840 and −752 are respectively 3912, 3572, 3500, 3360 and 3008 bytes below word zero. The code takes the username, a masked 24-bit BGLA address, two saved TRACE values and a limit from them. Their absolute base remains unknown. The [ordinary map](COMREG475.md) starts 3072 bytes into SS#BGLA. Applying those offsets directly would reach outside it. The trial backs negative indices separately in segment 176, page 0. Director 160 supplies the login name. The private BGLA is in segment 131. |
| [SIGNAL](archive/toal78/bcis.imp#L174) | Both versions save R4–R15 in 48 bytes, store 8 in byte 44 and install handlers through entry 0. ERR saves R1, the low byte of R2 and R3. The test confirms divide weight 104 both in the output and the Director 218 dump. The program supplies USERDUMP to entry 5. That suggests a full-dump resume convention. The resident implementation normally expects a 48-byte register set. Resumption on that path, the exact semantics of entry 1 and time expiry remain unverified. |
| [LOAD specification](archive/toal78/bcis.imp#L14) | The string, two integers and three integer names match [the guest loader](src/load475.imp#L193). The call itself is missing. The replacement uses the later [SERVB RR](archive/ecsc98-1980/servb.imp#L578) sequence with type E, R12–R14, BALR and UNLOAD on normal return. A trap bypasses that normal unload. The original policy on abandoned levels is unknown. |
| [CONNECT and TRACE](archive/toal78/bcis.imp#L103) | The calls pass 7, 0, 4, a file record and a flag. FINF closely matches the later IO member's CDF. Its meaning cannot be reduced to the emulator's Director 169 mode alone. The trial returns failure and follows the original error branches. The trace targets, message delivery and service 168 remain untested. |

## Missing bodies and limits

* LOADCO calls the guest loader. DOTCO and DOLLARCO report failure. HASHCO handles #BASE and #LISTSFI using the reconstructed subsystem services. Other hash commands report that they are unavailable. Normal unprefixed calls reach LOADCO after DOTCO declines them.
* PRINTSTRING writes characters. WRITE covers positive diagnostic weights. OPT selects the parenthesized input path. GETTIM supplies no budget and CPU accounting is inactive.
* EXIST skips creation in this fixture. DELIVER is unreachable with connections disabled. SVC maps the observed QUIT request for 219 to a return from the guest login entry. It does not implement Director 219.
* [The service adapters](archive/toal78/services.imp) implement only the observed console calls and the private map. Unsupported imports stop the trial if invoked. The boot entry and adapters are modern additions.

Run `node verify-toal78.mjs` to check the incomplete listing, cold login, syntax errors, parameter continuation and limits, in-process compilation, source entry, compiler errors, listings, object replacement, dynamic calls, divide recovery and exit. Run `npm run verify:load475` to check the ordinary loader separately.
