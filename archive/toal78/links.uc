* Reconstructed PSRM 3.1.3. Enter with R3 file, R5 linkage, R9 GLA,
* R10 bootstrap base. Work only on the private copy of the GLAP.
LINKS L 4,8(3)
 AR 4,3
 LR 2,9
 LR 1,5
 SR 1,4
COPYGL MVC 0(1,2),0(4)
 LA 4,1(4)
 LA 2,1(2)
 BCT 1,COPYGL
* List 2. Look up each static import in the process dictionary.
 L 6,8(5)
STATIC LTR 6,6
 BC 12,DYNHEAD
 AR 6,9
 L 8,SYMBOLS
STLOOK CLI 0(8),0
 BE BADFILE
 IC 2,20(6)
 EX 2,STNAME
 BE BOUND
 LA 8,28(8)
 B STLOOK
BOUND MVC 4(12,6),12(8)
 ST 6,16(6)
* Local extension for compact 9/18 slots only. Old nodes are unmarked.
 CLI 31(6),1
 BNE STATICNX
 L 2,32(6)
 AR 2,9
 MVC 0(12,2),4(6)
STATICNX EQU *
 L 6,0(6)
 B STATIC
* List 3. Leave the name intact. A first call will patch this item.
DYNHEAD L 6,12(5)
DYNREF LTR 6,6
 BC 12,DATAHD
 AR 6,9
 ST 6,16(6)
 ST 6,4(6)
 ST 10,8(6)
 LA 1,FIRSTREF
 ST 1,12(6)
* Local extension for compact 9/18 slots only. Old nodes are unmarked.
 CLI 31(6),1
 BNE DYNX
 L 2,32(6)
 AR 2,9
 MVC 0(12,2),4(6)
DYNX EQU *
 L 6,0(6)
 B DYNREF
* List 5 names a list 4 export and specifies a minimum length.
DATAHD L 6,20(5)
DATAREF LTR 6,6
 BC 12,TOPHD
 AR 6,9
 L 8,16(5)
DATAEP LTR 8,8
 BC 12,BADFILE
 AR 8,5
 IC 2,20(6)
 EX 2,DATANAME
 BE SIZEOK
 L 8,0(8)
 B DATAEP
SIZEOK L 2,8(8)
 C 2,8(6)
 BL BADFILE
 L 2,4(8)
 AR 2,9
 ST 2,4(6)
 L 6,0(6)
 B DATAREF
* List 6 names one pair, chained by the loader, never by the file.
TOPHD L 6,24(5)
 LTR 6,6
 BC 12,READY
 AR 6,9
 MVC 0(4,6),PREVTOP
 MVC 4(4,6),LIMIT+4
 ST 6,PREVTOP
READY SR 7,7
 L 1,TABLE
 B NEXT
STNAME CLC 20(1,6),0(8)
DATANAME CLC 20(1,6),20(8)
PREVTOP DC F'0'
* First-call environment: R12 item, R13 bootstrap, R14 entry.
* Preserve the argument registers and the caller's R15.
 DROP 10
 USING HERE,13
FIRSTREF STM 1,2,TEMP
 L 1,SYMBOLS
DYNLOOK CLI 0(1),0
 BE DEMAND
 IC 2,20(12)
 EX 2,DYNNAME
 BE PATCHREF
 LA 1,28(1)
 B DYNLOOK
PATCHREF MVC 4(12,12),12(1)
 CLI 31(12),1
 BNE DIRECT
 L 2,32(12)
 A 2,GLABASE
 MVC 0(12,2),4(12)
DIRECT EQU *
 LM 1,2,TEMP
 LM 12,14,4(12)
 BCR 15,14
* Missing resident entry. Pass the address of the three-word
* descriptor to FIRST with the login's saved calling environment.
DEMAND LM 1,2,TEMP
 LA 12,4(12)
 L 13,ROOTPTR
 DROP 13
 L 14,12(13)
 L 13,4(13)
 BCR 15,14
 USING HERE,13
GLABASE DC F'8593408'
ROOTPTR DC F'2457600'
DYNNAME CLC 20(1,12),0(1)
TEMP DS 2F
