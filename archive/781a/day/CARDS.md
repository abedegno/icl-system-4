# Reading the 1972 job cards

First edition edited by J. G. Burns, October 1972. Compared the images
of [scans 32–35](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=32),
[37–38](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=37)
and [40](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=40)
with OCR. Each indicated blank below occupies one column. The manual
allows longer runs. Unshown trailing columns are blank. Slashes occupy
1 and 2, control text ends by 71. The device discussion on scan 45
drops columns 73–80 in control records. We retain column 72 for the
guest to reject excess JOB text. Continuation to columns 4–16 is outside
the implemented grammar.

Printed p.34 gives isolated step examples, without job delimiters.

```
// EXEC IMP,TIME=10,PARM='NOARRAY,NOCHECK'
//A EXEC FORTE
//STEP1 EXEC SIMRUN,TIME=20
```

Printed p.36 shows refer-back. No JOB record is printed here. OCR
misses the C.SYSIN card and confuses letter O with zero. ERCC06 is the
reading used throughout. NORUN appears unquoted.

```
//A EXEC IMP,PARM=NORUN
//OBJECT DD DISP=(NEW,PASS)
//SYSIN DD DSN=ERCC06.IMPR,DISP=OLD
// EXEC FORTE
//C.SYSIN DD DSN=ERCC06.FPROG,DISP=OLD
//G.LINKIN DD DSN=*.A.ONE.OBJECT,DISP=(OLD,DELETE)
//
```

The separate concatenation example is also a fragment.

```
//LINKIN DD DSN=ERCC06.RT1,DISP=OLD
// DD DSN=ERCC06.RT2,DISP=OLD
// DD DSN=ERCC06.PR3,DISP=OLD
```

Printed p.37. The indented lines describe data rather than specifying
card contents. The trial supplies uppercase text in column 1, replaces
ERCC06 with GUEST6 and uses its local demonstration password BATCH.
The optional identifiers are discarded for PROG1 and its data padded to
72 columns. PROG2 uses ordinary trailing blank deletion.

```
//ERCC06FF JOB (PA=PASS)
// EXEC FILE
//PROG1 DD *,NOIDENT,QUOTES,TRAIL
      text of PROG1
//PROG2 DD *
      text of PROG2
//
```

Printed p.39. Editor prompts omitted. Two dots are visible before
PROG1Y. The final digit before Y resembles an I. Retain the second dot
as printed. The numeric row spacing is an estimate. The manual gives
neither the program nor an output listing.

```
//ERCC06JC JOB (L=5,T=5)
// EXEC SIMRUN
//LINKIN DD DSN=ERCC06..PROG1Y,DISP=(OLD,KEEP)
//STREAM01 DD *
7   3   208   15   -1
//
```

## Executed subset

[Guest JOB parser](job.imp), [DD bindings](bind.imp),
[queue](unit.imp) and [paired trials](../../../781a-day-reader-tests.mjs).
The numeric field in the local port at +840 counts physical records,
including input data. The field is diagnostic instrumentation.

| Printed pages | Accepted form | Negative trial and offending record |
|---|---|---|
| 31–32 | JOB username and up to two suffix characters, optional control keywords and 1–19 delivery characters | ninth character, repeated keyword, L=11 or wrong background password, 1 |
| 32 | C/CARDS 100, L/LINES 1 thousand, T/TIME 2 minutes by default. P/PRTY LOW. PA/PASS on external permanent jobs | missing credentials by permanent EXEC, 2 |
| 33–34, 37 | IMP, optional stream 99 SYSOUT=A, SYSIN * or *,QUOTES. Private transient object | FORTE in the single-step path 2, SYSOUT=Z 3, SYSOUT in place of SYSIN 4, trailing data on terminator 8 |
| 34–37 | IMP NORUN with own NEW,KEEP object and own SHR source. SIMRUN with OLD,KEEP LINKIN | other owner's destination 3, unsupported source DISP 4. Existing target returns 16 |
| 33, 37 | Following SIMRUN with COND=(0,NE) on previous step | compilation failure 8 bypasses run. This is the sole tested predicate |
| 37 | FILE, two single-record data sets in the order shown | changed DD rejected before the two owner writes |
| 39, 44 | Cards after ISO conversion, parity tape or a copied JCL file submitted with DETACH | malformed controls rejected before committing a queue entry |

The guest translates permitted owner steps into commands for its own BCI.
This translation, one-record FILE restriction, fixed spacing outside JOB,
limit of 120 minutes, positive quantities and shared demo password are
local choices. Cards and lines are parsed and stored. The smaller spool
buffer can fill before a declared limit. Full DCB, arbitrary stream
routing, JOB-level accounting passwords, continuation and general COND
expressions have not been recovered. The normal reader retains its
40-second step ceiling. The synthetic FILE listing reports NEW and SAVED.
No contemporary output was available for textual comparison.

The later [1976 guide, scans 119–121](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=119)
describes concatenation with + and comma-separated deletion. The
[BCI](base.imp) copies up to 4096 bytes before submission. A missing
middle input makes no job. Deletion proceeds name by name, including
past an absent job, a local choice. The trial limits the displayed source
list to 55 characters and deletion list to 63. LOW waits behind pending
standard work even for a busy owner. Shortest eligible limit first,
then arrival serial, is an interpretation. No fairness guarantee is
claimed. The 1972 comparison uses arrival order.
