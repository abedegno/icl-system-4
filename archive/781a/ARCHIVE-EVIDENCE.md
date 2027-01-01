# Dating the System 4 archive commands

The clearest surviving description of the interaction is on printed
pages 41–42 of the December 1976 Edinburgh guide. It changes two
assumptions in the [781A trial](VOLUMES.md). A named search shows one
version at a time, starting with the newest. On accepting a restore the
subsystem gives the user the prompt back. The operator message comes
later. No verified 781A source listing was located for either command.

## System 4 evidence

| Source | What it establishes |
| --- | --- |
| [October 1972 user manual, scan 42](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=42) | Describes daily protection and private retrieval through the Service Support Unit. It predates the interactive example. |
| [Wight, Report 5 §§2–5](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%205.ocr.txt) | The March 1974 account places archive indexes in MANAGR files shared with user subsystems. RESTORE sends VOLUMES a tape address. It checks identity before adding the file. The archiver produces a printed record of files copied or destroyed. The report describes four 800 bpi decks and a transfer rate of 120,000 bytes/s. |
| [December 1976 guide, scan 40](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=40) | RENAME changes the disc name and retains protection and permissions. The trial has no OFFER service. |
| [Guide, scan 45](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=45) and [scan 65](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=65) | FINDFILE prints a qualified name, archive date and size in pages. A named search prompts to continue. With the name omitted, the second parameter selects a destination. The examples include the line printer and an ordinary file. |
| [Guide, scan 46](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=46) | An optional archive date selects an older copy. The name must be free both at submission and at completion. Rename an existing disc file first. A user can issue other commands or log out before completion. A restored file begins unprotected with default permissions. |
| [Guide, scans 89–90](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=89) | Describes two System 4 machines sharing four decks and a later 1600 bpi service. The user tape interface explicitly distinguishes a write-ring mount. Its private tape syntax is separate from the operator dialogue. |
| [January 1978 update, scan 28](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide_Update_1.pdf#page=28) | Refers readers to FILES and adds an optional permissions argument to RESTORE. This third argument concerns access, not a destination name. The trial keeps the earlier two-argument form. |

The 1976 guide supplies a later System 4 witness for details Wight
leaves open. The exact introduction dates of the named search prompt,
date argument and response wording remain uncertain. The virtual
addresses, archive run dates, deck selectors, spool layout, request
queue, timings and operator panel are reconstruction choices.

## Catalogue and source checks

The [Edinburgh catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt)
lists 183 distinct ARCH4/75 names in the copy examined. The 1978
[ECSC98.HELPFILE](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/helpfile),
[1979 HELPTEXT](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/helptext2)
and [1980 HELPTEXT](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/helptext)
describe utility commands LOCATE, PRUNEARCHIVES and RECOVER. RECOVER
uses the subsystem restore service and rejects an existing name.
[ARCHIE2S](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/archie2s)
contains numerical work on observations. Its name is a false lead.

The [March 1978 Operations note](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/Operations.pdf#page=1)
assigns System 4 tape reloads to the 2900 VOLUMS process. The
[1979 Volumes note](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/Volumes.pdf#page=10)
describes operator requests and chapter ranges, and [scan 14](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/Volumes.pdf#page=14)
checks the date of the last write-ring mount for tape reuse.
[SEPRTN14S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/seprtn14s.imp)
lines 3042–3067 pass a file and optional date to DRESTORE.
[VOLS20R](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/volumes/vols20r.imp)
lines 234–235 and 3116–3134 distinguish 4/75 tape headers and suppress
incompatible permission data. These are later compatibility records.
No 2900 operator verbs or tape header structures were imported. See
[the 18C binary investigation](../../VOLUMS18.md) for the remaining gaps.
