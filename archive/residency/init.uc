* R1 receives the address of the segment table. Every absent segment
* points to the zero row at +896. Clear page rows only on allocation.
 STM 1,2,2032
 L 1,1988
 LA 2,896(1)
 ST 2,0(1)
 MVC 4(252,1),0(1)
 MVC 256(256,1),0(1)
 MVC 512(256,1),0(1)
 MVC 768(128,1),0(1)
 XC 896(64,1),896(1)
 LA 2,1024(1)
 ST 2,964(1)
 LM 1,2,2032
 BCR 15,15
