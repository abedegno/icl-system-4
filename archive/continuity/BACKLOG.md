# Continuity audit

The 100 questions cover ten areas. Done means the specific comparison, replay or investigation succeeded within its stated scope. Blocked means the final historical claim needs evidence we could not authenticate. See the [methods and limits](README.md).

## ALGOL 60

| ID | Status | Question or task | Result or missing evidence |
|---|---|---|---|
| A01 | done | Compare two buildable OLDPS sources and isolate their interface differences | [Generator comparison](README.md#algol) shows changes to the date heading and blank lines. |
| A02 | done | Generate both S4ALGPS revisions with the IMPALGS generator inside the guest | [Guest run](results/oldps.txt) generates EARLY and LATER plus both reports. |
| A03 | done | Compare both generations with the archived literal and symbol dictionaries | [Numeric comparisons](results/parser.txt) agree across generators. Only LATER agrees with ALG00S and ALG01S. |
| A04 | done | Identify the earliest compatible compiler listing and record direct compilation faults | [Seven direct trials](results/parser.txt) isolate the 1978 J listing. Five NR-family versions reject MAINEP. ALG00S needs OPOUTS. |
| A05 | done | Extract the surviving COMPARE routine and compile it for System 4 | [Extracted front end](parser.mjs) compiles with explicit dialect changes. [JALG01S](jalg.mjs) also runs unchanged. |
| A06 | done | Exercise authentic built-in bracket recognition and reject mismatched delimiters | [Bracket trials](results/parser.txt) give identical records for both spellings and reject the mixed ending. |
| A07 | done | Exercise phrase recursion, alternative selection and failed-match rollback | [COMPARE](parser.mjs) reaches 23 then restores Q to 6. No assertion of wholesale memory rollback. |
| A08 | done | Parse a block with a declaration and assignment and inspect its analysis record | [Record bytes](results/parser.txt) select alternatives 6, 5, 1 and 2. |
| A09 | done | Identify which compiler services prevent code generation and execution | [J compiler](results/jalg.txt) emits code with diagnostic, signal, stop and auxiliary references. The other parser stops at TOAR8 for a real. |
| A10 | blocked | Compile and run a programme with a matched native 781A ALGOL toolchain | Need a native 4/75 backend and its matching runtime. The [J backend](README.md#algol) emits 2900 instructions. |

## FORTRAN

| ID | Status | Question or task | Result or missing evidence |
|---|---|---|---|
| F01 | done | Locate explicit 4/75 compiler attributes in period descriptions | [Report 3 and the inventory](README.md#fortran) identify the compiler, size and Millard paper. |
| F02 | done | Compare FORTE procedure syntax with IBM's contemporary manual | [IBM scans 13 and 79](README.md#fortran) distinguish FORTEC from FORTE. |
| F03 | done | Trace the later command to its compiler and options word | [TOTAL0115S](../fidelity/FOLLOWUP.md) saves options, clears ZERO, calls ICL9CEZFORTRAN and restores options. |
| F04 | done | Verify the original tape export against its diagnostic name and address | [BASEOBJECT](../../BASEOBJECT.md) export GLA C50, partition offset 110AE, diagnostic 2EF24. |
| F05 | done | Determine which parts of the FORTE entry survive in recovered pages | [Re-extraction](README.md#fortran) finds the name and directory. The entry page is absent. HAZARD starts 134 bytes later. |
| F06 | done | Identify whether the later F77 distribution supplies the missing implementation | [LFULLFORT](../fidelity/FOLLOWUP.md) is a November 1987 F77REL listing. |
| F07 | done | Encode the printed mixed-language job steps as a separate card fixture | [Seven cards](mixed.cards) retain the printed spacing and unquoted NORUN. |
| F08 | done | Validate card labels, DD references and the missing outer job | [Checks](cards.mjs) follow A.ONE.OBJECT to the named step and DD. ONE is a literal procedure component. |
| F09 | done | Demonstrate the precise boundary at which guest processing stops | [Guest codes](results/cards.txt) distinguish missing JOB, labelled step, unsupported DD and isolated FORTE. |
| F10 | blocked | Run the original ERCC06 pair through an authenticated FORTE distribution | Need the [two ERCC06 members](../781a/day/EVIDENCE.md) and the actual Edinburgh compiler distribution. |

## Toolchain

| ID | Status | Question or task | Result or missing evidence |
|---|---|---|---|
| T01 | done | Inventory the generation inputs actually stored on the working-day volume | [Manifest](results/media.json) records twelve source extents. |
| T02 | done | Verify the compiler source and bootstrap object identities | [Source comparison](../fidelity/disc.mjs) and [seed comparison](../../verify-781a-bootstrap.mjs) cover the compiler text, 27 pages and template. |
| T03 | done | Rebuild IMP 9/18 on the guest and verify the resulting object | [Two successive rebuilds](results/bootstrap.txt) match all 28 seed pages each time and compile again after both restores. |
| T04 | done | Reassemble MAGIPLS and the runtime on the guest | [Assembly stage](../781a/cold/sysgen.imp) assembles the IPL, MAGIPLS, MINPERMS and adapted PERMRTS. |
| T05 | done | Identify and test the assembler's dependency on the stored compiler | [Stage 8](../781a/cold/assembler.imp) needs the newly compiled ASSS. [Bootstrap test](../../verify-781a-bootstrap.mjs) checks staged reads and removes previous compiler pages. |
| T06 | done | Rebuild the resident services and command interpreter on the guest | [Seven stages](../fidelity/results/chain.txt) end with DEMONS and BASEFILE. |
| T07 | done | Reject an unresolved runtime import before the operator selects the pack | [Damaged import](../fidelity/rebuild.mjs) yields UNRESOLVED I#PERM and PACK INCOMPLETE. |
| T08 | done | Boot a replacement volume and compile a fresh programme | [Restored B](../fidelity/results/chain.txt) compiles, links and prints 73. |
| T09 | done | Determine which source and bootstrap dependencies survive a tape restore | [Recovery checks](media.mjs) compare the entire sparse store, RDU and twelve decks. Seed removal is a separate experiment. |
| T10 | blocked | Rebuild every compiler from historically matched distribution media | No matched distribution. [Bootstrap](../781a/BOOTSTRAP.md) still needs tables, templates and an installed compiler. |

## Hardware

| ID | Status | Question or task | Result or missing evidence |
|---|---|---|---|
| H01 | done | Derive a transfer budget for both interpretations of the documented rate | [Budgets](results/controller.txt) leave 237209 or 348837 ns per page after rounding transfer time upward. |
| H02 | done | Distinguish record numbers from angular positions | [Report 4](../fidelity/FOLLOWUP.md) identifies 0, 2, 4 and 6 as record identifiers. Angular offsets remain unknown. |
| H03 | done | Implement an isolated controller experiment with independent command and switch costs | [Chain experiment](controller.mjs) separates initial latency, command overhead and track change. |
| H04 | done | Test the boundary where a track change misses its slot | [Boundary assertions](controller.mjs) test equality and one ns late at both rates. |
| H05 | done | Compare adjacent, delayed and competing transfers on one selector | [Selector](controller.mjs) tests a skipped window, competing requests and a non-preemptible transfer. |
| H06 | done | Validate the diskfile track and cylinder payload arithmetic | [Track test](disc-tests.mjs) covers 32 heads of 10240 bytes, equivalent to 80 pages. |
| H07 | done | Exercise channel arbitration and pending interrupts | [Hardware suite](../../test.mjs) covers conflicts, trunk order and reassertion. |
| H08 | done | Verify parity and store protection behaviour independently | [Hardware suite](../../test.mjs) checks keys, table walk, scratchpad, channel and parity faults. |
| H09 | done | Compare measured batch overhead with the fixed-work ceiling | [All 13 intervals](results/controller.txt) remain below 85% P1 even without waits at fixed work. |
| H10 | blocked | Recover the actual controller delays and switching rules | Need controller timings, phase and inter-device policy. [Adams](README.md#drum) explicitly omits the latter from his model. |

## Director

| ID | Status | Question or task | Result or missing evidence |
|---|---|---|---|
| D01 | done | Implement reversible device/cylinder/page translation for both counts | [Inverse](disc.mjs) checked over every address under both hypotheses. |
| D02 | done | Represent a page crossing a track without assuming a physical sector header | [Spans](disc-tests.mjs) split page 2 equally between heads 0 and 1. |
| D03 | done | Read and write sparse cylinder images with explicit geometry | [Sparse tracks](disc.mjs) use explicit count and local half-page masks. |
| D04 | done | Test first and last pages on all quadrants | [Quadrant tests](disc-tests.mjs) include the shorter odd-cylinder quadrants. |
| D05 | done | Follow a sixteen-page extent over a skipped cylinder | [Extent](disc-tests.mjs) starts at 72 and steps two cylinders at 80. |
| D06 | done | Reject aliased or out-of-range addresses and incomplete page data | [Negative tests](disc-tests.mjs) reject invalid geometry, duplicates, holes and short tracks. |
| D07 | done | Determine why the current indexes cannot represent the original shared bitmap | [Layout audit](README.md#disc) identifies repeated bitmap, name and index pages per owner. |
| D08 | done | Boot the guest using an independently round-tripped working-day file store | [Offline remount](disc-tests.mjs) starts Cold with reconstructed files. |
| D09 | done | Verify two users' writes and recovery through the alternate backing | [Two owners](disc-tests.mjs) retain objects printing 47 and 83 through both geometries. |
| D10 | blocked | Authenticate a user disc against known account contents | Need an [original labelled disc](../fidelity/FOLLOWUP.md) with independently known names and contents. |

## Supervisor

| ID | Status | Question or task | Result or missing evidence |
|---|---|---|---|
| S01 | done | Trace each resident module to the printed generation inventory | [Table 2](../../PRESERVATION.md) identifies seven resident entries plus the paged Director and DEMONS. |
| S02 | done | Map measured hot addresses to reconstructed guest sources | [Address map](../fidelity/results/locations.tsv) reproduced against booted P2. PC 7020 scans sites. |
| S03 | done | Audit SPAM allocation against the four-period history | [Allocation audit](README.md#supervisor) separates first free allocation from retention and reference history. |
| S04 | done | Check demand, prepage and write priority at a shared opportunity | [Same window](controller.mjs) serves demand before prepage before write. |
| S05 | done | Exercise FAST completion and the effect of an outstanding transfer | [Outstanding write](controller.mjs) completes only at slot end. [Guest tests](../../test.mjs) cover cancellation and slot reuse. |
| S06 | done | Audit CEDRIC's documented boundary with station traffic | [Station boundary](README.md#supervisor) distinguishes communications from SLOW and the later node protocol. |
| S07 | done | Exercise PART controls and queued operator input | [Operator test](../../781a-sysgen-tests.mjs) queues a notice during IMP and checks resumption. |
| S08 | done | Verify queue and scheduler behaviour across competing owners | [Owner tests](../../781a-day-reader-tests.mjs) cover LOW, ties, night transition and terminal attachment. |
| S09 | done | Separate paged executive work from resident Supervisor measurements | [Accounting](results/controller.txt) separates owners 1–6, remaining P1 and resident P2. No per-routine identity inferred. |
| S10 | blocked | Link revision-matched original resident and paged components | Missing revision-matched [resident listings and maps](../../PRESERVATION.md). |

## Communications

| ID | Status | Question or task | Result or missing evidence |
|---|---|---|---|
| C01 | done | Identify station build, processor and driver constraints | [Node evidence](../sdvs/NODE6.md) separates the 2970 line and DQS configuration from the laboratory DUP. |
| C02 | done | Validate the original RX02 supervisor from its component files | [RX02](../sdvs/SUPERVISOR.md) matches 29184 installed bytes from nine members. |
| C03 | done | Exercise the original boot and directory command | [Boot runs](results/station.txt) reach DIR and WAIT on two CPUs and over the test download. |
| C04 | done | Verify binary DUP traffic, length and integrity failures | [DVDUPY](results/station.txt) handles all octets, CRC, excessive length and bad count. |
| C05 | done | Transmit actual guest punch output through the laboratory link | [Punch](results/station.txt) transmits two blocks alongside an independent compilation. |
| C06 | done | Test deferral, retries and duplicate protection in guest requests | [Live station assertions](../781a/pdp11.mjs) exercise deferral and retry. Live trial sees two retries. |
| C07 | done | Distinguish a link acknowledgement from an application completion | [Node model](../sdvs/NODE6.md) distinguishes RR from the separate punch reply. |
| C08 | done | Compare later RJE messages with the surviving device definitions | [June 1980 RJE transition](../sdvs/NODE6.md) from NSI-compatible records to BSP cannot date an earlier device definition. |
| C09 | done | Determine whether the recovered station can run without a test peer | [RX boot](results/station.txt) reaches the local directory without a network peer. [Live punch](../../SDVS.md) needs a test supervisor and peer. |
| C10 | blocked | Exchange traffic over a matched contemporary station protocol | Missing paired station and 4/75 application protocol, interrupt configuration and boot records. |

## Applications

| ID | Status | Question or task | Result or missing evidence |
|---|---|---|---|
| P01 | done | Identify the actual installation required by each application | [Installation matrix](README.md#applications) records the separate configurations. |
| P02 | done | Exercise the resident POP-2 interpreter through guest commands | [POP-2](../../edinburgh-tests.mjs) tests original source, reconstructed dictionary, independent definitions and bootstrap refusal. |
| P03 | done | Run both SKIMP generations and check the HANOI output | [SKIMP](README.md#applications) tests both generations and legal three-disc moves. |
| P04 | done | Exercise ECCE interactive edits and inspect the restored file | [Interactive editor](../../listing-tests.mjs) writes through Director. [Browser test](../../verify-layout-browser.mjs) reloads COPY. |
| P05 | done | Reproduce LAYOUT manual output on its supported installation | [LAYOUT](../../verify-layout-browser.mjs) checks both manuals and PDF output. |
| P06 | done | Generate DCAP output and validate its paper tape representation | [DCAP](../../verify-dcap-browser.mjs) checks 21 wires, 12 nets, 871 bytes and strip readback. |
| P07 | done | Verify library lookup and per-user isolation on a compatible installation | [Library trials](../../verify-bcis-sharing.mjs) check foreign cells, private GLA, simultaneous commands and recovery. |
| P08 | done | Identify application-specific host services and incompatible interfaces | [Host boundaries](README.md#applications) include dictionary reconstruction, later interpreter, PDF rendering and strip display. |
| P09 | done | Provide a reproducible launch and verification inventory | [Launch and checks](README.md#applications) list each test and its required build. |
| P10 | blocked | Run all five applications under one period-correct installation | No evidence for a single installation with these versions and compatible services. [Configurations stay separate](README.md#applications). |

## Preservation

| ID | Status | Question or task | Result or missing evidence |
|---|---|---|---|
| M01 | done | Hash installation inputs without mixing in historical user files | [Media hashes](results/media.json) use only packaged day.bin with six empty directories. |
| M02 | done | Record the provenance and role of each packaged source | [Source inventory](README.md#preservation) separates recovered, adapted and local decks. |
| M03 | done | Generate repeatable rescue media in a clean directory | [Generation](media.mjs) uses a fresh directory and fixed demonstration clock. |
| M04 | done | Validate tape record structure and compare two independent generations | [Two independent runs](media.mjs) compare bytes and re-encode every tape record. |
| M05 | done | Recover an empty installation and boot from the resulting pack | [Blank restore](results/media.json) recovers 292 pages before two sign-ons. |
| M06 | done | Detect corrupted and incomplete rescue media | [Damaged tape tests](media.mjs) change a byte, omit a record and remove an end mark. |
| M07 | done | Verify incremental recovery and ordering | [Volume tests](../../781a-volumes-tests.mjs) cover newest-first recovery. [Online tests](../../781a-online-tests.mjs) retain concurrent writes. |
| M08 | done | Keep recovery evidence distinct from original distribution claims | [Manifest scope](README.md#preservation) records the reconstructed envelope, runtime and device adapter. |
| M09 | done | Provide a repeatable release verification procedure | [Replay](README.md#replay) compares checked-in text evidence and runs regression checks. |
| M10 | blocked | Recover a genuine system using only authenticated contemporary reels | No authenticated matching [reels and installation instructions](../781a/RECOVERY.md). |

## Browser

| ID | Status | Question or task | Result or missing evidence |
|---|---|---|---|
| B01 | done | Audit operator controls against the supported guest services | [Console audit](README.md#browser) distinguishes browser gating, guest commands and host reload. |
| B02 | done | Verify two independent guest sign-ons | [IPL trial](../../verify-781a-ipl.mjs) signs in two users and checks private GLA frames. |
| B03 | done | Exercise simultaneous input and isolated terminal responses | [Paired input](../../verify-781a-ipl.mjs) submits together and checks 42 and 55 separately. |
| B04 | done | Check persistent disc state across browser reload | [Persistence](../../verify-781a-ipl.mjs) blocks a fresh download and reruns both saved objects. |
| B05 | done | Verify the separate installation selectors do not overwrite a working pack | [Separate installations](../../verify-781a-six.mjs) exercise the working day and tariff selectors. |
| B06 | done | Exercise operator controls through the browser | [Build](../../verify-781a-ipl.mjs) verifies all five stages and selects RDU B. |
| B07 | done | Verify a rejected operator action preserves the installation | [Browser](../../verify-781a-ipl.mjs) blocks premature CHANGE and stale writes. [Guest](../fidelity/rebuild.mjs) independently rejects incomplete CHANGE. |
| B08 | done | Check browser error handling and runtime assets | [Local server](browser.py) checks HTTP failures except favicon. IPL also checks page exceptions. |
| B09 | done | Provide a documented reproducible browser test | [Browser replay](README.md#browser) runs four isolated cases on loopback. |
| B10 | blocked | Demonstrate a complete original console with authenticated controls | Need the actual [operator control software](../781a/GENERATION.md), console dialogue and installation-specific controls. |
