; Reconstructed receiving end of DOWN4M, polling the Unibus DUP.
; Load consecutive addresses only, outside the bootstrap and frame buffer.
; The flag indication follows the two check bytes in SIMH.
entry: MOV #340,@#177776
       CLR @#160052
       MOV #6,@#160050
       MOV #26,@#160050
       CLR R4
       CLR R5
       HALT
next:  MOV #110000,R1
wait:  TSTB @#160050
       BPL @wait
       MOV @#160052,R0
       BIT #110000,R0
       BNE @fail
       BIT #1000,R0
       BNE @end
       CMP R1,#110370
       BHIS @fail
       MOVB R0,(R1)+
       BR @wait
end:   SUB #110010,R1
       BMI @fail
       MOV #110000,R2
       TST (R2)+
       BNE @fail
       CMPB (R2)+,#377
       BNE @fail
       CMPB (R2)+,R4
       BNE @fail
       INC R4
       MOV (R2)+,R3
       TST R1
       BEQ @jump
       CMP R3,R5
       BNE @fail
       ADD R1,R5
       CMP R5,#71000
       BHI @fail
copy:  MOVB (R2)+,(R3)+
       SOB R1,@copy
       HALT
resume: BR @next
jump:  CMP R5,#71000
       BNE @fail
       CMP R3,#400
       BNE @fail
       JMP (R3)
fail:  HALT
