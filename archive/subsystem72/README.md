# Edinburgh's October 1972 library system

Run `npm run verify:subsystem72`. This is a standalone experiment. It
uses neither the late EMAS-A disc nor the EMAS 729 or 1969 builds.

The first edition of the [User Manual, section 1.4.2, printed page 19](https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/Bob_Eager/EMAS_Manuals/User_Manuals/Edinburgh_Multi_Access_System_User_Manual.pdf#page=20)
illustrates the initial search tree.

```
SS#LIB
  MANAGR.BASELIB
    MANAGR.SYSLIB
    MANAGR.HELPLIB
```

The user's library starts empty. A local entry can hide a manager's
command. The separate worked example specifies depth-first lookup in
the order LIB1, LIB11, LIB111, LIB12. The test puts the same name in
all four libraries and removes the winner after each lookup. The order
of the two manager sublibraries here follows the drawing.

[Printed page 20](https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/Bob_Eager/EMAS_Manuals/User_Manuals/Edinburgh_Multi_Access_System_User_Manual.pdf#page=21)
describes REMOVEFILE before compilation and INSERTFILE on completion.
A complete program is entered under its object filename. A collection of
routines contributes one entry per exported routine. Duplicate entries
within one library are forbidden.

[LIB72](library.imp) runs as IMP on the emulated machine. The
[test driver](../../verify-subsystem72.mjs) sequences removal, compilation
and insertion. It uses the later IMP 9/18 compiler and MINPERM. LIB72
recognises that compiler's S#GO main marker and reads its 24-byte link
records. The guest searches the tree and updates the index. A failed
compile leaves the old entries removed. A collision rolls back the new
entries. The rollback method and cycle check are local choices.

The page layout, capacities, call interface and sample routine bodies
are experimental. These are in-memory indexes. The test provides no
1972 disc image, recovered command interpreter or original manager libraries.
The [command summary on printed page 13](https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/Bob_Eager/EMAS_Manuals/User_Manuals/Edinburgh_Multi_Access_System_User_Manual.pdf#page=14)
shows parentheses. The later OPTION mechanism stays in the separate
[two-terminal experiment](../../LIBRARIES-A.md).

## Replaying the two console examples

The same test compiles [the two IMP routines transcribed from printed
page 29](examples.imp) and runs the [worked exchange in section 1.10](https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/Bob_Eager/EMAS_Manuals/User_Manuals/Edinburgh_Multi_Access_System_User_Manual.pdf#page=30).
The transcription keeps the single-quoted strings and the printed
routine bodies. Spacing and indentation have been normalised.

```
COMMAND:MYDESTROY(TOM,ALEC,DICK)
DO YOU REALLY WANT TO DESTROY THESE FILES?
Y OR N:NO
COMMAND:DISPATCH
FILE1 DOES NOT EXIST
FILE1 DOES NOT EXIST
FILE2 DOES NOT EXIST
FILE3 DOES NOT EXIST
```

The first routine requests a prompt, reads one symbol and declines to
destroy the files. The driver waits for the guest's read before presenting
the reply. The second routine requests four listings. The test checks
all four destinations, including the two different requests for FILE1.

[The trial console](console.imp) parses commands in IMP and searches the
library before dispatch. LIBINFO shows each file once and lists only
direct links. ENTRIES filters the selected library by owner and filename.
The test removes TEST1 and checks that DISPATCH becomes unavailable even
though the compiled routine remains in memory.

### Differences and limits

| Printed pages | Evidence and limits of this replay |
|---|---|
| 12–14 | The two examples begin at command level. The driver supplies command lines and displays the command prompt and keyboard echo. There is no login, account validation, HELP, METER or STOP sequence. |
| 16, 19–20 | LIBINFO uses ERCC03.TEST1 and ERCC03.PAL11 as printed. The page 20 example reads `SS LIB`. The test takes `SS#LIB` from the page 19 diagram. No alias is assumed. The examples' files have no documented contents. Here TEST1 holds the two routines and PAL11 holds an empty main program. The manager files are fixtures. Access checks across accounts are absent. |
| 20, 25 | ENTRIES prints one name per line in slot order. The manual specifies the information and gives no sample formatting for that command. The trial indexes compiler output in memory without creating a listing file. |
| 26 | Spaces are removed and a double quote erases one character. The input limit of 63 characters per line is local. IMP 9/18 exports MYDESTROY as MYDESTRO. The trial explicitly maps this spelling for the example. The 1972 compiler's name handling remains unverified. |
| 27 | Missing libraries and entries return a local failure flag. The original diagnostics and FAULTINFO are absent. |
| 28–29, 42 | The harness prelinks the three objects and extends the standalone IOCP to print counted strings. PROMPT records a pending message. The driver supplies NO on demand. There is no console demon, input queue, interrupt support or physical device. LIST implements the absent-file case only. DESTROY counts any attempted call without touching files. |

The trial reproduces the complete printed exchange. The manual supplies
no continuous login-to-logout transcript for this example.
