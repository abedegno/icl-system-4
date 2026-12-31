* Reconstructed private PERM extensions at offset 2336.
* P31 preserves the register set for the monitor and eventual resume.
         USING 0,12
         ORG 2336
MONITOR  STM 0,15,0(11)
         L 1,RECOVERY
         ST 11,4(1)
         LM 4,15,16(1)
         BCR 15,15
         DS 2C
RECOVERY DC F'2458112'
* TVC1 arithmetic from INTperms lines 248-258. 9/18 calls P17.
TVC1     LM 2,3,0(2)
         LTR 0,2
         BC 8,INVALID
         SR 3,1
         LR 2,3
         SRDA 2,32
         DR 2,0
         LTR 2,2
         BC 7,INVALID
         LTR 3,3
         BCR 10,15
INVALID  BAL 15,120(12)
         DC X'0E494E56414C4944204359434C45'   INVALID CYCLE
         DC X'0A'
         DS 1C
         BC 15,24(12)
* As in make-interactive.mjs, P23 receives the vector in R3.
ABC10    ST 15,SAVED
         L 15,8(3)
         CLI 1(15),1
         BC 7,BOUNDS
         C 1,4(15)
         BC 4,BOUNDS
         C 1,8(15)
         BC 2,BOUNDS
         MH 1,2(15)
         L 15,0(3)
         L 2,SAVED
         BCR 15,2
BOUNDS   BAL 15,120(12)
         DC X'0D415252415920424F554E4453'   ARRAY BOUNDS
         DC X'0A'
         BC 15,24(12)
         DS 2C
SAVED    DS 4C
