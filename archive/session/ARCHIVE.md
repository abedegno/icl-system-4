# What survives for the 4/75 session

I compared the Edinburgh reports with the guest decks, checked all 12 public comments then on issue 1 and searched for a matching Supervisor, peripheral orders, service numbers, accounting data and native language processors. A catalogue hit can identify a publication without establishing the survival of any executable. These searches cover publicly accessible material, not private collections.

## 1. CPU accounting

[Report 7, CPU time monitoring and tables 2, 3 and 6](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.ocr.txt) distinguishes a session of 30,001 seconds from an example command distribution over two hours. The tables cannot establish a single replay. Table 2 has 15,272 seconds in user processes, 9,024 in the Supervisor and 5,705 idle. The published percentages are rounded or truncated. The idle process separates no work from waiting for pages. Neither is a measurement of forced serialisation in a simulator.

The paper reports 41% of Supervisor time organising drum transfers and 22% loading core. The latter includes working-set compaction and examination of four markers per page. Group key mode in the emulator collects the bits of an entire frame. This is useful for a sensitivity test. I found no 781A listing proving which key instructions were issued or how often. The emulated bank and key behaviour is in [states.ts](../../src/states.ts) and [store.ts](../../src/store.ts).

## 2. Machine A

[Report 4, rotating memory and figure 6](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%204.ocr.txt) places the observation on 27–28 February 1974 with 201 allocatable pages, three drums and a pseudo drum. The ten-second samples refer to that machine. Report 7 table 1 gives 1 MiB and three real drums on A. The trial has 256 frames. Frames 0–74 contain the low store, ports, transfer areas and descriptors. Frames 75–250 provide 176 allocatable frames. Frames 251–255 hold sharing records, section maps, page tables and PART. Simply raising the limit by 25 would cross those records and exceed physical store. A matched resident map and allocation rules are still needed to reproduce that division.

## 3. FAST

Report 7 gives four pages per 20 ms turn and 860 K bytes/s. One 4 KiB payload occupies about 4.65–4.76 ms depending on K. Its sector pitch is 5 ms. The model charges the full pitch and does not infer a head-switch or command gap from that difference. The same table gives a 40 ms disc revolution, 60 ms average arm movement and 256 K bytes/s. These averages do not specify a seek curve or a channel program. Searches for 4/75 drum and disc controller manuals did not yield Edinburgh's command chains, phase measurements or check recovery table.

Report 4 allows files of 1–4,096 pages on tape. This rules out the local one-byte page count as a general historical representation. No matching record specification was located.

Report 4 orders demand, prepage and write requests within a sector. [Adams, figure 5.1](https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=187) provides later evidence for the two passes. Report 4 also explains why a shared write did not force a consistent checkpoint across every participant. The two-writer test checks orderly shutdown only.

## 4. PART

[Report 1, the despatcher](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=9) describes P2, MAIN-Q, inhibition, interrupt flags and servicing routines. Searches for the 781A service number table, PART and SPAM brought back descriptions of the mechanism. I found no build listing binding those numbers to addresses. The local exchange has five handlers, with a restricted return path. The [1977 IOS](../ecsc03-1977/ios.imp#L803) is evidence from a different release. The [2001 correspondence](https://www.gtoal.com/history.dcs.ed.ac.uk/archive/notes/ech-2001-2002.txt) also distinguishes the earlier Director 714 and CEDRIC 703 listings.

## 5. CEDRIC

[Report 2, console input and output](https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.ocr.txt) describes partial typeahead, a fifteen-character prompt limit, EM, ETX, ESC and the relative priority of input, output and interruption. The protocol is stronger than merely hiding a prompt. I found no matching multiplexer order list, interrupt identifier table or Director recovery sequence for suspending an active program. The display hold in this trial leaves the DMA completion in place. An ESC implementation would also have to handle an interrupted output order, unconsumed typeahead, locks and the return to the subsystem.

## 6. Graham's material

The [manual pointer and recollection](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8242757559) and [account of dynamic linking](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8245564459) help distinguish user commands from privileged operations. The [user manual](https://gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/Bob_Eager/EMAS_Manuals/User_Manuals/Edinburgh_Multi_Access_System_User_Manual.pdf) is a source for command behaviour. The thread supplies no exact service exchange, installation wiring or 781A accounting trace. No question was posted.

## 7. Command mix

The [Edinburgh FORTRAN manual catalogue entry](https://www.computinghistory.org.uk/det/37841/Edinburgh-Regional-Computing-Centre-Edinburgh-Fortran-Reference-Manual/) and [ERCC distribution leads](../rotating/ARCHIVE.md) identify a promising language and distribution history. A renewed search for Edinburgh 4/75 FORTRAN and ALGOL 60 sources or objects did not identify a native deck with verifiable linkage. The published count combines IMP and FORTRAN. Even a working compiler would not recover the split, source programs, invocation order or user pauses. No 2900 code or translated ALGOL was counted as a native 4/75 compilation.
