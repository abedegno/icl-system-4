# Can the emulator boot EMAS?

The browser runs Edinburgh IMP programs with a small set of reconstructed services. I have yet to find a complete System 4 boot image or matching source set for the supervisor, Director and command interpreter.

## Which machine?

[Edinburgh’s account](https://informatics.ed.ac.uk/icsa/research-highlights/history/emas) places EMAS on the ICL System 4/75 by 1971. The supervisor managed the machine, Director provided services within each virtual machine and the command interpreter ran above that. [Whitfield and Wight’s 1973 description](https://doi.org/10.1093/comjnl/16.4.331) is the starting point for reconstructing those interfaces.

The archive directories contain programs for several machines. I used the source headers, instructions, target-specific includes and build notes to identify each candidate.

| Material | What survives | Relevance to System 4 |
| --- | --- | --- |
| [ERCC07 user files](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/) | [IMP 9/18](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/imp918s.txt), [assembler](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/asss.txt) and [MINPERM](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/minperms.txt) | We have exercised their System 4 code. The 2900 directory name describes where they survived. |
| [Kent EMAS 2 source set](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/readme.txt) | [Loader](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/chopsupe/), [supervisor](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/supervisor/), [Director](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/director/) and [subsystem](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/) including [CLI33S](https://history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/cli33s.imp) | Bob Eager dates this snapshot to about August 1986 and identifies its target as the ICL 2900. Useful for tracing service names and responsibilities. |
| [ISUP4S](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/isup4s.txt) | Supervisor with IBM page-zero and COMF370 includes | Its header identifies EMAS/370 version 1A. The 4 in the filename is misleading. |
| [SUP22S](https://history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/sup22s.txt) | Supervisor with entry SUP29 and ID 22F | Its console banner identifies EMAS 2900. |
| [EMAS4#MUNG](https://history.dcs.ed.ac.uk/archive/os/emas/users/ecmi02/emas4%23mung.txt) | A collection of teaching files including ELIZA | The filename turned up in the [user file index](https://history.dcs.ed.ac.uk/archive/os/emas/users/index.txt). Its contents do not establish a System 4 boot path. |

## The most useful lead

[Harry Whitfield’s recollections](https://www.gtoal.com/history.dcs.ed.ac.uk/history/HarryWhitfield/index.html) identify a July 1970 System 4-75 EMAS reference manual, **EMAP/41.5/0028**, and reference copies of the source and system made in December 1970. The reference copies are a concrete target for an archive enquiry. I have no evidence of their present location or condition.

## What a boot experiment would need

1. Identify a System 4 initial loader and the matching supervisor, along with the layout of its system volume or tape. Retain the original record boundaries.
2. Trace instructions from the initial load to the first I/O or privileged operation. Use the actual code and the 4/75 manuals to specify interrupt entry, address translation, protection, timers and channel operations.
3. Establish how the supervisor loads Director, starts a process and connects the terminal. Then test the command interpreter with a recorded terminal session.

A first measurable milestone would be an original loader reading a supervisor block from an emulated device. The compiler’s successful self-build verifies a user program and leaves those machine-level behaviours untested.
