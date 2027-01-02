* Local station harness. The first record must match the station, then
* the shared fixture password. Read one IMP source terminated by EOT.
 ORG 3600
ROOT EQU 0
 USING ROOT,0
 LA 3,3800
 LA 4,13
NEXT SVC 1
 STC 1,0(3)
 LA 3,1(3)
 BCT 4,NEXT
 CLC 3800(13),3840
 BC 7,BAD
 MVI 3900,1
 L 3,3880
 LA 4,24
INPUT SVC 1
 LA 2,4
 CR 1,2
 BC 8,START
 STC 1,0(4,3)
 LA 4,1(4)
 CH 4,3884
 BC 4,INPUT
BAD SVC 3
START ST 4,0(3)
 MVI 3900,2
 SR 1,1
 SR 2,2
 SR 3,3
 SR 4,4
 BCR 15,10
