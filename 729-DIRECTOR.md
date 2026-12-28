# Testing the Director file calls on 729

[Burns’s October 1972 example](729-ARCHIVE-NOTES.md) shows MATRIX, a
seven-page file at segment 58, open for shared reading by three users.
The reconstructed machine has two accounts. This exercise reproduces
the position, length and mode, with two readers. Use a fresh 729 volume.
On console 1 log in as GUEST1 with password EMAS and enter

```
D 162 MATRIX 7
D 168 MATRIX * 8
D 169 MATRIX 58 3
D PUT 58 0 SAMPLE
D 170 MATRIX
D 169 MATRIX 58 6
```

Log in on the second console as GUEST2 with the same password and enter

```
D 169 GUEST1.MATRIX 59 6
D GET 59 0
```

Expect SAMPLE. Return to the first console and enter `D 172 MATRIX`.
The reply `FLAG 0 58 7 6 2` gives success, segment, pages, shared read
and two connections. After STOP on the second console, repeat the query.
The last number should fall to one. LOGOUT only detaches a terminal.

## Interface

The [D command](docs/729shells.txt) is a local test client. It puts the
32-byte parameter record through the [guest gate](docs/729perm.uc) and
SVC 254. The P2 dispatcher returns control to paged Director code. The
entry relies on the subsystem's register convention and common request
area at 65536. It is not a general interface for arbitrary loaded programs.
GET and PUT read or write one counted string at the start of a connected
page. Supply a segment and a page number from 0 to 15. PUT takes a single
word of up to 15 characters. Neither command is a historical SVC.

| Example request | Operation |
| --- | --- |
| D 160 0 | Read owner. Slots 1–7 hold system names. |
| D 161 4 TRIAL | Change a process slot. Slot zero is read-only. |
| D 162 MATRIX 7 | Create seven zero-filled pages. |
| D 163 MATRIX | Destroy a disconnected file. |
| D 164 MATRIX OTHER | Rename a disconnected file. |
| D 165 MATRIX 11 | Add eleven pages if adjacent sites are free. |
| D 166 MATRIX GUEST2 | Transfer directly and reset the grants. |
| D 167 MATRIX GUEST2 | Read an individual grant. |
| D 168 MATRIX GUEST2 8 | Permit shared read. An asterisk selects everyone. |
| D 169 MATRIX 58 3 | Connect privately for writing. Modes 2 and 3 are private read and write, 6 and 7 shared read and write. |
| D 170 MATRIX | Disconnect and report the starting segment and segment count. |
| D 171 MATRIX 2 | Change a private connection to read mode. |
| D 172 MATRIX | Report file and connection state. |
| D 173 | List up to 100 names and lengths. |
| D 174 | Display the occupied entries from the 96-record map. |

## What is reconstructed

* [File allocation](docs/729files.txt) reserves disc sites 1376–1503 for
  both accounts. These files use contiguous sites. Longer files get
  secondary index cells for each 16-page span. The grant and chain
  positions within the private indexes are local choices. Installed
  system and editor files retain their separate allocation rules.
* [Connections](docs/729connects.txt) use segments 35–63. A page fault
  brings a page into frame 187. The guest writes back changes before
  reusing the window. Both readers see the same backing sites. This
  does not model multiple simultaneously resident pages of a shared file.
  The client checks writes in software. Storage keys do not independently
  enforce these file modes. The map shows the subsystem and explicit
  connections, omitting internal compiler work areas.
* [Scheduling](docs/729schedules.txt) defers preemption during a file
  operation. The two application workspaces have independent page tables,
  replacement cursors and drum extents. [Tests](729-director-tests.mjs)
  check overlapping compiler and application lifetimes, conflicting
  modes, transfer, growth, restart and separate library and data objects.
* The [archival comparison](729-ARCHIVE-NOTES.md) explains why the dates
  matter. Allocation follows the page-sized examples. Direct transfer
  follows the 1971 manual. By October 1972 there was an OFFER and ACCEPT
  procedure. The surviving material does not establish which combination
  was live on 24 August or the service numbers of a replacement procedure.
