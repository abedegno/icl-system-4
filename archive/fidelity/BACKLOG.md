# Fidelity backlog · 1 January 2027

The [timing report](README.md) and [evidence notes](EVIDENCE.md) give the scope of each result. A completed test confirms the stated observation. Only a recovered artefact can resolve an original implementation question. Run `npm run verify:fidelity` at the repository root.

## Supervisor and scheduling

| ID | State | Investigation | Evidence |
|---|---|---|---|
| S01 | done | Reproduce the control workload from its input hashes | [Record](results/timing.jsonl) |
| S02 | done | Partition elapsed time by state and wait cause | [Record](results/timing.jsonl) |
| S03 | done | Separate forced drum drains from empty run queues | [Record](profile.mjs) |
| S04 | done | Identify hot instruction addresses and link them to guest source | [Record](results/locations.tsv) |
| S05 | done | Compare CPU time with drum time advanced during P2 and P3 | [Record](profile.mjs) |
| S06 | done | Measure dispatches and page faults without counting a retried instruction twice | [Record](profile.mjs) |
| S07 | done | Bound the mapping scans by resident pages in an isolated IMP build | [Record](bounds.mjs) |
| S08 | done | Compare dispatch counts and results with the unmodified Supervisor | [Record](checks.mjs) |
| S09 | done | Measure six longer arithmetic jobs and verify their output | [Record](results/timing.jsonl) |
| S10 | done | Distinguish executive time from virtual owner time | [Record](profile.mjs) |
| S11 | done | Audit the historical 85 percent comparison and the independent 24-hour trace | [Record](../781a/day/EVIDENCE.md) |
| S12 | blocked | Reproduce the historical batch mix at the reported utilisation | [Record](../mps74/README.md) |

## Source recovery

| ID | State | Investigation | Evidence |
|---|---|---|---|
| R01 | done | Check current catalogue provenance and duplicate records | [Record](results/search.txt) |
| R02 | done | Check extracted and wrapped members by hash | [Record](../../arch475-payloads.tsv) |
| R03 | done | Scan source and binary names for Supervisor and Director | [Record](members.tsv) |
| R04 | done | Search for job reception and DEMONS definitions and callers | [Record](../781a/day/EVIDENCE.md) |
| R05 | done | Search for FORTE and the two example inputs | [Record](../781a/day/CARDS.md) |
| R06 | done | Search for BASE11S, BASES and original loader entry points | [Record](../../ERCC06.md) |
| R07 | done | Search for 4/75 executive and VOLUMES equivalents | [Record](../781a/ARCHIVE-EVIDENCE.md) |
| R08 | done | Search for SDVS and Node 6 station images | [Record](../sdvs/SUPERVISOR.md) |
| R09 | done | Resolve the provenance of ALGOL grammar candidates | [Record](results/applications.txt) |
| R10 | done | Index recovered IMP external declarations and unresolved providers | [Record](symbols.tsv) |
| R11 | blocked | Recover a matched production 781A Supervisor and Director pair | [Record](../781a/day/EVIDENCE.md) |
| R12 | blocked | Recover the original 781A system generation deck | [Record](../781a/GENERATION.md) |

## Hardware fidelity

| ID | State | Investigation | Evidence |
|---|---|---|---|
| H01 | done | Compare selected timing constants to Whitfield and Wight | [Record](checks.mjs) |
| H02 | done | Measure cost of fallback opcodes by state | [Record](results/timing.jsonl) |
| H03 | done | Exercise the timer boundary and interrupt ordering | [Record](../../test.mjs) |
| H04 | done | Check drum wrap and controller dead time assumptions | [Record](../mps74/README.md) |
| H05 | done | Compare sequential and interleaved drum placement | [Record](checks.mjs) |
| H06 | done | Exercise drum queue ties and overlapping completions | [Record](../../781a-tests.mjs) |
| H07 | done | Test memory keys and write protection across states | [Record](../../test.mjs) |
| H08 | done | Test parity faults and channel arbitration | [Record](../../test.mjs) |
| H09 | done | Separate synchronous disc cost from actual device timings | [Record](results/transfers.json) |
| H10 | blocked | Reproduce historical controller timing with independent hardware traces | [Record](../mps74/README.md) |

## Director and files

| ID | State | Investigation | Evidence |
|---|---|---|---|
| D01 | done | Decode six account extents from cold media | [Record](disc.mjs) |
| D02 | done | Trace name and index allocation against guest source | [Record](../781a/day/files.imp) |
| D03 | done | Test corrupt indices and recovery rejection | [Record](checks.mjs) |
| D04 | done | Check private and common frame aliases on concurrent jobs | [Record](checks.mjs) |
| D05 | done | Exercise permissions and writer exclusion | [Record](../../781a-day-tests.mjs) |
| D06 | done | Compare dirty state after a skipped writer and restore | [Record](../../781a-day-restart-tests.mjs) |
| D07 | done | Verify weekly and incremental catalogue round trips | [Record](../../781a-volumes-tests.mjs) |
| D08 | done | Test expired names and archive retrieval by date | [Record](../../781a-volumes-tests.mjs) |
| D09 | done | Separate documented disc fields from local choices | [Record](../781a/ARCHIVE-EVIDENCE.md) |
| D10 | blocked | Mount an original 781A user disc and validate the layout | [Record](../781a/INTEGRATION.md) |

## Subsystem and command interpreter

| ID | State | Investigation | Evidence |
|---|---|---|---|
| B01 | done | Separate 1972, 1977 and late EMAS-A command sources | [Record](../toal78/README.md) |
| B02 | done | Check documented bracket behaviour and negative syntax in the reconstructed BCIS | [Record](../../verify-bcis-options.mjs) |
| B03 | done | Exercise stream selection across calls against the surviving routines | [Record](../../verify-streams475.mjs) |
| B04 | done | Trace SIM2 and identify unresolved entry dependencies | [Record](../../verify-sim475.mjs) |
| B05 | done | Exercise library precedence under two user identities | [Record](../../verify-bcis-libraries.mjs) |
| B06 | done | Test guest-built PERM and unresolved calls | [Record](results/late.txt) |
| B07 | done | Test resident runtime recovery on failed commands | [Record](../../verify-late-obey.mjs) |
| B08 | done | Identify surviving 1977 file entry points by routine | [Record](../../verify-ios77.mjs) |
| B09 | done | Compare Graham's original command source and recovered NEWCLI | [Record](../../verify-newcli.mjs) |
| B10 | done | Validate original IMPI diagnostics and report substitutes | [Record](../../verify-march.mjs) |
| B11 | done | Run contemporary command examples without emulator-only prompts | [Record](../../verify-toal78.mjs) |
| B12 | blocked | Install the original matched subsystem on the 781A pack | [Record](../../SUBSYSTEM-BINARIES.md) |

## Communications

| ID | State | Investigation | Evidence |
|---|---|---|---|
| C01 | done | Verify raw and wrapped RX02 images and reject bad geometry | [Record](../../deimos-perm.mjs) |
| C02 | done | Reproduce the installed DEIMOS core from its modules | [Record](../sdvs/supervisor.mjs) |
| C03 | done | Boot both PDP models and verify directory entries | [Record](results/station.txt) |
| C04 | done | Exercise DOWN4M frame checks and transfer addresses | [Record](../sdvs/node6.mjs) |
| C05 | done | Transfer the complete core through DUP to the running PDP | [Record](results/station.txt) |
| C06 | done | Verify the DVDUPY records and negative cases | [Record](../sdvs/station.py) |
| C07 | done | Test retries and interrupted output while 4/75 users run | [Record](../781a/pdp11.mjs) |
| C08 | done | Run paper tape and printer output through the separate station | [Record](results/station.txt) |
| C09 | done | Identify remaining host framing and bootstrap dependencies | [Record](../../SDVS.md) |
| C10 | blocked | Run a recovered 4/75 station peer end to end | [Record](../sdvs/NODE6.md) |

## Applications

| ID | State | Investigation | Evidence |
|---|---|---|---|
| A01 | done | Regenerate six ALGOL grammars using the archived generator | [Record](../dcap/algol.mjs) |
| A02 | done | Compare tables against JALG01S and identify first differences | [Record](results/applications.txt) |
| A03 | blocked | Recover and run the matching full ALGOL compiler | [Record](../../DCAP.md) |
| A04 | blocked | Recover FORTE and execute the mixed-language example | [Record](../781a/day/CARDS.md) |
| A05 | done | Compile and run SKIMP HANOI in the guest | [Record](../../verify-applications475.mjs) |
| A06 | done | Exercise the POP-2 bootstrap and identify supplied components | [Record](results/applications.txt) |
| A07 | done | Verify original archival utilities or identify missing originals | [Record](../781a/ARCHIVE-EVIDENCE.md) |
| A08 | done | Exercise the IMP interpreter and its trace path | [Record](../../verify-late-impi.mjs) |
| A09 | done | Reproduce a period design workload through the output device | [Record](results/station.txt) |
| A10 | done | Compile an additional recovered application or utility and check its output | [Record](results/palg.txt) |

## System generation

| ID | State | Investigation | Evidence |
|---|---|---|---|
| G01 | done | Inventory the physical bootstrap and packaged seed | [Record](../../docs/781a/cold.js) |
| G02 | done | Verify source provenance for each generated component | [Record](results/decks.json) |
| G03 | done | Compare two guest builds on alternating packs | [Record](results/system.txt) |
| G04 | done | Exercise failed linkage and protect the last bootable disc | [Record](rebuild.mjs) |
| G05 | done | Remove seed pages and verify execution from replacement pages | [Record](../../verify-781a-bootstrap.mjs) |
| G06 | done | Check blank-media restoration and corrupted media | [Record](../../781a-recovery-tests.mjs) |
| G07 | done | Reduce external orchestration of the recovery build | [Record](results/chain.txt) |
| G08 | blocked | Boot a complete Edinburgh generation from original media alone | [Record](../781a/BOOTSTRAP.md) |

## Preservation and verification

| ID | State | Investigation | Evidence |
|---|---|---|---|
| V01 | done | Inventory host service gates with source references | [Record](EVIDENCE.md) |
| V02 | done | Separate guest reconstruction and recovered code in the installed deck | [Record](disc.mjs) |
| V03 | done | Check regression isolation across historical profiles | [Record](README.md) |
| V04 | done | Pin reproducible results and provenance for the experiments | [Record](results/timing.jsonl) |
| V05 | done | Record manual-based acceptance steps and deviations | [Record](README.md) |
| V06 | done | Add a repeatable local verification entry point | [Record](verify.mjs) |
| V07 | done | Audit unresolved work against specific reopening conditions | [Record](BACKLOG.md) |
| V08 | done | Verify the evidence index, counts and links | [Record](verify.mjs) |

## Reopening conditions

The [follow-up tests](FOLLOWUP.md) narrow all ten questions. Each item below requires external evidence. The corresponding record above describes the source search or the closest available comparison.

* **S12** Original job decks, arrivals, machine configuration and measurement interval for Report 4, or a matched counter trace. The arithmetic workloads cannot substitute for them.
* **R11** A matched 781A Supervisor and Director listing or load image with revision evidence. MAGIPLS and the papers establish interfaces only.
* **R12** An Edinburgh 781A installation deck or build listing showing phase order, linker inputs and boot controls. The local SYSGEN sequence cannot authenticate itself.
* **H10** A controller timing diagram or independent transfer trace giving track switch and command delays. The four-window sensitivity test supplies no measurement.
* **D10** An original 781A user pack or sector dump with known account contents and geometry. Neither the generated RDU nor the 2900 archive is such a specimen.
* **B12** A complete, revision-matched subsystem image or source and link map. The 1977 modules, later NEWCLI fragment and 2900 exports cannot fill this gap.
* **C10** The 4/75 slow-device peer and matching station build or a contemporary protocol trace. DVDUPY establishes device handling only.
* **A03** The matched 4/75 ALGOL front end, code generator and runtime. Later compiler tables now match. PALGCONS is a converter.
* **A04** The System 4 FORTE compiler plus ERCC06.IMPR and ERCC06.FPROG or an original distribution containing them. This also blocks J05 of the first backlog.
* **G08** An authenticated compatible set of IPL, system and generation tapes with the necessary seeds. The reconstructed rescue reel depends on locally packaged material.
