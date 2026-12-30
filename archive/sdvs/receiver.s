; Local link experiment only. All numbers octal. SIMH console input
; carries mode 1 (.PP) or 2 (.BPP), length 1..40 octal, then bytes.
; Buffer before testing PTP so retry cannot duplicate partial output.
entry: MOV #16000,SP
next:  JSR PC,@#@get
       MOV R0,R4
       JSR PC,@#@get
       MOV R0,R3
       BEQ @fatal
       CMP R3,#40
       BHI @fatal
       MOV #10000,R2
       MOV R3,R5
store: JSR PC,@#@get
       MOVB R0,(R2)+
       SOB R5,@store
       TST @#177554
       BMI @retry
       MOV #10000,R2
write: MOVB (R2)+,R0
       CMP R4,#2
       BEQ @ready
       CMP R4,#1
       BNE @fatal
       TSTB R0
       BPL @low
       MOV #32,R0
low:   MOV R0,R1
       MOV #200,R5
bits:  ASR R1
       BCC @even
       XOR R5,R0
even:  TST R1
       BNE @bits
ready: TSTB @#177554
       BPL @ready
       MOVB R0,@#177556
done:  TSTB @#177554
       BPL @done
       TST @#177554
       BMI @fatal
       SOB R3,@write
       MOV #131,R0
       BR @reply
retry: MOV #116,R0
       BR @reply
fatal: MOV #105,R0
reply: MOVB R0,@#177566
wait:  TSTB @#177564
       BPL @wait
       HALT
       BR @next
get:   TSTB @#177560
       BPL @get
       MOVB @#177562,R0
       BIC #177400,R0
       RTS PC
