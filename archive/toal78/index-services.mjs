// Local late-A request convention. DSNO occupies the first halfword.
// Byte 2 selects these calls independently of ordinary catalogue services.
// As there are only two accredited accounts, each named list is at most
// one cell. Keep its documented 4+12 bit packing and page-relative links.
export const indexServices=`
INDEXOP L 2,OWNER
 BAL 11,REINDEX
 LA 3,1048
 BAL 14,LOOK
 CLI 1037,168
 BE GRANT
* Convert a local extent to its working directory entry.
 LH 8,22(4)
 S 8,START
 SRL 8,4
 MH 8,WIDTH
 A 8,DIR
 CLI 1037,164
 BE RENAME
 CLI 1037,169
 BE CONNECT
 CLI 1037,170
 BE DISCON
 CLI 1037,172
 BNE FAIL
 XC 1052(16),1052
 MVC 1052(4),9(4)
 LH 1,22(4)
 C 1,DATA
 BE BGLA
 CLI 15(8),83
 BNE OBJTYPE
 MVI 1065,3
 B MODE
OBJTYPE CLI 15(8),79
 BNE MODE
 MVI 1065,1
MODE CLI 11(4),2
 BNE SHARED
 MVC 1064(1),21(8)
 B LIST
SHARED L 6,CHANNEL
 L 6,0(6)
 SRL 6,12
 CR 1,6
 BNE LIST
 MVI 1064,32
 B LIST
BGLA MVI 1064,131
LIST LH 5,20(4)
 LTR 5,5
 BZ OK
 AR 5,2
 L 6,OTHER
 MVC 1056(7),0(6)
 SR 1,1
 IC 1,0(5)
 SRL 1,4
 STC 1,1063
 B OK
* Private reads use the working file already mapped in this process.
CONNECT LH 1,1066
 LTR 1,1
 BZ DEFAULT
 CH 1,TWO
 BNE FAIL
DEFAULT CLI 11(4),0
 BE RIGHTS
 CLI 11(4),2
 BNE FAIL
 B OK
RIGHTS TM 9(4),2
 BNE ALLOW
 TM 10(4),2
 BZ FAIL
ALLOW MVI 11(4),2
 MVI 12(4),1
 B OK
DISCON CLI 11(4),0
 BE CLOSED
 CLI 11(4),2
 BNE FAIL
 XC 11(2,4),11(4)
 B OK
* Only rename to an absent name. Do not simulate generation replacement.
RENAME CLI 1066,0
 BNE FAIL
 CLI 11(4),0
 BNE FAIL
 CLI 1057,0
 BE FAIL
 CLI 1057,8
 BH FAIL
 CLC 1057(8),BNAME
 BE FAIL
 LR 9,4
 LA 3,1057
 BAL 13,HASH
 LA 7,128
CHECK CLI 0(4),0
 BE CHANGE
 CLC 0(9,4),1057
 BE FAIL
 BAL 13,ADV
 BCT 7,CHECK
 B FAIL
CHANGE MVC 0(9,8),1057
 MVC 0(9,9),1057
 BAL 11,REINDEX
 B OK
TWO DC H'2'
GRANT EQU *
 L 1,1064
 LA 6,32
 CR 1,6
 BE USERID
 LTR 1,1
 BL FAIL
 LA 6,15
 CR 1,6
 BH FAIL
 CLI 1057,0
 BE GENERAL
 CLC 1057(7),0(2)
 BE SELF
USERID L 6,OTHER
 CLC 1057(7),0(6)
 BNE FAIL
 LH 5,20(4)
 CLI 1067,32
 BE REMOVE
 LTR 5,5
 BNE REUSE
 LH 5,10(2)
 LTR 5,5
 BZ FAIL
 STH 5,20(4)
 AR 5,2
 MVC 10(2,2),2(5)
 XC 2(2,5),2(5)
 LH 6,8(2)
 BCTR 6,0
 STH 6,8(2)
 B STORE
REUSE AR 5,2
STORE SLL 1,12
 LA 1,@OTHER@(1)
 STH 1,0(5)
 B OK
REMOVE LTR 5,5
 BZ OK
 AR 5,2
 XC 0(2,5),0(5)
 MVC 2(2,5),10(2)
 MVC 10(2,2),20(4)
 XC 20(2,4),20(4)
 LH 6,8(2)
 LA 6,1(6)
 STH 6,8(2)
 B OK
SELF STC 1,9(4)
 B OK
GENERAL STC 1,10(4)
 B OK
OTHER DC F'@PAGE@'
`;
