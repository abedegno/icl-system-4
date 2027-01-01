# What can be dated to 781A?

Search log, 1 January 2027. Dates attached to a printed example,
an article, a catalogue copy and a system revision answer different questions.

## E01, E02 and E05

* October 1972, [Burns, first edition](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=25).
  Printed p.24 distinguishes BATCH, immediate DETACH and overnight DETACH.
  A subsequent login may encounter an occupied process. The job file contains JCL.
  Printed p.47 still calls the subsystem manual a work in preparation.
* [Whitfield and Wight](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt)
  refer to Hayes (1973) for vetting and I/O. Received October 1972,
  printed November 1973, report wrapper April 1974.
* [Rees](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt)
  identifies the private master segment and Director code separately.
  His acceptance notice applies to this article. Both he and
  [Millard, Rees and Whitfield](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt)
  cite Hayes (1974) without volume or issue. The latter, dated April 1974,
  describes creating or extending a permanent file under the owner,
  special processes for work without private access, and handoff at end
  of command or job. No subsystem build number is given.
* [Report 4, fig. 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.pdf#page=22)
  actually names 781A on 5 March 1974. Do not attach that revision
  to the other observations by proximity. [Report 5, backup](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%205.ocr.txt)
  describes overnight dumps with users present, omitting open writers,
  fresh tapes, read-back and a full dump on daily verification failure.
  This rules out mandatory closure before those dumps. No documented
  close, drain, IPL, reopen sequence was found. The reconstruction's
  offline DUMP and CHANGE are separate safeguards.
* [Report 7, table 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.ocr.txt)
  covers 21–22 February 1974. The later two-hour observation is on 22 April.
  The presentation was in June 1975. Neither observation is an operator instruction.
  The [1976 guide, chapter 19](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=119)
  distinguishes the surviving JCL facility from the preferred command
  files. Its day/night times do not date a 781A switch.
* [JIPDEC, Edinburgh holdings U7.6–U7.12](https://www.jipdec.or.jp/archives/publications/J0002513.pdf#page=56)
  independently lists all seven reports, including a February 1975
  performance paper. No Hayes item appears in that sequence. Searched
  [the report list](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/)
  and texts 1–7 for Hayes, Demons, slow devices, charges and overnight.
  Searches for S.T. Hayes with ERCC, staff publications, preprint and
  Edinburgh returned no author bibliography or separately catalogued
  offprint. [Journal coverage](../../../729-COMMS-HISTORY.md) remains
  the stronger negative result. Missing evidence is a dated staff list,
  preprint register or typescript with a title or identifier. No inference
  of nonpublication follows.

## E03, E04 and A08

The linked PDFs above use scan numbers. Compared the following pages.

| Scan | Documented evidence |
|---|---|
| 1972 15, 25 | STOP and METER, NOW or overnight. No per-service CPU factor. |
| 1972 33 | LOW and no private files can qualify for minimum rate. Delivery text up to 19 characters. |
| 1972 45–46 | Receipt, printing time and delivery on output. 132-column wrapping, 80-column cards. These are not banner field widths. |
| 1972 47 | K=2 on image, missing from OCR. Rates 0.6, 0.8, 1, 0.8 at 00, 08, 10, 18. 20-minute checkpoints. Fileless work includes spool at completion. See [arithmetic](../SIX-STREAMS.md). |
| 1973–75 Reports 1–7 | Report 7 table 2 separates raw user, Supervisor and idle seconds. No price per service or allocation of Supervisor time to one user found. |
| 1976 119–121 | LOW behind normal work. NOW by day. DETACH copies files. |
| 1976 123–124 | August rate 3.45 or 6.90 commercial. T includes Supervisor allowance. No coefficient supplied. |
| 1976 125 | 21 September 1976 METER illustration, 6.15 seconds, 21 minutes, 4282 turns, approximate 168p excluding output. |

Searched the [Edinburgh file catalogue](https://gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas-archive-files.txt)
including member lines for CHARGES, PRICES, TARIFF, ACCOUNTS, JOURNAL,
BANNER, JOBLOG, JOBLIST, OPLOG, LOGFILE, USERNOT. ERCM09.TARIFF
(30 May 1988), PRICES (13 March 1989), PSSCHARGES (10 September 1990),
LOGFILE (13 September 1982), ERCC07.MYLOGFILE (1 July 1992) and
SS#JOURNAL copies from 1984 onwards have later catalogue dates.
Processor and original creation dates unverified. No 781A job banner
or raw charge recovered. The [operations and spooler scans](../BATCH.md#archive-checks)
are 2900 witnesses. Web searches for Edinburgh ERCC EMAS user notices,
price sheets and charges in 1973–75 yielded no intervening rate sheet.
No interpolation or conversion of Supervisor utilisation to a bill.

## E06 and P06

[Report 4, SYSTEM PERFORMANCE](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt)
gives effectively 100% CPU utilisation and 85% of time in virtual
processors for six overnight batch streams. This is prose. Figure 6
immediately before it is a different series (machine A, 201 allocatable
pages, three drums and one pseudo drum, 27 February 23:28 to 28 February
23:18, ten-second queue samples). Neither that time window nor the preceding
interactive transfer rates are stated to be the six-stream measurement.
Unknown job mix, run time, arrival distribution, initial drum occupancy,
concurrent executives, revision, sampling error and treatment of input
and output preclude a throughput comparison. Report 7 distinguishes blocked
idle and no-work idle. Its table 2 prints 15272 + 9024 + 5705 = 30001
seconds, whereas its two clock labels span 29609 seconds. Retain both.
The local run times include neither a historical idle loop nor measured
peripheral delays for every device.

## E07

All 183 distinct ARCH4/75 names and the surrounding member listings
were rechecked for DEMONS, JOBREC, SLOWDEV, SPOOL and JOBGEN.
[Earlier identifications](../BATCH.md#archive-checks) still apply.
The four cached hits labelled gmx4, gmx8, grfile8 and gruniv8 are the
same HTML source aggregation (SHA-256
87989b030dcef7272e503530812777ce178d51ccbb0dae3b99e72bd3b76e0af2).
Searching across NULs finds a slow-device service table in
ercc07/emas-2900/sup25jsrce_gpc22s.txt, version 12 September 1979.
ALLOWCALL maps type 6 to 54, 52 is marked formerly CARDR, and the
operator entry mentions PON X32. Neither these constants nor the PON
specifications elsewhere identify a 4/75 caller. No matched Job
Reception entry and caller. Unindexed packed members and the 403
responses in the earlier search remain open.

A second pass using `python3 audit-arch475.py --services` verified 283
member identities against [the payload manifest](../../../arch475-payloads.tsv)
and scanned Latin-1 and CP037, including packed members. All nine hits
were Latin-1. ERCS07.FR line 197 and FS1 lines 38 and 1770 call SPOOL.
FS1 identifies PDP printer output. FS2 lines 2868, 3183 and 3863 use
MPCHAN. These are calls, with no definition for Edinburgh's 781A DEMONS.
JALG01S lines 167 and 2854 generate S#SIGNAL calls. Four INTPERM or
listing witnesses reference S#MDIAG. ARTHMANS discusses numeric bases.
No IMPR, FPROG, PROG1Y, FORTE or standalone Job Reception match.
