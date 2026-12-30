; Test peer for DOWN4M records. The first byte stands in for the
; link frame length, excluding its six header bytes. No HDLC here.
       MOV #16000,SP
       CLR R4
next:  JSR PC,@#@get
       MOV R0,R3
       JSR PC,@#@get
       TST R0
       BNE @fail
       JSR PC,@#@get
       TST R0
       BNE @fail
       JSR PC,@#@get
       CMP R0,#377
       BNE @fail
       JSR PC,@#@get
       CMPB R0,R4
       BNE @fail
       INC R4
       JSR PC,@#@get
       MOV R0,R2
       JSR PC,@#@get
       SWAB R0
       BIS R0,R2
       TST R3
       BEQ @start
copy:  JSR PC,@#@get
       MOVB R0,(R2)+
       SOB R3,@copy
       HALT
       BR @next
start: JMP (R2)
fail:  HALT
get:   TSTB @#177560
       BPL @get
       MOVB @#177562,R0
       BIC #177400,R0
       RTS PC
