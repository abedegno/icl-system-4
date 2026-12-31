# Resident commands in the student interpreter

The decisive clue is in the [1976 EMAS Users’ Guide, printed page 58](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=62). Under “Loading standard commands” Edinburgh describes a direct jump into the permanently loaded subsystem for a standard command under QUICKSEARCH. All other commands go to the loader. FULLSEARCH sends every command to the loader, allowing a user library to take precedence. The shortcut applies to commands read at the terminal. The manual excludes calls from programs.

The [photographed switch](archive/toal78/bcis.imp#L278-L297) jumps over DOTCO when QUICK is nonzero. Both that jump and an unsuccessful implicit DOTCO reach LOADCO. This puts the standard shortcut in LOADCO in this reconstruction. Putting it in DOTCO would reverse the documented behaviour. A failed explicit dot command returns a diagnostic without falling through to LOADCO.

The manual describes the **standard** subsystem. [Graham’s account](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8191433265) distinguishes the students’ additions. The missing student routine bodies might have differed.

## Run the experiment

[Open the experimental interpreter](https://abedegno.github.io/icl-system-4/bcis-resident.html) or build it locally.

Run `npm run verify:bcis-resident` from the project root and open `build/toal78/resident.html`. The [test](verify-bcis-resident.mjs) first compiles the revised file routines and loader as MOD1 and MOD6, then creates a separate user library. It keeps the photographed portion byte for byte. It substitutes an [experimental tail](archive/newcli/resident.imp) for part of our earlier reconstruction, retaining the CPULIMIT code. The guest compiles BCIS, links NEXTBASE, selects it with #SETBASE and logs in again. For the offline page the same linked bytes become the initial TOALBASE. The standard page and disc are unchanged.

```text
$QUICK
LIST(HELLO)
IMP(HELLO,OBJ)
RUN(OBJ)
$FULL
LIST(HELLO)
```

The program prints 55. Both LIST calls produce the same file. The trace distinguishes them by observing branches into the connected file and checking R12, R13 and R14 before each command prologue.

| Input | QUICK path | FULL path |
|---|---|---|
| LIST(HELLO) | LST475 | LOAD → LST475 → UNLOAD |
| PARM | PARM475 | LOAD → PARM475 → UNLOAD |
| ECHO(HI) | LOAD → UNLOAD around the external command | Ordinary loader path |

RUN under QUICK enters RUN475 directly. RUN475 then calls LOAD and UNLOAD for the program itself. A missing command returns to the prompt and a subsequent ECHO works.

## Give the user a LIST of their own

Start with a fresh login. [MYLIST](archive/newcli/mylist.imp) is a small IMP routine with the same external name and string parameter as the standard command. [CALLLIST](archive/newcli/calllist.imp) is a separate main program with a static reference to LIST. Neither is precompiled in the demo.

| Enter at the command prompt | Result |
|---|---|
| `$FULL` followed by `LIST(HELLO)` | Standard source listing |
| `IMP(MYLIST,MINE)` | The compiler inserts LIST from MINE into TOALLIB |
| `LIST(HELLO)` | USER LIST HELLO |
| `$QUICK` followed by `LIST(HELLO)` | Standard source listing |
| `IMP(CALLLIST,CALLER)` followed by `RUN(CALLER)` | USER LIST HELLO, even under QUICK |
| `$FULL` followed by `LIST(HELLO)` | USER LIST HELLO again |

To remove the override in this disposable session, `IMP(HELLO,MINE)` **replaces the MINE object** with a main program that exports no LIST. The original MYLIST source survives. Under FULL, `LIST(HELLO)` now prints the source again. The [1976 guide, pages 55–56](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=59) describes automatic removal of the old index entries at compilation and insertion of the new entries on success.

### Where the search changed

The previous loader registered both standard commands and active procedures on COMREG(3). It therefore found the resident LIST before it ever searched the user's index. The [experimental source changes](archive/newcli/fullsearch.mjs) make the guest collect command adapters on a separate chain at login. The existing service bindings remain active. The loader can reuse an active user procedure, search the current index and its appended libraries, and fall back to the standard command if the search misses. A reported installation failure does not trigger that fallback. Static references use the same separation when the guest binds them. The chain is a reconstruction. The original implementation of the standard command directory is unknown.

The first trial uncovered a real collision. The earlier TOALLIB contained the subsystem build objects. MOD1 exported an internal LIST with no string parameter, so a user-first search reached the wrong interface. The guest now compiles MOD6 before selecting a fresh TOALLIB and inserts the ECHO and DIVIDE test routines there. Build objects remain available by filename. The browser supplies source files and the initial system image. IMP code in the guest indexes MINE, resolves calls and releases its load level.

## Library commands and the page 57 example

Open **Try the 1976 library search order** below the [guest terminal](docs/bcis-resident.html) for a short demonstration. Run `npm run verify:bcis-libraries` to exercise all six indexes in the packaged page. To test a newly built page use `node verify-bcis-libraries.mjs build/toal78/resident.html`.

The [diagram on printed page 57](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=61) places LIBC below LIBB. That makes it possible to distinguish depth-first lookup from a scan of the immediate children.

```text
ROOTLIB
├── LIB1
│   ├── LIBA
│   └── LIBB
│       └── LIBC
└── LIB2
```

The [terminal test](verify-bcis-libraries.mjs) selects each index with USERLIB and compiles a separate IMP routine called WHICH into it. Each routine prints its own library name. For example, `USERLIB(LIBC)` and `IMP(SLIBC,OLIBC)` create the LIBC copy. The test then builds the links with APPENDLIB. Starting from ROOTLIB each time, it calls WHICH, selects the winning library and removes that entry. The guest prints **ROOTLIB → LIB1 → LIBA → LIBB → LIBC → LIB2**. After the last removal the loader reports that it cannot load WHICH.

| Command | Effect in the trial |
|---|---|
| `USERLIB(WORK)` | Select or create WORK. A bare USERLIB returns to SS#LIB. The demo initially selects TOALLIB for the test commands. |
| `APPENDLIB(LIB1,LIB2)` | Check both indexes and append in the order supplied. The current index is always searched first. |
| `REMOVELIB(LIB1)` | Remove the link and retain the order of the remaining links. |
| `INSERTFILE(OLIBC)` | Read the object, unpack its exported names and enter them in the current index. |
| `REMOVEFILE(OLIBC)` | Remove the object's entries from the current index. The object itself stays in the catalogue. |

The [1976 guide, printed pages 55–58](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=59) specifies a 4,096-byte index with 238 hash cells and up to 16 appended indexes. The 16-level search limit is separate. The guest rejects a direct self-append. An indirect cycle can be created and fails during search. Use `$QUICK` to reach standard commands such as REMOVELIB even if the current library structure prevents a normal search.

### Evidence and limits

The [1977 SERVS listing](archive/ecsc03-1977/servs.imp#L529-L533) calls USERLIB with SS#LIB. The [later SYSTEM4S aliases](archive/newcli/GT_JUNK_BASEMENT_SYSTEM4S.txt) refer to SS#DIR and OPTION. Neither supplies the original command bodies. The [guest adapters](archive/newcli/libraries.imp) and [build changes](archive/newcli/libraries.mjs) reconstruct local-file behaviour. JavaScript prepares the source decks. Guest IMP performs command dispatch, index updates, object inspection and recursive lookup. The hash and cell layout, internal operation numbers and diagnostic wording remain provisional.

Only local names of up to eight characters are supported by the new commands. Edinburgh also allowed qualified names, two-cell entries for other owners and shared access checks. Those are outside this one-login demonstration. Changes survive switching indexes within the session. Restarting the page restores the initial image.

To keep the linked BASEFILE within one 64 KiB segment, the experimental SRC1 omits the unused stock BCI entry points FILES, RUN, EDIT, RENAME and DESTROY. The existing RUN475 handles RUN. Other emulator builds retain their original decks.

## How the guest finds a procedure

1. BCIS already computes BFILDATA, BFILPTR and BGLADATA in [the photographed startup](archive/toal78/bcis.imp#L143-L145). [PACK](archive/toal78/pack.imp) puts the first procedure link at BFILPTR + 4.
2. The guest follows offsets relative to BFILPTR through the [original F layout](archive/toal78/bcis.imp#L50), comparing the counted name. It checks record bounds and limits the walk. The meaning of FBRM for command selection remains unresolved.
3. R12 receives BFILDATA + START, R14 receives BFILDATA + EP and R13 receives the private pattern address + GLAP. In this build the pattern starts 8,192 bytes above BGLADATA. This displacement follows our [entry deck](archive/toal78/entry.uc), and remains unconfirmed for Edinburgh.
4. The command receives one string using the [chapter 18 calling convention](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=113). Both paths use the register save and BALR sequence from [SERVB RR](archive/ecsc98-1980/servb.imp#L578-L597). Only a successful LOAD needs the matching UNLOAD on normal return.

The [standard command table](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=36) supplies five names for this trial. LIST, IMP, LINK, PARM and RUN map to the local exports LST475, IMP475, LINK475, PARM475 and RUN475. This translation matters because the same file contains internal procedures such as IMP with different interfaces. The table walk resolves the addresses in IMP. No JavaScript code chooses the target. We have no evidence that the student program used these local spellings, or even that it walked the list on every call.

## Options, aliases and messages

The trial inspects all 28 keys in [DEFINED](archive/toal78/bcis.imp#L66-L70). It requires a full recognised spelling as well as the four-byte key. The surviving table does not establish an abbreviation rule. B/NB, SHIFT/NOSHIFT, SKIP/NOSKIP, FULL/QUICK and PROMPT draw on [CLIS](archive/newcli/GT_NEWCLI_CLIS.txt#L17-L37). Both executable parsers fold lowercase when SHIFT is zero, despite the later comment. The trial corrects the earlier experimental dot handlers accordingly.

* `$DEF(LONG,X)` followed by `ECHO(LONGLONG)` prints [XX]. `$CLEAR` empties the five photographed slots. This experimental interface permits only strictly shorter replacements so repeated substitution terminates. That restriction is local.
* `.DEF(SHOW,LIST)` enables `.SHOW(HELLO)`. FULL also tries SHOW without the dot. QUICK skips implicit aliases. `.CLEAR` clears the single test alias. This syntax, capacity and separation from parameter substitutions are hypotheses.
* `$MASK(Q)` and `$UNMASK` exercise the [photographed interrupt test](archive/toal78/bcis.imp#L218-L241). During LIST the test injects Q between time slices and checks Director 218’s saved weight 128 and character. With the matching mask the guest silently abandons the command. Without a mask it prints the termination diagnostic. The original mask command syntax, nonmatching resume path and WAIT body remain unresolved.

### What persisted across logins?

[Chapter 21, printed pages 124–125](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=128) describes OPTION as a per-user setting. Only the named options change. They take effect at the next login. Chapter 10 gives QUICKSEARCH as the standard default. That does not establish which options were set for either student. The standalone resident trial retains its existing zero answers to OPT, so it starts in FULL with brackets. Use $QUICK to select the direct route. Changes in this experiment last only for the login.

[BCIS](archive/toal78/bcis.imp#L158-L159) uses OPT(18) and OPT(22). [The nonzero test](verify-toal-options.mjs) demonstrates the branch effects without assuming a storage address. [IMP 9/18](docs/imp918s.txt#L303-L319) already uses bit 18 of COMREG(27) for DIAGS2. Equating that word with the interpreter options on the strength of a shift count could change the compiler diagnostics.

The [archive catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt) has 44 SS#OPT header occurrences representing 21 dated account/name combinations, all under ARCHIVE, type 9. None has an ARCH4/75 label. In [TOTAL0115S](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/subsystem/total0115s.imp) lines 4413–4442 connect the options file, check the version against the defaults and read delimiter fields. Lines 6726–6734 set them explicitly. This gives a later example of the effect of the option. The original location and encoding of the 4/75 options are still unknown.

The [two-terminal disc](LIBRARIES-A.md#login-options-and-case) supplies OPT(18) and OPT(22) from a per-account file. It starts with QUICKSEARCH and brackets. This extension is confined to that build.

### Messages

Neither MESSGTXT nor SS#MESSL occurs in that catalogue. The [startup sequence](archive/toal78/bcis.imp#L127-L142) first tries MESSGTXT, issues two service 168 requests if connected and then tries SS#MESSL. Only a successful final connection enables DELIVER at the prompt. The [later NOTIFY source](archive/newcli/GT_JUNK_BASEMENT_NOTIFYS.txt) calls DMESSAGE2. It supplies no offsets for a circular file, record boundaries or reader state. See also [Graham’s recollection of SUGGEST](TOAL78.md#trace-and-messages). The trial retains the failed-connection path. No fabricated message records are delivered.
