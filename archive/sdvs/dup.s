; Laboratory supervisor for RX02 A DVDUPY. Octal. No modification
; of its instructions. Map kernel pages 0..6 identity and 7 to I/O.
entry: MOV #340,@#177776
       MOV #16000,SP
       CLR @#46
       CLR @#177546
       MOV #172340,R0
       MOV #172300,R1
       CLR R2
       MOV #7,R3
map:   MOV R2,(R0)+
       MOV #77406,(R1)+
       ADD #200,R2
       SOB R3,@map
       MOV #7600,(R0)
       MOV #77406,(R1)
       INC @#177572
       MOV #160050,@#2344
       MOV #160050,@#2366
       CLR @#160052
       MOV #6,@#160050
       MOV #20,@#160054
; DPR1TB. Segment 6 receives the entire block. Keep one spare byte.
arm:   MOV #120000,@#2326
       CLR @#2330
       MOV #43,@#2332
       MOV #1200,@#2340
       MOV #126,@#160050
       HALT
listen: JSR PC,@#1300
       CMP @#40,#177741
       BNE @fail
       MOV #6,@#160050
       TST @#2336
       BNE @retry
       MOV #120000,R2
       MOVB (R2)+,R4
       MOVB (R2)+,R3
       BEQ @fatal
       CMP R3,#40
       BHI @fatal
       MOV @#2326,R5
       SUB R2,R5
       CMP R5,R3
       BNE @fatal
; Local type 3 is enabled by the bench only. LP11 CSR and buffer.
       CMP R4,#3
       BNE @punch
       TST @#177514
       BMI @retry
lp:    TSTB @#177514
       BPL @lp
       MOVB (R2)+,@#177516
lpwait: TSTB @#177514
       BPL @lpwait
       TST @#177514
       BMI @fatal
       SOB R3,@lp
       BR @ack
punch: TST @#177554
       BMI @retry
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
ack:   MOV #131,R0
       BR @reply
retry: MOV #116,R0
       BR @reply
fatal: MOV #105,R0
; DPT1TB. Test reply consists of two characters, facility and status.
reply: MOVB #6,@#120100
       MOVB R0,@#120101
       MOV #120100,@#2350
       MOV #1,@#2352
       MOV #1200,@#2362
       MOV #2,@#2364
       MOV #400,@#160056
flag:  TSTB @#160054
       BPL @flag
       MOV #120,@#160054
       JSR PC,@#1300
       MOV #20,@#160054
       CMP @#40,#177740
       BNE @fail
       MOV #@arm,PC
fail:  HALT
