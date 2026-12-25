# Looking for the System 4/75 Supervisor and Director

The best identified source listing is **Director 714, dated 30 June 1972**. I found a contemporary participant’s account of having the printout in 2001. I have yet to locate a scan, a source file or a catalogue reference for that listing. I found no authenticated copy of the System 4 Supervisor.

## Three collections to trace separately

### The December 1970 reference copies

[Harry Whitfield’s project history](https://www.gtoal.com/history.dcs.ed.ac.uk/history/HarryWhitfield/index.html) records the December 1970 reference copies. EMAP/41.5/0028 identifies the July reference **manual**. Using that number as a tape accession would be a mistake.

In [Early IMP documents, 26 February 2002](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) (around line 10181), Whitfield recalled that Computer Science had been asked to retain the system at the end of external support. He was unsure whether the tapes survived or could be read. He also expected ERCC and Computer Science to have filed project documents. This gives us a department to search, without establishing that a transfer took place.

The departmental handover lists, tape registers and disposal or migration records may identify a volume even where the public catalogue has no entry for EMAS. Search Edinburgh Multi-Access Project, EMAP, EELM, ICL, Computer Science and Edinburgh Regional Computing Centre. The [checked 4-75 EMAS scan](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%204-75%20EMAS%20%28checked%29.pdf) is a Primary Subsystem manual.

### Alex Wight’s first archive tape

In [Some 4/75 goodies!, 20 December 2002](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) (lines 22791–22813), Graham Toal reported that Andrew McKendrick had kept the first 1972 archive tape’s contents through successive media changes. An early all-IMP compiler from 1970 was among the recovered files. A file can be older than its archive volume.

[ALLIMPC1](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/allimpc1) is a surviving candidate for comparison. Its release heading dates it to 1 May 1970. Its SHA-256 is `9055bf56e2ba07bf5aa41d92a0765a97acc68490a887a952b2d08887c5b53cd9`. Establishing the tape of origin needs a catalogue or extraction log. The [.bin files in McKendrick’s staging directory](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/McKendrick/README.txt) came from paper tape.

[Wight’s EMAS Report 5](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%205.ocr.txt) describes the file archive in March 1974. MANAGR maintained indexes by quadrant. Look for FINDFILE and RESTORE records, volume and chapter numbers, an 80-byte chapter header, a metadata page and 4,120-byte blocks with 24 identification bytes and 4,096 data bytes. These are clues for examining a dump. The 1972 format could differ. Recovery of selected user files establishes neither a boot tape nor a complete set of system sources.

### David Rees’s printouts and account

In [DJR’s listings, 27 January 2001](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2001-2002.txt) (lines 969–994), Toal passed on Rees’s account of three printed listings.

| Listing | Date | Significance |
| --- | --- | --- |
| Director 714 | 30 June 1972 | Specific System 4-era Director revision to request |
| CEDRIC 703 | 2 June 1972 | Companion listing whose function needs confirmation |
| EMAS 2900 kernel | 26 February 1980 | Later machine |

Rees had no machine-readable copies to hand. In the [2002 correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt), search for “We have access to the EMAS archive!” (3 November, line 21700) and “trawled for goodies” (around line 22740). Rees’s account yielded System 4 SKIMP. Toal reported that permission had been obtained and the archives of Rees, Jeff Tansley and Peter Ross searched. The messages do not inventory every file. A collection of printouts could have followed a separate route.

## Checking apparent matches

The [public user index](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt) covers released material. Machine-specific includes, instructions and banners are more useful than filenames.

| Candidate | Evidence |
| --- | --- |
| [SUP23S](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/sup23s.txt), [SUP24NS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/sup24ns.txt), [SUP29CS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc01/sup_sup29cs.txt) | EMAS 2900 and SUP29 identifiers |
| [ISUP12FS](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/isup12fs) | IBM page zero, EMAS/370 |
| [SYS_SUP009](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/sys_sup009.txt), [010](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/sys_sup010.txt), [011](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/sys_sup011.txt) | PDP-11 instructions and processor status address |
| [EMAS-A START](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ecsc04/Emas-a/start.txt) | Three aliases |
| [XOUT](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/xout) | Director build commands naming d.b01conn and d.b02direct. The file lacks their source and a confirmed 4/75 target. |

Compare any new listing against the [173 entries in the specification index](EMAP-INDEX.md). Particularly useful fingerprints are the CONTROL3 to MAIN call through PARAM3 and PARAM2, SWITCH1’s outstanding requests, and the Director return to SWITCH3. The 1969 design and the 1972 implementation may differ. The [current reconstruction](EMAS.md) still lacks the full per-service queues, request serial tracking, P4 fault handling and multi-user environment.

## Draft enquiry for Edinburgh University Archives

Could you check the Computer Science and ERCC departmental records or point me to the custodian of the following material?

* The December 1970 EMAP System 4/75 reference copies of source and system, including transfer lists, tape labels or disposal records.
* The catalogue or chapter list of the first 1972 EMAS-A file archive volume, later copied by Andrew McKendrick, and any successor EUCS media catalogue, CD archive export or 2002 extraction inventory.
* David J. Rees’s printed listings of Director 714 (30 June 1972) and CEDRIC 703 (2 June 1972), or any associated System 4 Supervisor, CONTROL3, CONTROL4 or MAIN listings.

I would welcome a shelfmark, a photograph of a title page or a referral to the current custodian. A list of system filenames and version dates would be useful even if access to the files is restricted.
