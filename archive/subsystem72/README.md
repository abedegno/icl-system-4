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
1972 disc image, command interpreter or recovered manager libraries.
The [command summary on printed page 13](https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/Bob_Eager/EMAS_Manuals/User_Manuals/Edinburgh_Multi_Access_System_User_Manual.pdf#page=14)
shows parentheses. The later OPTION mechanism stays in the separate
[two-terminal experiment](../../LIBRARIES-A.md).
