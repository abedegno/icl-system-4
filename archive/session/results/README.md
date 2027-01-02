# Reading a run

The JSON files come from [measure.mjs](../measure.mjs). All times are nanoseconds of the model. Half nanoseconds are possible. The page fault counter samples the processor fault indication after each step.

| Field | Interpretation |
| --- | --- |
| mix | Counts of edit, compile, execute and other commands in that order |
| groups | Executed instructions in the same four groups |
| ns | Unused zero element followed by P1, P2, P3 and P4 instruction time |
| byCommand | One row like ns per command group |
| domains | P1 time indexed by the current descriptor's field at offset 120, with 1 for Director |
| transitions | From category, to category and positive change in the guest counter since login |
| barriers, blocked | Time advanced inside forced drains and other drum waits respectively |
| residual | Total less all instruction and wait time |
| routines | P2 time and instruction count by program counter, with entries for mapped routine starts |
| opcounts | Unused zero element, backing read, drum read, drum write, backing write and migration |
| traffic.requests | Drum demand reads, prepage reads and writes, including reads for staged checkpoints |
| traffic.incoming | Input orders without and with the prepage flag, excluding internal staging reads |
| traffic.file | Backing reads and writes below the end of the file-store address range |
| traffic.maxQueue | Maximum pending requests, excluding the active transfer |
| markers | Prepage frame observations at the return to EXECUTE after key examination |
| sample.rows | Minimum, sum and maximum for active descriptors, sleepers, available frames, sites used and pseudo sites |
| sample.services | Scanner, operator, echo, file completion and console completion invocations |
| channel | Submitted file reads, additional running grant windows, explicit fences, resident writes and failed checks |

The CPU and traffic counters exclude login. Guest service, sample and channel totals include startup. An absent optional field means the probe was not enabled in that run. The installation and session use the same instruction timing table. A service counter need not equal a number of physical transfers.

The text files contain the observed fixture results. Each fixture asserts its expected output before finishing. The rebuild transcript omits the random local directory name. The leading numbers in the night transcript identify the six owner jobs, with return code zero and state 3 for completed output.
