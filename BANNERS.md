# September 1978 accounting output and EMAS job banners

The [ERCC photograph of LISTJUSE](https://www.gtoal.com/history/20160812_132015.jpg) is the strongest contemporary lead I found for the workload accounts. The top line requests PDJUSE_JUSE0731. The bottom records log-off at 14.55.26 on 20/09/78. The date belongs to the session that listed the file. The member suffix suggests 31 July. The sheet gives no explicit year for that member.

## Reading the listing

| Account | FSYS | KINST | MSOCP | CONNECT | DFILE | DKB | CFILE | CKB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| ECSB01 | 0 | 0 | 0 | 0 | 34 | 288 | 34 | 288 |
| ECSB02 | 0 | 0 | 0 | 0 | 30 | 276 | 30 | 276 |
| ECSB03 | 0 | incomplete | incomplete | incomplete | incomplete | incomplete | incomplete | incomplete |
| ECSB19 | 0 | 0 | 0 | 0 | 36 | 580 | 36 | 580 |

The visible ECSB03 line breaks off around INT:A. I have left the isolated figures below it unassigned. The other three lines show file holdings and no recorded CPU or connect time in this snapshot. The transcript subsequently requests output on .LP23 for a series of members ending with JUSE0909. The page does not show those resulting listings.

[Service Note 3, pages 267–269](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=269) identifies LISTJUSE as an accounting command. The later [KCHARGE6 source, lines 418–465](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/eutils/kcharge6.imp) gives the same column order. This format has no surname field.

[Benchmark Note 2](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/Benchmark.pdf#page=2) names ECSB as the 4/75 source accounts and ERCC28 as their 2970 transfer destination. ECSB19 also falls within the example 11–48 range. The note dates from 14 November 1978. The [ERCC chronology, printed p. 30](https://www.ancientgeek.org.uk/EMAS/Miscellaneous/History_of_ERCC_May1986.pdf#page=18) puts 2970 pilot service in April 1978, full service in October and 2980 user service in January 1979. This makes the 2970 plausible for September. No machine identifier, F1 run label or ERCC28 appears on the photographed accounting sheet.

## Independent banner readings

[Spooler source, lines 6450–6505, 6556 and 11462](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/emas2/spooler/sp.imp) fetches the surname via DSFI 18 and prints the document user before it. Delivery text is a separate field. The header repeats eight times. A banner identifies the printing account, which can differ from the author or owner of the listed file.

| Photograph | Visible reading | Why it matters |
|---|---|---|
| [124817](https://www.gtoal.com/history/20160812_124817.jpg) and [131628](https://www.gtoal.com/history/20160812_131628.jpg) | 2972, ERCC11, A.McKendrick | An account missing from the undated [WHOIS listing](https://history.dcs.ed.ac.uk/archive/os/emas/assorted/ecslib/whoisall.log). A useful search term for the McKendrick archive investigation. |
| [124519](https://www.gtoal.com/history/20160812_124519.jpg) and [132334](https://www.gtoal.com/history/20160812_132334.jpg) | 2972, ERCC10, K.Yarwood | Cross-check on how the surname and delivery columns differ. |
| [132043](https://www.gtoal.com/history/20160812_132043.jpg) and [132055](https://www.gtoal.com/history/20160812_132055.jpg) | 2900, MANAGR, K.Yarwood in delivery field | The account is MANAGR. The delivery text alone cannot establish its registered surname. |
| [113436](https://www.gtoal.com/history/20160812_113436.jpg) | 2972, ERCC63, J.Murison | Circulation list. |
| [124121](https://www.gtoal.com/history/20160812_124121.jpg) | 2972, ERCV17, M.H.GRAY | Source listing for DISPLAY. |
| [130519](https://www.gtoal.com/history/20160812_130519.jpg) | 2972, ERCC15, C.MCARTHUR | Volumes release note. |
| [131550](https://www.gtoal.com/history/20160812_131550.jpg) | AMDAHL, ERCC08, MADDOCK | Later account evidence consistent with the Maddock entry in WHOIS. |

## Scope and unresolved records

I searched 6,763 text inputs including overlapping OCR passes, scanned notes and Trove photo transcriptions. I inspected 28 selected original photographs at overview size and enlarged the accounting sheet and selected banner areas. A separate search of 2,476 paths stripped spaces and punctuation and checked ASCII and CP037 for ERCC28, numbered ECSB/E/F/G accounts, JUSE members, banner text and F1 utilities. Counts overlap and do not represent unique documents. OCR can miss faint or cropped headings.

The Edinburgh boot image has a 20-character banner constant beginning at 0xEFBF5 (the first E at 0xEFBF8). No username follows it. Two apparent source matches collapse SHUFFLEDECS=B'10… into ECSB10 and another joins %if 1<=Proclevel into F1PROC. The [1980 journal report](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/System_Manuals/EMAS_2900_Journal_System.pdf#page=57) contains three ERCC28 sessions without a surname.

The most specific missing records are the .LP23 printouts of PDJUSE members requested in the photograph and the original spool header for a listing of ERCC28.BENCH. The former could establish workload activity. Only a surname-bearing record could directly help identify the registered account holder.

[ERCC11 and the first archive tape](ERCC11.md) documents McKendrick’s macro library, the SYSMAN directory entry and the surviving compiler copies.
