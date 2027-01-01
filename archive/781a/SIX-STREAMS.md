# Six overnight streams on the 4/75

[EMAS Report 4](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt) records six overnight batch streams, with virtually full CPU utilisation and 85% of the time in virtual processors. The report gives no six-job input deck. [Report 3](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%203.ocr.txt) says that a job creating or extending permanent files must run in its owner's process after logout. We can reproduce that case with six separate owners. The mix of work in Edinburgh's measurement is unknown. We have not reproduced the utilisation figures.

## Try the experiment

Serve `docs/` locally. Open [the 1972 tariff](../../docs/781a-ipl.html?six=1972) or [the 1976 tariff](../../docs/781a-ipl.html?six=1976). Each has its own saved discs. The dates identify the accounting evidence. Both trials use the same 781A reconstruction, the IMP 9/18 compiler and the command file syntax described in the later guide. I have not located the tariff in force for the particular 781A installation.

Select Day. Sign on as GUEST1 and GUEST2 with DEMO. Type these lines on each terminal, changing the number in WRITE to identify the account.

```
EDIT(S)
%BEGIN
WRITE(1,1)
%ENDOFPROGRAM
.
EDIT(J)
IMP(S,O)
RUN(O)
.
DETACH(J)
FINDJOB
METER
STOP
```

Repeat with GUEST3 and GUEST4, then GUEST5 and GUEST6. Six jobs should be waiting. You can cold boot at this point. Select Night and watch the jobs complete. Print a listing and look for a separate output charge. Release the output to free the slot. Each owner can sign on again and enter `RUN(O)`.

The [six-user test](../../781a-six-tests.mjs) uses longer programs and different time limits. It checks that every compiler starts before the first compiler finishes. It also checks the order of admission recorded by DEMONS, six private objects after another IPL and the charges calculated from the counters. A compiler can relinquish its entry page while it runs. The peak number of references to that page can therefore be less than six.

## Two sets of rules

The [October 1972 manual, printed page 46](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=47) is particularly useful. The scan shows K = 2, which the OCR missed. For CPU seconds T and page turns PT, computing costs **2 × R × (T + PT/256)** pence. Each spooled document costs **U/128** pence for U unit records.

| Edinburgh time | R | Deferred work |
| --- | ---: | --- |
| 00:00–08:00 | 0.6 | Eligible |
| 08:00–10:00 | 0.8 | Eligible |
| 10:00–18:00 | 1.0 | Wait |
| 18:00–24:00 | 0.8 | Eligible |

The manual distinguishes immediate requests from deferred requests capped at 0.8. The trial maps `DETACH(J,NOW)` to immediate and `DETACH(J)` to deferred. It takes eligible work in arrival order. I found no contemporary tie rule. The [1972 example on scan 40](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=40) uses a JCL file. These trials accept interpreter commands. The [STOP and METER description](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS4-75_User_Manual.pdf#page=15) explains the usage report at logout. METER also reports allocated user file pages and the current rate.

The [December 1976 guide, scans 119–121](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=119) gives NOW from 09:00 to 21:00. At night standard and NOW compete together, followed by LOW. The guide mentions time limit and arrival order. [DEMONS](six/admit.imp) tries the shortest limit first across all available accounts, then the earliest submission. That ordering is an interpretation. A second job for an active owner waits. The guest Supervisor independently schedules the admitted processes using the [category scheduler](../mps74/README.md).

[Chapter 20, scans 123–125](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=124) gives the August 1976 standard tariff in pence.

```
3.45 × [P × (T + PT/250 + CT/50) + U/300]
```

CT is terminal connection time in seconds. P is 1 for ordinary work and ⅓ for LOW. For example, 10 CPU seconds, 500 page turns, no terminal time and 300 printed lines cost 44.85p at standard priority and 17.25p at LOW. Printing costs 3.45p in both cases. Use `PROJECT(A9)` inside a job to attribute subsequent work to A9. The guest closes the previous accounting period at each project change. METER gives an approximate whole-session charge excluding output. The commercial tariff and external invoicing are outside this trial.

## What the figures measure

* [P2](six/profile.mjs) meters processor time at 131,072 ticks per second. The 1976 guide includes an allowance for use of the resident Supervisor. Its apportionment is unknown and omitted. PT counts disc and drum reads into core and dirty writes back to drum. It excludes initial clean staging copies, drum migration and subsequent copying of the same dirty page from drum to disc. The [glossary](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/User_Manuals/EMAS_Users_Guide.pdf#page=138) describes transfers between core and backing storage.
* [DEMONS](six/account.imp) computes charges in integer arithmetic. It records thousandths of a penny. Rounding intermediate quantities can affect the last digits. The browser [reads the journal](../../docs/781a/accounts.js) from file-store page 300. A local ring retains 56 records, including project boundaries, logout, job completion, print and card issue, and storage. [Output accounting](six/output.imp) counts listing records and card images when issued, including reprints. Banner lines and paper tape are excluded.
* [Clock checks](six/clock.imp) run on operator ticks. The open browser requests one approximately every minute while idle. In the 1972 trial a foreground checkpoint is due after 20 minutes. A delayed tick records the elapsed interval once. STOP writes the final usage record. The two terminals use wall time from sign-on, including a disconnected wait. Batch CT is zero. Manual hour selection changes the rate without advancing elapsed time. The optional automatic clock follows Europe/London. No work runs while the tab is closed.
* On the first eligible tick after the UTC date changes, with all owners logged out, DEMONS refreshes the indexes and counts ordinary and cherished pages. The 1972 rates are 0.075p and 0.15p per page-day respectively. In 1976 they are 0.14 × 3.45p and 0.23 × 3.45p. The journal records one snapshot and does not invent balances for missed days. The 1976 tape archive rate is excluded because these discs have no archive executive.

## Machine boundary

The night pack uses one 1 MiB machine with six owner descriptors and DEMONS in the seventh. Two terminal stations suffice to submit jobs in pairs. [Each account](six/address.imp) has a private index and allocation area. Three 12,288-page areas share each writable quadrant. The first 720 pages in each area are reserved. There are eight 16 KiB job slots plus space reserved for the older deck format. [Request buffers](six/map.imp) use physical frames 30–39 and 54–73. Frame 74 is the scheduler buffer, leaving 181 pageable frames. These dimensions, service numbers, journal layout and transfer policies are reconstruction choices.

This allocation replaces the special card process and backup executives for the duration of this experiment. Use the [two-user installation](OVERNIGHT.md) for those services, cross-account files, rebuilding and tape recovery. The ordinary pack remains byte-for-byte unchanged. We still lack the original DEMONS listing, operational accounting record layout and an authenticated 781A rate sheet.

Run `npm run build:781a` to build both installations and `npm run verify:781a` to check both binaries and run the tests. With Chrome, playwright-core and a server on port 8719 serving docs, run `node verify-781a-six.mjs` for the browser trial.
