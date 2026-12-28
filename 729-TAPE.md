# From MAGIPLS to a bootable 729 disc

Run `node --test 729-tape-tests.mjs`. The [tests](729-tape-tests.mjs)
take the packaged 729 volume through both tape formats, compare every byte
of the resulting disc, load it on a fresh machine, log in and run `WORK`.

## What survives

Edinburgh’s [MAGIPLS listing](docs/magipls.txt) describes two tape formats.
Its loader runs in P3, waits in P2 and returns to P3 on channel completion.
The [original tape experiments](TAPE.md) establish the position of the first
Supervisor block relative to the tape mark. The new test takes the same path
through entry to P2.

There is another useful constraint when examining a possible tape. At lines
104–114 MAGIPLS shifts the first word of the Supervisor header right by 12,
then **enters the read loop unconditionally**. A count of zero still causes
a second page read. BCT then decrements zero to −1 and branches again.
A candidate containing only one page cannot work with this listing.
The test gives the loader a zero count, a second page and an idle instruction
at the proposed entry point. The tape adapter reports end of tape on the
third page request. No instruction in the payload asks for that read.

## Where the reconstruction starts

The magnetic tape Supervisor has yet to be identified. The two pages loaded
at hexadecimal 3000 and 4000 here contain a [new recovery routine](729-tape.mjs)
and an empty buffer. There is no evidence that Edinburgh used this recovery
procedure, that MAGIPLS accompanied release 729, or that a surviving file
archive can be restored as a system disc this way.

The host builds a test tape using the synthetic IPL envelope and skipped blocks
from the [tape adapter](src/tape.ts). It assembles the unchanged, digest-checked
MAGIPLS listing and the local recovery code with the TypeScript assembler
using Edinburgh's ASSS opcode table. The host appends the RDU pages in disc
order, one per block. The number of pages and the tape format are fixed in
the recovery code when the test tape is built.

A dummy disc chain satisfies the machine constructor. A tape load resets
the same processor before it executes any disc instructions. Neither drive
initially contains the 729 volume. MAGIPLS supplies P2 with the entry in
R12 and the buffer in R13. The recovery routine then does the following.

1. Read a block with SDV, poll with TDV and apply the MAGIPLS channel status
   mask. For a 4,120-byte block a chained read overwrites the 24-byte prefix.
2. Check the first 24 bytes against [the reconstructed IPL](docs/729ipl.uc)
   and retain the first disc page at hexadecimal 5000.
3. Write the other pages to the blank spare through the [local 729 disc
   interface](src/emas729.ts), using selector 305 and polling 296.
4. Write the retained IPL page last, unload the tape and idle. The test
   mounts that spare for a separate disc IPL.

An invalid IPL leaves the entire spare blank. A final block short by 96 bytes
leaves the intervening pages on disc and the IPL page blank. The test checks
the residual count in the channel status word. These checks detect transfer
and header faults. They cannot detect arbitrary changes to a full-length
data block. End-to-end byte comparison belongs to the test harness.
