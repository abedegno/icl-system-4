# Reading the two BCIS listings

On 28 December 2026 Graham Toal [described the student-written interpreter](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8157035720) and [posted photographs of two overlapping listings](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8168313158). The first header identifies ERCC 4-75 EMAS, account ECMU10 and a listing date of 15 September 1978. The filename appears to read LOGOIMP_BCIS. The date is a printing date. The second fragment has no visible header.

[Graham Toal’s account of writing BCIS with Fred Pauson](https://github.com/abedegno/icl-system-4/issues/1#issuecomment-8191433265) identifies ECMU10 as Pauson’s AI2 account. Toal had a Maths 1C account on the other host. He credits Pauson with most of the machine code for calls and traps and recalls writing most of the user interface himself. They replaced a restricted environment that offered only SIMPLEX for Gaussian elimination. Toal is unsure which command let them change the basefile. The [reconstruction notes](../../TOAL78.md#what-belonged-to-the-student-interpreter) compare his account with the surviving code.

The [photo hashes](photos.sha256) identify the twelve JPEGs as downloaded from [Graham's temporary directory](https://gtoal.com/emas/). The photographs are separate from this repository. Numbers in brackets in the IMP text follow filename order. Several photographs show the same piece of paper.

[bcis.imp](bcis.imp) is a reading edition. It follows A until the last legible dispatch statement on photo 08, then continues with B from photo 10. [second-overlap.imp](second-overlap.imp) preserves B from the store of RECOVINF through that same dispatch statement. Joining A and B is an editorial decision. Neither fragment supplies the end of the program. No date order is implied by A and B.

| Photo | Reading and overlap |
| --- | --- |
| [01](https://gtoal.com/emas/20261228_171556.jpg) | [Header and external specifications](bcis.imp#L1). OUTSTREAM is crossed out. |
| [02](https://gtoal.com/emas/20261228_171609.jpg) | [Records, tables and variables](bcis.imp#L40). Repeats the local specifications and starts DO195. |
| [03](https://gtoal.com/emas/20261228_171620.jpg) | [DO195, NAM, DELIV and TRACE](bcis.imp#L86). Shows the start of the message setup. |
| [04](https://gtoal.com/emas/20261228_171632.jpg) | [TRACE through initialization](bcis.imp#L103). More legible register references. |
| [05](https://gtoal.com/emas/20261228_171643.jpg) | [Command prompt, banner and first handler](bcis.imp#L161). FIRST TIME crosses a fold. |
| [06](https://gtoal.com/emas/20261228_171704.jpg) | [A, DCTRAP and ERR](bcis.imp#L180). Includes the time limit path. |
| [07](https://gtoal.com/emas/20261228_171710.jpg) | [B, first visible statement and short diagnostics](second-overlap.imp#L2). |
| [08](https://gtoal.com/emas/20261228_171722.jpg) | [A, console interrupts, RESTACK, TIDY and CALL](bcis.imp#L217). The lower edge cuts off the remainder. |
| [09](https://gtoal.com/emas/20261228_171727.jpg) | [B, console interrupts, RESTACK and accounting](second-overlap.imp). |
| [10](https://gtoal.com/emas/20261228_171740.jpg) | B repeats RESTACK and CALL and [continues into the switch](bcis.imp#L279). |
| [11](https://gtoal.com/emas/20261228_171751.jpg) | [Prefix dispatch and command scanner](bcis.imp#L298). |
| [12](https://gtoal.com/emas/20261228_171757.jpg) | [Parameter loop, GET BUFFER, VALID and NUMBER](bcis.imp#L346). The last END is at the edge. |

## Differences that affect reconstruction

A calls WRITE as a routine, consistent with its visible declaration. B concatenates the result of WRITE as a string and adds CASHLINE and CASH. Their declarations do not survive in B. A gives the longer disaster, time limit and termination messages. B shortens these and changes DATA to Data. The two copies agree on the twelve-word recovery areas, the register stores, the calls on SIGNAL and the switch dispatch. The live build uses A's recovery and accounting code.

The normalization includes ASCII double quotes for strings, underscores for field selectors and assembly separators, spacing, line breaks, continuation markers and omitted decorative rules. Capitalization inside messages is best effort. Blank character literals in TYPE comparisons were read as spaces using the explicit list of legal prefixes on 11. A few unused record names, the spelling of the message filenames, punctuation in TRACE, padding of packed constants and the punctuation of fault messages need confirmation from a scan. The repeated assignments around the fold support reading FIRST TIME as initially zero.

The handwritten notes appear to propose a trusted program directive, removal of NAM and DELIV in favour of direct DO195 calls, a student subsystem banner and shorter diagnostics. The reading retains printed material where legible, including struck-out declarations. Both account names in TRACE are obscured. The strings A MACHINE and B MACHINE represent handwritten labels, not recovered filenames. The trial refuses both connections. It never writes a trace or changes file permissions.

See [the execution report](../../TOAL78.md) for the separate trial services and tests.
