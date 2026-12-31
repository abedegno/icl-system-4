* P2 extensions to the ordinary pager. R12 addresses COREBASE.
* Shared instructions always come from the RDU. Private working data
* starts with a 40-byte template until dirty eviction to private backing.
* X'4100' identifies the common frame outside the login record range.
 ORG HERE+3328
DREAD BALR 15,0
DRBASE EQU *
 USING DRBASE,15
 ST 2,690(12)
 C 4,DCODE
 BNE DDATA
 L 4,RDUPTR
 L 4,0(4)
 L 4,524(4)
 L 5,646(12)
 SDV 288,0
 BC 7,282(12)
 CLC 2608(12,5),DGATE
 BC 7,282(12)
 MVC 0(4,2),COMMON
 B 204(12)
DDATA SDV 289,0
 BC 7,282(12)
 C 4,DVIRT
 BC 7,204(12)
 CLI 126(1),1
 BC 7,204(12)
 L 9,642(12)
 AR 9,1
 CLC 64(4,9),4(1)
 BC 8,204(12)
 L 4,RDUPTR
 L 4,0(4)
 L 5,646(12)
 MVC 0(40,5),0(4)
 B 204(12)
 DS 0F
DCODE DC X'00034000'
COMMON DC X'00004100'
DVIRT DC X'00024000'
RDUPTR DC X'00032CF0'
DGATE DC X'0003400047FA0F8647FA0BF0'
 DROP 15
 ORG HERE+3520
DWRITE BALR 15,0
DWBASE EQU *
 USING DWBASE,15
 ST 2,690(12)
 SDV 290,0
 BC 7,288(12)
 CLC 4(4,2),WADDR
 BNE WEND
 L 6,0(2)
 L 8,642(12)
 AR 8,6
 MVC 64(4,8),4(6)
WEND B 584(12)
WADDR DC X'00024000'
 DROP 15
 ORG HERE+3648
* Keep the frame number while Director is hidden. SWITCH3 may only
* restore a valid bit if P2 still owns a frame at the next call.
DREMAP BALR 15,0
DMBASE EQU *
 USING DMBASE,15
 L 4,12(2)
 L 5,16(2)
 ST 5,0(4)
 C 4,DPAGE
 BC 7,326(12)
 CLI 124(1),1
 BC 8,326(12)
 NI 0(4),127
 B 326(12)
DPAGE DC X'0003C090'
 DROP 15
 ORG HERE+3744
* A common victim must always lose its translation, whoever is running.
DEVICT BALR 15,0
DEBASE EQU *
 USING DEBASE,15
 LR 8,15
 L 15,MSORIG
 BAL 9,382(15)
 LR 15,8
 C 1,0(2)
 BE DCLEAR
 CLC 0(4,2),DOWNER
 BCR 7,13
 CLI 28(2),0
 BC 7,288(12)
DCLEAR L 4,12(2)
 SR 5,5
 ST 5,0(4)
 BCR 15,13
DOWNER DC X'00004100'
MSORIG DC X'00033182'
 DROP 15
