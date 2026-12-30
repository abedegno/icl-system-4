# Cold start from a Director disc

The [disc terminal](docs/toal-disc.html) runs [Graham Toal’s command interpreter](TOAL78.md) on a reconstructed late EMAS-A installation. Two users can start from the same BASEFILE. If one builds a replacement and issues `#SETBASE`, their current process continues to use the old file. The Director looks up the new file when that user next logs in.

## Try a replacement

Open the page locally. Select GUEST1 and log in. Enter one command per line.

```text
#LISTSFI
IMP(BCIS,BCIO)
LINK(RELINK)
#SETBASE(NEXTBASE)
QUIT
```

Download the disc, close the page, reopen it and select the saved file. Log in as GUEST1 and enter `#LISTSFI`. The first two identifiers should be `NEXTBASE` and `SS#BGLA`. Try `IMP(HELLO,OBJ)` and `R(OBJ)`. The answer is 55. After `QUIT`, log in as GUEST2. That account still uses `GUEST1.TOALBASE`. The browser keeps changes in memory until you download the new disc.

For the same experiment in separate Node processes, run these commands in the repository root.

```sh
node toal-disc.mjs format trial.rdu
node toal-disc.mjs login trial.rdu GUEST1
node toal-disc.mjs login trial.rdu GUEST2
```

The formatter takes the initial installation from the student distribution. Login takes just a pack and an account. Use one command-line session at a time per file. A clean logout replaces the pack. Closing the terminal early discards changes. Keep the previous copy when trying a new interpreter. A missing file or refused connection stops login. Only the two trial accounts have indexes, so a selection of MANAGR.BASEFILE cannot be resolved here.

**Earlier saved discs.** The first trial assigned public permission 1 to TOALBASE. The guest now interprets that as private read-write. GUEST2 needs 8 for shared read. Keep the old disc for your files and use the updated trial disc for the shared login example. No existing permissions are converted automatically.

## What the guest does

1. The 4/75 reads the IPL record on device X'120'. RELOADER issues SDV for the remaining fields, including the reconstructed Supervisor and three transfer pages. The DIRS entry at 512 calls PACKIN to move the staged system files into place. The manager supplies the shared IMP compiler.
2. The two account indexes occupy common protected frames at virtual X'48000' and X'49000'. The [Director extension](archive/toal78/disc-director.mjs) runs in P2. It takes the caller's identifiers from the index header, checks the private write connection, resolves a local or qualified code name and checks read permission. It records the starting disc address for that reader and updates the connection count.
3. The [paging code](src/shared-program.ts) uses that address for faults in segment 32. Two readers of one disc page share a physical frame. Director enters the selected file at X'200010' with the private data address in R0. The host supplies neither a private filename nor an extracted copy of the selected executable.
4. Service 161 changes the header for the next login. At logout P2 disconnects by disc address, since the header can now name a different file. It rebuilds descriptors from the working directory and preserves existing access bits and outstanding connections. The emulator writes the index pages, file bodies and private data back to the pack. There is no saved CPU or process snapshot.

## Evidence and choices

Rees describes [the file index and startup sequence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=16). Each user has a page addressed by user number relative to segment 4. The first two files are shared read-only code and unshared writable data. The data address can vary. [Millard, Rees and Whitfield](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=6) describe the effect of selecting another BASEFILE for the next process.

[Figures 2–4](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=18) give the following layout. The 128-byte header follows from the size of the other two areas.

| Bytes in the page | Contents |
| --- | --- |
| 0–127 | Owner, free list, pages owned and subsystem identifiers |
| 128–3199 | 128 hashed descriptors of 24 bytes |
| 3200–4095 | 224 four-byte cells with page-relative links |

Each descriptor has a counted filename at 0, owner and everyone-else permissions at 9 and 10, mode and connection count at 11 and 12, archive and transfer fields at 13–15, spare space at 16–17, page count at 18, permission link at 20 and page location at 22. The report specifies hashing without giving the function. This implementation sums the filename bytes modulo 128 and probes successive slots. Header offsets and the placement of single extents are local choices. [Michaelson’s 1977 IOS and SERVS listings](IOS77.md) establish the permission bits. Shared read requires bit 8 and private read-write requires bit 1. A named permission occupies a four-byte cell. The high four bits hold the rights, the next twelve identify the user and the last halfword links to the next cell. With only two users there is at most one other account per file. This reconstruction assigns local numbers 8 and 9. The guest returns cancelled cells to the free list. At restart the emulator checks every cell for duplicate claims, invalid links and incorrect counts. Multi-extent files remain unsupported.

## Terminal and simulations

The disc version of Graham’s interpreter uses [CS1PACKS and the 1977 IOS routines](TTY77.md). Try `MODEL` or `BUFFER1` on a fresh trial disc. Existing downloads retain their own BASEFILE and library. The formatter now builds TOALBASE with the guest compiler and PACKO before installing it.

## Editing a file

Log in to a fresh disc as GUEST1. Try the following lines. The B command breaks the line after the inserted IMP comment.

```
E(HELLO/COPY)
I/!A COPY/B
%C
LIST(COPY)
```

The guest executes the original [EDSRC21](docs/edsrc21.txt) dated 8 March 1977, including its outer E routine. Its command loop uses CS1PACKS for prompts and character records. The formatter also links [CHECKINNER](archive/late-emas/check.imp) for `%CHECK`. A CHECK diagnostic concerns the text being edited. The IMP compiler can accept programs that this checker queries.

The [local file routines](archive/toal78/edit77.imp) copy text from the Director window into private work areas. E edits there until it calls NEWGEN. The adapter writes a single text file through the guest Director. It refuses non-text destinations and partition members. It does not implement generations, RECAP or atomic replacement. Save to a different name to keep the original. Work areas 154–157 and the library’s MINPERM linkage are local choices.

## Recovering a disc

Press Escape at the command prompt and enter `M`. Wait for the browser to confirm that it saved the disc. Reload, choose **Recover INT M**, then log in and enter `LIST(COPY)`. The browser keeps one recovery copy for this site, including both accounts. Each successful request replaces it. It survives a page reload while the site retains IndexedDB storage. Use QUIT and download the disc for a portable copy. A memory-only warning means reloading will lose the new copy.

At the BCIS record wait a local P2 operation refreshes the owner’s index without releasing the BASEFILE. The console accepts a checkpoint only for a single session at a marked input boundary. It flushes the process, copies the index, working directory, file bodies and private GLA, then validates the copy and clears transient connection counts there. IndexedDB commits the entire pack in one transaction. Starting over boots from that disc. It does not resume the interrupted program or replay later writes. Older discs without the guest marker need the logout path.

## File commands on the disc

Use a freshly formatted pack. Previous downloads lack the command entries and library. The [1977 file command notes](IOS77.md) describe the six entries, their limits and the separate listing tests. The formatter places a prelinked library in blocks 96–98. At login the emulator copies it to private segments 220–222. The ordinary command library calls it through short IMP routines. The [P2 services](archive/toal78/index-services.mjs) refresh the hashed index from the working directory on each request so a new compiler output is visible before logout. This refresh and the library placement are local choices.

The later 2900 sources answer a different question. [C03FORMATS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/director/c03formats.imp) defines a 32-byte FDF. [NEWFIND in B01CONN](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/director/b01conn.imp) scans descriptors. [B02DIRECT](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/director/b02direct.imp) recreates a temporary #BGLA. Those routines do not establish the 4/75 hash or the lifetime of the 1978 data file. Keeping SS#BGLA across sessions is an interpretation of the earlier two-file description.

## Limits of the reconstruction

The 12.5 MiB pack is a local format. The [formatter](archive/toal78/format.mjs) assembles the project's BOOTS, SUPERS and DIRS decks using the scatter list in [SYSGENS](docs/sysgens.txt). The first 16 KiB hold the system load records. Pages 8 and 9 hold the indexes. The system files begin at 64 KiB. The remaining space includes two fixed account areas. The emulator still provides process creation, login handling, terminal supplements and the late Director and paging extensions. We have no original 1978 IPL pack or build recipe. This trial is separate from EMAS 729 and the 1969 reconstruction.

Ordinary commands still use the terminal's working directory, with 76 persistent slots and a compatibility area for prefixes and exports. The host copies these regions and the fixed single-segment SS#BGLA at segment 131. P2 checks the data identifier and its extent. Arbitrary data-file relocation, a general disc allocator, live updates of all ordinary descriptors and recovery of work after the last checkpoint remain open. Both checkpoint paths are local to this trial.

## Verification

Run `npm run verify:toal-disc`. The [test](verify-toal-disc.mjs) formats, installs, restarts and verifies in four different processes. It adds a doubleword to the ENTRY source before rebuilding, checks the changed executable header at the connected address, observes physical page sharing and reader counts, and tests independent data bytes and a saved object. It also damages each channel chain separately and tests duplicate page claims, missing files and a refused cross-account read.

After changing the emulator run `npm run build`. Rebuild the student distribution with `npm run build:toal78` and regenerate the standalone disc page with `npm run build:toal-disc`.
