# Searching for ERCC28 on surviving media

I found three complete online account indexes in the public Edinburgh capture. None identifies ERCC28. The archive contains working parts of the benchmark startup mechanism. I found no copy of the requested benchmark partition, reels or generated username directory.

## What the tape contains

The [recovery correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/README) describes two files on the EMAS reel. I checked the [ZIP and gzip distributions](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/boottape/) and obtained the same unpacked tar stream. Its second payload at byte 508928 matches the complete 2,654,208-byte boottape.bin. The following offsets are relative to that binary. The tar repeats these findings at the corresponding displacement.

| Offset | Account | Surname chain text | Catalogue entries |
|---|---|---|---:|
| 0x150000 | ERCC08 | P.D.STEPHENS | 65 |
| 0x15D000 | ERCC07 | P.D.STEPHENS | 78 |
| 0x189000 | SUBSYS | R.R.MCLEOD | 18 |

The six-letter SUBSYS account illustrates why searching only for four letters and two digits misses indexes. The surname chain ends in two zero bytes, stripped for display. Names in the 161 entries include TAPE64S and TAPE64Y. Catalogue membership alone cannot recover their contents. The three BENCH queue entries describe SPOOLR Benchmark_Output. MANAGR.F1SCRIPT_ at 0x17339B is a prefix for constructing a member reference. The image lacks an ERCC28 string in the encodings tested.

### A surviving piece of the benchmark mechanism

At byte 4640 in the unpacked tar, 502,454 consecutive bytes match [TOTAL0115S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp). This is in the first payload, outside boottape.bin.

* Lines 9–11 and 375 introduce D/TESTSTART and TESTREASON = 3. The change marker JW also marks unrelated changes and gives no account attribution.
* Lines 4464–4468 select FSTARTFILE for a non-batch start. Lines 3207 and 3276 handle termination. Lines 9438–9440 explicitly identify a benchmark start and define stream 91 as .LP.
* In the surviving [Director C04XOP](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/director/c04xop.imp), lines 306 and 3336–3338 dispatch TESTSTART as operation 41 and call STARTP with reason 3. This corroborates the interface across versions. It does not date that Director build to the 1978 exercise or establish that F1 used this specific entry point.

## Account evidence

[MAINT14](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/managr/maint14.imp), lines 2369 onwards, supplies two search signatures, the heading Directory of Usernames and account rows followed by four spaces and Fsys. Entries with missing initials or surnames are omitted. A search of 911 [EMAS-2 distribution](https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz) files found the heading in source and comments only. No directory rows matched.

The [1981 mail instructions, PDF page 100](https://softwarepreservation.computerhistory.org/prolog/edinburgh/src/bundy/emas_1981.pdf#page=100) place a Jones display name before an ERCC28 address on the 2980. The example demonstrates that the mailer ignores text outside angle brackets. It cannot identify the 2970 operator. The [MSG source and directory search](MAIL-2900.md) identify the authority as RCO and distinguish account names from aliases.

## Coverage and reproducibility

[Search results](media-2900.json) contain SHA-256 hashes, byte counts and hits for 86 inputs, including overlapping copies, supporting catalogues and loose files. These are not 86 independent images.

* [Edinburgh DEIMOS RX02 A–D](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/deimos/disk-images/) in both binary and EMAS forms.
* [DECtapes](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/dectapes/) 1077 and 153, the 153 tar and 15 tape02 extracts. Also loose binary material from the [staging area](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/). These are supplementary checks on other machines' material.
* [Edinburgh user catalogue](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt) with 6,570 regular file rows, [combined listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html), ERCC04 listings, name-related files, APM, JHB and FRED catalogues. MYUSERS and USNAMES candidates contain code. ERCC07.FBENCH1S is a numerical integration test. FRED.PER.TEST contains a BENCH.ASM listing entry. Neither identifies an F1 reel.
* An Internet Archive metadata search for Edinburgh Multi Access System, EMAS 2900, EMAS2 and EMAS 4/75 returned one Yahoo Groups collection and no identifiable additional media image.

Run `python3 scan-2900.py boottape.bin emas.tar` on uncompressed files. The scanner looks for ASCII and CP037 strings at any byte alignment and checks 4096-byte online indexes against the pointer bounds, surname chain and packed catalogue layout in [Director Note 12](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=66). It assumes contiguous bytes and big-endian fields. Fragmented, packed, differently encoded or older indexes may escape detection. It does not reconstruct DECtape word packing. Private holdings, unlisted media and the original F1 tapes remain outside the verified corpus.

See [F1 research](F1.md) for the surviving CLOG6S and SCPT2S material and the evidence linking A. Shaw to the benchmark work.
