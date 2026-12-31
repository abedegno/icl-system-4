* Experimental late-A master page. All offsets within the page are local.
* Slot in the fixed file store belongs to the reader for this login only.
 ORG HERE+4096
MPLOAD BALR 15,0
MLBASE EQU *
 USING MLBASE,15
 L 7,MLSTAT
 AR 7,1
 L 4,2396(3)
 SLL 4,12
 A 4,MLDISC
 ST 4,72(7)
 CLC 68(4,7),4(1)
 BE MLKNOWN
* First admission: construct a new disc page, never inherit another login.
 MVI 76(7),0
 MVC 68(4,7),4(1)
 LR 8,6
 LA 2,16
MLZERO XC 0(256,8),0(8)
 LA 8,256(8)
 BCT 2,MLZERO
 MVC 0(40,6),0(5)
 MVC 44(4,6),4(1)
 ST 4,520(6)
 MVC 524(4,6),MLCODE
 MVC 1538(2,6),MLMODE
 MVC 1794(2,6),MLPAGE
* Read-shared windows. A zero disc address means disconnected.
 MVC 1568(2,6),MLSHARE
 MVC 1758(8,6),MLSHARE
 LR 5,6
 SDV 298,0
 BNE MLFAIL
 B MLREAD
MLKNOWN CLI 76(7),1
 BE MLDONE
MLREAD LR 5,6
 SDV 297,0
 BNE MLFAIL
 CLC 44(4,6),4(1)
 BNE MLFAIL
 C 4,520(6)
 BNE MLFAIL
 CLC 524(4,6),MLCODE
 BNE MLFAIL
 CLC 1538(2,6),MLMODE
 BNE MLFAIL
 CLC 1794(2,6),MLPAGE
 BNE MLFAIL
* Resume a terminal from its saved user set. Initial entry uses the
* admission record. The Director set is a copy for the suspended SVC.
 CLI 72(6),1
 BNE MLNEW
* A completed activity can supply a new continuation and result in R1/R2.
* In that case the queued context supersedes the sleeping terminal.
 CLC 16(4,1),136(6)
 BNE MLNEW
 MVC 8(112,1),128(6)
 LSP 32(4),128(6)
 LSP 96(16),144(6)
 LD 0,208(6)
 LD 2,216(6)
 LD 4,224(6)
 LD 6,232(6)
MLNEW MVI 72(6),1
* Choose the next of four 512-byte page-use maps only on admission.
 L 8,64(6)
 N 8,MLMASK
 SLL 8,9
 LA 8,2048(8)
 ST 8,68(6)
 AR 8,6
 XC 0(256,8),0(8)
 XC 256(256,8),256(8)
 L 8,64(6)
 LA 8,1(8)
 ST 8,64(6)
 MVI 76(7),1
MLDONE MVC 48(16,6),0(7)
 L 2,MLROOT
 LR 15,0
 BCR 15,9
MLFAIL L 15,MLBAD
 BCR 15,15
 DS 0F
MLROOT DC X'0003C000'
MLSTAT DC X'00036000'
MLDISC DC X'0000A000'
MLCODE DC X'0006C000'
MLMODE DC X'0102'
MLSHARE DC X'0202020202020202'
MLPAGE DC X'0004'
MLMASK DC F'3'
MLBAD DC F'15266'
 DROP 15
* CPUGIVE: copy the live P1 context to the selected half of the pair.
 ORG HERE+4480
MPSAVE BALR 15,0
MSBASE EQU *
 USING MSBASE,15
 L 12,MSCORE
 L 8,MSSTAT
 L 6,MSPTR
 L 6,0(6)
 LTR 6,6
 BE MSDONE
 LA 7,128(6)
 CLI 124(1),1
 BNE MSUSER
 LA 7,256(6)
MSUSER MVC 0(112,7),8(1)
 L 2,MSFRAM
 LA 3,23
MSNEXT BAL 14,MPNOTE
 LA 2,32(2)
 BCT 3,MSNEXT
 CLI 125(1),3
 BNE MSDONE
 LR 7,8
 AR 7,1
 MVC 48(16,6),0(7)
 L 4,72(7)
 LR 5,6
 SDV 298,0
 BNE MSFAIL
 MVI 76(7),0
MSDONE L 7,44(8,1)
 B 64(10)
MSFAIL L 15,MSBAD
 BCR 15,15
 DS 0F
MSCORE DC F'14978'
MSSTAT DC X'00036000'
MSPTR DC X'00032CF0'
MSFRAM DC X'00039000'
MSBAD DC F'15266'
* Also called before an eviction. Consume the independent reference latch.
 ORG HERE+4736
MPNOTE CLI 30(2),1
 BCR 7,14
 C 1,0(2)
 BE MNUSE
 CLC 0(4,2),MNCOMM
 BCR 7,14
MNUSE MVI 30(2),0
 L 4,4(2)
 SRL 4,12
 LR 5,4
 N 5,MNLOW
 SRL 4,3
 A 4,68(6)
 AR 4,6
 SR 7,7
 IC 7,MNBITS(5)
 IC 5,0(4)
 OR 7,5
 STC 7,0(4)
 BCR 15,14
 DS 0F
MNCOMM DC X'00004100'
MNLOW DC F'7'
MNBITS DC X'8040201008040201'
 ORG HERE+4864
* DEVICT enters with R9 as link and R15 addressing MSBASE.
MPEVICT L 6,MSPTR
 L 6,0(6)
 LTR 6,6
 BCR 8,9
 LR 0,14
 BAL 14,MPNOTE
 LR 14,0
 BCR 15,9
 DROP 15
* P3 SVC boundaries. P1 controls and registers live in the scratch pad.
 ORG HERE+4992
 USING EXTGATE,14
MPUSER L 2,MPPTR
 LTR 2,2
 BCR 8,13
 LA 2,128(2)
 B MPSNAP
MPDIR L 2,MPPTR
 LTR 2,2
 BCR 8,13
 LA 2,256(2)
MPSNAP SSP 32(4),0(2)
 SSP 96(16),16(2)
 STD 0,80(2)
 STD 2,88(2)
 STD 4,96(2)
 STD 6,104(2)
 BCR 15,13
