# Graham Toal’s NEWCLI and the 4/75 student interpreter

[Graham’s note](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8230851769) led to four listings in [ZESZ01’s GT directory](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/zesz01/gt/). The most useful evidence for the [photographed 4/75 interpreter](TOAL78.md) is the short routine that reads a command record. The loading sequences differ substantially. I kept the later code in a separate experiment.

## Try NEWCLI in the browser

[Download the experimental disc](https://abedegno.github.io/icl-system-4/NEWCLI.rdu) (12.5 MiB). In the [disc terminal](https://abedegno.github.io/icl-system-4/toal-disc.html), choose **Open disc**, select NEWCLI.rdu and log in as GUEST1. Enter `R(NEWCLI)`, then `echo TEST`. Use `#RETURN` to return to BCIS.

## Reading the listings

[Compare the five listings side by side](https://abedegno.github.io/icl-system-4/NEWCLI-comparison.html).

Run `python3 archive/newcli/compare.py` and open `build/toal78/NEWCLI-comparison.html`. The comparison groups all 415 lines of the [BCIS reading edition](archive/toal78/bcis.imp) and all 463 lines of the four later listings by function. Each line appears once. Highlighting ignores case, whitespace (even inside strings) and LPOS versus LP. The line numbers refer to the preserved files.

* **Input.** Compare BCIS 375–387 with [GETCOMNDS 86–102](archive/newcli/GT_NEWCLI_GETCOMNDS.txt#L86-L102). Both call SIM2 with the address of BUFF(1), retry on flag 1, subtract one from the length, handle character 25, trim trailing spaces and retry a blank record. BUFF(0) starts at 0 in BCIS and 1 in GETCOMNDS. This gives us a second caller. The implementation of SIM2 is still missing.
* **Options.** [CLIS 17–37](archive/newcli/GT_NEWCLI_CLIS.txt#L17-L37) supplies the B/NB delimiter pairs and the names of the spacing, case and search options. The modular interpreter starts in space-delimited mode with uppercase conversion. The photographed code initialises SHIFT differently. The parameter capacity grows from 63 to 255 characters.
* **Dispatch.** BCIS 278–312 tries DOTCO before loading an ordinary command unless QUICK is set. An explicit dot still selects DOTCO. It sends #B and #NB to DOLLARCO. In CLIS 41–59 both search paths reach CALL COMM. Reproducing that detail matters when testing QUICK.
* **Loading.** [CALLS 13–24](archive/newcli/GT_NEWCLI_CALLS.txt#L13-L24) saves COMREG(44), loads the command, finds the entry, calls ENTER in mode 2 and unloads to the saved value. The separate [BCI fragment 220–265](archive/newcli/GT_NEWCLI_BCI.txt#L220-L265) can first search resident entries and tries a Z prefix before the plain name. Its subsequent FIND ENTRY is conditional on FLAG#0. That surprising condition survives in the transcription. BCI reports dollar commands as unimplemented. There is no basis here for adding its Z search to BCIS.

The [four checksums](archive/newcli/SHA256SUMS) cover the downloaded bytes. The same directory contains [SYSTEM4S](archive/newcli/GT_JUNK_BASEMENT_SYSTEM4S.txt), a set of library aliases with ECSLIB.GT as a default, and [NOTIFYS](archive/newcli/GT_JUNK_BASEMENT_NOTIFYS.txt), which calls DMESSAGE2. [Hashes](archive/newcli/related.sha256) also identify [SYSTEM4](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/zesz01/gt/GT_SYSTEM4.obj) and [NOTIFY](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/zesz01/gt/GT_NOTIFY.obj) objects. Their type 1 headers and names alone cannot establish 4/75 provenance or identity with the 1981 ECSLIB members.

## Running the two experiments

The separate [resident command trial](BCIS-SEARCH.md) tests the 1976 QUICKSEARCH and FULLSEARCH rules against a guest-built BASEFILE. It also tests the case switches, parameter substitution, an experimental alias and masked interrupts. Run `npm run verify:bcis-resident` to build the offline terminal.

Run `npm run verify:newcli` from the repository root. IMP 9/18 emits 1,280 code bytes for GETCOMNDS, 960 for CLIS and 288 for CALLS after adding line continuations. These individual compilations precede any changes to linkage. BCI produces 60 diagnostics including the 2900 STLN instruction and undeclared SS REASON. The test checks for those failures and leaves the fragment intact.

To make a separate disc, choose an unused output filename.

```sh
mkdir -p build/toal78
node verify-newcli.mjs --pack build/toal78/NEWCLI.rdu
```

Open [the offline terminal](docs/toal-disc.html), choose **Open disc**, select the saved file and log in as GUEST1. At the student prompt enter the following commands, one at a time.

```text
R(NEWCLI)
echo TEST
missing
echo again
$B
ECHO(FRED)
#LISTSFI
#RETURN
```

Expect [TEST], COMMAND UNAVAILABLE, [AGAIN] and [FRED]. The base file remains TOALBASE. #RETURN is a local test exit to BCIS.

The [test](verify-newcli.mjs) types five source files into the guest, compiles and links them there, saves the disc, then starts a fresh session. [Source preparation](archive/newcli/trial.mjs) adds a main program, removes unused ITOS and PSYSMES declarations and redirects incompatible imports to an [IMP bridge](archive/newcli/bridge.imp). The bridge supports one outstanding call. It maps the saved level to the trial’s current GLA top, asks the 4/75 loader for an entry triple, retains that triple for FIND ENTRY, enters via LM and BALR and calls UNLOAD. It supplies limited command validation and error text and forwards only #LISTSFI. This demonstrates the later modular CLI as a foreground program. It does not recover the 2900 subsystem or establish an original 4/75 assignment for COMREG(44).

The [other test](verify-bcis-options.mjs) installs a [candidate DOLLARCO option handler](archive/newcli/options.imp) in a temporary BCIS build. It retains the existing 4/75 LOADCO, rebuilds NEXTBASE, selects it with #SETBASE and tests the next login. QUICK skips implicit dot lookup, explicit .PROMPT still works, and FULL restores implicit lookup. HELLO compiles and prints 55. The ordinary student disc, EMAS 729 and the 1969 reconstruction remain separate.

## The ARCH4/75 catalogue

The [catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt) contains 364 ARCH4/75 header lines. Grouping repeated paths by name, archive date, dimensions, type and member list gives **183 names and 206 distinct records**. There are 143 text names, 31 partitioned file names and nine names of unknown type 4. Dates identify archive records and need not date the software.

| Evidence in the public directories examined | Records |
|---|---:|
| Archive wrapper and internal header verified | 28 |
| Text extract with corresponding filename | 104 |
| Complete set of separately named member extracts | 6 |
| Listed but no copy verified | 45 |
| No corresponding file located | 23 |

The [inventory](arch475.tsv) includes catalogue line numbers, archive dimensions in decimal, URLs and hashes. The [payload table](arch475-payloads.tsv) covers 283 extracted items. Of these, 37 match tracked files under archive, docs or examples byte for byte. ERCC07.JIOCP01S matches after whitespace and end padding normalisation, marked with a tilde. These 38 matches cover 26 records under 24 names. A local match does not authenticate the date of a loose extract.

Run `python3 audit-arch475.py --fetch` to populate a fresh cache, then `python3 audit-arch475.py` to repeat offline. The script pins the catalogue digest, checks the 4,096-byte wrapper against the catalogue and validates member names and bounds. Directory availability can change. A failed download or absent index entry cannot establish loss.

Of the 104 text candidates, 99 have the expected length. The exceptions below warrant checking against the original bytes.

| File | Catalogue payload | Public extract |
|---|---:|---:|
| CSDEPT.INTPERMS | 17655 | 17488 |
| CSDEPT.NEWINTPS | 6930 | 6931 |
| CSDEPT.VAGRENS | 5233 | 5234 |
| ECMI05.NEWLOGS | 104 | 118 |
| ECSC04.CV79S | 6724 | 3160 |

All seven members of [ECSC98.IMPIS from 16 March 1978](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/impis2) match [our IMPI 8.5 sources](archive/impi85) byte for byte. The [11 June 1980 copy](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc98/emas-2900/impis) matches six. INTSYS changes the date stamp and replaces the machine-dependent choice of ECSC98 or ECSC03 with ECSC98.

The [PDP-16 audit](PDP16.md) found WOMBLE 2.0 inside the April 1975 ARTHUR file. Its length differs from the separate May WOMBLES record by 24 bytes.

The 23 unlocated records include six text entries (WOMBLES, two SKIMPAIS versions, SKIMPPS, SPLITS and START) and all 17 type 4 entries. The best lead is **ECMI05.EXEC26** on 12 September 1979 and 13 February 1980, each with 2,236 payload bytes. [LOGO 7.2](docs/ecmi05/ai2log72.txt#L6888) passes EXEC26 to LOAD42 for the GT42. We cannot yet identify its internal format. [INITLOGS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/initlogs.txt) and [MAKELOGS](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/makelogs.txt) use LOGODIR and LOGOFILE as data. Treating all type 4 files as mainframe executables would be misleading.

## Follow-up on the missing 4/75 records

The 31 December 2026 recheck found the same catalogue digest as
[audit-arch475.py](audit-arch475.py). All 45 listed-only URLs returned
HTTP 403. The public account indexes still yielded no verified copy of
the 23 unlocated records. A forbidden response gives no evidence about
file contents or whether the original media survive.

There are three distinct ECMI05.EXEC26 records in the [catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt).
Each appears twice, under different archive paths.

| Date | Label | Catalogue lines | Stored leaf |
|---|---|---|---|
| 12 September 1979 | ARCH4/75 | 4920, 16524 | exec26 |
| 13 February 1980 | ARCH4/75 | 4961, 16565 | exec26[2] |
| 10 November 1980 | ARCHIVE | 5039, 16643 | exec26[1] |

All three specify start X'20', end X'8DC' and allocation X'1000'.
Equal sizes leave their contents unresolved. The November record is
outside the 183-name audit. The [public ECMI05 directory](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/)
did not supply the three files. ECMI05.GT42SYS (lines 4903 and 16507)
is a separate type 1 record dated 18 August 1981. It could help
identify LOAD42, though the name alone does not establish that.

Two other account names occur in surviving IMP. [ELOGOS30](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/elogos30.txt)
and [ELOGOSDV](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/elogosdv.txt)
specify ECMI50.EXEC26. [LINGOS30](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecmi05/lingos30.txt)
specifies ESAV01.EXEC26. The sources call LOAD42 and include EXEC26 in
their system file lists. I found neither account in the catalogue or
at the corresponding public user directory. These are installation
references, insufficient to identify a surviving binary.
