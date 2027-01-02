* Local station IOCP(7). R1 points at the length byte of an IMP string.
* The low 24 address bits are significant. Preserve the output limit.
 ORG 1976
ROOT EQU 0
 USING ROOT,12
 ST 15,60(11)
 SR 2,2
 IC 2,0(1)
 LTR 2,2
 BC 8,FIN
 L 3,3400
LOOP C 3,3404
 BC 10,1500(12)
 MVC 0(1,3),1(1)
 LA 1,1(1)
 LA 3,1(3)
 BCT 2,LOOP
 ST 3,3400
FIN LM 7,15,28(11)
 BCR 15,15
