* P2 calls this gate with BAL 15,2400(12). Local physical mailboxes.
* Drain the eight translation cells before changing address spaces.
 STM 0,15,2048
 L 1,2000
 SSP 128(8),2112
 LSP 32(4),128(1)
 LSP 96(24),144(1)
 PC 2430(12),6
 SSP 32(4),128(1)
 SSP 96(24),144(1)
 LM 0,15,2048
 BCR 15,15
