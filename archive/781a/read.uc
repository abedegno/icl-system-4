* IOCP(1) receives a complete line from Director on its first call.
* The next byte index and block live in the private user mailbox.
 ORG 1900
ROOT EQU 0
 USING ROOT,12
 ST 15,60(11)
 L 2,BOX
 L 3,232(2)
 LTR 3,3
 BC 7,HAVE
 LA 1,3
 ST 1,0(2)
 SVC 5
 LA 3,1
HAVE SR 1,1
 IC 1,64(3,2)
 SR 4,4
 IC 4,64(2)
 CR 3,4
 BC 4,NEXT
 SR 3,3
 BC 15,SAVE
NEXT LA 3,1(3)
SAVE ST 3,232(2)
 LM 7,15,28(11)
 BCR 15,15
BOX DC F'7000000'
