# EMAS 729 communications and the missing DEMONS paper

Whitfield and Wight identify **two different accounts** on [the page with the Supervisor service counts][meter]. They refer readers to Rees for the communications device routine and to Hayes for the slow device routine. That makes [Rees's account of console I/O][console] the first place to check a reconstructed terminal path. The papers describe the running Edinburgh system across several years. None identifies every detail below with a particular build of CEDRIC.

## S. T. Hayes and *The EMAS Demons*

The [4/75 EMAS reference manual][ack] credits Hayes of ERCC with DEMONS. [Report 1][refs1] lists a projected 1973 paper. [Report 2, final page][refs2] supplies a further lead, giving 1974 and *The Computer Journal*, with blank volume and issue numbers. The acceptance statement on the cover of Report 2 concerns Rees's own paper.

I checked the [Crossref records for that journal from 1973 through 1978][index]. All 867 records fitted in one response. Searching titles for EMAS, Edinburgh Multi, demons and daemons and checking authors named Hayes recovered these controls.

| Volume | Records | Relevant indexed articles |
| --- | ---: | --- |
| 16 | 128 | [EMAS overview](https://doi.org/10.1093/comjnl/16.4.331) |
| 17 | 147 | |
| 18 | 161 | [Director](https://doi.org/10.1093/comjnl/18.2.122), [archiving](https://doi.org/10.1093/comjnl/18.2.131), [standard subsystem](https://doi.org/10.1093/comjnl/18.3.213) |
| 19 | 148 | |
| 20 | 151 | [P. J. Hayes on Hanoi](https://doi.org/10.1093/comjnl/20.3.282), a different author |
| 21 | 132 | |

No indexed article matched S. T. Hayes or the proposed title. The index has incomplete author lists even for the overview, so this leaves open a retitled article, an unindexed publication or a surviving typescript. A request to ERCC contributors should include both dates and ask specifically for the slow device paper, any preprint and its accompanying listings.

## What the terminal should do

[Report 1, system configuration][config] counts 64 dedicated teletypes, 16 Datel 200 ports, four 1200 baud video terminal buffers and five 2400 baud synchronous buffers on one communications multiplexer. These are attachments. The count says nothing about simultaneous logins. [Table 2][resident] places CEDRIC in resident storage and DEMONS and the Director in paged storage. [Table 6][meter] distinguishes service 9 for communications interrupts from 106 for requests. Those are Supervisor service numbers, so they do not establish a hardware device address.

Rees supplies the following tests for the [729 console reconstruction](docs/729consoles.txt).

* [Login and coupling][console]. A key on a dormant line starts login. The multiplexer can echo input and echo is suppressed for the password. DEMONS checks credentials. A running process can have up to sixteen consoles. Logging one out leaves the process alive.
* [Addressing and input][input]. The Director checks streams and user addresses. The Supervisor addresses the physical pages of shared segment 1. Pages are locked as needed. Each console has separate cyclic input and output buffers of 128 characters each. A waiting input call suspends the process until a complete block is available.
* [Block boundaries][input]. LF and EM interrupt a read which continues. ETX interrupts and ends the transfer, requiring a restart. The interrupt supplies no offset. The Supervisor must scan the buffer, ignore irrelevant interrupts and report the extent of **all** complete blocks. With two lines followed by a partial third, the response should cover both lines and retain the fragment.
* [Prompting][prompt]. A prompt of up to fifteen characters is repeated on input requests until changed. Even one character of unfinished typeahead suppresses it. An empty string disables it.
* [Arbitration][output]. Idle consoles read ahead. A full buffer stops reading and the user is told to wait. Output outranks input but waits for a partially typed block to finish. The cyclic output buffer is double buffered internally. The caller can resume as soon as the final portion enters the buffer, before the terminal has finished printing.
* [Interrupts][interrupt]. ESC interrupts reading. During output **any** key can interrupt. EMAS avoids line break. The Supervisor asks for an identifier. The Director handles Z by terminating the process and other single characters by outer level signals, including A for abandon in the standard subsystem. Longer identifiers are saved with the console number for later enquiry.

## Where PUT OUTPUT completes

The [1971 manual, Z3.6.2][capacity] gives a way to distinguish two events. Service 202 measures spare positions in the output buffer. The maximum of 128 means that all earlier output has been transmitted. An inserted carriage return before LF costs a position. [Z3.6.8][put] lets service 208 reply as soon as the last character fits in the buffer. The distinction matters for a program which asks for capacity immediately after receiving its reply. It may see fewer than 128 free positions.

Two further services constrain any future implementation. [DECOUPLE OUTPUT][decouple] waits for the output buffer to drain before replying. [KILL OUTPUT][kill] stops a transfer in progress. A successful cancellation returns 0 to the caller of service 213, while the interrupted PUT OUTPUT receives −1 with the stream, address and remaining length needed to resume. With no PUT OUTPUT in progress, 213 returns 3.

The reconstruction models channel completion. The [P2 dispatch routine](docs/729dispatch.uc) starts a transfer with local selector 303 and waits for [P3](docs/729control.uc) to acknowledge the channel interrupt. P3 increments the word at 2592 and sets the byte at 2596. P2 clears the byte and collects status with selector 296. The [terminal device](src/emas729.ts) keeps the selected port throughout the transfer. The [tests](729-comms-tests.mjs) check both ports and inject a parity fault after the transfer starts.

P2 still waits for each block before reusing the single transfer area. No separate time elapses for transmission down the line, so a caller cannot yet observe the partially free buffer described above. The selectors, work addresses and decision to stop on a data check are local conventions. Nothing in this test establishes the original controller's wiring or error recovery.

## What the controller evidence supports

The [4/75 Hardware Summary, section S, 2 December 1966][summary] explicitly describes a provisional design. It calls the communications unit MCCU. Ordinary transfers use channel command words. A reserved Co-ordination Message Line (CML) accepts writes to initialise the electrical interface information for each device. The CPU leaves a read on the CML with program controlled interrupt enabled. Completing that read signals an event independently of the ordinary data transfer.

The design envisages up to thirteen hardware recognisers per device for characters or sequences of up to four characters. Software selection of a subset was tentative. [Page 82][dormant] leaves two possibilities for waking a dormant line, a standing single character read or a CML event even without a read on that line. Rees confirms the observable wakeup. The implementation choice remains unknown.

There is a naming trap. The [1968 processor specification, pp. 88–90][cpu] uses MCCU for the Multichannel Control Unit and MXCU for the Multiplexor Channel Control Unit. The latter reserves sixteen bytes of control storage per device. That does not specify the communications controller's line records. [John Murison][murison] calls the installed communications unit the Multi-Channel Communications Control Unit (MCCCU) and recalls its replacement by a front end processor.

Two Edinburgh theses independently constrain the hardware history.

* [Robin B. John, section on the ICL synchronous controller, PDF pp. 56–57][john] describes selectable eight bit EBCDIC or seven bit ISO, each with parity, on the **synchronous** buffers. This cannot settle the asynchronous teletype encoding. The later multiplexor driver listing in [the same thesis][modular] targets Modular One equipment.
* [J. C. Adams, PDF p. 109][adams] describes the link from the PDP-11/45 remote terminal emulator. [Page 112][trial] dates an MCCCU trial to spring 1975. An EMAS buffering fault led the experimenters to discard the measurements. This establishes use on that configuration at that date. It does not date a centre-wide changeover.

For an instruction-level reconstruction the outstanding evidence is an installed MCCCU programming specification or CEDRIC listing giving line selection, initialisation words, event bytes, acknowledgement and restart. The early CML proposal alone cannot supply those values. Keep those assumptions separate from the [documented Supervisor and Director interfaces](729-SERVICES.md).

[meter]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=11
[ack]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=3
[refs1]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=18
[refs2]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=31
[index]: https://api.crossref.org/journals/0010-4620/works?filter=from-pub-date:1973-01-01,until-pub-date:1978-12-31&rows=1000&select=title,author,DOI,volume,issue,page
[config]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=4
[resident]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=8
[console]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=23
[input]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=25
[prompt]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=26
[output]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=27
[interrupt]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS-Report-2-The_EMAS_Director.pdf#page=28
[summary]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-75%20hardware%20summary%20%28checked%29.pdf#page=81
[dormant]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/4-75%20hardware%20summary%20%28checked%29.pdf#page=82
[cpu]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ICL,%20ICT/ICL%204-70%204-75%20CPU.pdf#page=88
[murison]: https://www.ancientgeek.org.uk/EMAS/Miscellaneous/End_Of_An_Era_John_Murison.pdf#page=3
[john]: https://era.ed.ac.uk/server/api/core/bitstreams/cd892223-fd69-49bd-a36a-42551d77cd80/content#page=56
[modular]: https://era.ed.ac.uk/server/api/core/bitstreams/cd892223-fd69-49bd-a36a-42551d77cd80/content#page=155
[adams]: https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=109
[trial]: https://era.ed.ac.uk/server/api/core/bitstreams/436db42d-d86f-446f-bc46-1895fcc1b76b/content#page=112
[capacity]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=81
[put]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=84
[decouple]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=85
[kill]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=86
