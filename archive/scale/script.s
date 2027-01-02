; Experimental PDP-11/45 script task. Octal. A block for each station
; contains expected reply (NUL terminated), observed reply and next line.
; R0 receives the count. R1/R2 read the two replies. R3 is the output.
; Each emitted block includes a character count for the typing clock.
        MOV #2000,R1
        MOV #6000,R2
        MOV #12000,R3
        MOV @#760,R0
next:   MOV R3,R5
        INC R3
        CLR R4
check:  CMPB (R1)+,(R2)+
        BNE @bad
        TSTB -1(R1)
        BNE @check
copy:   MOVB (R1)+,(R3)+
        BEQ @sent
        INC R4
        BR @copy
sent:   MOVB R4,(R5)
        SOB R0,@next
        HALT
bad:    MOV #177777,@#762
        HALT
