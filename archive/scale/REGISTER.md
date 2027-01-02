# System 4/75 installation backlog

Run denotes a tested reconstruction or measurement. Review denotes a completed comparison or source check. Blocked means the evidence or compatible original code for the stated task remains missing. These rows expand the requested nine work areas. Several checks share a single instrumented replay.

| ID | State | Evidence |
|---|---|---|
| S01 | Review | [Locate the original fixed-record collision with tape storage](../cohort/README.md) |
| S02 | Run | [Separate 128-byte control records from page lists](build.mjs) |
| S03 | Run | [Acquire a list at activation](ports.imp) |
| S04 | Run | [Keep lists through an ordinary terminal wait](replay.mjs) |
| S05 | Run | [Recover a released list for a different station](scale-tests.mjs) |
| S06 | Run | [Limit slot searches to the populated extent](build.mjs) |
| S07 | Run | [Guard the last page slot against overrun](build.mjs) |
| S08 | Run | [Validate root ownership at dispatch](../../docs/781a/scale.js) |
| S09 | Run | [Verify the current master mapping](../../docs/781a/scale.js) |
| S10 | Run | [Save the compiler register set on the master page](../../docs/781a/scale.js) |
| S11 | Run | [Switch to compiler state through a guest service](build.mjs) |
| S12 | Run | [Drop console and master translations on transfer](build.mjs) |
| S13 | Run | [Retire completed computations within the P2 event](build.mjs) |
| S14 | Run | [Check all frame and drum slots after retirement](replay.mjs) |
| S15 | Blocked | [Identify the actual installed Supervisor record lengths and service numbers](ARCHIVE.md) |
| P01 | Review | [Bound the allocation regions and distinguish the two installations](README.md) |
| P02 | Run | [Acquire a real free frame for segment 1](ports.imp) |
| P03 | Run | [Pack fourteen stations into one frame](scale-tests.mjs) |
| P04 | Run | [Allocate all four groups on noncontiguous activations](scale-tests.mjs) |
| P05 | Run | [Retain the lock until the final station leaves](scale-tests.mjs) |
| P06 | Run | [Subtract locks from MPS admission capacity](build.mjs) |
| P07 | Run | [Check physical and Director virtual console addresses agree](../../docs/781a/scale.js) |
| P08 | Run | [Exercise grouped storage keys on shared code](results/6.json) |
| P09 | Run | [Constrain paging to the lower 192 physical frames](results/small.json) |
| P10 | Blocked | [Recover the exact permanent allocations on the smaller machine](ARCHIVE.md) |
| D01 | Review | [Establish the 448-page index area and eight reserved pages](ARCHIVE.md) |
| D02 | Run | [Place the read-shared Director in segment 3](../../docs/781a/scale.js) |
| D03 | Run | [Install private stack and global pages in segment 2](../../docs/781a/scale.js) |
| D04 | Run | [Locate each index relative to segment 4 by user number](index.imp) |
| D05 | Run | [Construct one-page indexes with 128 descriptors](../../docs/781a/scale.js) |
| D06 | Run | [Initialise 224 page-relative cells and check first allocation](scale-tests.mjs) |
| D07 | Run | [Resolve S with the local hash and linear probing](index.imp) |
| D08 | Run | [Implement P and V for a single claimed index](locks.imp) |
| D09 | Run | [Suspend competing Directors and resume successors](scale-tests.mjs) |
| D10 | Run | [Check two read connections and their shared count](scale-tests.mjs) |
| D11 | Run | [Disallow an ungranted read and an unauthorised update](scale-tests.mjs) |
| D12 | Run | [Update an existing grant without losing another cell](scale-tests.mjs) |
| D13 | Run | [Resolve a one-page file through the master mapping](index.imp) |
| D14 | Run | [Reopen preserved indexes and compile the saved file on a fresh machine](scale-tests.mjs) |
| D15 | Blocked | [Recover the 781A account hash, accreditation tables and header conventions](ARCHIVE.md) |
| M01 | Run | [Start one calculation per assigned station](ports.imp) |
| M02 | Run | [Reject duplicate activation before changing state](scale-tests.mjs) |
| M03 | Run | [Keep unaffected stations alive after two failed logins](scale-tests.mjs) |
| M04 | Run | [Wrap the cyclic input and output pointers](scale-tests.mjs) |
| M05 | Run | [Reject oversize input without partially delivering a batch](scale-tests.mjs) |
| M06 | Run | [Validate six station identities at the command prompt](results/6.json) |
| M07 | Run | [Hold 25 logged-in sessions with distinct indexes](results/25.json) |
| M08 | Run | [Hold 55 logged-in sessions across four console pages](results/55.json) |
| M09 | Run | [Read 55 independent directory listings](replay.mjs) |
| M10 | Run | [Write distinct IMP source into identically named files](director.imp) |
| M11 | Run | [Check the stored bytes and close all connections](replay.mjs) |
| M12 | Run | [Observe simultaneous mappings of shared compiler pages](results/55.json) |
| M13 | Run | [Verify the 25 compiled objects on a second 4/75](results/25.json) |
| M14 | Run | [Verify results 1 through 55 and no residual page references](results/55.json) |
| M15 | Blocked | [Integrate 55 complete cold-boot accounts with the original DEMONS and tape layout](README.md) |
| F01 | Run | [Let guest FAST publish chains before synchronous fences](build.mjs) |
| F02 | Run | [Distinguish demand, prepage and write requests](results/55.json) |
| F03 | Run | [Avoid reusing a frame still involved in DMA](../../docs/781a/scale.js) |
| F04 | Run | [Order successive operations on one drum site](../../docs/781a/scale.js) |
| F05 | Run | [Count overlapping work at fence completion](results/25.json) |
| F06 | Run | [Use pseudo storage beyond the third real drum](results/55.json) |
| F07 | Run | [Migrate pseudo sites to physical drums under P2](results/55.json) |
| F08 | Run | [Check submitted orders against completed device history](../../docs/781a/scale.js) |
| F09 | Run | [Restrict the smaller configuration to two drum selectors](driver.mjs) |
| F10 | Blocked | [Recover original FAST programs and the pseudo-drum timing model](ARCHIVE.md) |
| T01 | Run | [Compare the profile listing with the executing Supervisor bytes](profile.mjs) |
| T02 | Run | [Reconcile attributed instruction time with the P2 and P3 counter](profile.mjs) |
| T03 | Run | [Establish the eight-block storage key cost](results/blocks.json) |
| T04 | Run | [Compare the 4 KiB grouped key path](results/6.json) |
| T05 | Run | [Repeat with serial clock accounting](results/serial.json) |
| T06 | Run | [Identify the most expensive routines at 25 stations](results/25.json) |
| T07 | Run | [Measure admission cost at 55 stations](results/55.json) |
| T08 | Run | [Skip the partial scan only when partial grants are disabled](admit.mjs) |
| T09 | Review | [Compare instruction, drum and answer changes under the shortcut](README.md) |
| T10 | Blocked | [Reconcile the two-hour observation with the same workload and instrumentation](ARCHIVE.md) |
| B01 | Run | [Configure an emulated 28K-word PDP-11/45](driver.mjs) |
| B02 | Run | [Compare expected and observed prompts in PDP-11 code](script.s) |
| B03 | Run | [Reject a deliberately mismatched prompt](driver.mjs) |
| B04 | Run | [Transfer the emitted station bytes into the 4/75 buffers](driver.mjs) |
| B05 | Run | [Run a 16-station control with replies before new lines](results/driver.json) |
| B06 | Run | [Space 32 logon starts at ten-second intervals](results/stagger.json) |
| B07 | Run | [Apply Adams’s halved think interval to local delays](driver.mjs) |
| B08 | Run | [Repeat the 32-station script with reduced memory and two drums](results/small.json) |
| B09 | Review | [Distinguish the 39-minute procedure from original validation](ARCHIVE.md) |
| B10 | Blocked | [Recreate the complete script sequence and original MCCCU exchanges](ARCHIVE.md) |
| A01 | Review | [Check the segment map against Report 1](ARCHIVE.md) |
| A02 | Review | [Recheck Rees on index geometry and mutual exclusion](ARCHIVE.md) |
| A03 | Review | [Separate the observed 136 sessions from the driver population](ARCHIVE.md) |
| A04 | Review | [Identify Adams’s 32-user limit and the two concentrator paths](ARCHIVE.md) |
| A05 | Review | [Read the scanned think-time equation on page 99](ARCHIVE.md) |
| A06 | Review | [Trace the provenance of the scripts in Noethe’s thesis](ARCHIVE.md) |
| A07 | Run | [Transcribe and check all twelve groups in Table III.1](results/table.json) |
| A08 | Run | [Rescan 248 distinct archive inputs for driver and report names](results/catalogue.json) |
| A09 | Review | [Inspect the Adams surname and F1SCRIPT matches in context](ARCHIVE.md) |
| A10 | Blocked | [Locate the ESP 4/75 guide and MAVIS reports or original decks](ARCHIVE.md) |
| W01 | Run | [Display 256 frames with locked console pages identified](../../docs/scale.html) |
| W02 | Run | [Sample guest state, page turns and FAST decisions at dispatch](../../docs/781a/scale-worker.js) |
| W03 | Run | [Select one station and issue an independent command](browser.mjs) |
| W04 | Run | [Verify every answer at all three station counts in Chrome](results/browser.txt) |
| W05 | Run | [Check password suppression, reset and two viewport widths](browser.mjs) |
