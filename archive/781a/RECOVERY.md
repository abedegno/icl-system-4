# Restoring a 4/75 from magnetic tape

A machine with an empty file store and a zero-filled RDU can boot the
[recovery reel](../../docs/781a/recovery.tap) on drive 210 and read a
system dump on drive 211. Edinburgh’s [MAGIPLS](../../docs/magipls.txt)
loads a small [replacement Supervisor](cold/restore.imp). This program
writes the discs, then stops. The machine can now IPL from disc.

## Try it in the browser

For a quick test, download the [boot reel](../../docs/781a/recovery.tap)
and [example dump](../../docs/781a/211-DUMP.tap). Open [blank discs on
GitHub Pages](https://abedegno.github.io/icl-system-4/781a-ipl.html?recover)
and start at step 3. To make your own tapes, start at step 1.

1. Open the [781A cold boot page](../../docs/781a-ipl.html) on a server
   serving `docs/`. Follow the example to save a different program for
   each user. Leave both signed on at the command prompt.
2. Open **Operator typewriter**. Select **Save boot reel** and then
   **DUMP to tape**. Keep the dump private. It includes the entire active file store,
   including both accounts, system files and any old allocated blocks.
3. Choose **Recover on blank discs**. In the new tab select
   `EMAS-781A-IPL.tap` for 210 and `EMAS-781A.tap` for 211. Press
   **Mount and boot**. Leaving 210 empty selects the packaged boot reel.
   The operator log reports the number of pages written by the guest.
4. Sign on as GUEST1 and GUEST2 with DEMO. Enter `RUN(O)` on both.
   The example prints 42 and 55. Try `IMP(S,O)` to exercise the recovered
   compiler. Reload this tab to mount its recovered discs again.

Each new recovery gets a separate browser database. Keep the new URL
to remount that installation. The original installation stays in place.
There is no fallback to `system.bin` on a recovery URL. The browser still
needs the emulator scripts. Use only dumps you trust, since the recovered
machine executes programs from them.

For a reproducible pair of example tapes run
`node archive/781a/example-reels.mjs`. It starts from clean packaged
media, compiles the two examples, checks the restored pages and runs
the recovered objects before writing `210-IPL.tap` and `211-DUMP.tap`
in `build/781a/example-reels/`.

## What runs where

* The [running P2](cold/dump.imp) scans logical file pages 0–93,061,
  the portion of the store used by this trial, followed by all 52 active
  RDU pages. Each present page is transferred through core and written
  with an SDV tape command. A missing sparse page returns a full residual.
  Users can stay signed on. The scan runs at an operator wait with the
  indexes unlocked and generation inactive. User execution pauses during
  the scan. The spare pack, drum and live registers are excluded.
* During REBUILD the guest runs ASSS on MAGIPLS and IMP 9/18 on
  the recovery source. The resulting loader, recovery code and GLA go
  to RDU pages 38, 39 and 40. The [reel packer](../../docs/781a/recovery.js)
  takes these and the runtime on page 49. It supplies an initial 24-byte
  IPL record, a tape mark, 26 intervening blocks, a four-page layout
  and a short entry sequence to set R10 and R12. An [independent
  build](recovery.mjs) uses the project assembler with the archived
  opcode table and IMP 9/18 to produce a reference reel. The loader enters P3,
  handles channel completions, loads at hexadecimal 3000 and enters P2.
  Both boot formats recognised by MAGIPLS are exercised in the tests.
* The [device adapter](../../docs/781a/recovery.js) connects the existing
  [Tape4 controller](../../src/tape.ts) and a logical disc interface.
  Device numbers here are hexadecimal. The disc interface on 130 takes
  the logical page number from an extra word following the CCW. This
  extension and synchronous completion for the dump and restore loops
  are local. The MAGIPLS path uses channel interrupts. SIMH framing
  and two final tape marks are supplied by the emulator.
* The replacement Supervisor checks record length, sequence, page order,
  complementary fields and a word-wise exclusive OR of each data page.
  It writes the IPL page last. A trailer and two tape marks are required
  before the host accepts the new media. Interrupted restores are discarded.
  The check detects many recording errors but cannot authenticate a reel.

The local dump record has six words followed by 4,096 data bytes.
The words are a format tag, sequence number, page number, complemented
page number, data check and complemented sequence. RDU records use
1,000,001–1,000,052, with the last denoting page zero. The trailer
uses page number −1. This layout is specific to the reconstruction.

## Bootstrap and LINK

During a full [REBUILD](BOOTSTRAP.md), the ERCC assembler processes
the [boot page](cold/bootpage.uc) with [P3 entry code](cold/ipl.uc).
This creates the load switches' entry record, scratchpad constants,
interrupt entries and 17 channel commands in the running machine.
The initial seed and shorter BUILD still use a prepared version.

**LINKMAP** enables a map during SYSGEN. **NOMAP** switches it off.
The [guest binder](cold/link.imp) follows a list of entry points relative
to the start of linkage data. It combines code, GLA and entry offsets
with installation origins. An unknown name or malformed chain stops the
stage. Try comparing S#LPUT for IMP and ASSS. The latter uses the
alternate entry at offset 1,432, so the addresses differ by 32 bytes.

[Report 3, figures 3 and 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt)
gives the relative fields. [MINPERMS](../../docs/minperms.txt#L531-L542)
shows the six pointer convention, format word and counted name.
The [export list](cold/exports.uc) adapts these for our runtime.
The bootstrapping compilers use the kit list. ASSS assembles a replacement
with the runtime and installs it on RDU page 37 for linking the remaining
modules. The consumer side still uses the project's LPUT records.
Origins and module roles remain assigned by the generation job. This
is a static binder for the installed modules. A general consolidating
LINK and a contemporary Supervisor map remain missing.

## Historical boundaries

The [archive catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt)
dates ERCC07.DUMPSRCE to 22 May 1974, MINPERMS to 27 June,
MAGIPLS to 24 October and ASSS to 14 May 1975. These are catalogue
dates. The cached copies under ERCC07/emas-2900 match the four project
sources byte for byte. Searching the ARCH4/75 names and the cached
sources yielded no complete magnetic tape Supervisor or 781A LINK.
The current catalogue matched the cached 2,535,120-byte copy exactly.
It still contains 183 distinct ARCH4/75 file names. The candidate
[ECSC01.SUP_FAST44S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc01/sup_fast44s.txt)
sits in the 9 April 1984 SUP collection. Lines 654–655 describe
machine-specific differences between the 2960, 2970 and 2980.
ERCC07.LINKV7 belongs to a [different family](../../729-LINK-HISTORY.md).
The October listing is evidence for the tape entry convention. It
does not prove what was running in March.

[DUMPSRCE](../../TAPE.md) saves core and machine state. Using that
as an assumed disc backup would confuse two different operations.
[Wight, Report 5 §§3 and 5](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%205.ocr.txt)
describes independent file backups by MANAGR and ENGINR and separate
arrangements for Supervisor and MANAGR files. The single system dump
here is an engineering experiment. The [weekly and daily backup executives](ONLINE-BACKUP.md)
run alongside both users. The [guest readers](VOLUMES.md) recover their tapes on a fresh installation. No surviving evidence located in this search establishes
the production dump syntax or that MAGIPLS was used for this purpose.

## Repeating the tests

* `npm run verify:781a` checks generated media, both boot formats,
  file and RDU recovery, corrupt and missing records and unresolved imports.
* `node verify-781a-bootstrap.mjs` regenerates B and A in turn. At each
  exchange it erases the previous pack and removes the old compiler.
  It then dumps and recovers the running replacement and compares every
  disc byte before another IPL. The second build runs on the recovery
  of the first.
* With Chrome, playwright-core and a server on localhost port 8719,
  `node verify-781a-recovery.mjs` downloads both reels,
  mounts them on a fresh recovery URL, blocks both packaged media
  downloads and runs the two objects before and after a reload.

In the A → B → A trial each recovery restored 445 pages. Both exported
boot reels matched their independent reference builds byte for byte,
using the newer loader format for B and the older one for A. The clean
two-user browser trial restored 302 pages. The difference in counts
reflects the additional pages present after system generation.
