* Reconstructed P1 prelude. R10 is still the bootstrap base.
* Read the header and walk list 1 in the connected file. The first
* item is the main entry. The two PERM symbols remain in the prefix.
PREP L 3,BFILE-HERE(10)
 L 4,4(3)
 AR 4,3
 L 5,12(3)
 AR 5,3
 L 6,4(5)
 AR 6,5
 L 2,12(6)
 AR 2,4
 ST 2,INIT
 L 9,INIT+12
 L 8,SYMBOLS
 LA 8,56(8)
GETEP L 6,0(6)
 LTR 6,6
 BC 8,LINKED-HERE(10)
 AR 6,5
 CLC 0(9,8),20(6)
 BC 7,BADFILE-HERE(10)
 L 2,4(6)
 AR 2,4
 ST 2,12(8)
 L 2,8(6)
 AR 2,9
 ST 2,16(8)
 L 2,12(6)
 AR 2,4
 ST 2,20(8)
 LA 8,28(8)
 BC 15,GETEP-HERE(10)
LINKED CLI 0(8),0
 BC 7,BADFILE-HERE(10)
 SR 7,7
 L 1,TABLE
 B NEXT
BADFILE IDL 0,0
BASEGO L 0,GLAFILE-HERE(10)
 LM 10,13,INIT
 BCR 15,10
BFILE DC F'2097152'
GLAFILE DC F'8585216'
