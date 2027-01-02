# What the sources establish

## Workload

[Adams and Millard, EMAS Report 7, scans 22–25](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf#page=22) dates the observation to **22 April 1974, 3–5 pm**. Its 136 sessions included 25–30 simultaneous users. The 51 user CPU minutes give 42.5% of two hours. The 50.90% figure in table 2 concerns a different observation. The machine clock in the mixed tests starts at the printed hour, in UTC for repeatability. It does not reproduce the local time zone or arrivals.

I read [figure 7](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.pdf#page=24) from the image. The OCR lacks its numerical scales. The scan SHA-256 is 000fa72025d6718efbad463acd859d75a44935e72789afa6bee85e410334b556. To reproduce the coordinates in [figure.mjs](figure.mjs), render PDF page 24 with pdftoppm -scale-to 1350. Each tick's horizontal position gives a cumulative proportion. A two-pixel error corresponds to about 0.44 percentage points. Counts are rounded after accumulation, so adjacent bins can differ by one or more jobs. The rightmost tick is treated as the plotted end, without claiming an exact maximum. The editing plot stops short of 100%.

| Measure | Printed ticks | Approximate counts in successive intervals |
| --- | --- | --- |
| Editing minutes | 1, 2, 5, 10, over 10 | 105, 85, 79, 32, 28 |
| Compile minutes | 0.5, 1, 2, 3, 5 | 32, 54, 42, 16, 9 |
| Statements | 50, 100, 200, 500, 1,000, 2,500 | 41, 41, 39, 15, 8, 9 |
| Execution minutes | 0.5, 1, 2, 5, 10, 16 | 48, 48, 56, 83, 35, 10 |
| Execution CPU seconds | 1, 2, 5, 10, 20, 120 | 101, 40, 38, 62, 16, 23 |

The [bounds](results/analysis.json) replace each bin by its two endpoints. The printed mean of 250–300 statements is compatible with that distribution. The chart does not say which source went with which execution. The authors describe a PDP-11/45 driving an Edinburgh concentrator interface. The [later F1 material](../../F1.md) identifies other scripts. I checked [CLOG6S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/erte_clog6s.txt), an F1 analysis program, and [SCPT2S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/erteicl_scpt2s.txt), a video-cluster task dated 1980. Neither supplies those 136 sessions. The boot-tape F1SCRIPT hit remains a [name prefix](../../VOLUMS18.md).

## Physical memory and scheduling

[Report 1, table 2](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt) gives hexadecimal byte counts for an earlier configuration. SPAM, CEDRIC, PART, FAST, TAPE, SLOW and PERM total 97,152 code and 39,928 static bytes. Director and DEMONS are paged. [Report 4, figure 6](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt) describes 201 allocatable pages on machine A in February 1974. Using the 1 MiB configuration in Report 7 gives 55 pages outside the allocator. Subtracting the earlier resident components leaves 88,200 bytes before alignment. This is a cross-date estimate. Nothing establishes what occupied that space.

[Layout calculations](layout.mjs) require 34 pages packed, 36 aligning modules or 41 aligning every section. That leaves room for 14–21 complete pages under these assumptions. A fixed 4 KiB hardware table per logged-in user would exhaust the allowance before 55 users. Neither four physical roots nor a particular replacement rule follows from that observation. The actual local 80-page reservation includes ports and staging areas. Releasing them without redesign would overwrite live data.

Report 4 describes local paging managers and a strobe. It does not specify a physical slot per manager. The [existing dispatch evidence](../residency/ARCHIVE.md) still leaves the 781A service addresses, actual table ownership and key collection loop unknown. The pool allocates on lookup, including withdrawal and demand fetch, without changing admission policy.

## Hardware

I OCRed all 82 pages of the [4/75 hardware summary](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-75%20hardware%20summary%20%28checked%29.pdf#page=16) and checked the timing tables against the images. Scan SHA-256 is 76021cb4337cfa273ae2fe48b67fa7b88bc363283d543510c5df86c0637e1e48. Section C is dated 1 November 1966. C2 gives 450 ns access, 1 µs core cycle and 750 ns with interleaving. It specifies a protection register for 128 four-byte words. C3 includes channel demands as well as CPU accesses. Eight such logical blocks fit a page. The [processor model](../../STORE.md) represents even and odd halves independently.

[Page C13, section 104.2](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-75%20hardware%20summary%20%28checked%29.pdf#page=27) gives 120 ns on a hit, 4.75 µs for a new entry and about 5 µs for a page-turn interrupt. This predates the operational observations. Treating a refill as replacing a hit gives 4.63 µs of incremental cost under a serial assumption. The counter for successful loads excludes PageTurn exceptions. The address proxy can translate several bytes of one hardware operand separately. Charging every hit would overcount. Timing comparisons leave the standard clock unchanged.

The [marker tests](pool-tests.mjs) exhaust all 65,536 read/write patterns of eight blocks. Four pairwise ORs preserve the page summary while losing block identity. Dropping four blocks instead changes the result in 870 of 11,292 observed scans in the control. Report 7's four markers might describe aggregated observations. This experiment cannot establish that interpretation. A physical bit alone cannot distinguish two readers before a common reset.

The available [drum evidence](../session/ARCHIVE.md) supports four sectors per 20 ms turn and one channel. Neither the phase of the three devices nor the command gaps were recovered. Track spreading changes timing requests only. The guest continues to address the original logical backing pages.

## Runtime and FORTRAN

[Search results](results/recovery.json) report counts and first offsets in 248 distinct files. [The scanner](recover.py) tries literal and counted ASCII and EBCDIC names, size pairs and a simple header hypothesis. Each signature has a positive control. The only counted S#READ occurrences are in the later boot tape and GT_VIEW_ANALYSE.obj. At offset 892 the latter has a counted reference between S#STOP and S#IOCP records. It supplies no verified 781A implementation. The R#READ strings lead back to interpreter sources. [MINPERM](../../docs/minperms.txt) routes INT and FRACPT to error entries. The 1974 MUPERMS file imports IOCP. [INTSYS](../impi85/impis_intsys.txt) preserves executable numeric logic, tested separately here.

The FORTE text in ERCS07.FS2 is part of FORTERR/E. Six counted names on the tape belong to a [later subsystem](../fidelity/FOLLOWUP.md). Neither a direct 0x10058/0x14D0 size pair nor the tested contiguous object offsets matched. A negative signature search cannot exclude rearranged binaries. I also checked [FBENCH1S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/fbench1s.txt), a numerical integration test, and [LFULLFORT](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/lfullfort.txt), an F77REL listing dated November 1987. The [Edinburgh FORTRAN manual record](https://www.computinghistory.org.uk/det/37841/Edinburgh-Regional-Computing-Centre-Edinburgh-Fortran-Reference-Manual/) and [4/50 distribution evidence](../rotating/ARCHIVE.md) identify leads. Searches for a surviving university copy or labelled tape produced no verifiable native deck. No 2900 code was run.
