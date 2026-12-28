# Which Edinburgh Computer History Project DVD?

The best lead for a pre-failure copy is Graham Toal's **29 July 2003** offer to make archive DVDs. I found no publicly downloadable image, confirmed present holder or dated pre-failure disc. Three records describe different things.

* **2003 offer.** In “Welcome to the group!” in the [project mailbox](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2002-2005.txt), Toal reported installing a DVD writer the previous day and offered copies on request. The July 30 quotation repeats the offer. The 15 October 2002 reference to offsite copies held by Bob and Ian covers early scans and predates the December EMAS handover.
* **2007 reunion.** The [organisers](https://www.gtoal.com/edinburgh-computer-history-project/about.html) intended to supply attendees with copies. The [University programme](https://homepages.inf.ed.ac.uk/mfourman/blogs/news/2007/06/edinburgh-computer-history.html) scheduled distribution at the AGM on 29 June at Appleton Tower. The [Donald Michie reunion papers, Add MS 89072/2/2](https://searcharchives.bl.uk/catalog/040-002737647) list correspondence, programme and presentation material. No DVD is identified there.
* **Mounted archive.** The [directory listing](https://history.dcs.ed.ac.uk/archive/) dates [diffs.txt](https://history.dcs.ed.ac.uk/archive/diffs.txt) to 13 October 2008. Someone compared the server against a tree mounted under /mnt/EDINBURGH_DVD/archive. The mount path alone establishes neither the volume label nor the date of mastering. The report does not identify a recipient.

The [mailing-list search](DVD-MAIL.md) traces the CD offer back to January 2001 and identifies two likely holders of early scan backups. No recipient of a full archive disc is confirmed.

## How to recognise a candidate

[Five archive listings](dvd-snapshots.tsv) give the server's displayed directory timestamps. A dash means absent from that listing. Each downloaded index matched its Wayback CDX digest. The column headings are capture timestamps for the original http://history.dcs.ed.ac.uk/archive/ URL.

The [September 2006 listing](https://web.archive.org/web/20060924043339id_/http://history.dcs.ed.ac.uk/archive/) contains photos/ and webpages/. Both disappear by [December](https://web.archive.org/web/20061209202258id_/http://history.dcs.ed.ac.uk/archive/), after [Toal's report of the failure and partial restoration](https://classiccmp.org/mailman3/hyperkitty/list/test-drb%40ccmp.vtda.org/thread/43FNSFGCTRHPSNNUD6ZZELBMDXSBXMRW/). The dates for apps/ and staging-area/ revert to the exact values in [March 2005](https://web.archive.org/web/20050312193351id_/http://history.dcs.ed.ac.uk/archive/). By [March 2007](https://web.archive.org/web/20070328204329id_/http://history.dcs.ed.ac.uk/archive/) bfoley/, dec10/ and mike.jeays/ appear. These are clues for comparing trees. Directory timestamps can survive copying and absence from a listing cannot establish data loss.

The first successful Wayback captures I found for the exact paths os/emas/, os/emas/users/, os/emas/assorted/, os/emas/assorted/ercc07/ and os/emas/users/allfiles.html were in June 2011. The earlier root indexes cannot establish the contents of those directories.

[EMAS comparison extract](dvd-emas.tsv) contains all 223 os/emas/ entries from diffs.txt, with the two absolute prefixes removed and directory and leaf names joined. Of these, 102 paths appear only on the DVD, 103 only on the server and 18 differ in content. Some apparent discrepancies look like filename conversions, including ecmi02/emas4_mung.txt versus ecmi02/emas4#mung.txt. The comparison covers differences only. It gives no direct verdict on ALLIMPC1 or ERCC11. ERCM11 is a different account.

The full comparison contains 261 DVD-only paths, 1,015 server-only paths and 25 differing files. Its SHA-256 is `0f0fc11447bb525e1146a8b8293d4e949c1fd5aacacd71b8a9bf1a60d89a2a65`.

For any candidate, record the label, acquisition history, volume creation date and directory listing. Preserve a whole-disc image if possible. **First compare archive/os/emas/users/allfiles.html**, which explicitly differed. Check whether the change involves account entries or just formatting. Then examine archive/os/emas/assorted/ercc07/ and any accompanying delivery notes against the [2002 handover evidence](HANDOVER-2002.md).

Two false leads are the [Internet Archive PDF tar listing](https://archive.org/download/history.dcs.ed.ac.uk_PDFS_2022/history.dcs.ed.ac.uk.tar.txt), which lists only ack.pdf, and the [2007 Informatics promotional DVD](https://archive.org/details/Informatics_Edinburgh_Promo_2007).

## Is Graham's public mirror the DVD?

I checked the 25 parent directory listings for all 223 EMAS paths in the comparison against [Graham's tree](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/). After URL decoding the links, none of the 102 DVD-only names appeared. Of 103 server-only names, 99 appeared. The four unlisted names were three .orig entries and .users-pending-deletion. Public listings may hide dotfiles. All 18 differing paths were listed, but filenames alone cannot identify those versions.

[Graham's catalogue](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html) and [Edinburgh's catalogue](https://history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html) were identical at 4,676,416 bytes, SHA-256 `87989b030dcef7272e503530812777ce178d51ccbb0dae3b99e72bd3b76e0af2`. The current tree follows the server naming conventions. It may incorporate material from the DVD. This test cannot rule out a separate image elsewhere.

The [reunion staging directory](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/EDINBURGH_REUNION/) lists individual document collections. I found no DVD image in its top-level listing.

## Which DVD paths remain unaccounted for?

[Path comparison](dvd-paths.tsv) covers all 261 DVD-only entries from diffs.txt, including directory names. The word "only" describes the historical comparison. A candidate means a plausible naming match in a listing, without verification of the DVD contents.

**EMAS.** Of 102 entries, 98 have an underscore in place of the server's first hash sign, and one pairs ercc07/asss-1 with ercc07/asss[1].txt. All 99 server spellings appear on Graham's site in the same parent directories. The remaining three appear in his [historical user index](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/index.txt) with April 2004 modification dates. Direct requests at the historical paths on Graham's and Edinburgh's sites returned 404.

| DVD path relative to os/emas/users/ | Historical bytes | Evidence |
|---|---:|---|
| ercm09/emas-2900/gmc82.txt | 3,184 | No matching copy located. |
| ercs07/emas-2900/ussout.txt | 16,930 | No matching copy located. The directory contains uss2.txt. The name alone cannot establish a relationship. |
| ercm11/emas-2900/imp119y/perm11_rel.txt | 1,840 | The [catalogue](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/allfiles.html) retains a preview under perm11#rel.txt. After decoding HTML entities and excluding the two separator newlines, all 1,038 preview bytes match the start of the [EMAS-A file](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercm11/emas-a/imp119y/perm11%23rel.txt). Its size is 1,840 bytes. The remaining 802 bytes cannot be verified from the preview. |

**Scope.** Across the whole tree the listing check found 10 exact paths, 133 candidates and 118 unresolved entries including the three above. I checked the 39 historical parent locations on Graham's mirror, including the moved [IMP77 test directory](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/languages/imp77-tmp/gtoal/OLD/test/). Heuristics included first hash replacement, removing -UC, VMS trailing dots, the ERCC07 spelling and OLD/ relocation. Unresolved paths outside EMAS include 72 entries from one IMP77 test directory. They require separate analysis.

For Bob I compared case-insensitive leaf names and variants against links on his [EMAS page](https://www.bobeager.uk/emas/index.html), the local EMAS_Stuff.tar.gz inventory and the file list inside [emas2.tgz](https://www.ancientgeek.org.uk/EMAS/Sources/emas2.tgz). None matched the 102 EMAS names. Neither this check nor a web search can exclude other filenames, embedded data, unlisted paths or private copies. The 18 differing EMAS files form a separate question. A DVD image or original hashes would be needed to test their versions.

## Search for a separately hosted image

The [October 2002 project page](https://web.archive.org/web/20021017034744id_/http://www.gtoal.com/history/) already offered backup CDs. A request to former contributors should include CD-Rs, split sets and file copies as well as DVDs. This offer predates the December handover. The date and contents of each copy matter.

I searched the Internet Archive's URL index for gtoal.com including subdomains. The [query through September 2007](https://web.archive.org/cdx/search/cdx?url=gtoal.com&output=json&fl=timestamp,original,statuscode&collapse=urlkey&matchType=domain&to=200709&filter=statuscode:200) returned 22,757 distinct successful URL keys, 21,932 with a returned date before October 2006. A [second query from October 2007 through 2012](https://web.archive.org/cdx/search/cdx?url=gtoal.com&output=json&fl=timestamp,original,statuscode&collapse=urlkey&matchType=domain&from=200710&to=2012&filter=statuscode:200) returned 6,841. Counts are per query. I checked names for DVD, optical image extensions and project-related compressed archives. Both [March](https://web.archive.org/web/20050322231533id_/http://www.gtoal.com/bk2site/Media/DVD/index.html) and [May 2005](https://web.archive.org/web/20050505204245id_/http://www.gtoal.com/links/Media/DVD/index.html) DVD hits are bookmarks for optical media and software.

I also checked indexed paths beginning with /athome/edinburgh/, /history, /edinburgh and /tmp/ across available years. The named archives include GPM, Mouses, early IMP11, Deimos disks and ERCC_Trove.zip. None identifies itself as the project DVD. The [October 2007 history listing](https://web.archive.org/web/20071016235958id_/http://gtoal.com/history/) shows individual collections. The ftp.gtoal.com and history.dcs.ed.ac.uk searches through 2008 yielded no relevant disc URL. The older an-teallach.com lead yielded only a robots.txt capture in the host query. The pre-failure gtoal.com results for pizzabox.gtoal.com likewise only identified robots.txt. An all-years domain-wide filter returned HTTP 503. Coverage of later uploads is incomplete. Unlinked files and offline copies would be easy to miss.

The [January 2005 EMAS listing](https://web.archive.org/web/20050117162809id_/http://www.gtoal.com/athome/edinburgh/emas/) shows assorted/, emas2/ and emas3/. I compared the [December 2004 ERCC07 help file](https://web.archive.org/web/20041216071020id_/http://www.gtoal.com/athome/edinburgh/emas/assorted/ercc07/vdout/cmndclass/erunning) with [the current copy](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/assorted/ercc07/vdout/cmndclass/erunning). Both are 557 bytes with SHA-256 `658267cf052e6bc6a5f8a24decf9391f1efd2b97e65f35e1aa36b642e9c3de5a`. This verifies continuity for one file only.

## Draft enquiry for [Graham Toal](https://www.gtoal.com/)

Subject — Edinburgh Computer History Project DVDs before the 2006 disk failure

Hi Graham,

I'm tracing Andrew McKendrick's 1972 EMAS archive tape and the files that reached the project in December 2002. Your early project page offered backup CDs and in July 2003 you offered to make archive DVDs. Do you remember burning either between December 2002 and the 2006 disk failure, or who might still have a copy?

There's also a comparison on the Edinburgh site against /mnt/EDINBURGH_DVD/archive. Do you know whether that was the June 2007 reunion edition, or whether the image or mastering directory survives?

Even a directory listing and the DVD's copy of archive/os/emas/users/allfiles.html would help. The comparison says that catalogue differed from the server copy, and I'm hoping it preserves earlier filenames or account details.

Many thanks!

[Content investigation](DVD-CONTENTS.md) covers the two missing files, all 18 differing EMAS paths and the IMP8 source bundle.
