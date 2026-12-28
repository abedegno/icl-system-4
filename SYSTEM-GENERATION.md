# How Edinburgh installed a new EMAS system

Edinburgh could test a new command interpreter without rebooting the 4/75. A developer selected a different basefile for one account, ended the process and logged in again. To change the default for everyone, the system manager worked from a private basefile and replaced `MANAGR.BASEFILE` while the other users were off the system. Millard, Rees and Whitfield describe both procedures in [*The Standard EMAS Subsystem*, p. 218, “Development of new subsystems”](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=6).

This distinction matters for [the terminal build](EMAS.md#generating-a-system-volume). Packaging the interpreter, compiler and libraries together is useful for repeating an experiment. The historical sources describe **separate operations for building the Supervisor, starting system processes and replacing a subsystem**. I found no Edinburgh System 4 command file that performs all three in one pass.

## The basefile and its trial installation

The [System Reference Manual of 1 September 1971, B2.1][start] specifies how a new process enters the subsystem. Director connects the base code for shared reading and the base global linkage area (GLA) for private reading and writing. Register 0 receives the address of the GLA. Execution begins sixteen bytes into the base code file. [Report 1][reports] supplies the reason for starting the process, the GLA address and the lowest free segment. Report 6 records a successful console login. Reattaching to an existing process need not run a new basefile.

Director [services 160 and 161, Z3.2.1–2][names] read and set the system file names. Slot 0 identifies the owner. Slots 1 and 2 name the basefile and its GLA respectively. The manual leaves slots 3–7 to the subsystem. It allows names up to 15 characters. Rees describes [connecting the files named in the user's index, starting at virtual segment 32][connect]. The basefile contains most of the subsystem. Compilers can live in separate files. A developer can test those files by entering them in a private library ahead of the standard library in the [search order][search].

### Surviving System 4 code for the switch

The [ERCC07 listing NPROC19S][nproc] gives the commands behind that account. Its first line records a change on 5 December 1977, five years after the [EMAS 729 measurements][729]. The archive directory is called `emas-2900`. The instructions at lines 932–936 and the RECODE tables at lines 1027–1056 identify System 4 code. In particular, the tables include SDV, TDV, HDV, SSP and LSP. The file is a subsystem procedures listing. It does not contain the full BCI or Supervisor.

The HASHCOMMAND table is at lines 277–310 and the dispatch loop at 793–800. The [compiler writing notes][hash] explain that a leading `#` selects a command handled without invoking the normal program loader.

| Command | Behaviour in NPROC19S | Lines |
| --- | --- | --- |
| `#LISTSFI` | Reads slots 0–7 through service 160. The labels for 3, 4 and 5 are MODLIB, LOADLIB and BASELIB. Slot 7 prints as two hexadecimal words. | 729–756 |
| `#SETBASE(filename)` | Checks the 15-character limit, connects for reading and requires object file type 1. Sends the name to Director service 161 in slot 1. Reports success when the flag is zero. | 882–899 |
| `#NEWBASE` | Selects `MANAGR.NEWBASE` in slot 1 and `MANAGR.NEWLIB` in slot 5. | 875–881 |
| `#BASE` | Restores `MANAGR.BASEFILE`, calls SETLIB twice with `SS#LIB` and restores `MANAGR.BASELIB` in slot 5. | 838–846 |

SETBASE changes only slot 1. The commands selecting the manager's two configurations also change the library name. None of these cases writes slot 2. The paired calls in NEWBASE have no visible rollback. A faithful test should inspect the resulting names and start a fresh process. Printing the confirmation string alone proves very little.

The downloaded [NPROC19S][nproc] was 40,915 bytes, SHA-256 `4c24f5c28773bb6a8d19c088b238692bcbc516022a7af5f9181a4623715b4caf`. The same reading appears in the local ERCC07 research copy. These copies count as one witness. The procedure in the [paper received in January 1974](https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=1) supports the interpretation of the code. The precise command names and MODLIB/LOADLIB/BASELIB slot assignments remain unconfirmed for 729. In particular, the [August 1979 EMAS 2900 notes, §3.20][later] describe a privilege check and a default for an omitted SETBASE parameter. Those details cannot be imported into the earlier case on the strength of the command name.

## Repeating the trial

Open [Testing a basefile](docs/basefiles.html) on the local site. It uses disposable accounts and leaves the normal browser catalogue alone. Each button advances one step. The same experiment runs from the project directory with `npm run verify:basefile`.

1. MANAGR compiles the six modules of the reconstructed interpreter with IMP 9/18. A second compilation changes the alias for FILES from DIR to CAT. The guest linker builds this version from TESTOBJ and the support objects. The trial makes the result available as MANAGR.NEWBASE.
2. GUEST1 enters `#NEWBASE` and `#LISTSFI`. The new names appear immediately. CAT still fails.
3. GUEST1 logs off and signs on again. CAT now lists the files. After `#BASE`, CAT still works until the process ends.
4. On the next login CAT fails again. GUEST1 logs off.
5. MANAGR selects the unmodified private copy with `#SETBASE(BCIO)`, logs off and signs on again. DIR works.
6. The manager replaces MANAGR.BASEFILE with the tested image. MANAGR can still use DIR. GUEST1 signs on with the standard file name and can now use CAT.
7. Log off both accounts and mount the saved public pack on a fresh machine with four shared page frames. Sign on again and use CAT. This last step tests the reconstruction's storage behaviour. Edinburgh did not need to restart the machine to publish a basefile.

For a private experiment in the [ordinary terminal](docs/terminal.html), load the BCI sources, edit the DIR alias in BCIS and choose **Compile only**. Enter `#SETBASE(BCIO)`, `#LISTSFI` and `LOGOFF`. Log in as GUEST1 with password DEMO. Try the new alias. To return, enter `#BASE`, log off and sign on again. The standalone terminal has no manager trial file. An older saved interpreter may need restoring to the packaged version before it understands these commands.

### Sharing the file on one machine

The trial uses one [TimeShare](src/timeshare.ts) with one System 4 CPU, P2 queue and frame table. MANAGR and GUEST1 get separate process records, private stacks, writable globals and Director work areas. A successful login starts a resident process. LOGOFF disconnects its basefile and releases the process record. Closing a connection uses the claim made at startup, even when the account has since changed slot 1.

The [resident Director extension](src/basefile-director.ts) runs in System 4 Usercode. At boot, service 169 resolves the selected basefile, increments its reader count and returns its address. This connection stays open while the interpreter uses the ordinary file window for other requests. Service 170 releases it. The shared directory has two public entries and a separate count for processes using private interpreters.

The [replaceable disc unit](src/basefile-rdu.ts) holds two public file extents. The standard file initially occupies byte offset `X'10000'` on the pack. The guest linker prepares TESTOBJ in the manager's staging area. Director copies it to the trial extent at `X'20000'` and refuses to overwrite a trial with readers. To publish, Director checks the account name, the manager's **current** private connection, both public reader counts and the private process count. It exchanges directory addresses and marks the old extent vacant. A new login finds the tested file under MANAGR.BASEFILE without copying it again.

| Point in the browser trial | Standard readers | Trial readers | Private processes |
| --- | ---: | ---: | ---: |
| Both logged in, including after GUEST1 issues #NEWBASE | 2 | 0 | 0 |
| GUEST1 logs in again | 1 | 1 | 0 |
| GUEST1 returns to the standard interpreter and logs off | 1 | 0 | 0 |
| MANAGR signs on privately | 0 | 0 | 1 |
| GUEST1 logs in after publication | 1 | 0 | 1 |
| Both users log in after the cold remount | 2 | 0 | 0 |

### Entry and demand paging

The [1971 entry convention][start] puts the first instruction sixteen bytes into the basefile. The trial now reaches compiled IMP at that address. A [guest installation job](src/basefile-install.ts) runs the loader once when preparing a version. It stops before calling the interpreter, adjusts the resolved references for the final code and data addresses and leaves references to PERM in place. The host collects the result as a code file and an initial GLA. A login needs neither the relocation records nor a private copy of the public code.

The [verification script](verify-basefile.mjs) checks the following registers on entry. These addresses reflect the emulator's memory layout.

| File at login | First instruction | Register 0 |
| --- | --- | --- |
| Original public interpreter | `X'140010'` | `X'1F0000'` |
| Private BCIO | `X'1B4A10'` | `X'1F0000'` |
| Trial, then published replacement | `X'150010'` | `X'1F0000'` |

Register 0 points to the start of the private file. The compiled code uses register 13 to address its data sixteen bytes further on. P2 backs this writable page separately for each account. The [regression test](test.mjs) writes a marker in the last byte of MANAGR's GLA and checks that GUEST1 still sees zero. After logoff and a cold remount MANAGR can read the marker again. A second test alternates between two GLA names over four logins. A call to service 161 changes the selection for the next login while writes still go to the connected file.

### From login to the first command

The [Director extension](src/basefile-director.ts) queues two records before transferring control. The [interpreter](src/bci.ts) calls [POFF, service 217][poff] twice during initialisation. Each call copies one 32-byte record to a private buffer. The [reply layout][reply] places the report number in the halfword at offset 2 and the parameters at offset 12.

| [Report][reports] | Values in this trial |
| --- | --- |
| 1, process started | Reason 0 for console login, the GLA address from R0 and a lowest free segment of 32 |
| 6, login complete | Console 1 for MANAGR or 2 for GUEST1 |

B2.1 puts report 1 on the queue before execution. The timing of report 6 relative to the first instruction remains uncertain. The trial assigns consoles in registration order and supplies a fixed free segment. The surviving NPROC19S command cases do not establish how the original interpreter initialised itself. The later 2900 subsystem entry in `ssld09s.imp` uses ADIRINF and SSINIT with a different calling convention.

The manual describes a [queue shared with PON replies][queue] and requires POFF to suspend when empty. Only the two startup buffers are accepted here and an empty queue returns flag 2. The trial omits background starts by DEMONS and console reattachment. In the [documented console procedure][couple], the subsystem uses the console number from report 6 to couple an input stream before accepting typed input. The trial checks the number and continues through the existing terminal interface.

### Storage and remount

P2 receives a page fault when a connected page is absent. The [shared profile](src/basefiles.ts) adds a Usercode request to the synchronous page-turn path. Local selector 296 handles a shared fault. Ordinary faults continue through the existing private frame allocator. The cache uses 4 KiB pages, writes dirty victims back through the emulated channel and invalidates a displaced translation before reusing its frame. A second reader can map the same resident frame. The browser reports the current number of resident code pages shared by the two processes.

The 192 KiB RDU2 pack holds a directory page, fifteen private GLA pages and two 64 KiB public extents. Each extent includes a GLA template at offset `X'C000'`. The host selects a private page by owner, slot 2 name and code extent. A new connection to the same version reuses the page. Restaging an extent invalidates its old GLAs. The private BCIO experiment keeps its own GLA in memory.

The last step mounts the pack with an empty cache, no live processes and zero readers. The browser shows the installation count for the new machine. In Chrome, both logins and CAT used three shared page reads, no evictions and zero installation jobs. Reloading the browser discards the experiment. The previous RDU1 format held relocatable objects and cannot be mounted as RDU2.

### Where the reconstruction begins

[HASHCOMMAND](src/hash-command.ts) retains the three NPROC19S case bodies. The build changes the string delimiters, redirects PRINTSTRING to the terminal buffer and substitutes a scalar for the file type field. The surrounding parser, abbreviated error reporting and service wrappers are local. The guest reads and writes the slots through Director 160 and 161. LISTSFI follows the eight-slot display in the listing. SETLIB here records names only. The command index still comes from the running interpreter. There is no separately recovered NEWLIB or historical base GLA.

The installer accepts the static records used by this interpreter and limits writable data to 4,080 bytes. The file headers, register setup beyond R0 and the split into code and a GLA template are reconstruction choices. The cache uses least recently used replacement and synchronous transfers. The disc layout, two-entry public directory, supervisor extension, manager operations 244–246 and publication by directory exchange are local choices. This is a basefile pack. It does not contain an Edinburgh IPL image or the original RDU geometry.

Private names use the local eight-character catalogue. CONNECT maps a local object to type 1 and releases the temporary connection. The two manager names use availability checks during SETBASE. A successful selection does not guarantee a bootable interpreter. In the shared trial the outgoing process links a selected private object before logoff. [Terminal](src/terminal.ts) keeps the resulting private image, account names and catalogue between processes. A failed start offers the standard file at the following login. These are local recovery and persistence arrangements. The ordinary terminal and multi-access console retain their separate boot paths.

## What a system generation produced

Whitfield and Wight distinguish [system and subsystem components in Tables 2 and 3][sizes]. The resident components include SPAM, CEDRIC, PART, FAST, TAPE, SLOW and assembly-language PERM. Director and DEMONS are paged. The next table lists ACP and BCI together, plus the environment, loading, command, editor and compiler packages. The reported IMP compiler has about 9,800 statements. That figure does not identify the surviving [IMP 9/18 listing](docs/imp918s.txt) as the compiler on the August 1972 system.

The authors report [less than a second to link Supervisor, under ten minutes for a generation and less than two minutes to introduce one component][timings]. Supervisor and Director changed roughly three times a week, the subsystem about twice a month. Adams and Millard independently report [around ten minutes elapsed for compilation and linkage of a new Supervisor in 1975][measurement]. The operations timed differ. Neither report supplies the original command sequence.

[Stephens, *The IMP Language & Compiler*][compiler], describes the bootstrap from KDF9 via assembly language and seven subsequent self-bootstraps on System 4. A routine supplied when loading the compiler collected the binary output. Different routines could produce different file formats. Successful self-compilation tests the compiler and the particular output routine used. It cannot authenticate the format of an Edinburgh boot disc.

The [subsystem command list on p. 219][commands] includes IMP, PARM, LINK, INSERTFILE, USERLIB and OBEYFILE. These support compilation, combining objects, library selection and command files. The appendix gives no list of component filenames, linker operands or build options for MANAGR.BASEFILE. The emulator's six interpreter modules, `#BCI`, `SYS918`, `#IMP918` and `SYSGEN()` are reconstruction choices.

## What an operator loaded

1. [Rees, *The EMAS Director*, introduction][rdu], places the system on a replaceable disc unit (RDU). Supervisor loads into core. System processes fetch code by paging from the RDU. The shared Director code comes from the copy associated with DEMONS. The large file store and system RDU therefore have separate roles.
2. [The Director account of segment 3][dir] describes a small loader, IMP support and a main module. On entry the loader binds the last two and enters the main module. This is a second loading operation, distinct from the processor's initial program load. The file-system segments and the user's subsystem follow.
3. [Rees on restart][restart] describes rebuilding the allocation map from file indexes and clearing obsolete connections. A full tape restore or an inaccessible disc could cause the scan to be suppressed. Replacing a basefile alone does not call for a file-store restore.

The [1969 RELOADER design][reload] has the operator nominate a medium with Supervisor following RELOADER. Dynamic reload uses a location in Deposit. [ACORN, E11.1][acorn], additionally assumes the central device list and copies of the executive processes with their master segments. Keep those assumptions with the [1969 design](CONTROL4.md). The [surviving MAGIPLS and DUMPSRCE listings](TAPE.md) establish a tape loader and a dump writer. Neither identifies the contents or sector layout of the production 729 RDU.

## Candidates checked and still missing

The [ERCC07 Supervisor instructions][sup] look promising. They describe choosing a compiler, executing a build command file and putting the result on a designated disc site. The accompanying [MAKEOPT][opt] uses SUPFIX and [COM24S][com] contains a 2970-specific case. These files describe a 2900 build. Likewise [EMASGEN01S][gen] defines target opcodes for a compiler code generator. Its name alone is misleading.

The most useful further finds would be an original 4/75 system RDU with its IPL records, a Supervisor link map or command listing naming the resident modules, and a MANAGR file index accompanied by the matching BASEFILE, BASELIB and base GLA. Until then, volume offsets, the initial channel chain, load addresses and the exact sequence used to create a bootable RDU remain open. An identical second-generation emulator volume verifies repeatability within the reconstruction.

[start]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=21
[names]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=63
[reports]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=91
[connect]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=23
[search]: https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=4
[commands]: https://www.ancientgeek.org.uk/EMAS/EMAS_Papers/The_Standard_EMAS_Subsystem.pdf#page=7
[nproc]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/nproc19s.txt
[hash]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/cs4_ln4.txt
[later]: https://gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Manuals/Notes/EMAS_2900_Notes.pdf#page=339
[729]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=11
[sizes]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.pdf#page=8
[timings]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%201.ocr.txt
[measurement]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%207.ocr.txt
[compiler]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%206.ocr.txt
[rdu]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=8
[dir]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=11
[restart]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/docs/EMAS_Reports/EMAS%20Report%202.pdf#page=27
[reload]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=29
[acorn]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=192
[sup]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sup25jsrce_documentn.txt
[opt]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sup25jsrce_makeopt.txt
[com]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/sup25jsrce_com24s.txt
[gen]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/os/emas/users/ercc07/emas-2900/emasgen01s.txt
[reply]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=61
[queue]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=89
[poff]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=90
[couple]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/4-75%20EMAS%20ref%20manual%20%28checked%29.pdf#page=29
