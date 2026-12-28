# The missing March 1978 IMPI library

[IMPI 8.5](IMP85.md) needs two kinds of support. Edinburgh’s public
subsystem supplies some ordinary routines and shared data. It calls a
second group of system routines itself. The recovered source lets us
run GET INFO and follow the IMPI launcher as far as RUN. The body of
S#MDIAG remains missing.

The [EMAS-A linkage investigation](EMASA-LINKS.md) compares the printed
INTPERM addresses with the rebuilt objects and identifies the library
reports and transfer filenames worth searching for.

## What PUBSYSL contains

The [ECSC98 archive][index] has two paired sets of System 4 source and
compiler listings. Both wrappers say ARCH4/75, despite the name of the
directory in which they were subsequently stored.

| Tape | Archive date | Source | Listings |
| --- | --- | --- | --- |
| ACR095 | 27 March 1980 | [syss2][s2] | [sysl2][l2] and [pubsysl][pub] |
| ACP223 | 11 June 1980 | [syss][s] | [sysl][l] |

After removing the archive wrapper and text file header, the 180,536
bytes of PUBSYSL are exactly the concatenation of six SYSL2 listings
in the order CONV, ECCE, IO, SERVA, SERVB, SERVC. This identifies a
listing for the public subsystem. Whether the installed PUBSYSO was
built from precisely those inputs remains open.

IMPS 9/18 compiled all twelve source members unchanged with OPT.
The statement counts and global, private and diagnostic sizes agree
with their respective listings. In each set five code sizes match.
CONV gives 11,112 bytes against 11,128 in the listing. The two source
sets share byte-identical CONV and SERVB. The other four members differ.

### Which references can they satisfy?

The following table compares 4/75 linkage records after resolving
references internal to IMPI. A name match still requires checking the
argument list and the routines called in turn.

| March reference | Provider in both sets | Evidence and limits |
| --- | --- | --- |
| GETINFO | SERVB | Executed with the March launcher in the test below. |
| MACHINE | SERVB | A counted one-character string shared with INTSYS. |
| EDINNER | ECCE | The seven arguments agree with [SINT](archive/impi85/impis_sint.txt#L714), including the prompt. [June 1978 ECCE](archive/late-emas/ecces.txt#L30) also has that interface. |
| DISCONNE | SERVA | External DISCONNECT calls system DISCONNECT and CLEARUSE. [UTILIT](archive/impi85/impis_utilit.txt#L2) declares a 63-character parameter and SERVA declares 255. No execution claim. |

The IO function INSTREAM shares its spelling with SINT’s byte variable.
INTSYS needs the byte variable. The symbol type matters. Similarly,
the external DISCONNECT wrapper and system entry S#DISCON are distinct.

Both subsystem sets still **import** S#LOAD, S#SIGNAL, S#OUTFIL,
S#DESTRO, S#IOCP, S#COMREG and SSINFO. Neither exports S#MDIAG.
The [ECSC03 loader manual][manual] identifies itself as EMAS 2900.
Its DMONIT chapter concerns loader monitoring. It does not supply the
4/75 diagnostic code.

## How the launcher chooses the owner

In January 1977, [IOS][ios] lines 125–130 provided MACHINE as a
string function. [SERVS][serv] lines 175–183 provided GET INFO but
did not set a MACHINE variable. The [20 October 1977 launcher](archive/impi85/impis_intsys.txt#L21)
already expected a variable and called GET INFO before testing it.
The 1980 [SERVB](archive/ecsc98-1980/servb.imp#L125) satisfies both
requirements. This brackets a change in the interface without dating
the first installation of the surviving implementation.

The [offline test](verify-impi-library.mjs) links the complete February
1980 SERVB object to the October 1977 INTSYS used by March IMPI. It
reads PUBADDR from the compiled [IO member](archive/ecsc98-1980/io.imp#L74).
The value is hexadecimal 1220. The test supplies a synthetic public
record there and a second record through an SSINFO test entry.
GET INFO copies the delivery, user and library fields and takes the last
character of the public version string at byte offset 64. The unmodified
launcher then passes these counted strings to RUN.

| Test version | MACHINE | Argument observed at RUN |
| --- | --- | --- |
| ` 810A` | A | ECSC98.PUBIMPIO |
| ` 810B` | B | ECSC03.PUBIMPIO |

The source gives the first version as an example. B exercises the
alternative branch. The test stops at RUN and makes no claim that
either PUBIMPIO object has survived. The online terminal retains its
reconstructed GET INFO. Installing this later body would still require
a historically supported source for the two records.

## What the original callers tell us about S#MDIAG

The verifier observes registers immediately before entry to the
replacement routine in the paged interpreter. It leaves both callers
unchanged. These observations cover two different layouts.

| Test | Caller | R0 | R1 | R2 observed |
| --- | --- | --- | ---: | --- |
| %MONITOR | INTPERM | R11 minus 4 | 0 | Return address in this run |
| Read an unassigned integer | INTPERM | R11 minus 4 | 31 | 0x80808080 |
| Index 3 of array 1 to 2 | INTPERM | R11 minus 4 | 32 | 3 |
| Integer division by zero | SINT I8DIAG | SIGAREA plus 4 | 35 | 104 |

[INTPERM FTRAP](archive/impi85/impis_intperm.txt#L92) passes the
work stack address minus four and saves registers with STM 4,2.
[SINT I8DIAG](archive/impi85/impis_sint.txt#L7413) takes the signal
path, changes COMREG(36), restores the user stack and passes a pointer
to the saved counter. The third argument on an explicit monitor is an
observation only. The code does not assign it a special meaning here.

The guest also confirms a 0x60 tag on the interpreted global area and
0x66 on INTSYS. The low 24 bits of the first word at GLA+4 locate
[SINT’s diagnostic record](archive/impi85/impis_sint.txt#L1139).
Its second word matches the saved REG9. [INTSYS](archive/impi85/impis_intsys.txt#L49)
explicitly describes 0x66 as the signal to skip that frame.

Three plausible substitutes have different interfaces.

* [PDIAG](docs/pdiags.txt#L137) uses language 5, skips 0x55 and calls
  a system integer function I8DIAG. March SINT has a local routine
  named I8DIAG that calls MDIAG. Substituting PDIAG would reverse the
  direction of that call and leave a missing function.
* [SERVB MONITOR](archive/ecsc98-1980/servb.imp#L118) takes one argument.
  On the emulator the calls for 9, 29 and 35 reach SIGNAL with weights
  140, 136 and 35. This routine raises a signal. It supplies no stack
  walker or variable printer.
* [NPROC19S and IBM_IPERM97S](IMPI-SEARCH.md#the-missing-master-monitor)
  preserve other calls to MDIAG. They provide corroborating evidence
  about its arguments.

A promising archive request would ask for the **system library source,
link map or build listing** containing S#MDIAG, S#LOAD, S#SIGNAL and
SSINFO. The most useful distinguishing details are the 0x60 and 0x66
tags and the names MDACTIVE, MONFRAME, MONINFO and BRKR9AD. A copy of
PUBSYSL alone would repeat the outer library already examined.

## Reproduce

After `npm run build`, run `node verify-impi-library.mjs`. The two
archived members under `archive/ecsc98-1980` come from ACR095 SYSS2.
They are inputs to this offline experiment only.

For the full comparison download the five linked binary files in the
table into one directory, retaining their lowercase names. Run
`node verify-impi-library.mjs /path/to/directory`. The test verifies
the archive digests, extracts the members, compares the concatenated
listing and checks sizes and linkage records for both dates.

[index]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/
[s2]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/syss2
[l2]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/sysl2
[pub]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/pubsysl
[s]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/syss
[l]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/sysl
[ios]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/savssl_io.txt
[serv]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/savssl_serv.txt
[manual]: https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/loaderman
