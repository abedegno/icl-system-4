# Austin Tate’s RBASE

The [ECSC03 copy of RBDOC](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/EMAS/ecsc03/emas-a/rbdoc.txt)
is dated 16 May 1977. It identifies itself as ERCI20.RBDOC. The
instructions tell the user to run `APPENDLIB(ERCI20.RBASELIB)` and
name ERCI20.RBSPECS as the file of IMP declarations. The sample
session uses RBASE INIT and QUERY.

The section headed *Rbase routine specs* prints 11 storage control
and 18 data manipulation declarations alongside FORTRAN entry names.
[rbspecs.imp](rbspecs.imp) preserves the IMP column. This is a
transcription from the manual. The original standalone file and the
executable library have yet to be located.

Run `node verify-rbase.mjs path/to/rbdoc.txt` from the repository root
to check the manual hash and compare all 29 declarations. Without a
download run `npm run verify:rbase`. The test compiles a caller of
OPEN DB and CLOSE DB and checks the 29 distinct external names emitted
by IMP 9/18. The compiler emits references for unused declarations too.
There are no database operations behind those entries in the trial.

## Where to look next

George D. M. Ross, [*Virtual Files: a Framework for Experimental Design*](https://era.ed.ac.uk/handle/1842/6630),
PhD thesis, University of Edinburgh, 1983, describes an IMP77 port to
the department’s VAX-11/780. Chapter 4 covers the experiment, section
9.3.1 discusses the changes to mapped access and appendix A describes
the user interface. The bibliography identifies B. A. Tate’s
*RBASE: a relational database management system on EMAS*, ERCC
Technical Monograph No. 1, June 1981.

The VAX file sizes differ from the EMAS manual. RBDOC allows five
connected RBASE files of 409,600 bytes each and reserves streams 20–26.
Ross describes ten 100 KiB files. The current disc trial supports
single 64 KiB working extents. A VAX find would need comparing with
the 1977 declarations before attempting a System 4 reconstruction.

The [public EMAS catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html)
contains unrelated compiler variables named RBASE.
[Michaelson’s inventory](https://gtoal.com/history.dcs.ed.ac.uk/archive/sm/LS.txt)
lists the manual. I found no RBASELIB or RBSPECS in those listings,
[the Ross inventory](https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/From_GDMR/ls-lRAC.txt),
[the VAX directory and ZIP](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/vax-vms/gdmr/)
or [Tate’s planner repository](https://github.com/aiaustin/planners).
The most specific leads for an archivist are ERCI20, Ross’s doctoral
experiment and the 1981 monograph. Useful identifying names include
RBRSCP, RBIREP and RELORD DEFAULT. Catalogue searches cannot exclude
unlisted members of private collections.
