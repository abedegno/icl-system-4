# How Edinburgh recovered EMAS files in 2002

Michael Boylan transferred the tape archive to optical media. Users retrieved files through an FTP service. The server identified itself as **Archive(FTP) Server** in the published UNIX example. The 1997 build date belongs to that example. The public material examined so far does not identify the jukebox controller software, the tape conversion program or the server source.

## From reel to optical disc

[Keith Farvis’s account, 22 February 2002](https://web.archive.org/web/20040107183452/http://www.ucs.ed.ac.uk/fmd/unix/ug/members/mjb/) identifies Boylan as the Unix team member responsible for the file archive. He describes about thirty years of data, principally EMAS 2900 and EMAS-A with some Unix files. He distinguishes this transfer from the central Unix backup service.

[Edinburgh BITs, March 2002, page 1](https://www.docs.is.ed.ac.uk/bits/2002/2002-03-march.pdf#page=1) puts the scale at over 4,000 tapes. Boylan died on 25 January with the reconciliation nearly finished. The article gives no final exception count. The most useful surviving administrative record would be the reconciliation list, particularly any entries recording unreadable reels or new identifiers.

The [history project correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt) supplies a second perspective.

| Lines | What the project could establish |
| --- | --- |
| 1256–1267 | The transfer was described to the group as a CD jukebox project. The equipment model and optical format remain open. |
| 16512–16520 | By October 2002 the project had an account, a username list and a recovery of AI2LOGO. |
| 19430–19435 | Individual permissions complicated access through the Unix service. |
| 21709–21717 | In November, Graham Toal credited Andrew McKendrick, Keith Farvis and Gavin Gray with arranging access. The first seven accounts included David Rees’s System 4 SKIMP. |
| 22745–22746, 22791–22813 | Release required consent. In December McKendrick supplied early 4/75 material including a compiler from the first archive tape. The message leaves the delivery medium unspecified. |

John Murison’s [End of an era](https://www.ancientgeek.org.uk/EMAS/Miscellaneous/End_Of_An_Era_John_Murison.pdf) describes the later move through Amdahl to NAS hardware. The directory name emas-a in a 1986–92 listing cannot identify 4/75 origin. A file copied across generations could predate the machine that last archived it.

## The FTP interface was running by April 1996

[September 1995 BITs, page 6](https://www.docs.is.ed.ac.uk/bits/1995/1995-09-september.pdf#page=6) lists archive service charges. [Paul Haldane’s April 1996 announcement, page 2](https://www.docs.is.ed.ac.uk/bits/1996/1996-04-april.pdf#page=2) describes a change in access to existing files. Holyrood users could use standard FTP, while castle, festival and tattoo retained the older Sequent commands. The default archive was called `ed`. Access to the EMAS holdings required administrator assistance.

The announcement identifies a specific manual to look for on preserved Holyrood installations or documentation backups. The command was `man archive`. [May 1996 BITs](https://www.docs.is.ed.ac.uk/bits/1996/1996-05-may.pdf) also points tattoo users to that manual and describes a separate ERCVAX migration. Haldane signed the announcement. His role in writing the server is unresolved. The printed 1997 build date cannot establish when FTP service began.

I searched 42 issues with extractable text from September 1994 to December 1998. Earlier PDF paths tried for 1992 and 1993 returned 404. The date of the first installation remains open.

## Software found through Internet Archive

* The [9 December 2002 service page](https://web.archive.org/web/20021209100945/http://www.ucs.ed.ac.uk:80/fmd/unix/docs/archive/) links guides for UNIX, PC and Macintosh users.
* The [UNIX guide](https://web.archive.org/web/20030418223403/http://www.ucs.ed.ac.uk/fmd/unix/docs/archive/unix.html), modified 22 February 2000, demonstrates the standard ftp client on holyrood connecting to archive.ed.ac.uk. The example server build is dated 4 September 1997 at 19:00:32. The distinctive PORT reply, archive group, numeric column and LIST completion agree with the ERCC04 transcripts. The guide distinguishes a name listing from the detailed listing and describes retrieving the latest copy by name.
* The [Macintosh guide](https://web.archive.org/web/20030104200417/http://www.ucs.ed.ac.uk/fmd/unix/docs/archive/mac.html), modified 15 March 2000, names Fetch and describes irreversible optical-disc writes. This service existed before Boylan’s migration. The original discs could still have been replaced later.
* The [July 2007 UNIX page](https://web.archive.org/web/20070713102755/http://www.ucs.ed.ac.uk/fmd/unix/docs/archive/unix.html) repeats the old banner. The [February 2008 service page](https://web.archive.org/web/20080217040931/http://www.ucs.ed.ac.uk:80/fmd/unix/docs/archive/) still describes the service. Reused examples cannot date a production software change.
* The [Internet Archive 2022 collection](https://archive.org/details/history.dcs.ed.ac.uk_PDFS_2022) has a promising name. Its [tar inventory](https://archive.org/download/history.dcs.ed.ac.uk_PDFS_2022/history.dcs.ed.ac.uk.tar.txt) contains a single benchmark PDF. The useful evidence came from Wayback captures. Broader CDX queries timed out or returned 503, so coverage is incomplete.

## Bob Eager’s mirror

The [Ancient Geek EMAS directory](https://www.ancientgeek.org.uk/EMAS/) has two collections worth checking separately. I enumerated the 302 MB EMAS_Stuff.tar.gz dated 13 November 2022. It has 156 PDFs, directory pages, readmes and emasprot.zip, a short paper on protection. The later [Sources directory](https://www.ancientgeek.org.uk/EMAS/Sources/) contains the EMAS 2 source bundle. Its digest matches the copy examined in [VOLUMES.md](VOLUMES.md). Downloading the 2022 snapshot alone misses the sources and later additions.

I checked the catalogue and read selected scans using OCR. The [file transfer note](https://www.ancientgeek.org.uk/EMAS/EMAS_Manuals/Notes/File_Transfer.pdf) documents operator commands for EMAS 2900 stations. The [1985 archive guide](https://www.ancientgeek.org.uk/EMAS/ERCC_User_Notes/ERCC_User_Note_054.pdf#page=4) documents RESTORE. I found no Unix Archive(FTP) Server source, Holyrood archive manual page or optical jukebox software in this collection.

## Who maintained the archive in 2002?

The [EUCS staff list captured on 9 November 2002](https://web.archive.org/web/20021109141142/http://www.ucs.ed.ac.uk/fmd/unix/ug/members/) assigns backup and archive to Gavin Gray. The page was updated on 12 September, before the history project announced access. [Gray’s profile](https://web.archive.org/web/20040115005921/http://www.ucs.ed.ac.uk/fmd/unix/ug/members/gaving/) dates his arrival in the Unix group to June 2002. This is evidence for operational responsibility during recovery. The server build shown in the manual predates his arrival by nearly five years.

[Graeme Wood’s contemporary profile](https://web.archive.org/web/20031229205509/http://www.ucs.ed.ac.uk/fmd/unix/ug/members/jaw/) dates his EUCS employment to January 1990 and lists Unix service planning and university backup among his responsibilities. He was in the group during both the documented build and the migration. Neither profile identifies the programmer.

A [February 2015 technical discussion](https://www.mail-archive.com/cosign-discuss%40lists.sourceforge.net/msg01238.html) quotes Gray with Edinburgh IT Infrastructure credentials matching the department and office number on his older profile. This places him at Edinburgh well after the migration. The [Enterprise Services directory](https://information-services.ed.ac.uk/about/organisation/iti/division-iti-who/division-iti-units/enterprise/staff-list) and [July 2026 infrastructure chart](https://information-services.ed.ac.uk/sites/default/files/2026-07/IT%20Infrastructure%20Org%20Chart%20-%20July%202026.pdf) do not list him. Current employment and responsibility for the original server code remain unverified. Graeme Wood is a route for a referral.

### Searching for the server source

The [public FTP server](https://web.archive.org/web/20031230031742/http://www.ucs.ed.ac.uk/fmd/unix/docs/edftp.html) at ftp.ed.ac.uk was a separate service. The [archive manual](https://web.archive.org/web/20030418223403/http://www.ucs.ed.ac.uk/fmd/unix/docs/archive/unix.html) identifies archive.ed.ac.uk. The corresponding server banner, its request for an archive username and the unusual PORT reply are useful strings for identifying a source tree. The date may have been inserted by the build process.

The [ERCM09 FTPD5S listing](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-a/x25genpd_ftpd5s.txt) describes sending DEIMOS files and implements an SFT exchange. The [related build script](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm09/emas-2900/b_ftpd.txt) uses DIMP11 and LINK11. The similar filename is misleading.

Searches of the Edinburgh material held locally, Internet Archive metadata, GitHub repository metadata and Sourcegraph found no matching server source. Sourcegraph reported partial coverage, and grep.app rate-limited requests. The strongest lead is a former service maintainer who could identify the package, original author or the location of a saved Unix build directory.

The published EUCS session begins with a 200-series multiline greeting identifying Archive(FTP) Server. Both [SunOS 4.1.3 in.ftpd](https://github.com/Arquivotheca/SunOS-4.1.3/blob/413/usr.etc/in.ftpd/ftpd.c#L183) and [FreeBSD 2.2.2 ftpd](https://github.com/freebsd/freebsd-src/blob/release/2.2.2/libexec/ftpd/ftpd.c#L540) use 220 and a different default greeting. A local modification or separate front end could explain this. The banner alone cannot establish ancestry.

A [1992 Sun Managers survey](https://www.cs.toronto.edu/sunmanagers/1992/0697.html) describes AT&T CommVault supporting HP jukeboxes on SunOS, R-Squared Infinity with Kodak hardware, and a Cygnet 1802 installation. These are contemporary comparisons. I found no Edinburgh procurement or configuration record linking any of them to EUCS. The [September 1996 bulletin](https://www.docs.is.ed.ac.uk/bits/1996/1996-09-september.pdf) identifies Holyrood as a Sun system. It was the client in the published FTP session. Its hardware tells us little about the archive host. The 1996 access change and the later optical migration should be investigated separately.

Suggested question for the team

> Does anyone remember whether the Archive(FTP) Server on archive.ed.ac.uk was written at Edinburgh or supplied with the optical storage system? The UNIX guide shows a build dated 4 September 1997 at 19:00:32. I’m particularly interested in the source or documentation for the catalogue reader that produced the directory listings. Even a package name, source directory name or reference to a handover document would help.

## A structural clue in the FTP listings

Run the reader on local copies of [ercc04_emas-2900](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc04_emas-2900) and [ercc04_emas-a](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc04_emas-a).

```sh
node recover-volumes.mjs ftp ercc04_emas-2900
node recover-volumes.mjs ftp ercc04_emas-a
```

| Listing | Files | Directories | File bytes | Dates | Adjacent pairs fitting the rule |
| --- | ---: | ---: | ---: | --- | ---: |
| 2900 | 443 | 0 | 52,711,424 | 1979–87 | 442 / 442 |
| A | 31 | 10 | 12,591,104 | 1986–92 | 13 / 40 |

Every regular file length is a multiple of 4,096. The bracketed generations all have read-only mode. Both listings start at 796 when sorted numerically, with different names at that number. Keep the two namespaces separate.

For the 2900 list, sort by the number immediately following the mode. Strip a terminal bracketed generation number from the displayed name, then count the remaining ASCII bytes.

```text
next = current + 96 + 4 × ceil((nameLength + 1) / 4)
```

For example, the first base name is nine bytes long. Adding 96 and 12 to 796 gives 904, the second number. Across the entire list the increments are 100 bytes (50 times), 104 (305 times) and 108 (87 times). These observations are consistent with a variable-length catalogue record, with a fixed part and a padded name. They cannot locate the name within a record, distinguish a terminator from a length byte, or establish the meaning of the first 796 bytes. The other listing contains directories and larger gaps. Missing entries, other record types and nested directories are possible explanations.

This gives a test for a candidate binary catalogue. Compare multiple consecutive names and sizes at the predicted spacing and check the generation ordering. The printed numbers alone cannot locate tape chapters. The reader reports deviations and preserves the original row order. It does not invent entries to fill gaps.

### Testing period Unix layouts

Run `node catalogue-spacing.mjs ercc04_emas-2900` and repeat with `ercc04_emas-a`. The [comparison script](catalogue-spacing.mjs) sorts the actual identifiers, measures gaps and recomputes candidate sizes independently of the reader’s expected offsets.

| Predicted size for each adjacent pair | Matches in 2900 listing |
| --- | ---: |
| 96 bytes plus base name and one byte, padded to four | 442 / 442 |
| Same, retaining the displayed generation suffix | 335 / 442 |
| Same, omitting the extra byte | 325 / 442 |
| Same, padding to eight bytes | 305 / 442 |
| 64 bytes plus the padded name | 0 / 442 |
| 8 bytes plus the padded name | 0 / 442 |

The [FreeBSD 2.2.2 UFS header](https://github.com/freebsd/freebsd-src/blob/release/2.2.2/sys/ufs/ufs/dir.h#L46-L116) gives the same four-byte rounding rule with eight bytes of fixed fields. Entries must fit inside a [512-byte directory block on i386](https://github.com/freebsd/freebsd-src/blob/release/2.2.2/sys/i386/include/param.h). With the observed spacing, 85 of the 442 spans cross those boundaries from offset zero. Trying all 512 possible starting positions still leaves at least 81 crossings. If the numbers are byte offsets of successive records, ordinary UFS directory entries cannot explain them.

The [FreeBSD stat definition](https://github.com/freebsd/freebsd-src/blob/release/2.2.2/sys/sys/stat.h) with [i386 widths](https://github.com/freebsd/freebsd-src/blob/release/2.2.2/sys/i386/include/ansi.h) and [system types](https://github.com/freebsd/freebsd-src/blob/release/2.2.2/sys/sys/types.h) gives 24 bytes through the second device number, 24 for timestamps, 16 for size and block count, then 32 for remaining fields. That totals 96. The [SunOS 4.1.3 definition](https://github.com/Arquivotheca/SunOS-4.1.3/blob/413/sys/sys/stat.h) with [Sun types](https://github.com/Arquivotheca/SunOS-4.1.3/blob/413/sys/sys/types.h) gives 64 bytes under a four-byte-aligned 32-bit layout.

Any fixed 96-byte structure fits equally well. A binary catalogue could test the FreeBSD hypothesis by comparing the mode at offset 8, modification time at 32 and 64-bit size at 48 against multiple independent rows. These are offsets within the candidate structure only. A length prefix and a terminating zero predict identical spacing.

## Where to ask about custody

The University’s [archive access guide](https://information-services.ed.ac.uk/computing/computing-infrastructure/storage/archive/access) still documents the archive service name. Its example has a different host banner. [Availability and entitlement](https://information-services.ed.ac.uk/computing/computing-infrastructure/storage/archive/entitlement) describes the service as largely historical and points to newer research storage. Neither page confirms that the EMAS accounts survived, that the jukebox was retired, or that its contents moved to the newer service.

Start with [Information Services archive support](https://information-services.ed.ac.uk/computing/computing-infrastructure/storage/archive/archive-service-help), asking for the former Facilities Management Division Unix team’s service records. [Heritage Collections](https://library.ed.ac.uk/heritage-collections/using-the-collections/enquiries-service) is a second route if the records were accessioned. Suggested enquiry follows.

> I am tracing the Edinburgh University Computing Service file archive that Michael Boylan migrated from over 4,000 reels to optical media around January 2002. Keith Farvis described the transfer in his memorial to Michael. Andrew McKendrick, Keith Farvis and Gavin Gray later helped the Edinburgh Computer History Project recover released material.
>
> Do you know who now holds the legacy EMAS 2900 and EMAS-A catalogues, the tape-to-disc reconciliation records or the software for the Archive(FTP) Server documented in 2000? A jukebox replacement or disposal record would help establish what happened to the media. I am particularly interested in the chain of copies of Alex Wight’s first 1972 archive tape. A catalogue reference or referral would be welcome. I am seeking provenance and technical records only.
