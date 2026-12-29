# Graham Toal’s student command interpreter

The [surviving IMP command loop](archive/toal78/bcis.imp) runs on the paged 4/75 emulator. The first printout dates from 15 September 1978. [Graham describes it](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8157035720) as a student replacement for the restricted subsystem. It provides direct evidence of the interfaces a student program used. It cannot establish the internal implementation of Edinburgh’s official command interpreter.

[Open the interpreter in your browser](https://abedegno.github.io/icl-system-4/toal78.html) and try the commands below.

## Try it locally

From the repository root, run `node toal78.mjs`. The build uses the emulator modules already in `docs`. After changing the TypeScript sources, run `npm run build` first. Wait for the guest compiler and the COMMAND prompt. Enter uppercase command names.

```text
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

ECHO and DIVIDE are [new test routines](archive/toal78/probes.imp). DIVIDE divides 42 by the length of the parameter. With no parameter, a processor exception reaches the photographed ERR handler. The surviving code prints the weight and returns through RESTACK. Try entering `ECHO(ONE` and then `TWO)` at the continuation prompt.

For the browser trial, run `node toal78.mjs --browser` and open
`build/toal78/index.html` directly in a modern browser. The single HTML file
contains the emulator and a private volume. The browser executes the guest code locally. Restarting opens a fresh login. Run `npm run build:toal78` to refresh the standalone GitHub Pages copy in `docs/toal78.html`. The trial stays separate from EMAS 729, the 1969 reconstruction and the normal late EMAS-A volume.

## What runs

1. [The transcription notes](archive/toal78/README.md) identify all twelve photographs, the join between the two fragments and the alternative text. Compiling the reading edition with only an end marker gives ten fault 28 diagnostics for missing bodies. There are no other compiler faults. That checks the syntax, not every letter.
2. [The builder](toal78.mjs) appends [a separate support file](archive/toal78/support.imp) and asks the ordinary resident IMP 9/18 compiler to compile both programs. The completed interpreter gives 424 statements and 7,448 bytes of compiler output in this build. Those figures include the additions.
3. A new machine starts with a trial BASEFILE and only TOALOBJ, PROBEO and TOALLIB in the saved user catalogue. A small guest entry calls R475 on TOALOBJ at the first console activation. The host supplies an empty activation and then passes terminal records to the waiting guest. BCIS runs as a loaded main program. The emulator still supplies login, the underlying command framework, paging and the terminal.
4. The original code reads records through SIM2, parses prefixes, validates names with EX and TRT, assembles parameters, selects a switch destination and handles faults. The guest loader resolves ECHO and DIVIDE through TOALLIB. Only the demonstration commands and support routines were added. The original command repertoire cannot be recovered from the table of names alone.

## Memory and interface audit

| Evidence | Consequence for the trial |
| --- | --- |
| [INFO at X'1220'](archive/toal78/bcis.imp#L125) | The [1980 IO member](archive/ecsc98-1980/io.imp#L74) also initializes PUBADDR to this address. Its [PUBF layout](archive/ecsc98-1980/io.imp#L102) agrees on the fields through the version string at offset 64. The [trial machine](archive/toal78/machine.mjs) moves the emulator's cached command page to segment 171, page 1. A counted LOCAL string at X'1260' identifies the synthetic record. The remaining public fields are zero. |
| [BFILDATA and BFILPTR](archive/toal78/bcis.imp#L143) | The program expects data at X'200010' and adds the word at X'20000C' to X'200000'. This places the expected file header in segment 32. Our shared BASEFILE text is in segment 230. Segment 32 is the file window. The surviving code computes those two values but never follows them. A working prompt does not validate the file layout. |
| [COMREG](archive/toal78/bcis.imp#L103) | For a four-byte word, −978, −893, −875, −840 and −752 are respectively 3912, 3572, 3500, 3360 and 3008 bytes below word zero. The code takes the username, a masked 24-bit BGLA address, two saved TRACE values and a limit from them. Their absolute base remains unknown. The [ordinary map](COMREG475.md) starts 3072 bytes into SS#BGLA. Applying those offsets directly would reach outside it. The trial backs negative indices separately in segment 171, page 0. Director 160 supplies the login name. The private BGLA is in segment 131. |
| [SIGNAL](archive/toal78/bcis.imp#L174) | Both versions save R4–R15 in 48 bytes, store 8 in byte 44 and install handlers through entry 0. ERR saves R1, the low byte of R2 and R3. The test confirms divide weight 104 both in the output and the Director 218 dump. The program supplies USERDUMP to entry 5. That suggests a full-dump resume convention. The resident implementation normally expects a 48-byte register set. Resumption on that path, the exact semantics of entry 1 and time expiry remain unverified. |
| [LOAD specification](archive/toal78/bcis.imp#L14) | The string, two integers and three integer names match [the guest loader](src/load475.imp#L193). The call itself is missing. The replacement uses the later [SERVB RR](archive/ecsc98-1980/servb.imp#L578) sequence with type E, R12–R14, BALR and UNLOAD on normal return. A trap bypasses that normal unload. The original policy on abandoned levels is unknown. |
| [CONNECT and TRACE](archive/toal78/bcis.imp#L103) | The calls pass 7, 0, 4, a file record and a flag. FINF closely matches the later IO member's CDF. Its meaning cannot be reduced to the emulator's Director 169 mode alone. The trial returns failure and follows the original error branches. The trace targets, message delivery and service 168 remain untested. |

## Missing bodies and limits

* LOADCO calls the guest loader. DOTCO and DOLLARCO report failure. HASHCO reports that it is unavailable. Normal unprefixed calls reach LOADCO after DOTCO declines them.
* PRINTSTRING writes characters. WRITE covers positive diagnostic weights. OPT selects the parenthesized input path. GETTIM supplies no budget and CPU accounting is inactive.
* EXIST skips creation in this fixture. DELIVER is unreachable with connections disabled. SVC maps the observed QUIT request for 219 to a return to the enclosing guest command. It does not implement Director 219.
* [The service adapters](archive/toal78/services.imp) implement only the observed console calls and the private map. Unsupported imports stop the trial if invoked. The boot entry and adapters are modern additions.

Run `node verify-toal78.mjs` to check the incomplete listing, cold login, syntax errors, parameter continuation and limits, dynamic calls, divide recovery and exit. Run `npm run verify:load475` to check the ordinary loader separately.
