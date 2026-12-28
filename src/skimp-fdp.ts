// One borrowed Director input and one reserved single-segment output.
export const fileRequests = `FDP ST 3,RESUME
 ST 15,LINK
 LA 1,REQ
 LA 3,VIEW
 ST 3,28(1)
 LA 3,STATUS
 ST 3,32(1)
 L 14,AGENT
 SVC 254
 L 3,STATUS
 LTR 3,3
 BNE FAIL
 L 15,LINK
 L 3,RESUME
 BR 3
HEADER DC F'16'
 DC F'16'
 DC F'65536'
 DC F'0'
FOUR DC F'4'
PAGED DS C
AGENT DS F
REQ DS 9F
VIEW DS F
STATUS DS F
LINK DS F
RESUME DS F`;
