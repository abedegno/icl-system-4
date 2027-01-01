# Cross-checks on the other installations

These observations apply to the individual builds below. None supplies a missing 781A service number.

## H01 · September 1969

[Unit ledger](results/host-units.tsv) in [sheet order](../../../EMAP-INDEX.md). All 173 rows retained, including headings. The 59 partial implementations, eight analogues and three indirect identifications survive this review. Sixty are absent and 43 remain unresolved. Host annotations include false friends such as using a machine snapshot for DATADUMP. A dash means no additional host substitution identified. It conveys no test coverage.

Run from the repository root with Node 22.

```
node --test test.mjs recovery-tests.mjs multi-tests.mjs emap-tests.mjs control-tests.mjs jobs-tests.mjs residency-tests.mjs 729-director-tests.mjs
```

240 passes across all builds. Match D1 to the same-process dispatch and distinct P2 wait, E2 to confirmation routing and removal, E7–9 to strobe and residency traces, F3 to shared claim contention and G1 to operator admission. Those trials use different configurations. A successful LOGIN, clock strobe or file release still depends on the host inputs in the ledger. There is no evidence of a single operational 1969 installation.

## H02 · EMAS 729

Follow D169 MATRIX 58 6 in [the shell](../../../docs/729shells.txt#L125) through 729perm.uc SVC 254. [MAIN s57](../../../docs/729mains.txt#L165) checks the 160–174 range, zero at 2316 and byte 254 at 2312, then branches and links to 3100. [Connection code](../../../docs/729connects.txt#L115) reads the request halfword at +28 and mode at +30. It checks grants, occupancy and extent in 1376–1503, updates the table at VM+3712 and returns size at +16 and flag at +12 via BAL 15,2460(12). Compare [two readers and contention](../../../729-director-tests.mjs) with [service evidence](../../../729-SERVICES.md). The trace demonstrates our calling convention. An original entry stub and the full historical reader capacity remain unverified.

## H03 · Machine

Compare the 4/75 fixtures starting around [test.mjs line 2515](../../../test.mjs#L2515) with [processor](../../../PROCESSOR.md) and [store](../../../STORE.md) notes. Use ICL PS4.10.70 where it conflicts with the Spectra 70/46. In particular 72 selects clock operations here. RCA paging instructions and the 512-halfword table for 2 KiB pages cannot validate the 4/75 eight-bit segment, 16 × 4 KiB pages and eight associative entries. The raw interrupt tests around line 2731 exercise latched bits. Still missing are independent stimuli for every physical source, panel paging disable, electrical arbitration and power-failure timing, and exhaustive arithmetic exception combinations.

## H04 · Later binary witnesses

[1980 tape reconstruction](../../../ERCC06.md) and [binary inventory](../../../SUBSYSTEM-BINARIES.md). Hex offsets below are in that 2900 reconstruction. Directory and descriptor are distinct.

| Entry | Physical | Descriptor | Directory |
|---|---|---|---|
| S#LOAD | 171e9c | 020003b0 | 17ec01 |
| S#SIGNAL | 1807a4 | 020006a0 | 17f231 |
| S#NDIAG | 171cc0 | 020003b8 | 17fc95 |
| S#INDIAG | 171cac | 02000ff8 | 17f349 |

Neither diagnostic name establishes MDIAG identity. The option-file candidate at 39250 supplies no such identification. The transfer examples naming ERCC06.BASE11S and ERCC27.BASES establish names only. The [additional search](EVIDENCE.md#e07) found no matching System 4 body.

## H05 · IMPI 8.5

Use [March build manifest](../../../imp85.mjs), [library audit](../../../IMPI85-LIBRARY.md), [substitutes](../../../src/impi85.imp) and [resident support](../../../docs/imp8.js) together. The earlier 8e experiment is separate. `node verify-march.mjs` reached a GUEST fault and reload.

* Recovered resident units are SINT 810000, INTSYS 800000, INTEXT and UTILIT 810040. LAYOUT 810000 and SOAP 810040 are separate. Compare both assemblies of the 1,528-byte INTPERM. Options are reconstruction settings.
* GET INFO reports machine A. MDACTIVE, MONFRAME, MONINFO and BRKR9AD provide compatibility storage. SIGNAL and FDP use the 8d AGENCY(2) and (1) convention.
* LOAD translates E and D to X via FDP 28. L and U remain unsupported. DESTROY uses FDP 3. OUTFILE handles page-aligned II#CODE through FDP 162,1. MDIAG uses COMREG 36 and reports unavailable diagnostics.
* S#INT handling of nonnegative calls and the P7 switch, MINPERM support, guest loader and paging are reconstructed. A passing fault path cannot identify the missing Edinburgh library revision.

## H06 · Slow devices

[Driver and register evidence](../../../SDVS.md) distinguishes archived DVDUPY entry points (octal 003060 and 002504), the emulated DUP register interface and the reconstructed packet peer. Trace from the host selector through the adapter and synchronous link to the [PDP trial](../pdp11.mjs). Keep the local selector 304 and 781A adapter 305 distinct. Register interrupts, transmitted bytes, framing and FCS can be tested independently against driver output. The System 4 peer, retries at the application boundary and station routing still need a matched contemporary trace. [Link interruption](RESTART.md) tests recovery with our peer.
