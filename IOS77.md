# Michaelson’s file commands, January 1977

The [IOS](archive/ecsc03-1977/ios.imp), [SERVS](archive/ecsc03-1977/servs.imp) and [CONVS](archive/ecsc03-1977/convs.imp) sources come from three ECSC03 compiler listings dated 26 January 1977. These are Michaelson’s library routines. Their calls establish what this client expected from the subsystem. They do not give us the implementation of the underlying Director services.

## Build and run

Run from the repository root with the emulator modules in `docs`.

```sh
npm run build:ios77
npm run verify:ios77
npm run build:toal-disc
npm run verify:files77
npm run verify:permissions78
```

The [build](ios77.mjs) checks the recovered source hashes and runs IMP 9/18 on the emulated 4/75 with IMPS and OPT selected. To compare with the original printouts, save the three linked printouts using their archive names, then run `node ios77.mjs DIRECTORY`. It checks each listing's SHA-256 and compares every recovered row with the checked-in source. The [extractor](ecsc03-listing.mjs) reads numbered lines and C continuations, skips diagnostics and removes the ten print columns. The build removes trailing spaces and reduces excess indentation for 72-column input. Printer indentation inside multiline strings remains a source of uncertainty.

| Original listing | 9/12 statements | 9/18 statements | 9/12 code bytes | 9/18 code bytes |
| --- | ---: | ---: | ---: | ---: |
| [SAVSSL_IO](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/savssl_io.txt) | 993 | 992 | 23,960 | 24,008 |
| [SAVSSL_SERV](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/savssl_serv.txt) | 949 | 949 | 26,624 | 26,624 |
| [SAVSSL_CONV](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/savssl_conv.txt) | 425 | 425 | 10,840 | 10,712 |

Private data and diagnostic sizes agree in all three. The initialised global area is eight bytes smaller in IOS and CONVS. Matching sizes for SERVS do not prove binary identity. The original object files were unavailable for comparison.

The build writes listings and objects under `build/ios77`. Each `.o` uses the local [4/75 loader test format](verify-load475.mjs). Six big-endian words give the five section lengths and link count. The five sections follow, then the original 24-byte LPUT records, including data definitions and references. These files are for the reconstruction.

## Running the commands on disc

Open the [Director disc](docs/toal-disc.html) and log in as GUEST1 on a fresh trial pack. Try these commands on a disposable copy since they rename HELLO.

```
CNNCT(HELLO)
DISCONNECT(HELLO)
PERMIT(HELLO/GUEST2:8)
NEWNAME(HELLO/OTHER)
PERMISSION(OTHER)
QUIT
```

Log back in as GUEST1. Check the grant with `PERMISSION(OTHER)`, compile with `IMP(OTHER,OBJ)` and execute with `R(OBJ)`. The program prints 55. Use `RESTRICT(OTHER)` to remove the grant.

The [disc test](verify-files77.mjs) also removes public access to TOALBASE, grants GUEST2 shared read by name and attempts a cold login as GUEST2. After GUEST1 restricts TOALBASE the same login must fail. This tests enforcement at the actual BASEFILE connection. Ordinary commands still operate on the caller’s own working files.

The [formatter](archive/toal78/commands77.mjs) prelinks the three recovered modules and a [reconstructed IMP interface](archive/toal78/files77.imp). The latter translates the subsystem calls into requests for the [guest Director](archive/toal78/index-services.mjs). No probe records or host command handlers take part. The request layout, selector byte 119, diagnostic text, elapsed time in MESSAGE and translation of local file headers into CDF fields are reconstructions. The object type here distinguishes local compiled objects from source. Unresolved external entries trap if reached.

CNNCT supports private reads of local working files in mode 2, including the default. It records the connection on an existing guest mapping. DISCONNECT clears the index state but the terminal retains its working mapping. CLEARUSE checks connection state only. NEWNAME supports an absent destination. Replacement by NEWGEN, file offers and acceptance, partition members, scratch files and full stream management still lack working Director support. Avoid these paths on a disc you want to keep. The archived routines can stop a command on errors.

## Isolated listing tests

The [test](verify-ios77.mjs) places all three complete objects in one emulated address space with separate global areas. It resolves external references in the host and runs the [IMP caller](examples/ecsc03/test.imp) with MINPERM string resolution and the existing [Usercode output routines](examples/imp11/streams.uc). The translate table for NRES1 needs a separate PERM global area. Sharing it with SERVS corrupted the saved PERM pointer when scanning for an underscore.

The [IMP test routines](examples/ecsc03/probe.imp) stand in for missing services. They supply sample SSINFO and FINFO records and record requests in memory. An unexpected call to an unresolved routine stops the test. The verifier checks all 16 PERMS results, the printed output and the order and arguments of 21 calls.

* PERMIT on a bare file requests owner F and public 8. A named user defaults to 8. Hex 0 and hex 20 are distinct requests. The latter removes an explicit entry.
* PERMISSION displays owner, public and named rights. RESTRICT requests public zero, owner F and removal of the named entry returned by FINFO.
* NEWNAME requests RENAME for a missing destination. For an existing one it clears the use, disconnects and requests NEWGEN.
* OFFER FILE disconnects before offering. ACCEPT FILE sends the new name and then requests FHP operation 1.
* CNNCT passes 6 for an explicit shared read and 0 when the caller omits the mode. In both cases the test FINFO record returns a connection in mode 6.

Only this isolated test uses the sample records. Its coverage includes calls that remain unavailable on disc.

## What changed in the disc trial?

[IOS lines 902–912](archive/ecsc03-1977/ios.imp#L935) give the permission bits. [SERVS lines 424–471](archive/ecsc03-1977/servs.imp#L451) show the command defaults. [Rees’s description of file access](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=11) distinguishes four independent rights and describes the union with public rights.

| Permission bit | IOS label | Corresponding connection mode |
| ---: | --- | ---: |
| 8 | SR, shared read | 6 |
| 4 | SW, shared read-write | 7 |
| 2 | R, private read | 2 |
| 1 | W, private read-write | 3 |

The [disc Director](archive/toal78/disc-director.mjs) tests bit 8 for BASEFILE and bit 1 for SS#BGLA. Public rights also apply to the owner. The [disc test](verify-permissions78.mjs) changes rights in disposable copies of the browser pack and checks actual logins and retained permissions. A named shared-read grant also permits the other account to connect to TOALBASE.

Earlier packs assigned public 1 to TOALBASE. The corrected emulator interprets that as W. It never silently grants shared read. Keep any saved pack with work in it. Use the new trial pack for the two-user example.
