# Assembling the 729 reconstruction

The [Edinburgh source](https://history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/asss.txt)
identifies itself as EMAS ASSEMBLER RELEASE 2 VERSION 1. Its [local copy](docs/asss.txt)
specifies the four header words at lines 28–34 and issues LPUT calls at lines 50–54.
The archive path alone cannot establish which assembler was in service on the date of EMAS 729.
The seven Usercode units, the disc layout and the generation procedure here are reconstructions.

## From the source file to SYSOBJ

[The cold build](729-assembly.mjs) checks the digest of ASSS and compiles it unchanged
with IMP 9/18 on the emulator under host control. It installs a low page, global area
and five text pages at sites 170–176. Sites 180–186 hold the CONTROL, DUMP, MAIN,
DISPATCH, PERM, LOADER and IPL decks in that order. Each file starts at byte
1728 within its site. COMREG(46) addresses the 24-byte input header.

The wrapper defines the code start at byte 16. Each numeric ORG becomes relative
to that start. ASSS resolves the forward references to LIMIT after doubleword
alignment, so the input contains no precomputed object length. The GLA and load
data both start at the end of the file.

During [GENERATE](docs/729users.txt), P1 executes ASSS in the paged machine.
The [LPUT entry](src/imp-self.ts) at offset 1432 saves the code address.
A local Usercode exit at 3884 checks the address and section lengths, copies
up to 4096 bytes of aligned code into the job output buffer after a 48-byte
prefix and returns through SVC 2. The [guest linker](docs/729links.txt)
takes the relevant spans from SYSOBJ. The output prefix and the exit are
local interfaces. The TypeScript assembler still builds the exit at cold
build time. This step carries the prepared assembler forward to the next
volume.

## Independent check

Run `node 729-assembly-proof.mjs` from the repository. The probe keeps an
in-memory copy of the RDU and substitutes ASSS for the ordinary IMP command,
using MAINS as a scratch input. That lets it inspect SYSOBJ after each job.
It checks the transfers and assembler banner and compares each complete
padded section against the bootstrap TypeScript assembler, including ORG
gaps. It then changes BALR to BADX and requires an assembly failure with no
writes to either site of the preceding object. The probe exercises the guest
job path in isolation. The [integration tests](729-tests.mjs) also generate a disc and boot it twice,
changing the IPL deck between generations.

Agreement checks the translation of these seven decks. Both assemblers
derive from the same source, and there is no original EMAS 729 binary here
for independent comparison.
