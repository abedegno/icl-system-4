# JOBS on the System 4/75

An EMAP user asked to run a **Problem**. JOBS checked the request, built a process from the Problem and decided when MAIN could take it. The [July 1969 design, pp. 345–346][jobs] makes a distinction that matters under overload. An **offline** process exists in immediate storage and has no entry in the scheduler. An **online** process is known to the scheduler. Both can exist without executing an instruction.

[The reconstructed JOBS source](docs/jobs.txt) runs as a paged IMP process alongside the programs it admits. [The bridge](src/jobs.ts) loads its tables, passes requests and carries out its handoffs to the existing P2 Usercode scheduler. This is a separate experiment. The public terminals still have their own login path.

## Try a batch job

After `npm run build`, run `node --test jobs-tests.mjs`. To inspect the state changes, run this example from the repository root.

```sh
node --input-type=module <<'JS'
import { readFileSync } from 'node:fs';
import { JobsExecutive, compileJobs } from './docs/jobs.js';
import { compile918 } from './docs/imp-self.js';

const executive = new JobsExecutive(
  compileJobs(readFileSync('docs/jobs.txt', 'utf8')),
  {
    users: [{ name: 'GUEST1', password: 'DEMO' }],
    problems: [{
      name: 'HELLO',
      users: ['GUEST1'],
      program: compile918("%begin\n%printtext 'HELLO'\n%endofprogram\n"),
    }],
    maxOnline: 0,
    maxBatch: 1,
  },
);
console.log(executive.batch('GUEST1', 'DEMO', 'HELLO'));
console.log(executive.offline, executive.system.runQueue);
executive.reschedule(1);
console.log(executive.online, executive.system.runQueue);
console.log(executive.run(), executive.events);
JS
```

The batch request creates process 1. With no capacity, the P2 queue stays empty. Raising the limit admits the job as scheduler job 2 because JOBS itself is job 1. The program prints HELLO and its work area is released. The Problem remains available for another run.

## What the sheets establish

| Unit | Documented behaviour and scope of this reconstruction |
|---|---|
| [G1.1 CONCHECK][con] | CEDRIC supplies name, password and Problem. JOBS checks them, keeps a backup console table and requests CREATOR2 for an admitted process. The caller supplies a console number to `login`. The harness supplies the CEDRIC input. |
| [G1.2 BATCHECK][bat] | The Batch Job Organizer can ask only for accreditation or also name a Problem. Only the latter creates an offline process and invokes STARTPROCESS. The host supplies the fields directly. |
| [G1.3 PROGTERM][term] | Request removal from MAIN, destroy the offline process, clear a console entry if necessary and reconsider waiting jobs. A normal program exit has already released its P2 record when the bridge reports completion. |
| [G1.4 OVERLOAD][over] | The authors offer a reduced online limit as an example. The guest temporarily removes batch processes and can request console logout. A requested logout leaves the console online pending Director's response, represented by `terminate(id)`. The harness supplies the overload signal. |
| [G1.5 NAMECHK and G1.6 PROBCHK][name] | Guest IMP checks the Users List and then the user's right to the named Problem. The tables contain fixed demonstration credentials and an access mask. Use only toy credentials. |
| [G1.7 CREATOR1][create] | Copy the descriptor and maps, initialise a Master Segment and free lists, allocate Director space, set up user registers and leave the process offline. The local format is described below. |
| [G1.8 DESTROYER1][destroy] | Clear the offline process's Master Segment and work area. The shared Director code remains in place. |
| [G1.9 STARTPROCESS][start] | The proposed initial schedule limits the number of batch processes. Its designers expected alternative policies. Here the oldest waiting batch job goes first and the newest batch job comes off first under pressure. These ordering rules are local choices. |

The [CREATOR2 and DESTROYER2 sheets, pp. 144–147][main] assign admission and removal to MAIN. The bridge invokes the existing P2 process creation, flush and retirement paths. It uses a local event buffer instead of the full MAIN parameter protocol. A batch job which completes during an overload request can send a late termination. The bridge reports that once and JOBS releases its offline entry. The late notification code is local.

## Inspecting the guest

The following addresses are decimal, in JOBS virtual memory. `executive.read(address, length)` returns a copy as a big-endian DataView while JOBS waits for a request.

| Address | Contents |
|---:|---|
| 73728 | Request and result, followed at offset 128 by handoffs to MAIN or Director |
| 77824 | Up to sixteen demonstration users |
| 81920 | Up to sixteen Problems with access masks, registers, maps and table sizes |
| 86016 | Sixteen process entries, each 32 bytes. The words hold process number, state, Problem index, user, console, Master address, work claim and pending logout. State 1 means offline and 2 means online. |
| 86528 | Backup console table indexed by console number |
| 86912 | Maximum online and batch counts, last process serial and update count |
| 90112 and 94208 | Two successive copies of the process, console and schedule tables |
| 262144 onwards | Four 4 KiB pages per process for Master, Director workspace, Director globals and spare work storage |

[G1.7 pp. 358–359][tables] names the tables and their initial values. [F3.0 pp. 255–258][layout] describes the Service Record, Service Mask and segment lists, and says that Small Local Memory fits its Master tables on a single page. This experiment uses that size. The Control Table contains seventeen address and size pairs followed by the free range. The first four claimed entries describe the Master, Director code, workspace and globals. Unused secondary page, claimed block and clean page entries form linked lists. The remote map starts empty. Physical sizes, addresses, claim encodings, 15-character ASCII fields and list capacities are local. The general Section allocator, expanding Master formats and remote transfer services remain absent.

A suspended process loses its P2 record. The bridge saves the processor state in the guest Run Table, retains the process image and terminal bytes in host memory and restores them on readmission. The [tests](jobs-tests.mjs) interrupt an IMP loop after it prints START and verify one copy of START followed by the final count of 40000. The bridge uses the ordinary synchronous TimeShare profile. The SVC 253 wait is a local way to pass control back to the harness.

[G0.2, pp. 340–343][exec] describes three ways of maintaining protected tables. The guest uses the third approach, computing the result once and copying it serially. Both copies here occupy pages of one emulated address space. Independent volumes, a standby Executive, continuation after physical failure and EXEC ERROR recovery are still missing.

[jobs]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=345
[con]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=347
[bat]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=349
[term]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=351
[over]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=353
[name]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=355
[create]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=357
[tables]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=358
[destroy]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=361
[start]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=362
[main]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=144
[layout]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=255
[exec]: https://www.gtoal.com/history.dcs.ed.ac.uk/archive/staging-area/JHB/ercc,%20emap,%20emas/EMAP%20sys%20prog%20spec%20%28checked%29.pdf#page=340
